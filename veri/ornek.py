"""
ÖRNEK — yeni bir veri sağlayıcısı şablonu
-----------------------------------------
Lisanslı bir sağlayıcıyı (Polygon, Alpha Vantage, Twelve Data, Tiingo, EODHD vb.) bağlamak için:

  1. Bu dosyayı kopyalayın:  veri/saglayici_adi.py   (küçük harf, Türkçe karakter yok)
  2. AD, KAYNAK ve desteklediğiniz görevlerin fonksiyonlarını doldurun. Desteklemediğiniz
     görevin fonksiyonunu silin; o görev için başka bir sağlayıcı seçilebilir.
  3. Ayarlara yazın (proje klasöründe veri_ayar.json):
        {"fiyat": "saglayici_adi", "anahtarlar": {"saglayici_adi": "API-ANAHTARINIZ"}}
     ya da ortam değişkeni:  VERI_FIYAT=saglayici_adi  VERI_ANAHTAR_SAGLAYICI_ADI=...
  4. Sunucuyu yeniden başlatın.  Kontrol:  python3 -m veri.kontrol AAPL

Dönüş biçimleri veri/__init__.py başındaki açıklamada. En sık hatalar:
  * t borsanın yerel saatini UTC'ymiş gibi göstermeli (New York açılışı 09:30 → 09:30 UTC).
    Sağlayıcı gerçek UTC veriyorsa New York saatine çevirin (yaz saatinde −4, kışın −5 saat).
  * Fiyatlar bölünmeye (split) göre düzeltilmiş olmalı; yoksa backtest sahte boşluklar görür.
  * Mumlar eski → yeni sıralı olmalı.
  * Mali tablo tutarları tam dolar olmalı (bazı servisler bin ya da milyon verir).
  * Lisansınızın veriyi başkalarına göstermeye (redistribution) izin verdiğini kontrol edin.

Bu dosya ayarlarda seçilirse her çağrı NotImplementedError verir.
"""
import veri

AD = "ornek"
KAYNAK = "Örnek Sağlayıcı"


def mumlar(sembol, aralik, menzil):
    """-> {"t": [...], "o": [...], "h": [...], "l": [...], "c": [...], "v": [...]}"""
    api_anahtari = veri.anahtar(AD)   # noqa: F841
    gun = veri.menzil_gun(menzil)     # noqa: F841  ('5y' → 1826 gün)
    # Örnek akış:
    #   url = f"https://api.ornek.com/v1/bars/{sembol}?interval={aralik}&days={gun}&apikey={api_anahtari}"
    #   satirlar = json.load(urllib.request.urlopen(url, timeout=20))["bars"]
    #   return {"t": [...], "o": [...], ...}
    # Sağlayıcı yalnızca günlük veri veriyorsa haftalık/aylık için:
    #   return veri.topla(gunluk, aralik)
    raise NotImplementedError("veri/ornek.py bir şablondur")


def son_fiyat(sembol):
    """-> float"""
    raise NotImplementedError("veri/ornek.py bir şablondur")


def ara(q):
    """-> [{"sembol": "BRK.B", "ad": "...", "sektor": "Financials", "borsa": "NYSE", "tur": "EQUITY"}]"""
    raise NotImplementedError("veri/ornek.py bir şablondur")


def temel(sembol):
    """-> {"ozet": {...}, "analist": {...}, "yillik": {...}, "eps": [...]}  (veri yoksa {})"""
    raise NotImplementedError("veri/ornek.py bir şablondur")
