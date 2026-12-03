"""
Veri katmanı
============
Projenin geri kalanı fiyat, arama ve temel veriyi YALNIZCA bu modül üzerinden alır;
verinin nereden geldiği (Yahoo, Nasdaq, lisanslı bir sağlayıcı, kendi CSV dosyalarınız)
burada seçilir. Sağlayıcı değiştirmek için kod değiştirmek gerekmez.

Seçim (öncelik sırasıyla):
  1. Ortam değişkenleri:   VERI_FIYAT=dosya  VERI_ARAMA=yahoo  VERI_TEMEL=nasdaq
  2. veri_ayar.json (proje klasöründe, git'e girmez):
        {"fiyat": "yahoo", "arama": "yahoo", "temel": "nasdaq",
         "anahtarlar": {"ornek": "API-ANAHTARINIZ"}}
  3. Varsayılan: fiyat=yahoo, arama=yahoo, temel=nasdaq

Görevler ve sağlayıcının döndürmesi gereken ortak biçim
------------------------------------------------------
Sembol her yerde endeks listesindeki biçimdedir: "AAPL", "BRK.B". Sağlayıcı kendi
biçimine (ör. Yahoo'da "BRK-B") kendisi çevirir.

fiyat görevi
  mumlar(sembol, aralik, menzil) -> {"t": [...], "o": [...], "h": [...], "l": [...], "c": [...], "v": [...]}
      aralik: "15m" | "1h" | "1d" | "1wk" | "1mo"
      menzil: "1d", "60d", "730d", "1y", "5y", "10y", "20y", "30y" (gün "Nd" ya da yıl "Ny")
      t: unix saniye, borsanın YEREL saatini UTC'ymiş gibi gösterir (09:30 New York → 09:30 UTC);
         günlük/haftalık/aylık mumda dönemin ilk seansının açılışı
      o/h/l/c: float, eski → yeni sıralı; fiyatı eksik mumlar atılır; hacim yoksa 0
  son_fiyat(sembol) -> float      (normal seanstaki son işlem fiyatı)

arama görevi
  ara(q) -> [{"sembol", "ad", "sektor", "borsa", "tur"}]
      yalnızca ABD borsalarındaki hisse ("EQUITY") ve ETF'ler ("ETF");
      sektor GICS adlarıyla ("Information Technology", "Health Care", ...) ya da "" / "ETF"

temel görevi
  temel(sembol) -> {
      "ozet": {"borsa", "sektor", "sanayi", "piyasa_degeri", "onceki_kapanis", "hedef_fiyat",
               "temettu_verimi", "yillik_temettu", "52h"},
      "analist": {"gorus": "Strong Buy"|"Buy"|"Hold"|"Sell"|"Strong Sell"|None, "sayi": int|None, "ozet": str},
      "yillik": {"donemler": [...], "satis": [...], "net_kar": [...], "brut_kar": [...],
                 "faaliyet_kari": [...], "faaliyet_nakdi": [...], "yatirim_harcamasi": [...],
                 "ozkaynak": [...], "kv_borc": [...], "uv_borc": [...], "donen_varlik": [...],
                 "kv_yukumluluk": [...], "alacak": [...], "stok": [...]},
      "eps": [{"donem", "beklenti", "gerceklesen", "tur": "gecmis"|"gelecek"}]
  }
      yıllık kalemler TAM DOLAR, yeni → eski (en fazla 4 yıl), bilinmeyen değer None;
      yatirim_harcamasi negatif (nakit çıkışı); eps listesi eski → yeni.
      Veri yoksa {} döndürür.

Her sağlayıcı modülü ayrıca AD ve KAYNAK (arayüzde gösterilen kaynak adı) tanımlar.
Yeni sağlayıcı eklemek: veri/ornek.py dosyasını kopyalayın, fonksiyonları doldurun,
dosya adını ayarlara yazın.
"""
import calendar
import importlib
import json
import os
import re
import time

PROJE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AYAR_DOSYA = os.path.join(PROJE, "veri_ayar.json")
VARSAYILAN = {"fiyat": "yahoo", "arama": "yahoo", "temel": "nasdaq"}
GOREV_FONKSIYON = {"fiyat": ("mumlar", "son_fiyat"), "arama": ("ara",), "temel": ("temel",)}
ARALIKLAR = ("15m", "1h", "1d", "1wk", "1mo")


class SaglayiciHatasi(RuntimeError):
    pass


def _dosya_ayar():
    try:
        with open(AYAR_DOSYA, encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def ayarlar():
    d = _dosya_ayar()
    return {g: os.environ.get("VERI_" + g.upper()) or d.get(g) or v for g, v in VARSAYILAN.items()}


def anahtar(saglayici):
    """Sağlayıcının API anahtarı: VERI_ANAHTAR_<AD> ortam değişkeni ya da veri_ayar.json → anahtarlar."""
    return (os.environ.get("VERI_ANAHTAR_" + saglayici.upper())
            or (_dosya_ayar().get("anahtarlar") or {}).get(saglayici) or "")


def saglayici(gorev):
    ad = ayarlar()[gorev]
    if not re.fullmatch(r"[a-z][a-z0-9_]*", ad or ""):
        raise SaglayiciHatasi(f"geçersiz sağlayıcı adı: {ad!r}")
    try:
        m = importlib.import_module("veri." + ad)
    except ModuleNotFoundError as e:
        raise SaglayiciHatasi(f"veri/{ad}.py bulunamadı") from e
    for f in GOREV_FONKSIYON[gorev]:
        if not callable(getattr(m, f, None)):
            raise SaglayiciHatasi(f"'{ad}' sağlayıcısı '{gorev}' görevini desteklemiyor ({f} yok)")
    return m


def bilgi():
    """Hangi görev hangi sağlayıcıdan: {"fiyat": {"ad", "kaynak"}, ...}"""
    out = {}
    for g in VARSAYILAN:
        try:
            m = saglayici(g)
            out[g] = {"ad": m.AD, "kaynak": getattr(m, "KAYNAK", m.AD)}
        except SaglayiciHatasi as e:
            out[g] = {"ad": ayarlar()[g], "kaynak": "", "hata": str(e)}
    return out


# ------------------------------------------------------------------ görevler
def mumlar(sembol, aralik="1d", menzil="1y", deneme=1):
    """Mum verisi (biçim için modül açıklamasına bakın). Başarısızsa son hatayı yükseltir."""
    if aralik not in ARALIKLAR:
        raise ValueError(f"aralik: {aralik}")
    m = saglayici("fiyat")
    hata = None
    for i in range(max(1, deneme)):
        try:
            return m.mumlar(sembol, aralik, menzil)
        except Exception as e:      # ağ hatası, oran sınırı vb.: tekrar dene
            hata = e
            if i + 1 < deneme:
                time.sleep(1 + i)
    raise hata


def son_fiyat(sembol):
    return float(saglayici("fiyat").son_fiyat(sembol))


def ara(q):
    return saglayici("arama").ara(q)


def temel(sembol):
    m = saglayici("temel")
    d = m.temel(sembol) or {}
    if d:
        d.setdefault("kaynak", getattr(m, "KAYNAK", m.AD))
    return d


# ------------------------------------------------------------------ yardımcılar (sağlayıcılar için)
def menzil_gun(menzil):
    """'60d' → 60, '5y' → 1826, '1d' → 1."""
    m = re.fullmatch(r"(\d+)([dy])", str(menzil))
    if not m:
        raise ValueError(f"menzil: {menzil}")
    n = int(m.group(1))
    return n if m.group(2) == "d" else round(n * 365.25)


def topla(d, aralik):
    """Günlük mumları haftalık ('1wk', pazartesi başlangıçlı) ya da aylık ('1mo') mumlara çevirir."""
    if aralik == "1d":
        return d
    out = {k: [] for k in "tohlcv"}
    onceki = None
    for t, o, h, l, c, v in zip(*(d[k] for k in "tohlcv")):
        g = time.gmtime(t)
        if aralik == "1wk":
            bas = t - (g.tm_wday * 86400) - (t % 86400)
        else:
            bas = calendar.timegm((g.tm_year, g.tm_mon, 1, 0, 0, 0))
        if bas != onceki:
            onceki = bas
            for k, x in zip("tohlcv", (bas, o, h, l, c, v)):
                out[k].append(x)
        else:
            out["h"][-1] = max(out["h"][-1], h)
            out["l"][-1] = min(out["l"][-1], l)
            out["c"][-1] = c
            out["v"][-1] += v
    return out
