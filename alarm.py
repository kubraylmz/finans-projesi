"""
Fiyat alarmları
---------------
Alarmlar alarmlar.json dosyasında tutulur. arayuz.py çalıştığı sürece arka planda
KONTROL_SN saniyede bir Yahoo Finance'ten anlık fiyat çekilir; fiyat alarm seviyesini
kurulduğu yönde geçince alarm "tetiklendi" olarak işaretlenir ve macOS bildirimi gösterilir.

Yön, alarm kurulurken belirlenir: seviye o anki fiyatın üstündeyse "yukari"
(fiyat ≥ seviye olunca çalar), altındaysa "asagi" (fiyat ≤ seviye olunca çalar).
"""
import json
import os
import subprocess
import sys
import threading
import time
import urllib.request
import uuid

import tarayici

DOSYA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "alarmlar.json")
KONTROL_SN = 30
DIL = "en"                         # Mac bildiriminin dili (arayüz /api/dil ile ayarlar)
_kilit = threading.Lock()


def _oku():
    try:
        with open(DOSYA, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return []
    except json.JSONDecodeError:
        return []


def _yaz(liste):
    gecici = DOSYA + ".tmp"
    with open(gecici, "w", encoding="utf-8") as f:
        json.dump(liste, f, ensure_ascii=False, indent=1)
    os.replace(gecici, DOSYA)


def liste():
    with _kilit:
        return _oku()


def guncel_fiyat(sembol):
    """Son işlem fiyatı (Yahoo 'regularMarketPrice', normal seans)."""
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{sembol.replace('.', '-')}?range=1d&interval=1m")
    req = urllib.request.Request(url, headers=tarayici.UA)
    with urllib.request.urlopen(req, timeout=15) as r:
        meta = json.load(r)["chart"]["result"][0]["meta"]
    return float(meta["regularMarketPrice"])


def _yon(fiyat, guncel):
    return "yukari" if guncel is None or fiyat >= guncel else "asagi"


def _guncel_bul(sembol, guncel):
    if guncel is not None:
        return guncel
    try:
        return guncel_fiyat(sembol)
    except Exception:
        return None


def ekle(sembol, fiyat, guncel=None, not_=""):
    guncel = _guncel_bul(sembol, guncel)
    a = {"id": uuid.uuid4().hex[:10], "sembol": sembol, "fiyat": round(fiyat, 4),
         "yon": _yon(fiyat, guncel), "not": not_,
         "olusturma": time.strftime("%Y-%m-%d %H:%M"),
         "tetiklendi": None, "tetik_fiyat": None, "son_fiyat": guncel}
    with _kilit:
        l = _oku()
        l.append(a)
        _yaz(l)
    return a


def guncelle(alarm_id, fiyat, guncel=None):
    with _kilit:
        l = _oku()
        a = next((x for x in l if x["id"] == alarm_id), None)
    if a is None:
        raise KeyError(alarm_id)
    guncel = _guncel_bul(a["sembol"], guncel)
    with _kilit:
        l = _oku()
        for x in l:
            if x["id"] == alarm_id:
                x.update(fiyat=round(fiyat, 4), yon=_yon(fiyat, guncel),
                         tetiklendi=None, tetik_fiyat=None, son_fiyat=guncel)
                a = x
        _yaz(l)
    return a


def sil(alarm_id):
    with _kilit:
        _yaz([x for x in _oku() if x["id"] != alarm_id])


def temizle():
    """Tetiklenmiş alarmları listeden kaldırır."""
    with _kilit:
        _yaz([x for x in _oku() if not x["tetiklendi"]])


def bildirim(baslik, mesaj):
    if sys.platform != "darwin":
        return
    try:  # metinler argüman olarak verilir, betiğe gömülmez
        subprocess.run(["osascript", "-e", "on run argv",
                        "-e", 'display notification (item 2 of argv) with title (item 1 of argv) sound name "Glass"',
                        "-e", "end run", baslik, mesaj],
                       timeout=10, capture_output=True)
    except Exception:
        pass


def kontrol_et():
    with _kilit:
        semboller = {a["sembol"] for a in _oku() if not a["tetiklendi"]}
    fiyatlar = {}
    for s in semboller:
        try:
            fiyatlar[s] = guncel_fiyat(s)
        except Exception:
            pass
    tetiklenen = []
    with _kilit:
        l = _oku()
        for a in l:
            f = fiyatlar.get(a["sembol"])
            if a["tetiklendi"] or f is None:
                continue
            a["son_fiyat"] = f
            if (a["yon"] == "yukari" and f >= a["fiyat"]) or (a["yon"] == "asagi" and f <= a["fiyat"]):
                a["tetiklendi"] = time.strftime("%Y-%m-%d %H:%M")
                a["tetik_fiyat"] = f
                tetiklenen.append(a)
        _yaz(l)
    for a in tetiklenen:
        if DIL == "tr":
            yon = "üstüne çıktı" if a["yon"] == "yukari" else "altına indi"
            baslik = f"🔔 {a['sembol']} fiyat alarmı"
            metin = f"{a['sembol']} ${a['fiyat']:,.2f} seviyesinin {yon}. Şu an ${a['tetik_fiyat']:,.2f}"
        else:
            yon = "rose above" if a["yon"] == "yukari" else "fell below"
            baslik = f"🔔 {a['sembol']} price alert"
            metin = f"{a['sembol']} {yon} ${a['fiyat']:,.2f}. Now ${a['tetik_fiyat']:,.2f}"
        bildirim(baslik, metin
                 + (f" — {a['not']}" if a["not"] else ""))
    return tetiklenen


def baslat():
    def dongu():
        while True:
            try:
                kontrol_et()
            except Exception:
                pass
            time.sleep(KONTROL_SN)
    threading.Thread(target=dongu, daemon=True, name="alarm-kontrol").start()
