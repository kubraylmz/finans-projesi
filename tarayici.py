#!/usr/bin/env python3
"""
Günlük Al-Sat Hisse Tarayıcı (teknik analiz)
--------------------------------------------
Veri katmanından (veri/, varsayılan Yahoo Finance) günlük fiyatları alır, teknik
göstergeleri hesaplar ve her hisse için AL / SAT / BEKLE sinyali, puan, stop ve
hedef seviyesi üretir.

Kullanım:
    python3 arayuz.py                        # GÖRSEL ARAYÜZ (tarayıcıda açılır)
    python3 tarayici.py                      # Nasdaq-100 (varsayılan)
    python3 tarayici.py --piyasa sp500       # S&P 500
    python3 tarayici.py --piyasa ikisi       # S&P 500 + Nasdaq-100
    python3 tarayici.py --hisse AAPL MSFT BRK.B
    python3 tarayici.py --csv sonuc.csv

UYARI: Bu bir eğitim/araştırma aracıdır, yatırım tavsiyesi değildir.
"""
import argparse
import csv
import sys
from concurrent.futures import ThreadPoolExecutor

import endeksler
import veri

# ---------------------------------------------------------------- veri
def veri_cek(sembol, aralik="1y"):
    """Günlük mumlar (veri katmanından; sağlayıcı veri/ altında seçilir)."""
    try:
        d = veri.mumlar(sembol, "1d", aralik, deneme=3)
    except Exception:
        return None
    if len(d["c"]) < 60:
        return None
    return {"open": d["o"], "high": d["h"], "low": d["l"], "close": d["c"], "volume": d["v"]}


# ---------------------------------------------------------- göstergeler
def sma(x, n):
    return sum(x[-n:]) / n


def ema_seri(x, n):
    k = 2 / (n + 1)
    out = [x[0]]
    for v in x[1:]:
        out.append(v * k + out[-1] * (1 - k))
    return out


def rsi(c, n=14):
    kazanc = kayip = 0.0
    for i in range(1, n + 1):
        d = c[i] - c[i - 1]
        kazanc += max(d, 0)
        kayip += max(-d, 0)
    kazanc /= n
    kayip /= n
    for i in range(n + 1, len(c)):  # Wilder yumuşatma
        d = c[i] - c[i - 1]
        kazanc = (kazanc * (n - 1) + max(d, 0)) / n
        kayip = (kayip * (n - 1) + max(-d, 0)) / n
    return 100.0 if kayip == 0 else 100 - 100 / (1 + kazanc / kayip)


def macd(c):
    e12, e26 = ema_seri(c, 12), ema_seri(c, 26)
    hat = [a - b for a, b in zip(e12, e26)]
    sinyal = ema_seri(hat, 9)
    return hat[-1], sinyal[-1], hat[-2] - sinyal[-2]


def atr(h, l, c, n=14):
    tr = [max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
          for i in range(1, len(c))]
    return sum(tr[-n:]) / n


def bollinger(c, n=20, k=2):
    m = sma(c, n)
    sd = (sum((x - m) ** 2 for x in c[-n:]) / n) ** 0.5
    return m - k * sd, m, m + k * sd


# ------------------------------------------------------- puanlama kuralları
# Tarayıcı (analiz) ve backtest (backtest.py) bu iki fonksiyonu ortak kullanır;
# böylece geçmişte test edilen kurallar ile bugün sinyal üreten kurallar aynıdır.
AL_ESIK, SAT_ESIK = 4, -3


def puanla(fiyat, s20, s50, s200, r, fark, onceki_fark, bb_alt, bb_ust,
           hacim_oran, gunluk):
    """Bir günün gösterge değerlerinden (puan, nedenler) üretir.
    fark = MACD − sinyal (bugün), onceki_fark = dünkü fark. s200 yoksa None."""
    puan, nedenler = 0, []

    # Trend
    if fiyat > s20 > s50:
        puan += 2; nedenler.append("güçlü yükseliş trendi (F>SMA20>SMA50)")
    elif fiyat < s20 < s50:
        puan -= 2; nedenler.append("düşüş trendi (F<SMA20<SMA50)")
    if s200 is not None:
        if fiyat > s200:
            puan += 1; nedenler.append("SMA200 üzerinde")
        else:
            puan -= 1; nedenler.append("SMA200 altında")

    # MACD
    if fark > 0 and onceki_fark <= 0:
        puan += 2; nedenler.append("MACD yukarı kesişim (taze)")
    elif fark < 0 and onceki_fark >= 0:
        puan -= 2; nedenler.append("MACD aşağı kesişim (taze)")
    elif fark > 0:
        puan += 1
    else:
        puan -= 1

    # RSI
    if r < 30:
        puan += 1; nedenler.append(f"RSI aşırı satım ({r:.0f})")
    elif r > 75:
        puan -= 2; nedenler.append(f"RSI aşırı alım ({r:.0f})")
    elif 50 <= r <= 68:
        puan += 1; nedenler.append(f"RSI sağlıklı momentum ({r:.0f})")

    # Bollinger
    if fiyat <= bb_alt:
        puan += 1; nedenler.append("Bollinger alt bandında")
    elif fiyat >= bb_ust:
        puan -= 1; nedenler.append("Bollinger üst bandında")

    # Hacim onayı
    if hacim_oran > 1.5:
        if gunluk > 0:
            puan += 1; nedenler.append(f"hacimli yükseliş (x{hacim_oran:.1f})")
        else:
            puan -= 1; nedenler.append(f"hacimli düşüş (x{hacim_oran:.1f})")

    return puan, nedenler


def sinyal_ver(puan):
    return "AL" if puan >= AL_ESIK else "SAT" if puan <= SAT_ESIK else "BEKLE"


# ---------------------------------------------------------------- analiz
def analiz(sembol):
    d = veri_cek(sembol)
    if not d:
        return None
    c, h, l, v = d["close"], d["high"], d["low"], d["volume"]
    fiyat = c[-1]
    s20, s50 = sma(c, 20), sma(c, 50)
    s200 = sma(c, 200) if len(c) >= 200 else None
    r = rsi(c)
    m_hat, m_sin, m_onceki = macd(c)
    a = atr(h, l, c)
    bb_alt, _, bb_ust = bollinger(c)
    hacim_oran = v[-1] / (sma(v[:-1], 20) or 1)
    gunluk = (c[-1] / c[-2] - 1) * 100
    haftalik = (c[-1] / c[-6] - 1) * 100
    aylik = (c[-1] / c[-22] - 1) * 100

    puan, nedenler = puanla(fiyat, s20, s50, s200, r, m_hat - m_sin, m_onceki,
                            bb_alt, bb_ust, hacim_oran, gunluk)
    sinyal = sinyal_ver(puan)

    # ATR tabanlı risk yönetimi (1.5 ATR stop, 3 ATR hedef → 1:2 R/R)
    if sinyal == "SAT":
        stop, hedef = fiyat + 1.5 * a, fiyat - 3 * a
    else:
        stop, hedef = fiyat - 1.5 * a, fiyat + 3 * a

    return {
        "sembol": sembol, "fiyat": round(fiyat, 2), "sinyal": sinyal,
        "seri": [round(x, 2) for x in c[-60:]],          # son 60 kapanış (sepetteki küçük grafik için)
        "puan": puan, "rsi": round(r, 1), "gunluk_%": round(gunluk, 2),
        "haftalik_%": round(haftalik, 2), "aylik_%": round(aylik, 2),
        "hacim_x": round(hacim_oran, 2), "atr_%": round(a / fiyat * 100, 2),
        "stop": round(stop, 2), "hedef": round(hedef, 2),
        "nedenler": "; ".join(nedenler),
    }


# ---------------------------------------------------------------- çıktı
def yazdir(sonuclar):
    renk = {"AL": "\033[92m", "SAT": "\033[91m", "BEKLE": "\033[93m"}
    sifir = "\033[0m"
    bas = (f"{'Hisse':<10}{'Fiyat':>10}{'Sinyal':>8}{'Puan':>6}{'RSI':>6}"
           f"{'Gün%':>8}{'Hafta%':>8}{'Ay%':>8}{'Hacim':>7}{'Stop':>10}{'Hedef':>10}")
    print(bas)
    print("-" * len(bas))
    for s in sonuclar:
        print(f"{s['sembol']:<10}{s['fiyat']:>10}"
              f"{renk[s['sinyal']]}{s['sinyal']:>8}{sifir}{s['puan']:>6}"
              f"{s['rsi']:>6}{s['gunluk_%']:>8}{s['haftalik_%']:>8}"
              f"{s['aylik_%']:>8}{s['hacim_x']:>7}{s['stop']:>10}{s['hedef']:>10}")

    for baslik, tip in (("EN GÜÇLÜ AL ADAYLARI", "AL"), ("SAT / UZAK DUR", "SAT")):
        liste = [s for s in sonuclar if s["sinyal"] == tip]
        if tip == "SAT":
            liste = liste[::-1]
        print(f"\n=== {baslik} ===")
        if not liste:
            print("  (yok)")
        for s in liste[:5]:
            print(f"  {s['sembol']:<10} puan {s['puan']:+d} | fiyat {s['fiyat']} "
                  f"| stop {s['stop']} | hedef {s['hedef']}\n    → {s['nedenler']}")

    print("\n⚠️  Eğitim amaçlıdır, yatırım tavsiyesi DEĞİLDİR. Teknik sinyaller "
          "sık yanılır; stop kullanın ve pozisyon büyüklüğünü sınırlayın.")


def main():
    p = argparse.ArgumentParser(description="Günlük al-sat hisse tarayıcı")
    p.add_argument("--piyasa", choices=["sp500", "ndx", "ikisi"], default="ndx",
                   help="Endeks (listeler kaynağından çekilir, bkz. endeksler.py)")
    p.add_argument("--hisse", nargs="*", help="Özel sembol listesi")
    p.add_argument("--csv", help="Sonuçları CSV'ye kaydet")
    a = p.parse_args()

    if a.hisse:
        semboller = a.hisse
    else:
        liste, tarih = endeksler.piyasa_listesi(a.piyasa)
        semboller = [h["sembol"] for h in liste]
        print(f"Liste: {tarih}", file=sys.stderr)

    print(f"{len(semboller)} hisse taranıyor...\n", file=sys.stderr)
    with ThreadPoolExecutor(max_workers=8) as ex:
        sonuclar = [r for r in ex.map(analiz, semboller) if r]
    for r in sonuclar:
        r.pop("seri", None)                  # yalnızca arayüzdeki küçük grafik için
    if not sonuclar:
        sys.exit("Veri alınamadı (internet bağlantısını kontrol edin).")
    sonuclar.sort(key=lambda s: s["puan"], reverse=True)
    eksik = len(semboller) - len(sonuclar)
    if eksik:
        print(f"({eksik} sembol için veri alınamadı, atlandı)\n", file=sys.stderr)

    yazdir(sonuclar)
    if a.csv:
        with open(a.csv, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(sonuclar[0]))
            w.writeheader()
            w.writerows(sonuclar)
        print(f"\nCSV kaydedildi: {a.csv}")


if __name__ == "__main__":
    main()
