"""
ABD endeks listeleri — elle seçilmez, resmi/güncel kaynaklardan çekilir.

  S&P 500   : Wikipedia "List of S&P 500 companies" (S&P Dow Jones'un açıkladığı
              değişikliklerle güncel tutulur; borsa bilgisi NYSE/Nasdaq bağlantısından)
  Nasdaq-100: Nasdaq'ın kendi sitesi (api.nasdaq.com)

Listeler günde bir kez indirilir ve endeks_onbellek.json'a yazılır; internet
yoksa son kaydedilen liste kullanılır.
"""
import html
import json
import os
import re
import time
import urllib.request

UA = {"User-Agent": "Mozilla/5.0 (Macintosh) stock-screener/1.0"}
ONBELLEK = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                        "endeks_onbellek.json")
SP500_URL = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"
NDX_URL = "https://api.nasdaq.com/api/quote/list-type/nasdaq100"


def _indir(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8")


def _temiz(h):
    return html.unescape(re.sub(r"<[^>]+>", "", h)).strip()


def sp500_cek():
    s = _indir(SP500_URL)
    i = s.index('id="constituents"')
    tablo = s[i:s.index("</table>", i)]
    liste = []
    for satir in re.findall(r"<tr[^>]*>(.*?)</tr>", tablo, re.S)[1:]:
        hucre = re.findall(r"<td[^>]*>(.*?)</td>", satir, re.S)
        if len(hucre) < 3:
            continue
        sembol = _temiz(hucre[0])
        borsa = ("NYSE" if "nyse.com" in hucre[0]
                 else "NASDAQ" if "nasdaq.com" in hucre[0]
                 else "CBOE" if "cboe" in hucre[0].lower() else "")
        liste.append({"sembol": sembol, "borsa": borsa,
                      "ad": _temiz(hucre[1]), "sektor": _temiz(hucre[2])})
    if len(liste) < 400:
        raise ValueError(f"S&P 500 listesi eksik geldi ({len(liste)})")
    return liste


def ndx_cek():
    j = json.loads(_indir(NDX_URL))
    liste = []
    for r in j["data"]["data"]["rows"]:
        ad = re.sub(r"\s+(Class [A-C] )?(Common Stock|Ordinary Shares|American "
                    r"Depositary Shares).*$", "", r["companyName"])
        liste.append({"sembol": r["symbol"].replace("/", "."), "borsa": "NASDAQ",
                      "ad": ad, "sektor": r.get("sector") or ""})
    if len(liste) < 90:
        raise ValueError(f"Nasdaq-100 listesi eksik geldi ({len(liste)})")
    return liste


def _onbellek_oku():
    try:
        with open(ONBELLEK, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def endeks_getir(ad):
    """ad: 'sp500' | 'ndx'. Döner: (liste, kaynak_bilgisi)"""
    ob = _onbellek_oku()
    kayit = ob.get(ad)
    if kayit and time.time() - kayit["zaman"] < 24 * 3600:
        return kayit["liste"], kayit["tarih"]
    try:
        liste = sp500_cek() if ad == "sp500" else ndx_cek()
        tarih = time.strftime("%Y-%m-%d %H:%M")
        ob[ad] = {"zaman": time.time(), "tarih": tarih, "liste": liste}
        with open(ONBELLEK, "w", encoding="utf-8") as f:
            json.dump(ob, f, ensure_ascii=False)
        return liste, tarih
    except Exception:
        if kayit:
            return kayit["liste"], kayit["tarih"] + " (önbellek)"
        raise


def piyasa_listesi(piyasa):
    """piyasa: 'sp500' | 'ndx' | 'ikisi'. Sektörü S&P'den tamamlar."""
    if piyasa == "ikisi":
        sp, t1 = endeks_getir("sp500")
        nd, t2 = endeks_getir("ndx")
        birlesik = {h["sembol"]: h for h in nd}
        birlesik.update({h["sembol"]: h for h in sp})
        return list(birlesik.values()), t1
    liste, tarih = endeks_getir(piyasa)
    if piyasa == "ndx":
        try:
            sektor = {h["sembol"]: h["sektor"] for h in endeks_getir("sp500")[0]}
            for h in liste:
                h["sektor"] = h["sektor"] or sektor.get(h["sembol"], "")
        except Exception:
            pass
    return liste, tarih
