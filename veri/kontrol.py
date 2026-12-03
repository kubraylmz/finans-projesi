"""
Seçili sağlayıcıları dener ve döndürdükleri verinin ortak biçime uyup uymadığını kontrol eder.

    python3 -m veri.kontrol            # AAPL ile
    python3 -m veri.kontrol MSFT "coca cola"
"""
import math
import sys
import time

import veri


def _mum_kontrol(d, ad):
    sorun = []
    if set(d) < set("tohlcv"):
        return [f"{ad}: eksik alan {sorted(set('tohlcv') - set(d))}"]
    n = len(d["t"])
    if not n:
        return [f"{ad}: boş"]
    if any(len(d[k]) != n for k in "ohlcv"):
        sorun.append(f"{ad}: alan uzunlukları farklı")
    if any(b <= a for a, b in zip(d["t"], d["t"][1:])):
        sorun.append(f"{ad}: zamanlar eski → yeni artan değil")
    for i in range(n):
        o, h, l, c = d["o"][i], d["h"][i], d["l"][i], d["c"][i]
        if any(x is None or not isinstance(x, (int, float)) or math.isnan(x) for x in (o, h, l, c, d["v"][i])):
            sorun.append(f"{ad}: {i}. mumda sayı olmayan değer")
            break
        if h < max(o, c) - 1e-6 or l > min(o, c) + 1e-6:
            sorun.append(f"{ad}: {i}. mumda yüksek/düşük tutarsız")
            break
    return sorun


def main():
    sembol = sys.argv[1] if len(sys.argv) > 1 else "AAPL"
    sorgu = sys.argv[2] if len(sys.argv) > 2 else "apple"
    print("Ayarlar:", veri.ayarlar())
    sorunlar = 0

    def dene(baslik, f):
        nonlocal sorunlar
        t0 = time.time()
        try:
            sonuc, notlar = f()
        except NotImplementedError as e:
            print(f"  –  {baslik}: desteklenmiyor ({e})")
            return
        except Exception as e:
            sorunlar += 1
            print(f"  ✗  {baslik}: {type(e).__name__}: {e}")
            return
        sorunlar += len(notlar)
        print(f"  {'✗' if notlar else '✓'}  {baslik} ({time.time() - t0:.1f} sn): {sonuc}")
        for n in notlar:
            print("       ↳", n)

    for aralik, menzil in (("1d", "1y"), ("1wk", "5y"), ("1h", "60d")):
        def f(a=aralik, m=menzil):
            d = veri.mumlar(sembol, a, m)
            son = time.strftime("%Y-%m-%d %H:%M", time.gmtime(d["t"][-1])) if d.get("t") else "—"
            return f"{len(d.get('t', []))} mum, son {son} kapanış {d['c'][-1] if d.get('c') else '—'}", _mum_kontrol(d, a)
        dene(f"mumlar {aralik}/{menzil}", f)
    dene("son_fiyat", lambda: (veri.son_fiyat(sembol), []))

    def ara():
        r = veri.ara(sorgu)
        eksik = [x for x in r if not {"sembol", "ad", "sektor", "borsa", "tur"} <= set(x)]
        return ", ".join(x.get("sembol", "?") for x in r[:6]) or "sonuç yok", (["eksik alanlı sonuç var"] if eksik else [])
    dene(f"ara {sorgu!r}", ara)

    def temel():
        d = veri.temel(sembol)
        y = d.get("yillik") or {}
        notlar = [f"ortak biçimde '{k}' yok" for k in ("ozet", "analist", "yillik", "eps") if k not in d]
        satis = (y.get("satis") or [None])[0]
        if satis is not None and satis < 1e7:
            notlar.append(f"satış {satis:,.0f} — tam dolar mı? (bin/milyon olabilir)")
        return f"dönem {(y.get('donemler') or ['—'])[0]}, satış {satis}, eps {len(d.get('eps') or [])} çeyrek", notlar
    dene("temel", temel)

    print("Sonuç:", "sorun yok" if not sorunlar else f"{sorunlar} sorun")
    sys.exit(1 if sorunlar else 0)


if __name__ == "__main__":
    main()
