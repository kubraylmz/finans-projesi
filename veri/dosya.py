"""
CSV dosyası sağlayıcısı (fiyat)
-------------------------------
Lisanslı bir sağlayıcıdan indirdiğiniz ya da kendi ürettiğiniz günlük fiyatları okur;
ağa hiç çıkmaz. Her sembol için bir dosya:

    veri_dosya/AAPL.csv        (klasör VERI_DOSYA_DIZIN ortam değişkeniyle değiştirilebilir)
    veri_dosya/BRK.B.csv

    Date,Open,High,Low,Close,Volume
    2026-11-28,234.10,236.00,233.50,235.20,41234567
    ...

Başlıklar büyük/küçük harf duyarsızdır; sütun sırası serbesttir; Volume isteğe bağlıdır.
Tarih YYYY-MM-DD biçimindedir. Haftalık ve aylık mumlar günlüklerden üretilir;
gün içi (15m, 1h) desteklenmez.
"""
import csv
import calendar
import os
import time

import veri

AD = "dosya"
KAYNAK = "yerel CSV"
_onbellek = {}      # yol → (değişme zamanı, veri)


def _dizin():
    return os.environ.get("VERI_DOSYA_DIZIN") or os.path.join(veri.PROJE, "veri_dosya")


def _oku(sembol):
    if not sembol or not all(ch.isalnum() or ch in ".-" for ch in sembol) or sembol.startswith("."):
        raise ValueError(f"sembol: {sembol!r}")
    yol = os.path.join(_dizin(), sembol.upper() + ".csv")
    if not os.path.exists(yol):
        raise FileNotFoundError(f"{yol} yok")
    zaman = os.path.getmtime(yol)
    k = _onbellek.get(yol)
    if k and k[0] == zaman:
        return k[1]
    satirlar = []
    with open(yol, newline="", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            r = {(a or "").strip().lower(): (b or "").strip() for a, b in r.items()}
            try:
                t = calendar.timegm(time.strptime(r["date"][:10], "%Y-%m-%d")) + 9 * 3600 + 1800   # seans açılışı (Yahoo ile aynı)
                o, h, l, c = (float(r[x]) for x in ("open", "high", "low", "close"))
            except (KeyError, ValueError):
                continue
            satirlar.append((t, o, h, l, c, float(r.get("volume") or 0)))
    satirlar.sort()
    d = {k: [x[i] for x in satirlar] for i, k in enumerate("tohlcv")}
    _onbellek[yol] = (zaman, d)
    return d


def mumlar(sembol, aralik, menzil):
    if aralik in ("15m", "1h"):
        raise ValueError("CSV sağlayıcısı gün içi veriyi desteklemiyor")
    d = _oku(sembol)
    if not d["t"]:
        return d
    alt = d["t"][-1] - veri.menzil_gun(menzil) * 86400
    i = next((i for i, t in enumerate(d["t"]) if t > alt), len(d["t"]))
    return veri.topla({k: v[i:] for k, v in d.items()}, aralik)


def son_fiyat(sembol):
    d = _oku(sembol)
    if not d["c"]:
        raise ValueError(f"{sembol}: veri yok")
    return d["c"][-1]
