#!/usr/bin/env python3
"""
ABD Hisse Tarayıcı — Görsel Arayüz
-----------------------------------
Çalıştır:  python3 arayuz.py
Tarayıcıda otomatik açılır (http://127.0.0.1:8765). Kapatmak için terminalde Ctrl+C.

Hisse listeleri elle seçilmez, kaynağından çekilir (bkz. endeksler.py):
  S&P 500   → Wikipedia (S&P Dow Jones değişiklikleriyle güncel)
  Nasdaq-100 → nasdaq.com
Grafikler kendi çizdiğimiz grafiktir (web/grafik.js); fiyat verisi Yahoo Finance.
"""
import json
import os
import threading
import time
import urllib.request
import webbrowser
from concurrent.futures import ThreadPoolExecutor, as_completed
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import alarm
import backtest
import endeksler
import sepet
import temel
import tarayici

PORT = 8765
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
STATIK = {"/": ("index.html", "text/html; charset=utf-8"),
          "/grafik.js": ("grafik.js", "application/javascript; charset=utf-8"),
          "/cizim.js": ("cizim.js", "application/javascript; charset=utf-8"),
          "/backtest.js": ("backtest.js", "application/javascript; charset=utf-8"),
          "/paneller.js": ("paneller.js", "application/javascript; charset=utf-8"),
          "/i18n.js": ("i18n.js", "application/javascript; charset=utf-8"),
          "/sepet.js": ("sepet.js", "application/javascript; charset=utf-8")}
# periyot → (Yahoo interval, range)
PERIYOT = {"15m": ("15m", "60d"), "1h": ("60m", "730d"), "D": ("1d", "5y"),
           "W": ("1wk", "20y"), "M": ("1mo", "30y")}
grafik_onbellek = {}
analiz_onbellek = {}                # sembol → (zaman, sonuç); sepet sayfası için 2 dk
PIYASALAR = {"sp500": "S&P 500", "ndx": "Nasdaq-100", "ikisi": "S&P 500 + Nasdaq-100"}
durum = {"calisiyor": False, "toplam": 0, "biten": 0, "sonuclar": [],
         "eksik": [], "piyasa": None, "kaynak": "", "hata": ""}
kilit = threading.Lock()


def tek_analiz(h):
    r = tarayici.analiz(h["sembol"].replace(".", "-"))  # Yahoo: BRK.B → BRK-B
    if r:
        r.update(sembol=h["sembol"], ad=h["ad"], sektor=h["sektor"] or "—",
                 tv=f'{h["borsa"]}:{h["sembol"]}' if h["borsa"] else h["sembol"])
    return r


def sepet_analizi():
    """Sepetteki hisselerin güncel analizi (paralel, 2 dk önbellek)."""
    hisseler = sepet.oku()["hisseler"]

    def bir(h):
        k = analiz_onbellek.get(h["sembol"])
        if k and time.time() - k[0] < 120:
            return h["sembol"], k[1]
        try:
            r = tarayici.analiz(h["sembol"].replace(".", "-"))
        except Exception:
            r = None
        if r:
            r["sembol"] = h["sembol"]
            analiz_onbellek[h["sembol"]] = (time.time(), r)
        return h["sembol"], r
    with ThreadPoolExecutor(max_workers=12) as ex:
        return {s: r for s, r in ex.map(bir, hisseler) if r}


def grafik_verisi(sembol, periyot):
    anahtar = (sembol, periyot)
    kayit = grafik_onbellek.get(anahtar)
    if kayit and time.time() - kayit[0] < 120:
        return kayit[1]
    aralik, menzil = PERIYOT[periyot]
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{sembol.replace('.', '-')}?range={menzil}&interval={aralik}")
    req = urllib.request.Request(url, headers=tarayici.UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        res = json.load(r)["chart"]["result"][0]
    ofset = res["meta"].get("gmtoffset", 0)
    q = res["indicators"]["quote"][0]
    d = {"t": [], "o": [], "h": [], "l": [], "c": [], "v": []}
    for t, o, h, l, c, v in zip(res["timestamp"], q["open"], q["high"], q["low"],
                                q["close"], q["volume"]):
        if None in (o, h, l, c):
            continue
        for k, x in zip("tohlcv", (t + ofset, o, h, l, c, v or 0)):
            d[k].append(round(x, 4) if k in "ohlc" else x)
    d.update(periyot=periyot, gun_ici=periyot in ("15m", "1h"))
    grafik_onbellek[anahtar] = (time.time(), d)
    return d


def backtest_parametre(g):
    """Arayüzden gelen backtest ayarlarını doğrular (hatalıysa ValueError)."""
    def sayi(ad, alt, ust, vars_):
        v = float(g.get(ad, vars_))
        if not (alt <= v <= ust):
            raise ValueError(ad)
        return v
    evren = g.get("evren", "sp500")
    if evren not in ("sp500", "ndx", "ikisi", "liste", "sepet"):
        raise ValueError("evren")
    semboller = []
    if evren == "sepet":
        semboller = [h["sembol"] for h in sepet.oku()["hisseler"]][:300]
        if not semboller:
            raise ValueError("semboller")
    if evren == "liste":
        semboller = [s.strip().upper()[:12] for s in str(g.get("semboller", "")).replace(";", ",").split(",") if s.strip()][:300]
        if not semboller:
            raise ValueError("semboller")
    strateji = g.get("strateji", "puan")
    if strateji not in backtest.STRATEJI:
        raise ValueError("strateji")
    return {"evren": evren, "semboller": semboller, "strateji": strateji,
            "yil": int(sayi("yil", 1, 9, 5)), "esik": int(sayi("esik", 1, 8, 4)),
            "stop_atr": sayi("stop_atr", 0, 10, 1.5), "hedef_atr": sayi("hedef_atr", 0, 20, 3),
            "maks_gun": int(sayi("maks_gun", 0, 250, 20)), "sat_cikis": bool(g.get("sat_cikis", True)),
            "maliyet_bps": sayi("maliyet_bps", 0, 200, 10), "poz_yuzde": sayi("poz_yuzde", 1, 100, 10),
            "maks_poz": int(sayi("maks_poz", 1, 50, 10)),
            "siralama": g.get("siralama") if g.get("siralama") in ("puan", "guc", "rastgele") else "puan",
            "rejim": bool(g.get("rejim", False)), "iz": bool(g.get("iz", False))}


def tara(piyasa):
    with kilit:
        durum.update(calisiyor=True, toplam=0, biten=0, sonuclar=[], eksik=[],
                     piyasa=piyasa, kaynak="", hata="")
    try:
        liste, tarih = endeksler.piyasa_listesi(piyasa)
    except Exception as e:
        with kilit:
            durum.update(calisiyor=False, hata=f"liste: {e}")   # arayüz "liste:" önekini çevirir
        return
    with kilit:
        durum.update(toplam=len(liste), kaynak=tarih)        # liste tarihi; "(önbellek)" eki olabilir
    with ThreadPoolExecutor(max_workers=12) as ex:
        isler = {ex.submit(tek_analiz, h): h["sembol"] for h in liste}
        for f in as_completed(isler):
            try:
                r = f.result()
            except Exception:
                r = None
            with kilit:
                durum["biten"] += 1
                if r:
                    r.pop("seri", None)            # tarama tablosunda gerekmiyor, yanıtı küçült
                    durum["sonuclar"].append(r)
                else:
                    durum["eksik"].append(isler[f])
    with kilit:
        durum["calisiyor"] = False


class Isleyici(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def gonder(self, kod, govde, tip="application/json; charset=utf-8"):
        b = govde.encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", tip)
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path in STATIK:
            ad, tip = STATIK[u.path]
            with open(os.path.join(WEB, ad), encoding="utf-8") as f:
                self.gonder(200, f.read(), tip)
        elif u.path == "/api/grafik":
            q = parse_qs(u.query)
            sembol = q.get("sembol", [""])[0].upper()
            periyot = q.get("periyot", ["D"])[0]
            if not sembol or periyot not in PERIYOT:
                return self.gonder(400, '{"hata":"geçersiz istek"}')
            try:
                d = grafik_verisi(sembol, periyot)
            except Exception:
                return self.gonder(502, json.dumps({"hata": f"{sembol} için veri alınamadı"},
                                                   ensure_ascii=False))
            if not d["c"]:
                return self.gonder(404, json.dumps({"hata": "Bu periyotta veri yok"},
                                                   ensure_ascii=False))
            self.gonder(200, json.dumps(d, separators=(",", ":")))
        elif u.path == "/api/tara":
            piyasa = parse_qs(u.query).get("piyasa", ["sp500"])[0]
            if piyasa not in PIYASALAR:
                return self.gonder(400, '{"hata":"geçersiz piyasa"}')
            with kilit:
                mesgul = durum["calisiyor"]
            if not mesgul:
                threading.Thread(target=tara, args=(piyasa,), daemon=True).start()
            self.gonder(200, '{"ok":true}')
        elif u.path == "/favicon.ico":
            self.send_response(204); self.end_headers()
        elif u.path == "/api/backtest/durum":
            with backtest._kilit:
                self.gonder(200, json.dumps(backtest.durum, ensure_ascii=False, allow_nan=False))
        elif u.path == "/api/temel":
            q = parse_qs(u.query)
            sembol = q.get("sembol", [""])[0].upper()[:12]
            try:
                fiyat = float(q.get("fiyat", [""])[0])
            except ValueError:
                fiyat = None
            if not sembol:
                return self.gonder(400, '{"hata":"sembol gerekli"}')
            try:
                self.gonder(200, json.dumps(temel.karne(sembol, fiyat), ensure_ascii=False))
            except Exception as e:
                self.gonder(502, json.dumps({"hata": str(e) or "veri alınamadı"}, ensure_ascii=False))
        elif u.path == "/api/sepet":
            self.gonder(200, json.dumps(sepet.oku(), ensure_ascii=False))
        elif u.path == "/api/sepet/analiz":
            self.gonder(200, json.dumps(sepet_analizi(), ensure_ascii=False))
        elif u.path == "/api/ara":
            q = parse_qs(u.query).get("q", [""])[0]
            self.gonder(200, json.dumps(sepet.ara(q), ensure_ascii=False))
        elif u.path == "/api/alarmlar":
            self.gonder(200, json.dumps(alarm.liste(), ensure_ascii=False))
        elif u.path == "/api/durum":
            with kilit:
                self.gonder(200, json.dumps(durum, ensure_ascii=False))
        else:
            self.gonder(404, '{"hata":"yok"}')

    def do_POST(self):
        # Sadece JSON kabul edilir: başka sitelerin bu yerel sunucuya form göndermesini engeller.
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            return self.gonder(415, '{"hata":"JSON bekleniyor"}')
        u = urlparse(self.path)
        try:
            n = int(self.headers.get("Content-Length") or 0)
            g = json.loads(self.rfile.read(n) or b"{}")
            guncel = float(g["guncel"]) if g.get("guncel") is not None else None
            if u.path == "/api/alarm":
                fiyat = float(g["fiyat"])
                if not (fiyat > 0 and fiyat < 1e7):
                    raise ValueError
                sonuc = alarm.ekle(str(g["sembol"]).upper()[:12], fiyat, guncel,
                                   str(g.get("not", ""))[:200])
            elif u.path == "/api/alarm/guncelle":
                fiyat = float(g["fiyat"])
                if not (fiyat > 0 and fiyat < 1e7):
                    raise ValueError
                sonuc = alarm.guncelle(str(g["id"]), fiyat, guncel)
            elif u.path == "/api/alarm/sil":
                alarm.sil(str(g["id"])); sonuc = {"ok": True}
            elif u.path == "/api/alarm/temizle":
                alarm.temizle(); sonuc = {"ok": True}
            elif u.path == "/api/sepet/ekle":
                sonuc = sepet.ekle(g["sembol"], g.get("ad", ""), g.get("sektor", ""), g.get("kategori", ""))
            elif u.path == "/api/sepet/sil":
                sonuc = sepet.sil(g["sembol"])
            elif u.path == "/api/sepet/guncelle":
                sonuc = sepet.guncelle(g["sembol"], g.get("kategori"), g.get("not"))
            elif u.path == "/api/sepet/kategori":
                sonuc = sepet.kategori_islem(str(g["islem"]), g["ad"], g.get("yeni", ""))
            elif u.path == "/api/dil":
                if g.get("dil") not in ("en", "tr"):
                    raise ValueError
                alarm.DIL = g["dil"]; sonuc = {"ok": True}
            elif u.path == "/api/backtest":
                sonuc = {"basladi": backtest.baslat(backtest_parametre(g))}
            else:
                return self.gonder(404, '{"hata":"yok"}')
        except (KeyError, ValueError, TypeError, json.JSONDecodeError):
            return self.gonder(400, '{"hata":"geçersiz istek"}')
        self.gonder(200, json.dumps(sonuc, ensure_ascii=False))


def main():
    sunucu = ThreadingHTTPServer(("127.0.0.1", PORT), Isleyici)
    url = f"http://127.0.0.1:{PORT}"
    print(f"Arayüz açılıyor: {url}  (kapatmak için Ctrl+C)", flush=True)
    alarm.baslat()
    threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        sunucu.serve_forever()
    except KeyboardInterrupt:
        print("\nKapatıldı.")


if __name__ == "__main__":
    main()
