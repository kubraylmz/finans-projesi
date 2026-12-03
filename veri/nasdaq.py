"""
Nasdaq sağlayıcısı (temel veri)
-------------------------------
api.nasdaq.com, nasdaq.com sitesinin kullandığı, herkese açık olarak belgelenmemiş
servistir: özet, yıllık mali tablolar, çeyreklik EPS ve analist görüşü.
Kişisel kullanım içindir; ticari kullanım için Nasdaq'tan lisans gerekir.
Nasdaq mali tabloları bin dolar cinsinden verir; burada tam dolara çevrilir.
"""
import json
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor

AD = "nasdaq"
KAYNAK = "nasdaq.com"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) stock-screener/1.0", "Accept": "application/json"}

# Nasdaq tablo satırı → ortak biçimdeki alan
GELIR = {"Total Revenue": "satis", "Net Income": "net_kar", "Gross Profit": "brut_kar",
         "Operating Income": "faaliyet_kari"}
BILANCO = {"Total Equity": "ozkaynak", "Short-Term Debt / Current Portion of Long-Term Debt": "kv_borc",
           "Long-Term Debt": "uv_borc", "Total Current Assets": "donen_varlik",
           "Total Current Liabilities": "kv_yukumluluk", "Net Receivables": "alacak", "Inventory": "stok"}
NAKIT = {"Net Cash Flow-Operating": "faaliyet_nakdi", "Capital Expenditures": "yatirim_harcamasi"}


def _getir(yol):
    req = urllib.request.Request("https://api.nasdaq.com/api/" + yol, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r).get("data") or {}


def _guvenli(yol):
    try:
        return _getir(yol)
    except Exception:
        return {}


def _sayi(x):
    """'$478,834,000' → 478834000.0 ; '48.7%' → 48.7 ; '--' / 'N/A' → None"""
    if x is None:
        return None
    s = str(x).strip().replace("$", "").replace(",", "").replace("%", "")
    if s in ("", "--", "N/A", "NA"):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def _tablo(fin, ad):
    """Mali tablo → ({satır adı: [son yıl, önceki yıl, ...] (bin $)}, [dönemler])"""
    t = (fin or {}).get(ad) or {}
    out = {}
    for r in t.get("rows") or []:
        out[r.get("value1")] = [_sayi(r.get(f"value{i}")) for i in range(2, 6)]
    tarih = [(t.get("headers") or {}).get(f"value{i}") for i in range(2, 6)]
    return out, tarih


def temel(sembol):
    s = sembol.replace("-", ".")
    yollar = {"ozet": f"quote/{s}/summary?assetclass=stocks",
              "fin": f"company/{s}/financials?frequency=1",
              "eps": f"quote/{s}/eps", "analist": f"analyst/{s}/ratings"}
    with ThreadPoolExecutor(4) as ex:
        g = dict(zip(yollar, ex.map(_guvenli, yollar.values())))

    oz = (g.get("ozet") or {}).get("summaryData") or {}
    deger = lambda k: (oz.get(k) or {}).get("value")     # noqa: E731
    gelir_t, tarih = _tablo(g.get("fin"), "incomeStatementTable")
    bilanco, _ = _tablo(g.get("fin"), "balanceSheetTable")
    nakit, _ = _tablo(g.get("fin"), "cashFlowTable")
    if not oz and not gelir_t:
        return {}

    yillik = {"donemler": tarih}
    for tablo, harita in ((gelir_t, GELIR), (bilanco, BILANCO), (nakit, NAKIT)):
        for satir, alan in harita.items():
            yillik[alan] = [None if v is None else v * 1000 for v in tablo.get(satir) or []]

    an = g.get("analist") or {}
    ozet_metin = an.get("ratingsSummary") if isinstance(an.get("ratingsSummary"), str) else ""
    sayi = re.match(r"^Based on (\d+) analysts? ", ozet_metin or "")
    eps = [{"donem": e.get("period"), "beklenti": e.get("consensus"), "gerceklesen": e.get("earnings"),
            "tur": "gecmis" if e.get("type") == "PreviousQuarter" else "gelecek"}
           for e in (g.get("eps") or {}).get("earningsPerShare") or []
           if e.get("type") in ("PreviousQuarter", "UpcomingQuarter")]
    return {
        "ozet": {"borsa": deger("Exchange"), "sektor": deger("Sector"), "sanayi": deger("Industry"),
                 "piyasa_degeri": _sayi(deger("MarketCap")), "onceki_kapanis": _sayi(deger("PreviousClose")),
                 "hedef_fiyat": _sayi(deger("OneYrTarget")), "temettu_verimi": _sayi(deger("Yield")),
                 "yillik_temettu": _sayi(deger("AnnualizedDividend")), "52h": deger("FiftTwoWeekHighLow")},
        "analist": {"gorus": an.get("meanRatingType"), "sayi": int(sayi.group(1)) if sayi else None,
                    "ozet": ozet_metin},
        "yillik": yillik,
        "eps": eps,
    }
