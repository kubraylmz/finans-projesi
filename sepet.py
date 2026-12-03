"""
Sepet (izleme listesi) ve hisse arama
-------------------------------------
Sepet sepet.json dosyasında tutulur:
  {"kategoriler": ["Technology", "Uzun vade", ...],
   "hisseler": [{"sembol": "AAPL", "ad": "Apple Inc.", "sektor": "Information Technology",
                 "kategori": "Technology", "not": "", "eklendi": "2026-12-03"}]}
Yeni eklenen hissenin kategorisi verilmezse sektörüne göre otomatik seçilir
(sektör adında bir kategori yoksa oluşturulur).

Arama: önce S&P 500 / Nasdaq-100 listesinde (sembol ve şirket adı), sonra Yahoo Finance
arama servisinde (yalnızca ABD borsalarındaki hisse ve ETF'ler).
"""
import json
import os
import threading
import time
import urllib.parse
import urllib.request

import endeksler
import tarayici

DOSYA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sepet.json")
ABD_BORSALARI = {"NYQ", "NMS", "NGM", "NCM", "NAS", "ASE", "PCX", "BTS", "NYS", "PNK"}
# Yahoo sektör adları → S&P 500 listesindeki GICS adları (aynı sektör iki ayrı kategori olmasın)
YAHOO_GICS = {"Technology": "Information Technology", "Consumer Defensive": "Consumer Staples",
              "Consumer Cyclical": "Consumer Discretionary", "Financial Services": "Financials",
              "Healthcare": "Health Care", "Basic Materials": "Materials"}
_kilit = threading.Lock()
_ara_onbellek = {}


# ------------------------------------------------------------------ dosya
def _oku():
    try:
        with open(DOSYA, encoding="utf-8") as f:
            d = json.load(f)
        if isinstance(d, dict) and isinstance(d.get("hisseler"), list):
            d.setdefault("kategoriler", [])
            return d
    except (FileNotFoundError, json.JSONDecodeError):
        pass
    return {"kategoriler": [], "hisseler": []}


def _yaz(d):
    gecici = DOSYA + ".tmp"
    with open(gecici, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(gecici, DOSYA)


def sembol_duzelt(s):
    """Yahoo biçimi (BRK-B) → endeks listesi biçimi (BRK.B); büyük harf, en fazla 12 karakter."""
    s = str(s).strip().upper()[:12]
    if "-" in s and len(s.split("-")[-1]) == 1:
        s = s.replace("-", ".")
    return s


def _metin(v, uzunluk):
    return str(v or "").strip()[:uzunluk]


def oku():
    with _kilit:
        return _oku()


def ekle(sembol, ad="", sektor="", kategori=""):
    sembol = sembol_duzelt(sembol)
    if not sembol or not all(ch.isalnum() or ch in ".-" for ch in sembol):
        raise ValueError("sembol")
    ad, sektor, kategori = _metin(ad, 120), _metin(sektor, 60), _metin(kategori, 40)
    if not ad or not sektor:                      # eksik bilgiyi endeks listesinden tamamla
        bilgi = _listede(sembol)
        ad = ad or bilgi.get("ad", "")
        sektor = sektor or bilgi.get("sektor", "")
    kategori = kategori or sektor or "Other"
    with _kilit:
        d = _oku()
        if kategori not in d["kategoriler"]:
            d["kategoriler"].append(kategori)
        mevcut = next((h for h in d["hisseler"] if h["sembol"] == sembol), None)
        if mevcut:
            mevcut["kategori"] = kategori
        else:
            d["hisseler"].append({"sembol": sembol, "ad": ad, "sektor": sektor, "kategori": kategori,
                                  "not": "", "eklendi": time.strftime("%Y-%m-%d")})
        _yaz(d)
        return d


def sil(sembol):
    sembol = sembol_duzelt(sembol)
    with _kilit:
        d = _oku()
        d["hisseler"] = [h for h in d["hisseler"] if h["sembol"] != sembol]
        _yaz(d)
        return d


def guncelle(sembol, kategori=None, not_=None):
    sembol = sembol_duzelt(sembol)
    with _kilit:
        d = _oku()
        h = next((h for h in d["hisseler"] if h["sembol"] == sembol), None)
        if not h:
            raise ValueError("sembol")
        if kategori is not None:
            kategori = _metin(kategori, 40)
            if not kategori:
                raise ValueError("kategori")
            h["kategori"] = kategori
            if kategori not in d["kategoriler"]:
                d["kategoriler"].append(kategori)
        if not_ is not None:
            h["not"] = _metin(not_, 300)
        _yaz(d)
        return d


def kategori_islem(islem, ad, yeni=""):
    """islem: 'ekle' | 'sil' (içindeki hisseler 'Other'a taşınır) | 'adlandir'."""
    ad, yeni = _metin(ad, 40), _metin(yeni, 40)
    if not ad:
        raise ValueError("ad")
    with _kilit:
        d = _oku()
        if islem == "ekle":
            if ad not in d["kategoriler"]:
                d["kategoriler"].append(ad)
        elif islem == "sil":
            d["kategoriler"] = [k for k in d["kategoriler"] if k != ad]
            tasinan = [h for h in d["hisseler"] if h["kategori"] == ad]
            for h in tasinan:
                h["kategori"] = "Other"
            if tasinan and "Other" not in d["kategoriler"]:
                d["kategoriler"].append("Other")
        elif islem == "adlandir":
            if not yeni:
                raise ValueError("yeni")
            if yeni in d["kategoriler"] and yeni != ad:
                d["kategoriler"] = [k for k in d["kategoriler"] if k != ad]    # birleştir
            else:
                d["kategoriler"] = [yeni if k == ad else k for k in d["kategoriler"]]
            for h in d["hisseler"]:
                if h["kategori"] == ad:
                    h["kategori"] = yeni
        else:
            raise ValueError("islem")
        _yaz(d)
        return d


# ------------------------------------------------------------------ arama
def _endeks_listesi():
    """S&P 500 + Nasdaq-100 (önbellekten; ağ yoksa boş)."""
    try:
        return endeksler.piyasa_listesi("ikisi")[0]
    except Exception:
        return []


def _listede(sembol):
    for h in _endeks_listesi():
        if h["sembol"] == sembol:
            return h
    return {}


def _sektor(x):
    s = x.get("sectorDisp") or x.get("sector") or ""
    return YAHOO_GICS.get(s, s)


def ara(q, adet=10):
    """Sembol ya da şirket adıyla arar. Sonuç: [{sembol, ad, sektor, borsa, tur, kaynak}]."""
    q = str(q).strip()[:40]
    if not q:
        return []
    anahtar = q.lower()
    k = _ara_onbellek.get(anahtar)
    if k and time.time() - k[0] < 600:
        return k[1]
    Q = q.upper()
    sonuc, gorulen = [], set()

    # 1) endeks listeleri: tam sembol > sembol başlangıcı > ad başlangıcı > adın içinde
    adaylar = []
    for h in _endeks_listesi():
        s, ad = h["sembol"], h["ad"] or ""
        AD = ad.upper()
        sira = (0 if s == Q else 1 if s.startswith(Q) else 2 if AD.startswith(Q)
                else 3 if any(w.startswith(Q) for w in AD.split()) else 4 if Q in AD else None)
        if sira is not None:
            adaylar.append((sira, s, h))
    for _, s, h in sorted(adaylar)[:adet]:
        gorulen.add(s)
        sonuc.append({"sembol": s, "ad": h["ad"], "sektor": h["sektor"], "borsa": h["borsa"],
                      "tur": "EQUITY", "kaynak": "endeks"})

    # 2) Yahoo Finance (endeks dışı hisseler ve ETF'ler; endeks listesinde boş kalan sektörleri de tamamlar)
    if len(sonuc) < adet or any(not h["sektor"] for h in sonuc):
        try:
            url = "https://query2.finance.yahoo.com/v1/finance/search?" + urllib.parse.urlencode(
                {"q": q, "quotesCount": 12, "newsCount": 0, "listsCount": 0, "enableFuzzyQuery": "false"})
            req = urllib.request.Request(url, headers=tarayici.UA)
            with urllib.request.urlopen(req, timeout=8) as r:
                kotlar = json.load(r).get("quotes", [])
        except Exception:
            kotlar = []
        for x in kotlar:
            ham = x.get("symbol") or ""
            if (x.get("quoteType") not in ("EQUITY", "ETF") or x.get("exchange") not in ABD_BORSALARI
                    or "." in ham or "=" in ham or "^" in ham):
                continue
            s = sembol_duzelt(ham)
            if s in gorulen:
                for h in sonuc:
                    if h["sembol"] == s and not h["sektor"]:
                        h["sektor"] = _sektor(x)
                continue
            if len(sonuc) >= adet:
                continue
            gorulen.add(s)
            sonuc.append({"sembol": s, "ad": x.get("longname") or x.get("shortname") or s,
                          "sektor": _sektor(x) or ("ETF" if x.get("quoteType") == "ETF" else ""),
                          "borsa": x.get("exchDisp") or x.get("exchange") or "", "tur": x["quoteType"],
                          "kaynak": "yahoo"})
    _ara_onbellek[anahtar] = (time.time(), sonuc)
    return sonuc
