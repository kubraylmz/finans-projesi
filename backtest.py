"""
Backtest motoru
---------------
Tarayıcının AL kurallarını (tarayici.puanla — tarayıcıyla birebir aynı fonksiyon) veya
EMA 5/22 kesişimini geçmiş günlük verilerde test eder.

Yöntem (backtest-expert ve backtesting-frameworks skill'lerindeki ilkeler):
  * Geleceği görme (look-ahead) yok: sinyal t günü KAPANIŞIYLA hesaplanır,
    işleme t+1 günü AÇILIŞINDAN girilir.
  * Stop ve hedef aynı gün içinde ikisi birden görülürse önce STOP varsayılır (kötümser).
  * Gün stopun altında açılırsa açılıştan çıkılır (gap riski).
  * Her işlemde giriş ve çıkış için maliyet (komisyon + kayma, bps) düşülür.
  * Stres testleri: maliyet ×2, girişte 1 gün gecikme, parametre hassasiyeti (3×3),
    dönem bölme (ilk %60 / son %40) ve yıl yıl sonuçlar.
  * Hayatta kalan yanlılığı (survivorship): evren BUGÜNKÜ endeks üyeleridir; geçmişte
    endeksten çıkan/batan şirketler yoktur → sonuçlar olduğundan iyi görünebilir.

Karar mantığı backtest-expert skill'indeki evaluate_backtest.py'den uyarlanmıştır
(MIT, © 2026 TraderMonty): en az 30 işlem, pozitif beklenen getiri, %50'den küçük
maksimum düşüş, maliyet testi ve en az 5 yıl şartları sağlanmadan DEPLOY verilmez.
"""
import gzip
import json
import math
import os
import threading
import time
import urllib.request
import zlib
from array import array
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed

import endeksler
import tarayici

ISINMA = 200                      # SMA200 için gereken gün
ONBELLEK_DIZIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "veri_onbellek")
ONBELLEK_SN = 12 * 3600
_veri_onbellek = {}               # sembol → (zaman, veri)
_kilit = threading.Lock()
durum = {"calisiyor": False, "asama": "", "biten": 0, "toplam": 0, "sonuc": None, "hata": ""}


# ------------------------------------------------------------------ veri
def _diskten(sembol):
    yol = os.path.join(ONBELLEK_DIZIN, sembol.replace("/", "_") + ".json.gz")
    try:
        if time.time() - os.path.getmtime(yol) > ONBELLEK_SN:
            return None
        with gzip.open(yol, "rt", encoding="utf-8") as f:
            j = json.load(f)
        return {"t": j["t"], **{k: array("d", j[k]) for k in "ohlcv"}}
    except (OSError, ValueError, KeyError):
        return None


def _diske(sembol, d):
    try:
        os.makedirs(ONBELLEK_DIZIN, exist_ok=True)
        yol = os.path.join(ONBELLEK_DIZIN, sembol.replace("/", "_") + ".json.gz")
        with gzip.open(yol + ".tmp", "wt", encoding="utf-8") as f:
            json.dump({"t": d["t"], **{k: list(d[k]) for k in "ohlcv"}}, f, separators=(",", ":"))
        os.replace(yol + ".tmp", yol)
    except OSError:
        pass


def veri_cek(sembol):
    """Son 10 yılın günlük verisi. 12 saat bellekte ve diskte (veri_onbellek/) tutulur."""
    k = _veri_onbellek.get(sembol)
    if k and time.time() - k[0] < ONBELLEK_SN:
        return k[1]
    d = _diskten(sembol)
    if d:
        _veri_onbellek[sembol] = (time.time(), d)
        return d
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{sembol.replace('.', '-')}?range=10y&interval=1d")
    for deneme in range(3):
        try:
            req = urllib.request.Request(url, headers=tarayici.UA)
            with urllib.request.urlopen(req, timeout=25) as r:
                res = json.load(r)["chart"]["result"][0]
            ofset = res["meta"].get("gmtoffset", 0)
            q = res["indicators"]["quote"][0]
            d = {"t": [], "o": array("d"), "h": array("d"), "l": array("d"),
                 "c": array("d"), "v": array("d")}
            for t, o, h, l, c, v in zip(res["timestamp"], q["open"], q["high"],
                                        q["low"], q["close"], q["volume"]):
                if None in (o, h, l, c) or o <= 0 or c <= 0:
                    continue
                d["t"].append(time.strftime("%Y-%m-%d", time.gmtime(t + ofset)))
                for k2, x in zip("ohlcv", (o, h, l, c, v or 0)):
                    d[k2].append(x)
            if len(d["c"]) < ISINMA + 30:
                return None
            _veri_onbellek[sembol] = (time.time(), d)
            _diske(sembol, d)
            return d
        except Exception:
            time.sleep(1 + deneme)
    return None


# ------------------------------------------------------------ gösterge serileri
def _ema(x, n):
    k = 2 / (n + 1)
    o = array("d", [x[0]])
    for v in x[1:]:
        o.append(v * k + o[-1] * (1 - k))
    return o


def _sma(x, n):
    o = [None] * len(x)
    t = 0.0
    for i, v in enumerate(x):
        t += v
        if i >= n:
            t -= x[i - n]
        if i >= n - 1:
            o[i] = t / n
    return o


def _rsi(c, n):
    """Wilder RSI (n günlük)."""
    o = [None] * len(c)
    if len(c) <= n:
        return o
    g = k = 0.0
    for i in range(1, n + 1):
        f = c[i] - c[i - 1]; g += max(f, 0); k += max(-f, 0)
    g /= n; k /= n
    o[n] = 100.0 if k == 0 else 100 - 100 / (1 + g / k)
    for i in range(n + 1, len(c)):
        f = c[i] - c[i - 1]
        g = (g * (n - 1) + max(f, 0)) / n; k = (k * (n - 1) + max(-f, 0)) / n
        o[i] = 100.0 if k == 0 else 100 - 100 / (1 + g / k)
    return o


def _kayan_maks(x, n):
    """Son n günün en yüksek değeri (bugün dahil)."""
    o, q = [None] * len(x), deque()
    for i, v in enumerate(x):
        while q and x[q[-1]] <= v:
            q.pop()
        q.append(i)
        if q[0] <= i - n:
            q.popleft()
        if i >= n - 1:
            o[i] = x[q[0]]
    return o


def seriler(d):
    """Tarayıcıdaki göstergelerin gün gün serileri + her günün puanı.
    Tanımlar tarayici.py ile aynıdır (RSI Wilder, MACD 12/26/9, BB 20/2, ATR 14 basit ort.)."""
    c, h, l, v = d["c"], d["h"], d["l"], d["v"]
    n = len(c)
    s20, s50, s200 = _sma(c, 20), _sma(c, 50), _sma(c, 200)

    # RSI (Wilder)
    rsi = [None] * n
    g = k = 0.0
    for i in range(1, 15):
        f = c[i] - c[i - 1]; g += max(f, 0); k += max(-f, 0)
    g /= 14; k /= 14
    rsi[14] = 100.0 if k == 0 else 100 - 100 / (1 + g / k)
    for i in range(15, n):
        f = c[i] - c[i - 1]
        g = (g * 13 + max(f, 0)) / 14; k = (k * 13 + max(-f, 0)) / 14
        rsi[i] = 100.0 if k == 0 else 100 - 100 / (1 + g / k)

    # MACD farkı (hat − sinyal)
    e12, e26 = _ema(c, 12), _ema(c, 26)
    hat = array("d", (a - b for a, b in zip(e12, e26)))
    sin = _ema(hat, 9)
    fark = array("d", (a - b for a, b in zip(hat, sin)))

    # Bollinger (popülasyon std), ATR, hacim oranı
    bb_alt, bb_ust = [None] * n, [None] * n
    t = t2 = 0.0
    for i in range(n):
        t += c[i]; t2 += c[i] * c[i]
        if i >= 20:
            t -= c[i - 20]; t2 -= c[i - 20] * c[i - 20]
        if i >= 19:
            m = t / 20
            sd = math.sqrt(max(t2 / 20 - m * m, 0.0))
            bb_alt[i], bb_ust[i] = m - 2 * sd, m + 2 * sd
    tr = [0.0] + [max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1])) for i in range(1, n)]
    atr = [None] * n
    t = 0.0
    for i in range(1, n):
        t += tr[i]
        if i > 14:
            t -= tr[i - 14]
        if i >= 14:
            atr[i] = t / 14
    hv = [None] * n
    t = 0.0
    for i in range(n):
        if i >= 20:
            hv[i] = v[i] / ((t / 20) or 1)
            t -= v[i - 20]
        t += v[i]

    puan = [None] * n
    for i in range(ISINMA, n):
        puan[i], _ = tarayici.puanla(c[i], s20[i], s50[i], s200[i], rsi[i], fark[i], fark[i - 1],
                                     bb_alt[i], bb_ust[i], hv[i], (c[i] / c[i - 1] - 1) * 100)
    # EMA 5/22 kesişimi: +1 yukarı, −1 aşağı (grafikteki tanımla aynı)
    e5, e22 = _ema(c, 5), _ema(c, 22)
    kesisim = [0] * n
    for i in range(22, n):
        once, simdi = e5[i - 1] - e22[i - 1], e5[i] - e22[i]
        kesisim[i] = 1 if once <= 0 < simdi else -1 if once >= 0 > simdi else 0
    # ek stratejiler için
    guc = [None if i < 126 else c[i] / c[i - 126] - 1 for i in range(n)]   # 6 aylık getiri
    return {"puan": puan, "atr": atr, "kesisim": kesisim, "e5": e5, "e22": e22,
            "s5": _sma(c, 5), "s50": s50, "s200": s200, "r2": _rsi(c, 2),
            "hh": _kayan_maks(c, 252), "guc": guc}


# Strateji adları: giriş kuralı / çıkış sinyali
STRATEJI = {
    "puan": "Tarayıcı AL sinyali → SAT sinyali",
    "ema": "EMA 5/22 yukarı kesişim → aşağı kesişim",
    "ema_trend": "EMA 5/22 yukarı kesişim, fiyat SMA200 üstünde → aşağı kesişim",
    "kirilim": "52 haftanın en yüksek kapanışı, SMA50 > SMA200 → SMA50 altında kapanış",
    "rsi2": "RSI(2) < 10, fiyat SMA200 üstünde → SMA5 üstünde kapanış",
}
CIKIS_AD = {"puan": "SAT sinyali", "ema": "aşağı kesişim", "ema_trend": "aşağı kesişim",
            "kirilim": "SMA50 altı", "rsi2": "SMA5 üstü"}


def _giris_mi(st, c, s, i, esik):
    if st == "puan":
        return s["puan"][i] is not None and s["puan"][i] >= esik
    if st == "ema":
        return s["kesisim"][i] == 1
    s200 = s["s200"][i]
    if s200 is None or c[i] <= s200:
        return False
    if st == "ema_trend":
        return s["kesisim"][i] == 1
    if st == "kirilim":
        return s["hh"][i] is not None and s["s50"][i] is not None and c[i] >= s["hh"][i] and s["s50"][i] > s200
    if st == "rsi2":
        return s["r2"][i] is not None and s["r2"][i] < 10
    return False


def _cikis_mi(st, c, s, j):
    if st == "puan":
        return s["puan"][j] is not None and s["puan"][j] <= tarayici.SAT_ESIK
    if st in ("ema", "ema_trend"):
        return s["kesisim"][j] == -1
    if st == "kirilim":
        return s["s50"][j] is not None and c[j] < s["s50"][j]
    if st == "rsi2":
        return s["s5"][j] is not None and c[j] > s["s5"][j]
    return False


# ------------------------------------------------------------------ simülasyon
def islemler(sembol, d, s, p, bas_idx):
    """Bir hisse için sırayla işlemler (aynı anda tek pozisyon).
    p: strateji, esik, stop_atr, hedef_atr, maks_gun, sat_cikis, maliyet (oran), gecikme,
       rejim (SPY > SMA200 olan günlerin kümesi ya da None), iz (iz süren stop)."""
    o, h, l, c, t = d["o"], d["h"], d["l"], d["c"], d["t"]
    n, puan, atr = len(c), s["puan"], s["atr"]
    st, rejim, iz = p["strateji"], p.get("rejim"), p.get("iz") and p["stop_atr"] > 0
    gec, mal = p["gecikme"], p["maliyet"]
    sonuc = []
    i = max(bas_idx, ISINMA)
    while i < n - gec:
        if atr[i] is None or (rejim is not None and t[i] not in rejim) or not _giris_mi(st, c, s, i, p["esik"]):
            i += 1
            continue
        gi = i + gec                                     # giriş günü (açılış)
        giris = o[gi]
        stop = giris - p["stop_atr"] * atr[i] if p["stop_atr"] > 0 else -1.0
        hedef = giris + p["hedef_atr"] * atr[i] if p["hedef_atr"] > 0 else float("inf")
        cikis = neden = None
        j = gi
        tepe = c[gi]
        while j < n:
            if iz and j > gi:                            # iz süren stop: en yüksek kapanışın stop_atr ATR altı
                stop = max(stop, tepe - p["stop_atr"] * atr[i])
            if j > gi:                                   # gün içi açılış boşlukları
                if o[j] <= stop:
                    cikis, neden = o[j], "stop (boşluk)"; break
                if o[j] >= hedef:
                    cikis, neden = o[j], "hedef (boşluk)"; break
            if l[j] <= stop:
                cikis, neden = stop, "stop"; break
            if h[j] >= hedef:
                cikis, neden = hedef, "hedef"; break
            tepe = max(tepe, c[j])
            gun = j - gi + 1
            if p["sat_cikis"] and j + 1 < n and _cikis_mi(st, c, s, j):
                j += 1; cikis, neden = o[j], CIKIS_AD[st]; break
            if p["maks_gun"] and gun >= p["maks_gun"]:
                cikis, neden = c[j], "süre doldu"; break
            j += 1
        if cikis is None:
            j = n - 1; cikis, neden = c[j], "açık (son fiyat)"
        getiri = (cikis * (1 - mal)) / (giris * (1 + mal)) - 1
        sonuc.append({"sembol": sembol, "sinyal_t": t[i], "giris_t": t[gi], "cikis_t": t[j],
                      "giris": round(giris, 4), "cikis": round(cikis, 4), "neden": neden,
                      "getiri": getiri, "gun": j - gi + 1,
                      "puan": puan[i] if puan[i] is not None else 0,
                      "guc": s["guc"][i] if s["guc"][i] is not None else -9})
        i = j if j > i else i + 1
    return sonuc


def istatistik(tr):
    """İşlem listesinden kazanma oranı, ortalama kazanç/kayıp, beklenen getiri, kâr faktörü."""
    if not tr:
        return {"islem": 0, "kazanma": 0, "ort_kazanc": 0, "ort_kayip": 0, "beklenen": 0,
                "kar_faktoru": None, "ort_gun": 0}
    k = [x["getiri"] for x in tr if x["getiri"] > 0]
    z = [-x["getiri"] for x in tr if x["getiri"] <= 0]
    tk, tz = sum(k), sum(z)
    return {"islem": len(tr), "kazanma": 100 * len(k) / len(tr),
            "ort_kazanc": 100 * tk / len(k) if k else 0.0,
            "ort_kayip": 100 * tz / len(z) if z else 0.0,
            "beklenen": 100 * sum(x["getiri"] for x in tr) / len(tr),
            "kar_faktoru": (tk / tz) if tz > 0 else None,
            "ort_gun": sum(x["gun"] for x in tr) / len(tr)}


def portfoy(tr, takvim, kapanislar, p, baslangic=100_000.0):
    """Gün gün portföy: en fazla maks_poz pozisyon, her yeni işleme özsermayenin poz_yuzde'si.
    Aynı gün önce çıkışlar, sonra girişler işlenir. Yer yetmezse adaylar p["siralama"]'ya göre seçilir:
    "puan" = en yüksek tarayıcı puanı önce, "guc" = son 6 ayda en çok yükselen önce, "rastgele" = sembol+tarihten türetilen sabit (tekrarlanabilir) karışık sıra."""
    giris_gunu, cikis_gunu = {}, {}
    for k, x in enumerate(tr):
        giris_gunu.setdefault(x["giris_t"], []).append(k)
        cikis_gunu.setdefault(x["cikis_t"], []).append(k)
    nakit, acik, alinan = baslangic, {}, []        # acik: işlem no → adet
    son_kapanis, egri = {}, []
    mal = p["maliyet"]
    for gun in takvim:
        for k in cikis_gunu.get(gun, []):
            if k in acik:
                nakit += acik.pop(k) * tr[k]["cikis"] * (1 - mal)
        ozs = nakit + sum(a * son_kapanis.get(tr[k]["sembol"], tr[k]["giris"]) for k, a in acik.items())
        if p.get("siralama") == "guc":
            adaylar = sorted(giris_gunu.get(gun, []), key=lambda k: (-tr[k]["guc"], tr[k]["sembol"]))
        elif p.get("siralama") == "rastgele":
            adaylar = sorted(giris_gunu.get(gun, []), key=lambda k: zlib.crc32((tr[k]["sembol"] + gun).encode()))
        else:
            adaylar = sorted(giris_gunu.get(gun, []), key=lambda k: (-tr[k]["puan"], tr[k]["sembol"]))
        for k in adaylar:
            if len(acik) >= p["maks_poz"] or tr[k]["cikis_t"] < gun:
                continue
            tutar = min(nakit, ozs * p["poz_yuzde"] / 100)
            if tutar < 1:
                break
            adet = tutar / (tr[k]["giris"] * (1 + mal))
            nakit -= tutar
            if tr[k]["cikis_t"] == gun:                 # aynı gün açılıp kapanan işlem
                nakit += adet * tr[k]["cikis"] * (1 - mal)
            else:
                acik[k] = adet
            alinan.append(k)
        for s, fiyat in kapanislar.get(gun, {}).items():
            son_kapanis[s] = fiyat
        egri.append(nakit + sum(a * son_kapanis.get(tr[k]["sembol"], tr[k]["giris"]) for k, a in acik.items()))
    return egri, alinan


def egri_ozet(egri, takvim):
    if not egri:
        return {}
    tepe, maks_dd = egri[0], 0.0
    for e in egri:
        tepe = max(tepe, e); maks_dd = max(maks_dd, 1 - e / tepe)
    yil = max(len(egri) / 252, 1e-9)
    yillik = {}
    for gun, e in zip(takvim, egri):
        yillik.setdefault(gun[:4], [e, e])[1] = e
    onceki, yr = egri[0], {}
    for y in sorted(yillik):
        bas, son = yillik[y]
        yr[y] = 100 * (son / onceki - 1); onceki = son
    return {"toplam": 100 * (egri[-1] / egri[0] - 1),
            "cagr": 100 * ((egri[-1] / egri[0]) ** (1 / yil) - 1),
            "maks_dd": 100 * maks_dd, "yillik": yr}


# -------------------------------------------- backtest-expert karar mantığı (uyarlama)
def degerlendir(ist, maks_dd, yil, parametre_sayisi, maliyet_test_edildi):
    n, wr = ist["islem"], ist["kazanma"]
    aw, al = ist["ort_kazanc"], ist["ort_kayip"]
    beklenen = (wr * aw - (100 - wr) * al) / 100
    kz = (wr * aw) / ((100 - wr) * al) if (100 - wr) * al > 0 else float("inf")

    d1 = 0 if n < 30 else (8 + int((n - 30) / 70 * 7) if n < 100 else (15 + int((n - 100) / 100 * 5) if n < 200 else 20))
    d2 = 0 if beklenen <= 0 else (5 + int(beklenen / 0.5 * 5) if beklenen < 0.5 else (10 + int((beklenen - 0.5) * 8) if beklenen < 1.5 else 20))
    if maks_dd >= 50:
        d3 = 0
    else:
        dd = 12 if maks_dd < 20 else int(12 * (50 - maks_dd) / 30)
        pf = 0 if beklenen <= 0 else (8 if kz >= 3 else int((kz - 1) / 2 * 8))
        d3 = min(20, dd + pf)
    ys = 0 if yil < 5 else (15 if yil >= 10 else 5 + int((yil - 5) / 5 * 10))
    ps = 5 if parametre_sayisi <= 4 else 3 if parametre_sayisi <= 6 else 1 if parametre_sayisi == 7 else 0
    d4 = min(20, ys + ps)
    d5 = 20 if maliyet_test_edildi else 0
    toplam = d1 + d2 + d3 + d4 + d5

    engel = []
    if n < 30: engel.append("small_sample")
    if beklenen < 0: engel.append("negative_expectancy")
    elif beklenen == 0: engel.append("zero_expectancy")
    if maks_dd >= 50: engel.append("excessive_drawdown")
    if not maliyet_test_edildi: engel.append("no_slippage_test")
    if yil < 5: engel.append("short_test_period")
    if wr > 90 and maks_dd < 5: engel.append("too_good")
    if "small_sample" in engel:
        karar = "NOT_EVALUABLE"
    elif {"negative_expectancy", "zero_expectancy", "excessive_drawdown"} & set(engel):
        karar = "REJECT"
    elif {"no_slippage_test", "short_test_period", "too_good"} & set(engel):
        karar = "VALIDATION_REQUIRED"
    else:
        karar = "DEPLOY" if toplam >= 70 else "REFINE" if toplam >= 40 else "ABANDON"
    return {"karar": karar, "puan": toplam, "engeller": engel, "beklenen": beklenen,
            "boyutlar": [["Örneklem (işlem sayısı)", d1], ["Beklenen getiri", d2],
                         ["Risk (düşüş + kâr faktörü)", d3], ["Sağlamlık (yıl + parametre)", d4],
                         ["Maliyet gerçekçiliği", d5]]}


# ------------------------------------------------------------------ ana akış
def _asama(ad, biten=0, toplam=0):
    with _kilit:
        durum.update(asama=ad, biten=biten, toplam=toplam)


def calistir(prm):
    """prm: evren ('sp500'|'ndx'|'ikisi'|'liste'), semboller (liste için), yil, strateji,
    esik, stop_atr, hedef_atr, maks_gun, sat_cikis, maliyet_bps, poz_yuzde, maks_poz."""
    with _kilit:
        durum.update(calisiyor=True, sonuc=None, hata="", asama="Hisse listesi", biten=0, toplam=0)
    try:
        if prm["evren"] in ("liste", "sepet"):     # sepet: semboller arayuz.py'de doldurulur
            semboller = prm["semboller"]
        else:
            semboller = [h["sembol"] for h in endeksler.piyasa_listesi(prm["evren"])[0]]
        semboller = [s for s in dict.fromkeys(semboller) if s]

        # 1) veri
        veri, eksik = {}, []
        _asama("Veri indiriliyor", 0, len(semboller) + 1)
        with ThreadPoolExecutor(max_workers=12) as ex:
            isler = {ex.submit(veri_cek, s): s for s in semboller + ["SPY"]}
            for k, f in enumerate(as_completed(isler), 1):
                s = isler[f]
                try:
                    d = f.result()
                except Exception:
                    d = None
                if d:
                    veri[s] = d
                elif s != "SPY":
                    eksik.append(s)
                _asama("Veri indiriliyor", k, len(isler))
        spy = veri.pop("SPY", None)
        if not spy:
            raise RuntimeError("SPY verisi alınamadı (internet bağlantısını kontrol edin)")
        if not veri:
            raise RuntimeError("Hiçbir hisse için veri alınamadı")

        takvim_tum = list(spy["t"])
        bas_gun = takvim_tum[max(0, len(takvim_tum) - int(prm["yil"] * 252))]
        takvim = [g for g in takvim_tum if g >= bas_gun]

        # 2) göstergeler + günlük puanlar
        sr = {}
        for k, (s, d) in enumerate(veri.items(), 1):
            sr[s] = seriler(d)
            if k % 10 == 0 or k == len(veri):
                _asama("Göstergeler hesaplanıyor", k, len(veri))

        kapanislar = {}
        for s, d in veri.items():
            for g, c in zip(d["t"], d["c"]):
                if g >= bas_gun:
                    kapanislar.setdefault(g, {})[s] = c
        bas_idx = {s: next((i for i, g in enumerate(d["t"]) if g >= bas_gun), len(d["t"])) for s, d in veri.items()}

        temel = {"strateji": prm["strateji"], "esik": prm["esik"], "stop_atr": prm["stop_atr"],
                 "hedef_atr": prm["hedef_atr"], "maks_gun": prm["maks_gun"], "sat_cikis": prm["sat_cikis"],
                 "maliyet": prm["maliyet_bps"] / 10000, "gecikme": 1,
                 "poz_yuzde": prm["poz_yuzde"], "maks_poz": prm["maks_poz"],
                 "siralama": prm.get("siralama", "puan"), "iz": prm.get("iz", False),
                 "rejim": None}
        if prm.get("rejim"):
            # piyasa filtresi: SPY kapanışı 200 günlük ortalamasının üstündeyse yeni işlem açılır
            spy200 = _sma(spy["c"], 200)
            temel["rejim"] = {g: 1 for g, c, m in zip(spy["t"], spy["c"], spy200) if m is not None and c > m}

        def hepsi(p):
            l = []
            for s, d in veri.items():
                l.extend(islemler(s, d, sr[s], p, bas_idx[s]))
            l.sort(key=lambda x: (x["giris_t"], -x["puan"], x["sembol"]))   # eşitlikte sembol: her çalıştırmada aynı sonuç
            return l

        # 3) ana test
        _asama("İşlemler simüle ediliyor", 0, 1)
        tr = hepsi(temel)
        ist = istatistik(tr)
        egri, alinan = portfoy(tr, takvim, kapanislar, temel)
        poz = egri_ozet(egri, takvim)
        spy_egri = [c for g, c in zip(spy["t"], spy["c"]) if g >= bas_gun]
        spy_oz = egri_ozet(spy_egri, takvim)
        alinan_tr = [tr[k] for k in alinan]
        maruz = 0
        if egri:
            # piyasada kalma: en az bir pozisyonun açık olduğu gün oranı
            acik_gun = set()
            for x in alinan_tr:
                acik_gun.update(g for g in takvim if x["giris_t"] <= g <= x["cikis_t"])
            maruz = 100 * len(acik_gun) / len(takvim)

        # 4) stres testleri
        _asama("Stres testleri", 0, 11)
        stres = [{"ad": "Temel test", "kod": "temel", **ist}]
        p2 = dict(temel, maliyet=temel["maliyet"] * 2)
        stres.append({"ad": f"Maliyet ×2 ({prm['maliyet_bps'] * 2:g} bps)", "kod": "maliyet2",
                      "bps": prm["maliyet_bps"] * 2, **istatistik(hepsi(p2))})
        _asama("Stres testleri", 1, 11)
        p3 = dict(temel, gecikme=2)
        stres.append({"ad": "Girişte 1 gün gecikme", "kod": "gecikme", **istatistik(hepsi(p3))})
        _asama("Stres testleri", 2, 11)
        bolme = takvim[int(len(takvim) * 0.6)] if takvim else bas_gun
        stres.append({"ad": f"Önceki dönem (… – {bolme})", "kod": "once", "tarih": bolme,
                      **istatistik([x for x in tr if x["giris_t"] < bolme])})
        stres.append({"ad": f"Sonraki dönem ({bolme} – …)", "kod": "sonra", "tarih": bolme,
                      **istatistik([x for x in tr if x["giris_t"] >= bolme])})

        hassas = []
        def eksen(v, vars_):
            # ayarın ⅔, 1 ve 4⁄3 katı; ayar 0 (yok) ise: yok, vars_, 2×vars_
            return [round(v * m, 2) for m in (2 / 3, 1.0, 4 / 3)] if v > 0 else [0.0, vars_, vars_ * 2]
        for a, sv in enumerate(eksen(prm["stop_atr"], 1.5)):
            satir = []
            for b, hv in enumerate(eksen(prm["hedef_atr"], 3.0)):
                if sv == round(prm["stop_atr"], 2) and hv == round(prm["hedef_atr"], 2):
                    x = ist
                else:
                    x = istatistik(hepsi(dict(temel, stop_atr=sv, hedef_atr=hv)))
                satir.append({"stop_atr": sv, "hedef_atr": hv, "sizin": x is ist,
                              "beklenen": x["beklenen"], "kazanma": x["kazanma"], "islem": x["islem"]})
                _asama("Stres testleri", 3 + a * 3 + b, 11)
            hassas.append(satir)

        # yıl yıl (giriş yılına göre) + portföy ve SPY yıllık getirisi
        yillar = {}
        for x in tr:
            yillar.setdefault(x["giris_t"][:4], []).append(x)
        yillik = [{"yil": y, **istatistik(yillar.get(y, [])),
                   "portfoy": poz.get("yillik", {}).get(y), "spy": spy_oz.get("yillik", {}).get(y)}
                  for y in sorted(set(yillar) | set(poz.get("yillik", {})))]

        yil_say = len(takvim) / 252
        parametre_sayisi = {"puan": 4, "ema": 5, "ema_trend": 5, "kirilim": 4, "rsi2": 3}[prm["strateji"]] + bool(prm.get("rejim"))
        maliyet_dayanir = stres[1]["beklenen"] > 0
        karar = degerlendir(ist, poz.get("maks_dd", 0), yil_say, parametre_sayisi, True)
        # backtest-expert ölçütleri endeksle karşılaştırmaz: SPY al-tut'un gerisindeki strateji "kullanılabilir" sayılmaz
        if poz.get("cagr") is not None and spy_oz.get("cagr") is not None and poz["cagr"] < spy_oz["cagr"]:
            karar["engeller"].append("below_benchmark")
            if karar["karar"] == "DEPLOY":
                karar["karar"] = "REFINE"
        aw, al = ist["ort_kazanc"], ist["ort_kayip"]
        kelly = None
        if ist["islem"] >= 30 and al > 0 and aw > 0:
            w, r = ist["kazanma"] / 100, aw / al
            kelly = max(0.0, w - (1 - w) / r) * 100

        # grafik için eğriyi seyrelt (en fazla ~600 nokta)
        adim = max(1, len(takvim) // 600)
        idx = list(range(0, len(takvim), adim))
        if idx and idx[-1] != len(takvim) - 1:
            idx.append(len(takvim) - 1)
        sonuc = {
            "parametreler": prm, "bas": takvim[0] if takvim else "", "son": takvim[-1] if takvim else "",
            "hisse": len(veri), "eksik": eksik, "yil": round(yil_say, 1),
            "istatistik": ist, "karar": karar, "maliyet_dayanir": maliyet_dayanir, "kelly": kelly,
            "portfoy": {**poz, "islem": len(alinan_tr), "maruz": maruz,
                        "beklenen": istatistik(alinan_tr)["beklenen"], "son_deger": egri[-1] if egri else None},
            "spy": spy_oz,
            "egri": {"t": [takvim[i] for i in idx], "strateji": [round(egri[i], 2) for i in idx],
                     "spy": [round(100_000 * spy_egri[i] / spy_egri[0], 2) for i in idx]},
            "stres": stres, "hassasiyet": hassas, "yillik": yillik,
            "cikis_nedenleri": {n2: sum(1 for x in tr if x["neden"] == n2) for n2 in sorted({x["neden"] for x in tr})},
            "islemler": [{**x, "getiri": round(100 * x["getiri"], 2)} for x in alinan_tr[-1500:]],
        }
        with _kilit:
            durum.update(sonuc=sonuc, asama="Bitti")
    except Exception as e:
        with _kilit:
            durum.update(hata=str(e), asama="Hata")
    finally:
        with _kilit:
            durum["calisiyor"] = False


def baslat(prm):
    with _kilit:
        if durum["calisiyor"]:
            return False
        durum["calisiyor"] = True
    threading.Thread(target=calistir, args=(prm,), daemon=True, name="backtest").start()
    return True
