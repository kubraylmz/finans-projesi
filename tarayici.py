#!/usr/bin/env python3
"""
Günlük Al-Sat Hisse Tarayıcı (teknik analiz)
--------------------------------------------
Yahoo Finance'ten günlük fiyatları çeker, teknik göstergeleri hesaplar ve
her hisse için AL / SAT / BEKLE sinyali, puan, stop ve hedef seviyesi üretir.

Kullanım:
    python3 arayuz.py                   # GÖRSEL ARAYÜZ (tarayıcıda açılır)
    python3 tarayici.py                 # BIST30 (varsayılan)
    python3 tarayici.py --piyasa bist100
    python3 tarayici.py --piyasa abd    # ABD büyük hisseler
    python3 tarayici.py --piyasa hepsi  # BIST100 + ABD
    python3 tarayici.py --hisse THYAO.IS ASELS.IS AAPL
    python3 tarayici.py --csv sonuc.csv

UYARI: Bu bir eğitim/araştırma aracıdır, yatırım tavsiyesi değildir.
"""
import argparse
import csv
import json
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

BIST30 = [
    "AKBNK", "AEFES", "ALARK", "ASELS", "ASTOR", "BIMAS", "CCOLA", "DOAS",
    "EKGYO", "ENKAI", "EREGL", "FROTO", "GARAN", "GUBRF", "ISCTR", "KCHOL",
    "KRDMD", "MAVI", "MGROS", "OYAKC", "PETKM", "PGSUS", "SAHOL", "SASA",
    "SISE", "TAVHL", "TCELL", "THYAO", "TOASO", "TTKOM", "TUPRS", "ULKER",
    "YKBNK",
]
BIST100 = sorted(set(BIST30 + [
    "AGHOL", "AKSA", "AKSEN", "ALFAS", "ALTNY", "ANSGR", "ARCLK", "BERA",
    "BRSAN", "BRYAT", "BSOKE", "BTCIM", "CANTE", "CIMSA", "CLEBI", "CWENE",
    "DOHOL", "ECILC", "EFOR", "EGEEN", "ENERY", "ENJSA", "EUPWR", "FENER",
    "GESAN", "GLRMK", "GRSEL", "GRTHO", "GSRAY", "HALKB", "HEKTS", "IEYHO",
    "ISMEN", "KCAER", "KONTR", "KONYA", "TRMET", "TRALT", "KTLEV", "LMKDC",
    "MAGEN", "MIATK", "MPARK", "OBAMS", "ODAS", "OTKAR", "PASEU", "PATEK",
    "REEDR", "RALYH", "SKBNK", "SMRTG", "SOKM", "TABGD", "TKFEN", "TMSN",
    "TSKB", "TTRAK", "TURSG", "VAKBN", "VESTL", "YEOTK", "ZOREN", "AKFYE",
    "ARDYZ", "BINHO", "DSTKF", "EKOS", "GENIL", "IZENR", "KUYAS", "SELEC",
]))
ABD = [
    "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "AVGO", "AMD",
    "NFLX", "JPM", "V", "MA", "COST", "LLY", "UNH", "XOM", "WMT", "PLTR", "ORCL",
    "BRK-B", "JNJ", "PG", "HD", "BAC", "KO", "PEP", "ABBV", "MRK", "CVX",
    "CRM", "ADBE", "INTC", "QCOM", "CSCO", "IBM", "TXN", "MU", "AMAT", "UBER",
    "DIS", "NKE", "MCD", "GS", "MS", "CAT", "BA", "GE", "T", "PYPL",
    "SHOP", "COIN", "SNOW", "PANW", "CRWD", "ARM", "SMCI", "MSTR", "SOFI", "RIVN",
]

UA = {"User-Agent": "Mozilla/5.0 (Macintosh) stock-screener/1.0"}


# ---------------------------------------------------------------- veri
def veri_cek(sembol, aralik="1y"):
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/{sembol}"
           f"?range={aralik}&interval=1d")
    for deneme in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=20) as r:
                j = json.load(r)
            res = j["chart"]["result"][0]
            q = res["indicators"]["quote"][0]
            satirlar = [
                (o, h, l, c, v)
                for o, h, l, c, v in zip(q["open"], q["high"], q["low"],
                                         q["close"], q["volume"])
                if None not in (o, h, l, c, v)
            ]
            if len(satirlar) < 60:
                return None
            o, h, l, c, v = map(list, zip(*satirlar))
            return {"open": o, "high": h, "low": l, "close": c, "volume": v}
        except Exception:
            time.sleep(1 + deneme)
    return None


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


def semboller_getir(piyasa):
    if piyasa == "abd":
        return list(ABD)
    if piyasa == "bist100":
        return [s + ".IS" for s in BIST100]
    if piyasa == "hepsi":
        return [s + ".IS" for s in BIST100] + ABD
    return [s + ".IS" for s in BIST30]


def main():
    p = argparse.ArgumentParser(description="Günlük al-sat hisse tarayıcı")
    p.add_argument("--piyasa", choices=["bist", "bist100", "abd", "hepsi"], default="bist")
    p.add_argument("--hisse", nargs="*", help="Özel sembol listesi")
    p.add_argument("--csv", help="Sonuçları CSV'ye kaydet")
    a = p.parse_args()

    if a.hisse:
        semboller = a.hisse
    else:
        semboller = semboller_getir(a.piyasa)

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
