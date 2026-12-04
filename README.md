# US Stock Scanner · ABD Hisse Tarayıcı

**English** · [Türkçe](#türkçe)

A self-hosted stock scanner for US equities with its own charting engine, drawing tools, price alerts, a watchlist, company scorecards and an honest backtester. Pure Python standard library on the server, plain JavaScript in the browser: no packages to install, no accounts, nothing leaves your machine except the market-data requests.

![Scanner](docs/ekran/tarayici.png)

> ⚠️ **For education and research only. Not investment advice.** The signals come from simple technical rules and are often wrong. In our own backtests none of the strategies reliably beat simply holding SPY (see [what the backtests say](#what-the-backtests-say)).

### Features

- **Scanner** – scores every S&P 500 and Nasdaq-100 stock (lists pulled from their sources, never hand-picked) with SMA 20/50/200, RSI, MACD, Bollinger Bands, volume and ATR, and gives a BUY / HOLD / SELL signal with an ATR-based stop and target. Every signal explains itself ("uptrend; MACD bullish cross; …").
- **Charts** – a candlestick engine written from scratch (canvas): 15m / 1h / daily / weekly / monthly, SMA, Bollinger, EMA 5/22 trend ribbon and crossovers, volume, RSI, MACD, zoom and pan.
- **Drawing tools** – trend lines, rays, channels, horizontal levels, Fibonacci retracement and extension, XABCD / ABCD / head-and-shoulders / Elliott patterns, long/short position boxes, ruler, text and icons. Drawings are saved per symbol.
- **Price alerts** – set from the chart or the alerts page; checked every 30 seconds, delivered as macOS notifications.
- **Watchlist** – save stocks into categories (auto-categorised by sector, or your own), add notes, drag between categories; cards show price, daily change, a 60-day sparkline, signal and RSI.
- **Search** – find any US stock or ETF by company name or ticker (`/` shortcut).
- **Scorecard** – revenue growth, margins, free cash flow, liquidity, leverage, ROE, EPS surprises, P/E and analyst consensus, with strengths and red flags highlighted.
- **Position sizer** – fixed-fractional, ATR-based and half-Kelly sizing.
- **Backtester** – five strategies, next-day-open entries, stop-first intrabar rule, trading costs, portfolio simulation vs. SPY, stress tests, a parameter-sensitivity grid and a verdict that refuses to call a strategy deployable if it trails SPY.
- **English and Turkish UI** – switch in the sidebar; numbers and dates follow the language.
- **Swappable data layer** – Yahoo Finance and nasdaq.com by default; switch to a licensed provider or your own CSV files with one setting ([details](#veri-sağlayıcısını-değiştirmek)).

| Chart, drawings and scorecard | Watchlist |
|---|---|
| ![Chart](docs/ekran/grafik.png) | ![Watchlist](docs/ekran/sepet.png) |
| **Search by name** | **Backtest vs. SPY** |
| ![Search](docs/ekran/arama.png) | ![Backtest](docs/ekran/backtest.png) |

### Quick start

Requires **Python 3.9+** and an internet connection. Nothing to install.

```bash
git clone https://github.com/kubraylmz/finans-projesi.git
cd finans-projesi
python3 arayuz.py
```

Your browser opens **http://127.0.0.1:8765**. Pick S&P 500 or Nasdaq-100 to scan (about a minute for ~500 stocks), click any row to open its chart. The server only listens on `127.0.0.1`. Price alerts use macOS notifications; everything else works on any OS.

Command line: `python3 tarayici.py --piyasa sp500` or `python3 tarayici.py --hisse AAPL MSFT`.

### What the backtests say

Five strategies were tested on today's S&P 500 members with fixed, pre-chosen settings: select on 2017–2022, validate once on 2023–2026. **None beat buy-and-hold SPY in both periods.** The scanner's own BUY rule showed roughly zero edge per trade on the S&P 500, and the best-looking result (12-1 month stock momentum) turned out to be survivorship bias. The backtest screenshot above (Nasdaq-100, 2021–2026) is a typical outcome: about the same annual return as SPY (10.97% vs. 10.02%) with a much deeper drawdown (−38.5% vs. −25.4%), so the verdict is "Needs refinement". The tool is useful for studying signals, not for promising returns. Full write-up (Turkish): [Strateji araştırması](#strateji-araştırması-aralık-2026).

### Data and licensing

- The code is [MIT licensed](LICENSE). The bundled skills under `.claude/skills/` keep their own MIT licenses.
- Market data is **not** covered by that licence. The default sources (Yahoo Finance, nasdaq.com) are undocumented endpoints meant for personal use; their terms don't allow commercial use or redistribution. If you build a product on this, plug in a licensed provider through the [data layer](veri/).

### Support

If the project is useful to you, you can support it through [GitHub Sponsors](https://github.com/sponsors/kubraylmz). Sponsorship is a donation: it does not buy signals, advice or data.

The detailed documentation below is in Turkish.

---

## Türkçe

S&P 500 ve Nasdaq-100 hisselerini teknik göstergelerle tarayıp her hisseye **AL / BEKLE / SAT** sinyali, puan, stop ve hedef fiyatı veren bir araç. Bir hisseye tıklayınca çizim araçları olan bir mum grafiği açılır. Grafikten fiyat alarmı kurulabilir, pozisyon büyüklüğü hesaplanabilir ve şirketin temel verilerine (karne) bakılabilir. **Backtest** sayfası sinyal kurallarını geçmiş 3–9 yılda dener. Hisseleri kendi sepetinize kategorilerle kaydedebilirsiniz. Arayüz İngilizce ve Türkçe çalışır.

![Sepetim — Türkçe arayüz](docs/ekran/sepet_tr.png)

> ⚠️ **Eğitim ve araştırma amaçlıdır, yatırım tavsiyesi değildir.** Sinyaller basit teknik kurallardan üretilir ve sık yanılır. Stop kullanın, pozisyon büyüklüğünü sınırlayın.

---

## İçindekiler

1. [Çalıştırma](#çalıştırma)
2. [Veriler nereden geliyor?](#veriler-nereden-geliyor)
   - [Veri sağlayıcısını değiştirmek](#veri-sağlayıcısını-değiştirmek)
3. [AL / SAT sinyali ve stop / hedef nasıl hesaplanıyor?](#al--sat-sinyali-ve-stop--hedef-nasıl-hesaplanıyor)
4. [Tablodaki sütunlar](#tablodaki-sütunlar)
5. [Grafik](#grafik)
6. [Çizim araçları](#çizim-araçları)
7. [Fiyat alarmları](#fiyat-alarmları)
8. [Sepet, arama ve dil](#sepet-arama-ve-dil)
9. [Backtest](#backtest)
10. [Pozisyon hesaplayıcı](#pozisyon-hesaplayıcı)
11. [Hisse karnesi](#hisse-karnesi)
12. [Kullanılan skill'lerin kaynakları](#kullanılan-skillerin-kaynakları)
13. [Dosya yapısı](#dosya-yapısı)
14. [Komut satırından kullanım](#komut-satırından-kullanım)
15. [Sınırlamalar](#sınırlamalar)
16. [Lisans](#lisans)

---

## Çalıştırma

Gerekenler: **Python 3.9 veya üstü** ve internet bağlantısı. Ek paket kurmanız gerekmez, yalnızca Python'un standart kütüphanesi kullanılıyor.

```bash
cd finans-projesi
python3 arayuz.py
```

Tarayıcıda kendiliğinden **http://127.0.0.1:8765** adresi açılır. Açılmazsa adresi elle yazın. Programı kapatmak için terminalde `Ctrl+C`'ye basın.

Sol menüde dört sayfa var: **Tarayıcı**, **Sepetim**, **Backtest** ve **Alarmlar**. Menünün altından dil seçilir: **EN** (varsayılan) ya da **TR**.

1. Tarayıcı sayfasında **S&P 500**, **Nasdaq-100** veya **İkisi birden**'i seçin. 518 hissenin taranması yaklaşık 1 dakika sürer.
2. **Tümü / Al / Bekle / Sat** kartlarına tıklayarak süzün. Sektör seçebilir, tabloda sembol ya da şirket adı arayabilir, "Yalnızca sepetim" ile yalnızca kaydettiğiniz hisseleri görebilirsiniz. Sütun başlığına tıklayınca tablo o sütuna göre sıralanır.
3. Bir satıra tıklayınca hissenin grafiği açılır. Satırın başındaki ☆ hisseyi sepetinize ekler.
4. Üstteki arama kutusuyla (kısayol `/`) herhangi bir ABD hissesini ya da ETF'i isimle veya sembolle bulabilirsiniz. Sonuçtan grafiği açabilir ya da hisseyi sepete ekleyebilirsiniz.

Sunucu yalnızca bu bilgisayardan erişilebilir (`127.0.0.1`), ağdaki başka cihazlar bağlanamaz.

---

## Veriler nereden geliyor?

| Ne | Kaynak | Ne sıklıkla |
|---|---|---|
| **S&P 500 hisse listesi** (sembol, şirket adı, sektör, borsa) | Wikipedia, [List of S&P 500 companies](https://en.wikipedia.org/wiki/List_of_S%26P_500_companies) | Günde bir kez indirilir |
| **Nasdaq-100 hisse listesi** | Nasdaq'ın kendi sitesi: `api.nasdaq.com/api/quote/list-type/nasdaq100` | Günde bir kez indirilir |
| **Sinyal hesabı için günlük fiyatlar** (açılış, yüksek, düşük, kapanış, hacim; son 1 yıl) | Yahoo Finance, `query1.finance.yahoo.com/v8/finance/chart` | Her taramada yeniden çekilir |
| **Grafik fiyatları** (15 dakika, 1 saat, gün, hafta, ay) | Yahoo Finance, aynı servis | Her açılışta çekilir, 2 dakika önbellekte tutulur |
| **Alarm kontrolü için anlık fiyat** | Yahoo Finance, normal seansın son işlem fiyatı (`regularMarketPrice`) | 30 saniyede bir |
| **Backtest fiyatları** (10 yıllık günlük) | Yahoo Finance, aynı servis | `veri_onbellek/` klasöründe 12 saat saklanır |
| **Hisse karnesi** (mali tablolar, EPS, analist) | Nasdaq: `api.nasdaq.com/api/company/…/financials`, `quote/…/summary`, `quote/…/eps`, `analyst/…/ratings` | 6 saat önbellekte tutulur |

Ayrıntılar:

- **Hisse listelerini elle seçmiyoruz.** S&P 500'ü S&P Dow Jones Indices yönetir. Wikipedia'daki liste, endekse yapılan resmi ekleme ve çıkarmalarla güncel tutulur. Nasdaq-100 listesi doğrudan Nasdaq'tan gelir. İndirilen listeler `endeks_onbellek.json` dosyasına kaydedilir. İnternet yoksa ya da kaynağa ulaşılamazsa son kaydedilen liste kullanılır ve ekranda "(önbellek)" yazar.
- **Yahoo Finance'in resmi ve ücretsiz bir servisi yok.** Kullandığımız adres, Yahoo'nun kendi sitesindeki grafiklerin veri aldığı herkese açık adres. Yahoo bu adresi değiştirebilir ya da çok sık istek gelince geçici olarak engelleyebilir. ABD hisselerinde Yahoo fiyatları genellikle gerçek zamanlıya yakındır, ancak bunun bir garantisi yoktur. Seans öncesi ve sonrası işlemler (pre/after-market) hesaba katılmaz.
- **Fiyatlar düzeltilmemiş fiyatlardır.** Hisse bölünmeleri Yahoo'da geriye dönük olarak düzeltilir, temettüler ise fiyattan düşülmez.
- **Grafik periyotlarında ne kadar geçmiş var:** 15 dakika → son 60 gün, 1 saat → son 2 yıl, gün → son 5 yıl, hafta → son 20 yıl, ay → son 30 yıl.
- Grafiklerdeki saatler borsanın yerel saatidir (New York).
- Yukarıdaki fiyat, arama ve karne kaynakları **varsayılan** sağlayıcılardır; kod değiştirmeden başka bir sağlayıcıya geçilebilir (aşağıda).

### Veri sağlayıcısını değiştirmek

Fiyat, arama ve temel veri yalnızca [veri/](veri/) paketi üzerinden alınır. Tarayıcı, grafik, alarm, backtest, sepet araması ve karne verinin nereden geldiğini bilmez. Böylece Yahoo ya da Nasdaq yerine lisanslı bir sağlayıcıya geçmek için tek bir dosya yazmak yeterlidir.

Üç görev ayrı ayrı seçilir:

| Görev | Ne için | Varsayılan | Hazır seçenekler |
|---|---|---|---|
| `fiyat` | Tarama, grafik, alarm, backtest | `yahoo` | `yahoo`, `dosya` (kendi CSV dosyalarınız) |
| `arama` | Üstteki arama kutusu (endeks dışı hisseler, ETF'ler) | `yahoo` | `yahoo` |
| `temel` | Hisse karnesi | `nasdaq` | `nasdaq` |

Seçim için proje klasörüne `veri_ayar.json` dosyası koyun (git'e girmez, API anahtarlarını burada tutabilirsiniz):

```json
{"fiyat": "dosya", "arama": "yahoo", "temel": "nasdaq",
 "anahtarlar": {"saglayici_adi": "API-ANAHTARINIZ"}}
```

ya da ortam değişkenleri kullanın: `VERI_FIYAT=dosya python3 arayuz.py`. Ortam değişkeni dosyadaki ayarı geçersiz kılar. Ayar değişince sunucuyu yeniden başlatın.

- **`dosya` sağlayıcısı** `veri_dosya/SEMBOL.csv` dosyalarını okur (`Date,Open,High,Low,Close,Volume`, tarih `YYYY-MM-DD`) ve ağa hiç çıkmaz. Lisanslı bir sağlayıcıdan indirdiğiniz veriyi bu şekilde kullanabilirsiniz. Haftalık ve aylık mumlar günlüklerden üretilir; gün içi grafik (15 dk, 1 saat) bu sağlayıcıda yoktur. Klasör `VERI_DOSYA_DIZIN` ile değiştirilebilir.
- **Yeni sağlayıcı eklemek:** [veri/ornek.py](veri/ornek.py) şablonunu `veri/saglayici_adi.py` olarak kopyalayın, desteklediğiniz görevlerin fonksiyonlarını doldurun ve adını ayara yazın. Fonksiyonların döndürmesi gereken ortak biçim [veri/\_\_init\_\_.py](veri/__init__.py) dosyasının başında anlatılıyor (semboller `BRK.B` biçiminde, zaman borsa saatiyle, mali tablolar tam dolar).
- **Kontrol:** `python3 -m veri.kontrol AAPL` seçili sağlayıcıları dener ve dönen verinin ortak biçime uyup uymadığını (sıralama, eksik alan, tutarsız mum, birim) raporlar.
- Backtest önbelleği sağlayıcıya göre ayrı tutulur (`veri_onbellek/<sağlayıcı>/`; Yahoo'nunki doğrudan `veri_onbellek/` içinde). Karnenin altında verinin hangi kaynaktan geldiği yazar.
- Hisse listeleri (S&P 500, Nasdaq-100) bu katmanın dışındadır; [endeksler.py](endeksler.py) dosyasından gelir.

> Yahoo ve Nasdaq adresleri belgelenmemiş, kişisel kullanım içindir; ikisinin de kullanım koşulları verinin ticari kullanımına ve başkalarına gösterilmesine izin vermez. Projeyi ticari bir ürüne dönüştürecekseniz veriyi yeniden dağıtma (redistribution) izni veren lisanslı bir sağlayıcıya geçin.

---

## AL / SAT sinyali ve stop / hedef nasıl hesaplanıyor?

Hesaplama [tarayici.py](tarayici.py) dosyasındaki `analiz()` fonksiyonunda yapılır. Her hisse için Yahoo'dan **son 1 yılın günlük mumları** çekilir. 60 günden kısa geçmişi olan hisseler, yani yeni halka arzlar, atlanır. Son mum seans sürerken o anki fiyattır, seans kapandıktan sonra günün kapanışıdır.

### 1) Göstergeler

| Gösterge | Nasıl hesaplanıyor |
|---|---|
| SMA20, SMA50, SMA200 | Son 20, 50 ve 200 günün kapanış ortalaması. SMA200 için en az 200 gün veri gerekir. |
| RSI (14) | Wilder yöntemiyle: kazanç ve kayıp ortalamaları `(önceki × 13 + bugün) / 14` formülüyle yumuşatılır. |
| MACD (12, 26, 9) | 12 günlük üssel ortalama (EMA) eksi 26 günlük EMA. Sinyal çizgisi bu farkın 9 günlük EMA'sıdır. |
| Bollinger (20, 2) | SMA20 ± 2 standart sapma. |
| ATR (14) | Gerçek aralığın (True Range) son 14 günlük basit ortalaması. True Range şunların en büyüğüdür: yüksek − düşük, \|yüksek − önceki kapanış\|, \|düşük − önceki kapanış\|. |
| Hacim oranı | Bugünkü hacim ÷ önceki 20 günün ortalama hacmi. |

### 2) Puanlama

Puan 0'dan başlar, her kural puana ekler ya da puandan düşer:

| Kural | Koşul | Puan |
|---|---|---|
| **Trend** | Fiyat > SMA20 > SMA50 (güçlü yükseliş) | **+2** |
|  | Fiyat < SMA20 < SMA50 (düşüş) | **−2** |
| **Uzun vadeli trend** | Fiyat SMA200'ün üstünde | **+1** |
|  | Fiyat SMA200'ün altında | **−1** |
| **MACD** | Bugün sinyal çizgisini yukarı kesti (dün altındaydı) | **+2** |
|  | Bugün sinyal çizgisini aşağı kesti | **−2** |
|  | Kesişme yok, MACD sinyalin üstünde | **+1** |
|  | Kesişme yok, MACD sinyalin altında | **−1** |
| **RSI** | RSI < 30 (aşırı satım, tepki gelebilir) | **+1** |
|  | RSI > 75 (aşırı alım) | **−2** |
|  | RSI 50 ile 68 arası (sağlıklı yükseliş) | **+1** |
| **Bollinger** | Fiyat alt bantta ya da altında | **+1** |
|  | Fiyat üst bantta ya da üstünde | **−1** |
| **Hacim onayı** | Hacim ortalamanın 1,5 katından fazla ve gün artıda | **+1** |
|  | Hacim ortalamanın 1,5 katından fazla ve gün ekside | **−1** |

Alınabilecek puan **−9** ile **+8** arasındadır.

### 3) Sinyal

| Puan | Sinyal |
|---|---|
| **+4 ve üstü** | 🟢 **AL** |
| **−3 ve altı** | 🔴 **SAT** |
| arası | 🟡 **BEKLE** |

Puanı oluşturan kurallar grafiğin üstünde **"Sinyal nedenleri"** satırında yazar, örneğin "güçlü yükseliş trendi; MACD yukarı kesişim (taze)".

### 4) Stop ve hedef

Stop ve hedef, hissenin oynaklığına göre (ATR) belirlenir. Risk/ödül oranı **1:2** olur.

- **AL ve BEKLE:** Stop = fiyat − 1,5 × ATR, Hedef = fiyat + 3 × ATR
- **SAT** (açığa satış mantığı): Stop = fiyat + 1,5 × ATR, Hedef = fiyat − 3 × ATR

Örnek: fiyat 100 $, ATR 2 $ ise AL sinyalinde stop **97 $**, hedef **106 $** olur.

---

## Tablodaki sütunlar

| Sütun | Anlamı |
|---|---|
| Puan | Yukarıdaki puanlamanın toplamı |
| Fiyat | Son fiyat (seans içindeyse anlık, değilse son kapanış) |
| Gün % | Bir önceki kapanışa göre değişim |
| Hafta % | 5 işlem günü önceki kapanışa göre değişim |
| Ay % | 21 işlem günü önceki kapanışa göre değişim |
| RSI | 14 günlük RSI |
| Hacim x | Bugünkü hacmin 20 günlük ortalamaya oranı (2 = ortalamanın iki katı) |
| Oynaklık % | ATR ÷ fiyat: hisse günde ortalama yüzde kaç oynuyor |
| Stop / Hedef | Yukarıdaki ATR formülüyle hesaplanan seviyeler |

---

## Grafik

Grafiği bu projede kendimiz çiziyoruz ([web/grafik.js](web/grafik.js)), dış kütüphane ya da TradingView kullanılmıyor.

- **Mumlar ve hacim:** artan mum yeşil, düşen mum kırmızı. Hacim çubukları ana panelin altında.
- **Göstergeler:** SMA20 (sarı), SMA50 (mavi), SMA200 (mor) ve isteğe bağlı Bollinger bandı. Altta RSI (14) ve MACD (12, 26, 9) panelleri. Hepsi araç satırındaki kutucuklarla açılıp kapatılır. Hangi kutucukların açık olduğu tarayıcıda hatırlanır.
- **EMA 5/22 trend:** EMA 5 (turkuaz) ve EMA 22 (turuncu) çizgileri. İki çizginin arası EMA 5, EMA 22'nin üstündeyken **yeşil** (yükseliş trendi), altındayken **kırmızı** (düşüş trendi) boyanır. Lejantta trendin yönü ve son kesişimden beri kaç mum geçtiği yazar, örneğin "▲ Yükseliş trendi (10 mumdur)".
- **5/22 kesişim:** EMA 5, EMA 22'yi yukarı kestiği mumun altına yeşil **▲ AL**, aşağı kestiği mumun üstüne kırmızı **▼ SAT** işareti konur. Kesişim, mumun kapanış fiyatıyla hesaplanır. Seans sürerken son mum henüz kapanmadığı için o mumdaki işaret seans sonuna kadar çıkıp kaybolabilir. Bu işaretler yalnızca grafikte gösterilir, tablodaki AL/SAT puanına katılmaz. EMA bandı ve kesişim işaretleri ayrı kutucuklarla açılıp kapatılır.
- EMA hesabı: `EMA = fiyat × k + önceki EMA × (1 − k)`, burada `k = 2 / (n + 1)`. Hesap ilk mumun kapanışıyla başlar, ilk n−1 mum çizilmez.
- **Seviyeler:** tarayıcının hesapladığı stop (kırmızı) ve hedef (yeşil) kesikli çizgiyle gösterilir. Son fiyat sağ eksende etiketlidir.
- **Periyot:** 15dk, 1S (saat), G (gün), H (hafta), A (ay).

| Hareket | Ne yapar |
|---|---|
| Fare tekerleği | İmlecin olduğu yerden yakınlaştırır veya uzaklaştırır |
| Sürükleme (boş alanda) | Grafiği zamanda kaydırır |
| Trackpad'de yatay kaydırma | Grafiği kaydırır |
| Çift tıklama (boş alanda) | Görünümü başa döndürür |
| Fareyi gezdirme | Artı imleç çıkar. Sağ eksende fiyat, altta tarih görünür. Sol üstte o mumun açılış, yüksek, düşük, kapanış, değişim, hacim ve gösterge değerleri yazar. |

---

## Çizim araçları

Grafiğin solundaki dikey çubukta yer alır. Altında küçük üçgen olan düğmelerin üzerine gelince o gruptaki diğer araçlar açılır.

| Grup | Araçlar | Nasıl çizilir |
|---|---|---|
| ✚ İmleç | Seçme ve taşıma | Bir çizime tıklayınca seçilir. Sürükleyince taşınır, uçlarındaki noktalardan sürükleyince şekli değişir. |
| Çizgiler | Trend çizgisi, Işın, Uzatılmış çizgi, Ok, Yatay çizgi, Yatay ışın, Dikey çizgi, Paralel kanal | 2 tıklama ya da tıklayıp sürükleme. Yatay ve dikey çizgi tek tıklama. Kanal 3 tıklama: iki tıklama çizgiyi çizer, üçüncüsü kanalın genişliğini belirler. |
| Fibonacci | Fibonacci düzeltme (0 – 0,236 – 0,382 – 0,5 – 0,618 – 0,786 – 1 – 1,618 – 2,618), Fibonacci uzatma (trend bazlı, 3 nokta) | Düzeltme için tepeden dibe ya da dipten tepeye sürükleyin. Her seviyenin fiyatı yanında yazar. |
| Formasyonlar | XABCD (5 nokta), ABCD (4 nokta), Baş ve omuzlar (7 nokta, boyun çizgisi otomatik çizilir), Elliott itki dalgası (0'dan 5'e, 6 nokta) | Noktalara sırayla tıklayın. XABCD ve ABCD'de Fibonacci oranları otomatik yazılır. |
| Tahmin ve ölçüm | **Uzun pozisyon**, **Kısa pozisyon**, Fiyat aralığı, Tarih aralığı, Tarih ve fiyat aralığı | Pozisyon için 1. tıklama giriş, 2. tıklama hedef. Stop otomatik olarak R/R 2 olacak yere konur ve sağdaki tutamaçlarla hedef ve stop ayrı ayrı taşınabilir. Kutuda hedef ve stop yüzdeleri ile R/R oranı yazar. |
| Fırça ve şekiller | Fırça, Vurgulayıcı, Dikdörtgen, Elips, Üçgen | Fırça ve vurgulayıcıda basılı tutup çizin |
| T Metin | Serbest yazı | Tıklayın ve metni yazın. Düzenlemek için metne çift tıklayın. |
| ☺ Simge | 24 emoji (🚀 📈 📉 💰 🔥 🎯 🐂 🐻 …) | Menüden simgeyi seçip grafiğe tıklayın |
| 🔔 Alarm | Fiyat alarmı | Grafikte istediğiniz seviyeye tıklayın, ayrıntılar [aşağıda](#fiyat-alarmları) |
| 📏 Ölç | Geçici ölçüm | İki tıklama: fiyat farkı, yüzde, bar sayısı ve süre gösterilir. Sonraki tıklamada kaybolur. |
| 🔍 Yakınlaştır | Alan seçerek yakınlaştırma, Uzaklaştırma | Yakınlaştırmak istediğiniz aralığı sürükleyerek seçin |
| 🧲 Mıknatıs | Açık/kapalı | Tıkladığınız noktayı en yakın mumun açılış, yüksek, düşük veya kapanış fiyatına yapıştırır |
| ✏️🔒 Çizim modunda kal | Açık/kapalı | Bir çizim bittikten sonra araç seçili kalır, art arda çizebilirsiniz |
| 🔒 Kilitle | Açık/kapalı | Tüm çizimler kilitlenir, yanlışlıkla taşınmaz |
| 👁 Gizle | Açık/kapalı | Tüm çizimler gizlenir (silinmez) |
| 🗑 Sil | Hepsini sil | Bu hissedeki tüm çizimleri siler, onay ister |

**Seçili çizim menüsü:** bir çizim seçildiğinde grafiğin üstünde küçük bir menü çıkar. Buradan rengi, çizgi kalınlığını veya yazı boyutunu değiştirebilir, metni düzenleyebilir, yalnızca o çizimi kilitleyebilir, çizimi kopyalayabilir ya da silebilirsiniz.

**Klavye kısayolları:**

| Tuş | Ne yapar |
|---|---|
| `Delete` / `Backspace` | Seçili çizimi ya da seçili alarmı siler |
| `⌘Z` / `Ctrl+Z` | Son çizim işlemini geri alır (100 adıma kadar) |
| `Esc` | Önce yarım kalan çizimi iptal eder, sonra aracı bırakır, sonra seçimi kaldırır, en son grafiği kapatır |

**Çizimler nerede saklanıyor?** Her hissenin çizimleri tarayıcının yerel depolamasında (localStorage) ayrı ayrı tutulur. Sayfayı kapatıp açınca yerinde kalırlar. Çizimler tarih ve fiyata bağlıdır, bu yüzden periyot değiştirince (örneğin günlükten haftalığa geçince) aynı tarih ve fiyatta görünürler. Tarayıcının site verileri temizlenirse ya da başka bir tarayıcı kullanılırsa çizimler görünmez.

---

## Fiyat alarmları

### Nasıl kurulur?

Üç yolu var:

1. **Grafikten:** sol çubuktan 🔔 aracını seçip grafikte istediğiniz fiyat seviyesine tıklayın.
2. **Grafiğin üstündeki "🔔 Alarm ekle" düğmesiyle:** fiyatı elle yazın.
3. **Sol menüdeki Alarmlar sayfasından:** sembol, fiyat ve isteğe bağlı bir not girin. Bu yolla taramada olmayan bir hisseye de alarm kurabilirsiniz.

### Nasıl çalışır?

- **Yön, alarm kurulurken otomatik belirlenir.** Seviye o anki fiyatın üstündeyse alarm, fiyat bu seviyeye **çıkınca** çalar (↑). Altındaysa fiyat bu seviyeye **inince** çalar (↓).
- Alarmlar grafikte **turuncu kesikli çizgi** olarak görünür. Çizgiyi sürükleyerek alarmı başka seviyeye taşıyabilirsiniz, yön yeniden hesaplanır. Çizgiye tıklayıp `Delete` tuşuna basarak silebilirsiniz.
- `arayuz.py` çalıştığı sürece sunucu **30 saniyede bir** Yahoo Finance'ten son fiyatı çeker ve her alarmı kontrol eder.
- Alarm çaldığında:
  - **Mac bildirimi** gelir, tarayıcı kapalı olsa bile.
  - Sayfa açıksa sağ altta uyarı kutusu çıkar ve kısa bir ses çalar.
  - Tarayıcı bildirimine izin verdiyseniz tarayıcı bildirimi de gelir.
- Çalan alarm listede "Çaldı" olarak kalır. **"Çalanları temizle"** düğmesiyle listeden kaldırabilirsiniz.
- Alarmlar `alarmlar.json` dosyasında saklanır, program yeniden başlatılınca kaybolmaz.

### Alarmın çalmayacağı durumlar

- **`arayuz.py` kapalıyken alarm kontrol edilmez.** Bilgisayar uykudayken de kontrol edilmez.
- Kontrol 30 saniyede bir yapılır. Fiyat bu arada seviyeye değip geri dönerse alarm bunu kaçırabilir.
- Yalnızca normal seans fiyatına bakılır, seans öncesi ve sonrası işlemler dikkate alınmaz.

---

## Sepet, arama ve dil

### Sepetim (izleme listesi)

- **Ekleme:** üstteki arama kutusunda hisseyi bulup **☆ Ekle**'ye basın, ya da tarayıcı tablosundaki ☆'a veya grafik başlığındaki **☆ Sepete ekle** düğmesine tıklayın.
- **Otomatik kategori:** eklenen hisse sektörüne göre bir kategoriye konur (örneğin KO → Consumer Staples, ETF'ler → ETF). Ekleme penceresinde önerilen kategoriyi değiştirebilir, yeni kategori açabilir ve not yazabilirsiniz. Tablodaki ☆ hisseyi hemen ekler; çıkan bildirimdeki **Değiştir** ile kategoriyi sonradan seçebilirsiniz.
- **Sepetim sayfası:** hisseler kategorilere göre kartlar halinde görünür. Her kartta güncel fiyat, günlük değişim, son 60 günün küçük grafiği, sinyal, RSI ve haftalık değişim var. Kategori başlığında o kategorinin günlük ortalama değişimi görünür.
- **Görünüm seçenekleri** (sağ üstte, TradingView'in izleme listesi gibi):
  - **Kartlar:** yukarıdaki büyük kartlar.
  - **Liste:** her hisse bir satır. **⚙ Sütunlar** menüsünden hangi sütunların görüneceği seçilir: şirket, kategori, fiyat, değişim ($), gün / hafta / ay değişimi, 60 günlük küçük grafik, sinyal, puan, RSI, hacim, oynaklık, stop, hedef ve not. Satırın başındaki renkli nokta sinyali gösterir.
  - **Kompakt:** dar ve sık liste. Yalnızca sembol, son fiyat, değişim ($) ve günlük değişim (%) görünür.
  - **Kategoriye göre / Tek liste:** hisseler kategori başlıkları altında ya da tek bir listede gösterilir. Kategori başlığındaki ▾ ile kategori daraltılır.
  - **Sıralama:** liste ve kompakt görünümde sütun başlığına tıklayınca sıralanır. Tıklamalar azalan, artan ve sıralamasız arasında döner. Seçilen sıralama kartlara da uygulanır ve kart görünümünde ✕ ile kaldırılabilir.
  - Görünüm, sütunlar, sıralama ve daraltılan kategoriler tarayıcıda saklanır. Hisseler liste görünümünde de sürüklenerek başka kategoriye taşınabilir.
- **Düzenleme:** kartı başka bir kategoriye sürükleyip bırakabilir ya da ✎ ile kategorisini ve notunu değiştirebilirsiniz. ✕ hisseyi çıkarır (bildirimden **Geri al** ile geri alınır). Kategoriler yeniden adlandırılabilir ya da silinebilir; silinen kategorideki hisseler "Diğer"e taşınır.
- **Backtest:** Backtest sayfasında evren olarak **Sepetim** seçilebilir.
- **Saklama:** sepet `sepet.json` dosyasında tutulur, tarayıcı değişse de kaybolmaz. Fiyatlar sepet sayfası açıkken 2 dakikada bir yenilenir.

### Arama

Önce S&P 500 ve Nasdaq-100 listelerinde sembol ve şirket adı aranır. Sonra Yahoo Finance'in arama servisi (`query2.finance.yahoo.com/v1/finance/search`) kullanılır; böylece endeks dışındaki ABD hisseleri ve ETF'ler de bulunur. Yalnızca ABD borsalarındaki (NYSE, Nasdaq, NYSE Arca, Cboe…) hisse ve ETF'ler gösterilir. Yahoo'nun sektör adları S&P 500'ün kullandığı GICS adlarına çevrilir ("Consumer Defensive" → "Consumer Staples"), böylece aynı sektör iki ayrı kategori olmaz. Sonuç penceresinde ↑/↓ ile gezilir; Enter grafiği açar, Shift+Enter sepete ekler.

### Dil

Arayüz İngilizce (varsayılan) ve Türkçe çalışır; seçim sol menünün altından yapılır ve tarayıcıda hatırlanır. Dil değişince her şey yeniden çizilir: metinler, sinyal nedenleri, karne yorumları, backtest sonuçları, grafik lejandı ve ay adları, çizim araçlarının adları. Sayılar da dile göre biçimlenir (EN `1,234.56` · `12.5%`, TR `1.234,56` · `%12,5`). Mac alarm bildirimleri de seçili dilde gelir. Sektör adları Türkçede çevrilir; kendi açtığınız kategori adları olduğu gibi kalır.

Metinler her JavaScript dosyasının başındaki sözlükte (`i18nEkle({en:…, tr:…})`) durur. Ortak altyapı `web/i18n.js`'tedir. Sunucu karne yorumlarını ve backtest stres testlerini metin olarak değil kod olarak gönderir; çeviri tarayıcıda yapılır.

---

## Backtest

Sol menüdeki **Backtest** sayfası, sinyal kurallarını geçmiş veride dener: "Bu kurallarla son 5 yılda işlem yapsaydım ne olurdu?" Sinyal hesabı tarayıcıyla **aynı koddan** gelir (`tarayici.puanla`). Ekranda gördüğünüz AL sinyali ile test edilen AL sinyali birebir aynıdır.

### Ayarlar

| Ayar | Anlamı | Varsayılan |
|---|---|---|
| Hisse evreni | S&P 500, Nasdaq-100, ikisi ya da kendi listeniz (en fazla 300 sembol) | S&P 500 |
| Strateji | Tarayıcının AL sinyali, EMA 5/22 kesişim (SMA200 filtreli ya da filtresiz), 52 hafta zirve kırılımı, RSI(2) geri çekilme. Her birinin çıkış sinyali farklıdır (tabloya bakın) | AL sinyali |
| AL eşiği | Puan bu değere ulaşınca girilir (yalnızca AL stratejisinde) | 4 |
| Test süresi | 3, 5 ya da 9 yıl | 5 yıl |
| Stop / hedef | Girişten kaç ATR aşağıda/yukarıda (0 = kullanma) | 1,5 / 3 ATR |
| En fazla tutma | Bu kadar gün sonra kapanışta çıkılır (0 = sınırsız) | 20 gün |
| SAT sinyalinde / aşağı kesişimde çık | Ters sinyal gelince ertesi açılışta çıkılır | açık |
| İşlem maliyeti | Alışta ve satışta ayrı ayrı düşülen komisyon + kayma (100 bps = %1) | 10 bps |
| Pozisyon büyüklüğü | Portföy simülasyonunda her işleme özsermayenin yüzde kaçı | %10 |
| Aynı anda en fazla pozisyon | Portföy simülasyonunda | 10 |
| Yer yetmezse hangi sinyal? | Aynı gün boş yerden fazla sinyal gelirse: en yüksek puan, son 6 ayda en çok yükselen ya da karışık (tarafsız, tekrarlanabilir). Eşitlikte sembol sırası kullanılır, sonuç her çalıştırmada aynıdır | puan önce |
| İz süren stop | Stop, en yüksek kapanışın "Stop × ATR" altına çekilir | kapalı |
| Piyasa filtresi | SPY 200 günlük ortalamasının altındayken yeni işlem açılmaz | kapalı |

| Strateji | Giriş (t günü kapanışı) | Çıkış sinyali |
|---|---|---|
| Tarayıcı AL sinyali | puan ≥ eşik | puan ≤ −3 (SAT) |
| EMA 5/22 kesişim | EMA5, EMA22'yi yukarı keser | aşağı keser |
| EMA 5/22 + SMA200 | aynı kesişim, kapanış SMA200 üstünde | aşağı keser |
| 52 hafta zirve kırılımı | kapanış son 252 günün en yüksek kapanışı, SMA50 > SMA200 | kapanış SMA50 altında |
| RSI(2) geri çekilme | 2 günlük RSI < 10, kapanış SMA200 üstünde | kapanış SMA5 üstünde |

### Simülasyon kuralları (geleceği görmemek için)

- Sinyal **t günü kapanışıyla** hesaplanır. Pozisyona **t+1 günü açılışında** girilir. Göstergeler yalnızca o güne kadarki veriden hesaplanır. Bu, her gün için veri o güne kadar kesilerek doğrulandı: 600 günün 600'ünde sonuç aynı çıktı.
- Stop ve hedef, girişteki ATR'ye göre sabitlenir.
- Bir gün içinde hem stop hem hedef görülmüşse **önce stopun çalıştığı** varsayılır (kötümser varsayım).
- Gün stopun altında (ya da hedefin üstünde) açılırsa, çıkış stop fiyatından değil **açılış fiyatından** yapılır ("stop (boşluk)").
- Bir hissede aynı anda yalnızca bir pozisyon açılır. Pozisyon kapanmadan aynı hissede gelen yeni sinyal yok sayılır.
- İlk 200 gün göstergelerin ısınması için kullanılır, bu günlerde işlem açılmaz.

### Sonuç ekranı

- **Karar ve kalite puanı (0–100):** strateji beş boyutta 20'şer puan üzerinden değerlendirilir: örneklem (işlem sayısı), beklenen getiri, risk (maksimum düşüş ve kâr faktörü), sağlamlık (test süresi ve parametre sayısı), maliyet gerçekçiliği. Ölçütler [backtest-expert](#kullanılan-skillerin-kaynakları) skill'inden uyarlandı.

  | Karar | Ne zaman |
  |---|---|
  | Değerlendirilemez | 30'dan az işlem |
  | Reddedildi | Beklenen getiri ≤ 0 ya da portföy düşüşü ≥ %50 |
  | Doğrulama gerekli | Test 5 yıldan kısa, maliyet sıfır ya da sonuç "fazla iyi" (kazanma > %90 ve düşüş < %5) |
  | Kullanılabilir / Geliştirilmeli / Bırakılmalı | Engel yoksa puana göre: ≥ 70 / 40–69 / < 40 |

- **Dikkat edilmesi gerekenler:** maliyet ×2'de beklenen getiri negatife dönüyorsa, sonraki dönem kötüyse, stop/hedef komşu ayarlarının çoğu zararlıysa, 1 gün gecikme sonucu yarıdan fazla bozuyorsa, portföy SPY'ın gerisinde kaldıysa ya da portföyün seçtiği işlemler tüm sinyallerden belirgin farklıysa uyarı çıkar.
- **Sinyal istatistikleri:** her sinyal ayrı bir işlem sayılır. Kazanma oranı, ortalama kazanç ve kayıp, işlem başına beklenen getiri (maliyet düşülmüş), kâr faktörü. Yarım Kelly değeri **"Pozisyon hesaplayıcıya aktar"** düğmesiyle grafikteki pozisyon kartına gönderilebilir.
- **Portföy simülasyonu:** 100.000 $ ile başlar. Her gün önce çıkışlar, sonra girişler işlenir. Sonuç aynı dönemde SPY al-tut ile karşılaştırılır. Sermaye eğrisi ve düşüş grafiği vardır; fareyle üzerine gelince değerler görünür.
- **Stres testleri:** maliyet ×2, girişte 1 gün gecikme, dönemin ilk %60'ı ve son %40'ı ayrı ayrı.
- **Parametre hassasiyeti:** stop ve hedefin ⅔, 1 ve 4⁄3 katlarıyla 3×3 ızgara. Komşu hücreler de yeşilse sonuç sağlamdır; yalnızca sizin hücreniz iyiyse büyük ihtimalle şanstır.
- **Yıl yıl tablo, çıkış nedenleri ve işlem listesi.** İşlem listesinde bir satıra tıklayınca o hissenin grafiği açılır.

### Veri ve hız

Her hisse için 10 yıllık günlük veri Yahoo'dan indirilir ve `veri_onbellek/` klasörüne sıkıştırılmış olarak kaydedilir (hisse başına ~50 KB, 12 saat geçerli). S&P 500'ün ilk testi indirme yüzünden 1–3 dakika sürer. Aynı gün yapılan sonraki testler birkaç saniye sürer. Klasörü silmek güvenlidir; yeniden indirilir.

### Strateji araştırması (Aralık 2026)

Beş strateji S&P 500'ün bugünkü üyelerinde test edildi. Ayarlar her stratejide aynı tutuldu; bunlar formdaki **"bu strateji için önerilen ayarlar"** bağlantısıyla doldurulabilir. Aşırı uyumu önlemek için adaylar önceden seçildi ve parametrelerle oynanmadı. Değerlendirme yöntemi şuydu: 2017–2022 döneminde (2018, 2020 ve 2022 düşüşleri dahil) SPY'ı geçen strateji seçilecek, ardından 2023–2026'da bir kez doğrulanacaktı.

| Strateji | 2017–2022 yıllık (SPY %7,4) | 2023–2026 yıllık (SPY %18,5) | Sonuç |
|---|---|---|---|
| Tarayıcı AL sinyali | — | — | 5 yılda işlem başına ≈ %0; portföy SPY'ın çok gerisinde |
| RSI(2) geri çekilme | %0,5 | −%3,9 | başarısız |
| 52 hafta zirve kırılımı (+ piyasa filtresi) | %5,0 (%1,2) | %16,7 (%18,1), düşüş %14–16 | seçim döneminde SPY'ın gerisinde |
| EMA 5/22 + SMA200 | %3,4 | %12,7 | SPY'ın gerisinde |
| Sektör ETF momentumu (11 sektör, en iyi 3) | %9,4 | %12,7 | seçimde geçti, doğrulamada SPY'ın gerisinde |
| Hisse momentumu (12-1 ay, en iyi 10) | %33 | %81 | **geçersiz**, aşağıya bakın |

**Sonuç: seçim ve doğrulama dönemlerinin ikisinde de SPY al-tut'u geçen bir strateji bulunamadı.** Getirisi en iyi görünen hisse momentumu, hayatta kalan yanlılığından kaynaklanıyor. Kazancın çoğu CVNA, PLTR, APP, HOOD ve SMCI'dan geliyor. Bu şirketler büyük yükselişlerinden *sonra*, 2024–2025'te S&P 500'e alındı. Yani test, sonradan endekse girecek kazananları önceden biliyormuş gibi davranıyor. Aynı kural yanlılığın olmadığı sektör ETF'lerinde denendiğinde avantaj neredeyse tamamen kayboluyor.

Sinyal düzeyinde en tutarlı sonuç **EMA 5/22 + SMA200**'den geldi. Son 5 yılda işlem başına +%0,6 getiri sağladı. Maliyet iki katına çıksa da bu değer +%0,4'te kalıyor, önceki ve sonraki dönemde de benzer. Ama 10 pozisyonluk portföyde yıllık getirisi %5–7, SPY'ın gerisinde. Uzun süre nakitte bekliyor ve çok sayıda küçük zararlı işlem yapıyor.

Karar kuralına bir ek yapıldı. backtest-expert ölçütleri stratejiyi endeksle karşılaştırmıyor. Bu yüzden portföy SPY'ın gerisinde kalırsa "SPY'ın gerisinde" engeli eklenir ve karar en fazla "Geliştirilmeli" olur.

---|---|---|---|---|---|---|
| Tarayıcı AL (puan ≥ 4) | 22.445 | −%0,004 | −%4,8 | %34 | +%10,0 | Reddedildi |
| EMA 5/22 kesişim, puan önce | 18.138 | +%0,106 | −%10,5 | %50 | +%10,0 | Reddedildi |
| EMA 5/22 kesişim, karışık | 18.138 | +%0,106 | −%8,3 | %42 | +%10,0 | Reddedildi |

Yorum: tarayıcının AL kuralının geçmişte bir avantajı yok. EMA kesişimi sinyal ortalamasında hafif pozitif, ama maliyet ×2'de negatife dönüyor ve 10 pozisyonluk bir portföyde SPY'ın çok gerisinde kalıyor. Portföyün aldığı işlemlerin ortalaması (−%0,2 ile −%0,3) tüm sinyallerin ortalamasından kötü. EMA sinyallerinde yüksek tarayıcı puanı daha kötü sonuç veriyor (puan 4–6: −%0,14 ile −%0,18; puan 0–1: +%0,17 ile +%0,82). Bu sonuçlar sinyallerin tek başına alım-satım kararı için kullanılmaması gerektiğini gösteriyor.

---

## Pozisyon hesaplayıcı

Grafik panelindeki **💼 Pozisyon** düğmesi sağda bir kart açar. Soru şu: "Stopum vurursa hesabımın en fazla %1'ini kaybetmek istiyorsam kaç adet almalıyım?"

```
adet = aşağı yuvarla( hesap × risk% ÷ |giriş − stop| )
üst sınır = aşağı yuvarla( hesap × tek pozisyon en fazla% ÷ giriş )
alınacak = ikisinden küçüğü
```

- Giriş varsayılan olarak grafiğin son kapanışıdır. Stop varsayılan olarak tarayıcının stopudur (1,5 ATR); hisse taramada yoksa girişin %5 altıdır. İkisi de değiştirilebilir. Stop girişin üstündeyse kısa (açığa satış) pozisyon hesaplanır.
- Sonuçta adet, pozisyon değeri, stop olursa kayıp ($ ve %), hedefte kazanç ve R/R, ayrıca hangi kuralın sınırladığı ("bağlayıcı kısıt") görünür.
- Backtest'ten Kelly aktarıldıysa **"yarım Kelly'yi kullan"** kutusu çıkar. Yarım Kelly en fazla %5 ile sınırlanır.
- Hesap, risk ve üst sınır ayarları tarayıcıda (`localStorage`) saklanır.
- Çizim araçlarındaki **Uzun / Kısa pozisyon** kutularının etiketinde de aynı hesapla bulunan adet görünür ("· 9 adet").

Yöntem [position-sizer](#kullanılan-skillerin-kaynakları) skill'indeki sabit kesir yönteminden uyarlandı.

---

## Hisse karnesi

Grafik panelindeki **📊 Karne** düğmesi hissenin temel verilerini gösterir. Kaynak nasdaq.com'un herkese açık servisidir (`api.nasdaq.com`): özet bilgiler, yıllık mali tablolar, çeyreklik EPS ve analist görüşü. Veriler 6 saat önbellekte tutulur.

| Bölüm | İçerik |
|---|---|
| Değerleme | F/K (son 4 çeyrek EPS'ine göre), ileri F/K (gelecek 4 çeyreğin analist beklentisi), temettü verimi, 52 haftalık aralık |
| Büyüme ve kârlılık | Satış ve net kâr ile yıllık değişimleri; brüt, faaliyet ve net marj (önceki yılla birlikte), ROE |
| Nakit ve bilanço | Serbest nakit akışı ve marjı, nakit dönüşümü (faaliyet nakdi ÷ net kâr), cari oran, borç / özsermaye |
| Kâr açıklamaları | Son 4 çeyrekte EPS beklentisi ve gerçekleşen değer |
| Analistler | Genel görüş, 1 yıllık hedef fiyat ve bugünkü fiyata uzaklığı |

**Güçlü yönler** ve **Dikkat** listeleri basit kurallarla üretilir. Örnekler: satışlar düşüyor, marj 1 puandan fazla geriledi, şirket zarar ediyor, serbest nakit akışı negatif, cari oran < 1, borç / özsermaye > 2, özsermaye negatif, alacak ve stoklar satışlardan hızlı artıyor, F/K > 40 (pahalı) ya da < 15 (düşük). Kurallar [us-stock-analysis](#kullanılan-skillerin-kaynakları) skill'indeki kırmızı bayrak listesinden uyarlandı. Nasdaq'ın EPS rakamları şirketin düzeltilmiş (adjusted) rakamları olabilir; resmi (GAAP) rakamdan farklı olabilir.

---

## Kullanılan skill'lerin kaynakları

`.claude/skills/` klasöründe Claude Code için dört skill bulunuyor. Bunlar skills.sh'ten seçilip lisanslarıyla birlikte eklendi; testleri hariç tutuldu:

| Skill | Kaynak | Projede ne için kullanıldı |
|---|---|---|
| backtest-expert | [tradermonty/claude-trading-skills](https://github.com/tradermonty/claude-trading-skills) (MIT) | Backtest karar ölçütleri, stres testleri, hassasiyet ızgarası |
| position-sizer | aynı depo (MIT) | Pozisyon hesaplayıcı, Kelly |
| us-stock-analysis | aynı depo (MIT) | Hisse karnesi kuralları |
| backtesting-frameworks | [wshobson/agents](https://github.com/wshobson/agents) (MIT) | Geleceği görmeme, maliyet ve hayatta kalan yanlılığı ilkeleri |

Uygulamadaki kod bu skill'lerin betiklerini çalıştırmıyor. Mantıkları standart Python ve JavaScript ile yeniden yazıldı.

---

## Dosya yapısı

```
finans-projesi/
├── arayuz.py             # Web sunucusu: sayfayı sunar, taramayı yönetir, grafik ve alarm servislerini sağlar
├── tarayici.py           # Göstergeler, puanlama, AL/SAT sinyali, stop/hedef (komut satırından da çalışır)
├── endeksler.py          # S&P 500 ve Nasdaq-100 listelerini indirir ve önbelleğe alır
├── alarm.py              # Fiyat alarmları: saklama, 30 sn'lik kontrol, Mac bildirimi
├── backtest.py           # Geçmiş veride sinyal testi, portföy simülasyonu, stres testleri, karar
├── temel.py              # Hisse karnesi: nasdaq.com temel verileri ve kuralları
├── sepet.py              # Sepet (izleme listesi), kategoriler ve hisse arama
├── veri/                 # Veri katmanı: fiyat / arama / temel veri sağlayıcıları
│   ├── __init__.py       # Sağlayıcı seçimi ve ortak veri biçimi
│   ├── yahoo.py          # Yahoo Finance (fiyat, arama) — varsayılan
│   ├── nasdaq.py         # nasdaq.com (karne) — varsayılan
│   ├── dosya.py          # Kendi CSV dosyalarınız (fiyat)
│   ├── ornek.py          # Yeni sağlayıcı şablonu
│   └── kontrol.py        # python3 -m veri.kontrol — sağlayıcı testi
├── web/
│   ├── index.html        # Arayüz: sol menü, sayfalar (tarayıcı, sepet, backtest, alarmlar), grafik paneli
│   ├── i18n.js           # Dil altyapısı (İngilizce / Türkçe), sayı biçimleri, sektör adları
│   ├── sepet.js          # Sepet sayfası, ekleme penceresi, üstteki genel arama
│   ├── grafik.js         # Mum grafiği motoru (canvas)
│   ├── cizim.js          # Çizim araçları ve alarm çizgileri
│   ├── backtest.js       # Backtest sayfası: form, sonuç ekranı, sermaye eğrisi
│   └── paneller.js       # Grafik panelindeki Pozisyon ve Karne kartları
├── docs/ekran/           # README'deki ekran görüntüleri
├── .claude/skills/       # Claude Code skill'leri (lisanslarıyla, bkz. "Kullanılan skill'lerin kaynakları")
├── veri_onbellek/        # (otomatik oluşur) backtest için günlük fiyatlar, silinebilir
├── endeks_onbellek.json  # (otomatik oluşur) indirilen hisse listeleri
├── alarmlar.json         # (otomatik oluşur) fiyat alarmları
├── sepet.json            # (otomatik oluşur) sepet ve kategoriler
├── veri_ayar.json        # (isteğe bağlı) veri sağlayıcısı seçimi ve API anahtarları
└── veri_dosya/           # (isteğe bağlı) dosya sağlayıcısı için CSV fiyatlar
```

Sunucunun sağladığı servisler (yalnızca `127.0.0.1` üzerinden):

| Adres | Ne yapar |
|---|---|
| `GET /api/tara?piyasa=sp500\|ndx\|ikisi` | Taramayı arka planda başlatır |
| `GET /api/durum` | Taramanın ilerlemesini ve sonuçlarını döndürür |
| `GET /api/grafik?sembol=AAPL&periyot=15m\|1h\|D\|W\|M` | Grafik için açılış, yüksek, düşük, kapanış ve hacim verisi |
| `GET /api/alarmlar` | Alarm listesi |
| `POST /api/alarm`, `/api/alarm/guncelle`, `/api/alarm/sil`, `/api/alarm/temizle` | Alarm ekleme, taşıma, silme ve çalanları temizleme (yalnızca JSON kabul eder) |
| `POST /api/backtest` | Backtest'i arka planda başlatır (ayarlar JSON; aralık dışı değer 400 döner) |
| `GET /api/backtest/durum` | Backtest ilerlemesi ve sonucu |
| `GET /api/temel?sembol=AAPL&fiyat=…` | Hisse karnesi |
| `GET /api/ara?q=coca cola` | Hisse / ETF arama (isim ya da sembol) |
| `GET /api/sepet`, `GET /api/sepet/analiz` | Sepet ve sepetteki hisselerin güncel analizi |
| `POST /api/sepet/ekle`, `/api/sepet/sil`, `/api/sepet/guncelle`, `/api/sepet/kategori` | Sepete ekleme, çıkarma, kategori/not değiştirme, kategori ekleme/adlandırma/silme |
| `POST /api/dil` | Mac bildirimlerinin dili (`en` / `tr`) |

---

## Komut satırından kullanım

Tarayıcıyı arayüz olmadan, terminalden de çalıştırabilirsiniz:

```bash
python3 tarayici.py                         # Nasdaq-100 (varsayılan)
python3 tarayici.py --piyasa sp500          # S&P 500 (ya da ikisi: S&P 500 + Nasdaq-100)
python3 tarayici.py --hisse AAPL MSFT NVDA  # yalnızca belirli hisseler
python3 tarayici.py --piyasa sp500 --csv sonuc.csv
```

Hisse listeleri arayüzdekiyle aynıdır ve kaynağından çekilir (bkz. [Veriler nereden geliyor?](#veriler-nereden-geliyor)).

---

## Sınırlamalar

- Sinyaller yalnızca fiyat ve hacme dayanır. Bilanço, haberler, makroekonomik veriler ve değerleme hesaba katılmaz.
- Kurallar ve eşikler (+4 / −3, 1,5 ve 3 ATR) sezgisel olarak seçildi. Backtest'te geçmiş 5 yılda bir avantaj göstermediler (bkz. [strateji araştırması](#strateji-araştırması-aralık-2026)).
- Backtest evreni bugünkü endeks üyeleridir. Geçmişte endeksten çıkmış ya da batmış şirketler teste girmez (hayatta kalan yanlılığı). Bu yüzden gerçek sonuçlar muhtemelen daha kötüdür. Temettüler de hesaba katılmaz.
- Varsayılan veri kaynağı olan Yahoo Finance resmi bir servis değil. Erişim kesilirse tarama, grafik ve alarmlar çalışmaz; bu durumda başka bir sağlayıcıya geçilebilir (bkz. [Veri sağlayıcısını değiştirmek](#veri-sağlayıcısını-değiştirmek)).
- Çizimler yalnızca bu tarayıcıda saklanır. Cihazlar arasında eşitlenmez.

---

## Lisans

Kod [MIT lisansı](LICENSE) ile dağıtılır: telif notu korunduğu sürece herkes kullanabilir, değiştirebilir ve dağıtabilir.

- `.claude/skills/` altındaki skill'ler kendi sahiplerinin MIT lisanslarıyla gelir (her klasördeki `LICENSE` dosyası).
- **Lisans yalnızca kodu kapsar, veriyi kapsamaz.** Yahoo Finance, Nasdaq ve diğer sağlayıcıların verisi kendi kullanım koşullarına tabidir. Projeyi çalıştıran herkes veriyi kendi adına çeker; ticari kullanım ya da veriyi başkalarına gösterme için uygun lisanslı bir sağlayıcı seçmek kullanıcının sorumluluğundadır (bkz. [Veri sağlayıcısını değiştirmek](#veri-sağlayıcısını-değiştirmek)).
- Bu yazılım yatırım tavsiyesi vermez.

## Destek

Proje işinize yaradıysa [GitHub Sponsors](https://github.com/sponsors/kubraylmz) üzerinden destek olabilirsiniz. Sponsorluk bir bağıştır; karşılığında yatırım tavsiyesi, sinyal ya da veri verilmez.
