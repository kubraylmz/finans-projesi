"""
Hisse karnesi (temel analiz)
----------------------------
Nasdaq'ın herkese açık servisinden (api.nasdaq.com) özet, yıllık mali tablolar,
çeyreklik hisse başı kâr (EPS) ve analist görüşü çekilir; temel oranlar hesaplanır.

Güçlü yön / dikkat kuralları us-stock-analysis skill'indeki "Red Flags" listesinden
ve oran yorumlarından uyarlanmıştır (MIT, © 2026 TraderMonty):
  düşen marjlar, negatif/düşen serbest nakit akışı, gelir artmadan artan borç,
  zayıf nakit dönüşümü (faaliyet nakdi < net kâr), alacak/stokların gelirden hızlı artması,
  cari oran > 1,5 sağlıklı.
Mali tablolarda tutarlar bin dolar cinsindendir.
"""
import json
import re
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = {"User-Agent": "Mozilla/5.0 (Macintosh) stock-screener/1.0",
      "Accept": "application/json"}
_onbellek, _kilit = {}, threading.Lock()


def _getir(yol):
    req = urllib.request.Request("https://api.nasdaq.com/api/" + yol, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r).get("data") or {}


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
    """Mali tablo → {satır adı: [son yıl, önceki yıl, ...]} (bin $)"""
    t = (fin or {}).get(ad) or {}
    out = {}
    for r in t.get("rows") or []:
        out[r.get("value1")] = [_sayi(r.get(f"value{i}")) for i in range(2, 6)]
    tarih = [(t.get("headers") or {}).get(f"value{i}") for i in range(2, 6)]
    return out, tarih


def _oran(a, b):
    return a / b if a is not None and b not in (None, 0) else None


def _degisim(l):
    return (l[0] / l[1] - 1) * 100 if l and len(l) > 1 and l[0] is not None and l[1] not in (None, 0) else None


def karne(sembol, fiyat=None):
    with _kilit:
        k = _onbellek.get(sembol)
    if k and time.time() - k[0] < 6 * 3600:
        sonuc = dict(k[1])
    else:
        s = sembol.replace("-", ".")
        yollar = {"ozet": f"quote/{s}/summary?assetclass=stocks",
                  "fin": f"company/{s}/financials?frequency=1",
                  "eps": f"quote/{s}/eps", "analist": f"analyst/{s}/ratings"}
        with ThreadPoolExecutor(4) as ex:
            gelen = dict(zip(yollar, ex.map(lambda y: _guvenli(_getir, y), yollar.values())))
        sonuc = _hesapla(gelen)
        if sonuc.get("bos"):
            raise RuntimeError("Bu hisse için temel veri bulunamadı")
        with _kilit:
            _onbellek[sembol] = (time.time(), sonuc)
        sonuc = dict(sonuc)
    _fiyata_bagli(sonuc, fiyat)
    return sonuc


def _guvenli(f, *a):
    try:
        return f(*a)
    except Exception:
        return {}


def _hesapla(g):
    oz = (g.get("ozet") or {}).get("summaryData") or {}
    deger = lambda k: (oz.get(k) or {}).get("value")
    gelir_t, tarih = _tablo(g.get("fin"), "incomeStatementTable")
    bilanco, _ = _tablo(g.get("fin"), "balanceSheetTable")
    nakit, _ = _tablo(g.get("fin"), "cashFlowTable")
    eps = (g.get("eps") or {}).get("earningsPerShare") or []
    if not oz and not gelir_t:
        return {"bos": True}

    satis = gelir_t.get("Total Revenue") or []
    net = gelir_t.get("Net Income") or []
    brut = gelir_t.get("Gross Profit") or []
    faal = gelir_t.get("Operating Income") or []
    ocf = nakit.get("Net Cash Flow-Operating") or []
    capex = nakit.get("Capital Expenditures") or []
    ozk = bilanco.get("Total Equity") or []
    kv_borc = bilanco.get("Short-Term Debt / Current Portion of Long-Term Debt") or []
    uv_borc = bilanco.get("Long-Term Debt") or []
    don_v = bilanco.get("Total Current Assets") or []
    kv_y = bilanco.get("Total Current Liabilities") or []
    alacak = bilanco.get("Net Receivables") or []
    stok = bilanco.get("Inventory") or []

    def yil(l, i=0):
        return l[i] if len(l) > i else None

    def marj(pay, i):
        return _oran(yil(pay, i), yil(satis, i)) * 100 if _oran(yil(pay, i), yil(satis, i)) is not None else None

    def fcf(i):
        o, c = yil(ocf, i), yil(capex, i)
        return o + c if o is not None and c is not None else None   # capex negatif gelir

    def borc(i):
        a, b = yil(kv_borc, i), yil(uv_borc, i)
        return None if a is None and b is None else (a or 0) + (b or 0)

    gecmis = [e for e in eps if e.get("type") == "PreviousQuarter"]
    gelecek = [e for e in eps if e.get("type") == "UpcomingQuarter"]
    ttm = sum(e.get("earnings") or 0 for e in gecmis[-4:]) if len(gecmis) >= 4 else None
    ileri = sum(e.get("consensus") or 0 for e in gelecek[:4]) if len(gelecek) >= 4 else None
    beat = sum(1 for e in gecmis[-4:] if e.get("earnings") is not None and e.get("consensus") is not None
               and e["earnings"] >= e["consensus"])

    m = {
        "borsa": deger("Exchange"), "sektor": deger("Sector"), "sanayi": deger("Industry"),
        "piyasa_degeri": _sayi(deger("MarketCap")), "onceki_kapanis": _sayi(deger("PreviousClose")),
        "hedef_fiyat": _sayi(deger("OneYrTarget")), "temettu_verimi": _sayi(deger("Yield")),
        "yillik_temettu": _sayi(deger("AnnualizedDividend")),
        "52h": deger("FiftTwoWeekHighLow"),
        "analist": (g.get("analist") or {}).get("meanRatingType"),
        "analist_ozet": (g.get("analist") or {}).get("ratingsSummary"),
        "donem": tarih[0], "onceki_donem": tarih[1],
        "satis": yil(satis), "satis_buyume": _degisim(satis), "net_kar": yil(net), "net_buyume": _degisim(net),
        "brut_marj": marj(brut, 0), "brut_marj_once": marj(brut, 1),
        "faaliyet_marj": marj(faal, 0), "faaliyet_marj_once": marj(faal, 1),
        "net_marj": marj(net, 0), "net_marj_once": marj(net, 1),
        "fcf": fcf(0), "fcf_once": fcf(1),
        "fcf_marj": _oran(fcf(0), yil(satis)) * 100 if _oran(fcf(0), yil(satis)) is not None else None,
        "nakit_donusum": _oran(yil(ocf), yil(net)),
        "cari_oran": _oran(yil(don_v), yil(kv_y)),
        "borc_ozk": _oran(borc(0), yil(ozk)) if (yil(ozk) or 0) > 0 else None,
        "ozk_negatif": yil(ozk) is not None and yil(ozk) <= 0,
        "borc_degisim": _degisim([borc(0), borc(1)]),
        "roe": _oran(yil(net), yil(ozk)) * 100 if (yil(ozk) or 0) > 0 and yil(net) is not None else None,
        "alacak_stok_degisim": _degisim([(yil(alacak) or 0) + (yil(stok) or 0), (yil(alacak, 1) or 0) + (yil(stok, 1) or 0)]),
        "eps_ttm": ttm, "eps_ileri": ileri, "eps_beat": beat if len(gecmis) >= 4 else None,
        "eps_ceyrek": [{"donem": e.get("period"), "beklenti": e.get("consensus"), "gerceklesen": e.get("earnings")} for e in gecmis[-4:]],
    }
    m.update(_yorumla(m))
    return m


def _yorumla(m):
    """Güçlü yön / dikkat maddeleri: {"k": kod, ...ham sayısal parametreler}. Metin istemcide (paneller.js) iki dilde üretilir."""
    guclu, dikkat = [], []

    sb = m["satis_buyume"]
    if sb is not None:
        if sb >= 10:
            guclu.append({"k": "satis_artti", "v": sb})
        elif sb < 0:
            dikkat.append({"k": "satis_azaldi", "v": abs(sb)})
    for tur, k in (("brut", "brut_marj"), ("faaliyet", "faaliyet_marj"), ("net", "net_marj")):
        a, b = m[k], m[k + "_once"]
        if a is not None and b is not None and a < b - 1:
            dikkat.append({"k": "marj_dusuyor", "tur": tur, "once": b, "simdi": a})
    if m["net_marj"] is not None and m["net_marj"] >= 20:
        guclu.append({"k": "net_marj_yuksek", "v": m["net_marj"]})
    if m["net_kar"] is not None and m["net_kar"] < 0:
        dikkat.append({"k": "zarar"})
    if m["fcf"] is not None:
        if m["fcf"] < 0:
            dikkat.append({"k": "fcf_negatif"})
        elif m["fcf_once"] is not None and m["fcf"] < m["fcf_once"] * 0.8:
            dikkat.append({"k": "fcf_dustu"})
        elif m["fcf_marj"] is not None and m["fcf_marj"] >= 15:
            guclu.append({"k": "fcf_guclu", "v": m["fcf_marj"]})
    nd = m["nakit_donusum"]
    if nd is not None and (m["net_kar"] or 0) > 0:
        if nd < 0.8:
            dikkat.append({"k": "nakit_donusum_zayif", "v": nd})
        elif nd >= 1:
            guclu.append({"k": "nakit_donusum_iyi", "v": nd})
    co = m["cari_oran"]
    if co is not None:
        if co >= 1.5:
            guclu.append({"k": "likidite_iyi", "v": co})
        elif co < 1:
            dikkat.append({"k": "cari_oran_dusuk", "v": co})
    if m["ozk_negatif"]:
        dikkat.append({"k": "ozk_negatif"})
    elif m["borc_ozk"] is not None and m["borc_ozk"] > 2:
        dikkat.append({"k": "borc_yuksek", "v": m["borc_ozk"]})
    if m["borc_degisim"] is not None and m["borc_degisim"] > 10 and (sb is None or sb < 5):
        dikkat.append({"k": "borc_artti", "v": m["borc_degisim"]})
    asd = m["alacak_stok_degisim"]
    if asd is not None and sb is not None and asd > sb + 10:
        dikkat.append({"k": "alacak_stok", "v": asd, "satis": sb})
    if m["roe"] is not None and m["roe"] >= 20 and not m["ozk_negatif"]:
        guclu.append({"k": "roe_yuksek", "v": m["roe"]})
    if m["eps_beat"] is not None:
        if m["eps_beat"] >= 3:
            guclu.append({"k": "eps_beat", "n": m["eps_beat"]})
        elif m["eps_beat"] <= 1:
            dikkat.append({"k": "eps_beat_yok"} if m["eps_beat"] == 0 else {"k": "eps_beat_bir"})
    return {"guclu": guclu, "dikkat": dikkat}


def _fiyata_bagli(m, fiyat):
    """F/K, ileri F/K ve analist hedefine uzaklık (fiyat istemciden gelir; yoksa önceki kapanış)."""
    p = fiyat or m.get("onceki_kapanis")
    m["fiyat"] = p
    m["fk"] = p / m["eps_ttm"] if p and m.get("eps_ttm") and m["eps_ttm"] > 0 else None
    m["fk_ileri"] = p / m["eps_ileri"] if p and m.get("eps_ileri") and m["eps_ileri"] > 0 else None
    m["hedef_uzaklik"] = (m["hedef_fiyat"] / p - 1) * 100 if p and m.get("hedef_fiyat") else None
    ek = []
    if m.get("eps_ttm") is not None and m["eps_ttm"] <= 0:
        ek.append(("dikkat", {"k": "eps_negatif"}))
    elif m["fk"] is not None and m["fk"] > 40:
        ek.append(("dikkat", {"k": "fk_pahali", "v": m["fk"]}))
    elif m["fk"] is not None and m["fk"] < 15:
        ek.append(("guclu", {"k": "fk_dusuk", "v": m["fk"]}))
    if m["fk"] and m["fk_ileri"] and m["fk_ileri"] < m["fk"] * 0.9:
        ek.append(("guclu", {"k": "ileri_fk_dusuk", "fk": m["fk"], "ileri": m["fk_ileri"]}))
    m["guclu"] = list(m.get("guclu", [])) + [t for k, t in ek if k == "guclu"]
    m["dikkat"] = list(m.get("dikkat", [])) + [t for k, t in ek if k == "dikkat"]
