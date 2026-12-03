"""
Yahoo Finance sağlayıcısı (fiyat + arama)
-----------------------------------------
query1/query2.finance.yahoo.com adresleri Yahoo'nun web sitesinin kullandığı, herkese
açık olarak belgelenmemiş servislerdir. Kişisel kullanım içindir; Yahoo'nun kullanım
koşulları verinin ticari kullanımına ve yeniden dağıtımına izin vermez.
"""
import json
import urllib.parse
import urllib.request

AD = "yahoo"
KAYNAK = "Yahoo Finance"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) stock-screener/1.0"}
ARALIK = {"15m": "15m", "1h": "60m", "1d": "1d", "1wk": "1wk", "1mo": "1mo"}
ABD_BORSALARI = {"NYQ", "NMS", "NGM", "NCM", "NAS", "ASE", "PCX", "BTS", "NYS", "PNK"}
# Yahoo sektör adları → S&P 500 listesindeki GICS adları (aynı sektör iki ayrı kategori olmasın)
YAHOO_GICS = {"Technology": "Information Technology", "Consumer Defensive": "Consumer Staples",
              "Consumer Cyclical": "Consumer Discretionary", "Financial Services": "Financials",
              "Healthcare": "Health Care", "Basic Materials": "Materials"}


def _yahoo_sembol(s):
    return s.replace(".", "-")          # BRK.B → BRK-B


def _proje_sembol(s):
    """BRK-B → BRK.B (tek harfli hisse sınıfı)."""
    s = str(s).strip().upper()
    if "-" in s and len(s.split("-")[-1]) == 1:
        s = s.replace("-", ".")
    return s


def _getir(url, sure=20):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=sure) as r:
        return json.load(r)


def _grafik(sembol, aralik, menzil, sure=20):
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{_yahoo_sembol(sembol)}?range={menzil}&interval={aralik}")
    return _getir(url, sure)["chart"]["result"][0]


def mumlar(sembol, aralik, menzil):
    res = _grafik(sembol, ARALIK[aralik], menzil)
    ofset = res["meta"].get("gmtoffset", 0)
    q = res["indicators"]["quote"][0]
    d = {k: [] for k in "tohlcv"}
    for t, o, h, l, c, v in zip(res.get("timestamp") or [], q["open"], q["high"], q["low"],
                                q["close"], q["volume"]):
        if None in (o, h, l, c):
            continue
        for k, x in zip("tohlcv", (t + ofset, o, h, l, c, v or 0)):
            d[k].append(x)
    return d


def son_fiyat(sembol):
    meta = _grafik(sembol, "1m", "1d", sure=15)["meta"]
    return float(meta["regularMarketPrice"])


def _sektor(x):
    s = x.get("sectorDisp") or x.get("sector") or ""
    return YAHOO_GICS.get(s, s)


def ara(q):
    url = "https://query2.finance.yahoo.com/v1/finance/search?" + urllib.parse.urlencode(
        {"q": q, "quotesCount": 12, "newsCount": 0, "listsCount": 0, "enableFuzzyQuery": "false"})
    out = []
    for x in _getir(url, 8).get("quotes", []):
        ham = x.get("symbol") or ""
        if (x.get("quoteType") not in ("EQUITY", "ETF") or x.get("exchange") not in ABD_BORSALARI
                or "." in ham or "=" in ham or "^" in ham):
            continue
        out.append({"sembol": _proje_sembol(ham), "ad": x.get("longname") or x.get("shortname") or ham,
                    "sektor": _sektor(x) or ("ETF" if x["quoteType"] == "ETF" else ""),
                    "borsa": x.get("exchDisp") or x.get("exchange") or "", "tur": x["quoteType"]})
    return out
