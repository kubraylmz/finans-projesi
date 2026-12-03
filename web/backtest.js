// Backtest sekmesi: ayar formu, ilerleme, sonuçlar (karar, özet, sermaye eğrisi,
// stres testleri, parametre hassasiyeti, yıllık tablo, işlem listesi).
"use strict";
i18nEkle({
  en: {
    // form (index.html, section#sBacktest)
    "bt.f.evren": "Universe",
    "bt.f.evren.sp500": "S&P 500 (~500 stocks)",
    "bt.f.evren.ndx": "Nasdaq-100",
    "bt.f.evren.ikisi": "S&P 500 + Nasdaq-100",
    "bt.f.evren.liste": "My own list",
    "bt.f.evren.sepet": "My watchlist",
    "bt.f.semboller": "Symbols (comma separated, max 300)",
    "bt.f.strateji": "Strategy",
    "bt.f.onerilen": "recommended settings for this strategy",
    "bt.f.esik": "Buy threshold (score ≥)",
    "bt.f.yil": "Test period",
    "bt.f.yil.n": "{n} years",
    "bt.f.stop": "Stop (× ATR, 0 = none)",
    "bt.f.hedef": "Target (× ATR, 0 = none)",
    "bt.f.gun": "Max holding (days, 0 = unlimited)",
    "bt.f.iz": "Trailing stop",
    "bt.f.iz.ipucu": "After entry, the stop is moved to 'Stop × ATR' below the highest close; as the price rises, the stop rises too",
    "bt.f.rejim": "Market filter (SPY > SMA200)",
    "bt.f.rejim.ipucu": "No new trades are opened while SPY closes below its 200-day average (open trades exit by their own rules)",
    "bt.f.maliyet": "Trading cost (bps / side)",
    "bt.f.poz": "Position size (% of equity)",
    "bt.f.makspoz": "Max open positions",
    "bt.f.sira": "If slots are full, which signal?",
    "bt.f.sira.ipucu": "If more signals arrive on the same day than there are free position slots, which ones to take",
    "bt.f.sira.puan": "Highest scanner score",
    "bt.f.sira.guc": "Strongest 6-month gain",
    "bt.f.sira.rastgele": "Shuffled (unbiased, reproducible)",
    "bt.f.baslat": "▶ Run backtest",
    "bt.f.not": "On the first run, 10 years of daily data per stock is downloaded from Yahoo (~3 min for the S&amp;P 500); it is then cached on disk for 12 hours and the same test takes a few seconds.<br>Signal rules are identical to the scanner. 100 bps = 1%.",
    "bt.bos": "Choose your settings and press <b>Run backtest</b>. The strategy is then scored with backtest-expert criteria (sample size, expectancy, risk, robustness, costs).",
    "bt.uyari": "⚠️ Past performance does not guarantee future results. For educational purposes only — NOT investment advice.",
    "bt.s.puan": "Scanner BUY signal (score)",
    "bt.s.ema": "EMA 5/22 bullish crossover",
    "bt.s.ema_trend": "EMA 5/22 crossover + above SMA200",
    "bt.s.kirilim": "52-week high breakout",
    "bt.s.rsi2": "RSI(2) pullback (above SMA200)",

    // karar
    "bt.karar.DEPLOY": "Deployable",
    "bt.karar.DEPLOY.a": "Passed every test. Still, start with a small position and track it live first.",
    "bt.karar.REFINE": "Needs refinement",
    "bt.karar.REFINE.a": "The core logic works but the score is not high enough; refine the rules/parameters.",
    "bt.karar.ABANDON": "Abandon",
    "bt.karar.ABANDON.a": "Score is too low; the strategy shows no reliable edge.",
    "bt.karar.REJECT": "Rejected",
    "bt.karar.REJECT.a": "There is a blocking issue (a losing strategy, or one with an excessive drawdown).",
    "bt.karar.VALIDATION_REQUIRED": "Validation required",
    "bt.karar.VALIDATION_REQUIRED.a": "The result may be promising, but testing is incomplete (short period, etc.).",
    "bt.karar.NOT_EVALUABLE": "Not evaluable",
    "bt.karar.NOT_EVALUABLE.a": "Not enough trades (at least 30 required).",
    "bt.engel.small_sample": "Fewer than 30 trades — statistically meaningless",
    "bt.engel.negative_expectancy": "Negative expectancy — loses money on average",
    "bt.engel.zero_expectancy": "Zero expectancy",
    "bt.engel.excessive_drawdown": "Portfolio drew down 50% or more",
    "bt.engel.no_slippage_test": "Costs/slippage not tested",
    "bt.engel.short_test_period": "Test shorter than 5 years — may miss different market regimes",
    "bt.engel.too_good": "Too good to be true — suspected data error or look-ahead bias",
    "bt.engel.below_benchmark": "The portfolio lagged SPY buy-and-hold over the same period — holding an index fund instead would have been better",
    "bt.boyut.0": "Sample (number of trades)",
    "bt.boyut.1": "Expectancy",
    "bt.boyut.2": "Risk (drawdown + profit factor)",
    "bt.boyut.3": "Robustness (years + parameters)",
    "bt.boyut.4": "Cost realism",

    // strateji / evren / çıkış / sıralama adları
    "bt.strat.puan": "Scanner BUY signal (score ≥ {esik})",
    "bt.strat.ema": "EMA 5/22 bullish crossover",
    "bt.strat.ema_trend": "EMA 5/22 crossover + above SMA200",
    "bt.strat.kirilim": "52-week high breakout (SMA50 > SMA200)",
    "bt.strat.rsi2": "RSI(2) < 10 pullback (above SMA200)",
    "bt.strat.rejim": " + market filter",
    "bt.evren.sp500": "S&P 500",
    "bt.evren.ndx": "Nasdaq-100",
    "bt.evren.ikisi": "S&P 500 + Nasdaq-100",
    "bt.evren.liste": "My own list",
    "bt.evren.sepet": "My watchlist",
    "bt.cikis.puan": "Exit on SELL signal",
    "bt.cikis.ema": "Exit on bearish crossover",
    "bt.cikis.ema_trend": "Exit on bearish crossover",
    "bt.cikis.kirilim": "Exit on close below SMA50",
    "bt.cikis.rsi2": "Exit on close above SMA5",
    "bt.cikis.varsayilan": "Exit on exit signal",
    "bt.sira.puan": "highest score first",
    "bt.sira.guc": "biggest 6-month gainer first",
    "bt.sira.rastgele": "shuffled order",
    "bt.neden.stop": "Stop",
    "bt.neden.stop_bosluk": "Stop (gap)",
    "bt.neden.hedef": "Target",
    "bt.neden.hedef_bosluk": "Target (gap)",
    "bt.neden.sure": "Time limit",
    "bt.neden.acik": "Open (last price)",
    "bt.neden.sat": "SELL signal",
    "bt.neden.asagi": "Bearish crossover",
    "bt.neden.sma50": "Below SMA50",
    "bt.neden.sma5": "Above SMA5",
    "bt.asama.liste": "Stock list",
    "bt.asama.veri": "Downloading data",
    "bt.asama.gosterge": "Computing indicators",
    "bt.asama.simulasyon": "Simulating trades",
    "bt.asama.stres": "Stress tests",
    "bt.asama.bitti": "Done",
    "bt.asama.hata": "Error",
    "bt.stres.temel": "Baseline test",
    "bt.stres.maliyet2": "Costs ×2 ({bps} bps)",
    "bt.stres.gecikme": "1-day entry delay",
    "bt.stres.once": "Earlier period (… – {tarih})",
    "bt.stres.sonra": "Later period ({tarih} – …)",

    // hata / ilerleme
    "bt.hata.gecersiz": "invalid settings",
    "bt.hata.baslatilamadi": "Could not start the backtest: {e}\nPlease check the settings.",
    "bt.hata": "Error: {e}",

    // uyarılar
    "bt.u.maliyet": "Expectancy turns negative when costs double — the edge does not survive costs.",
    "bt.u.sonrakiNeg": "Expectancy is negative in the later period (last 40%) — the strategy may have stopped working in recent years.",
    "bt.u.sonrakiYari": "Later-period performance is less than half of the earlier period (a sign of overfitting).",
    "bt.u.hassas": "Parameter sensitivity: expectancy ≤ 0 in {n} of the 9 stop/target combinations — the result depends on parameter choice; there is no broad \"plateau\".",
    "bt.u.gecikme": "Delaying entry by 1 day cuts the result by more than half — highly sensitive to timing.",
    "bt.u.yillar": "Expectancy is negative in most years ({neg}/{top}).",
    "bt.u.spy": "The portfolio returned {pf} per year; SPY buy-and-hold returned {spy} over the same period.",
    "bt.u.secim": "The {n} trades the portfolio took averaged {pf}, while all signals averaged {ist}. Which signal gets picked when slots are full (\"{sira}\") changes the result noticeably; try the other selection rule too.",
    "bt.u.hayatta": "The universe is today's index members: companies that left the index or went bust are excluded (survivorship bias) — real results are probably worse.",

    // sonuç başlıkları
    "bt.r.karar": "Verdict (backtest-expert criteria)",
    "bt.r.kalite": "Quality score",
    "bt.r.hisse": (p) => `${p.n} stock${p.n == 1 ? "" : "s"}`,
    "bt.r.yil": "{n} years",
    "bt.r.stop": "stop {v}",
    "bt.r.izSuren": " (trailing)",
    "bt.r.hedef": "target {v}",
    "bt.r.yok": "none",
    "bt.r.maksGun": "max {n} days",
    "bt.r.maliyet": "cost {bps} bps/side",
    "bt.r.veriYok": "no data: {l}",
    "bt.r.engeller": "Blocking issues:",
    "bt.r.dikkat": "Things to watch out for:",
    "bt.r.sinyal": "Signal statistics",
    "bt.r.sinyal.alt": "(each signal is a separate trade; 1 position per stock at a time)",
    "bt.k.islem": "Number of trades",
    "bt.k.ortGun": "avg. {n} days",
    "bt.k.kazanma": "Win rate",
    "bt.k.ortKK": "Avg. win / loss",
    "bt.k.beklenen": "Expectancy / trade",
    "bt.k.maliyetDusulmus": "net of costs",
    "bt.k.karFaktoru": "Profit factor",
    "bt.k.karFaktoru.a": "gross profit ÷ gross loss",
    "bt.k.kelly": "Half-Kelly risk",
    "bt.k.kelly.aktar": "Send to position calculator",
    "bt.k.kelly.yok": "no positive edge",
    "bt.k.aktarildi": "✓ Sent",
    "bt.r.portfoy": "Portfolio simulation",
    "bt.r.portfoy.alt": "($100,000 · {poz} of equity per trade · max {maks} positions · if slots are full: {sira})",
    "bt.k.sonDeger": "Final value",
    "bt.k.cagr": "Annual return (CAGR)",
    "bt.k.maksDd": "Max drawdown",
    "bt.k.alinan": "Trades taken",
    "bt.k.alinan.a": "avg. {ort} · in market {maruz}",
    "bt.r.egri": "Equity curve",
    "bt.r.strateji": "Strategy",
    "bt.r.spyAlTut": "SPY buy-and-hold",
    "bt.r.stres": "Stress tests",
    "bt.th.test": "Test",
    "bt.th.islem": "Trades",
    "bt.th.kazanma": "Win rate",
    "bt.th.beklenen": "Expectancy/trade",
    "bt.th.karFaktoru": "Profit factor",
    "bt.r.stres.not": "A good strategy should stay positive with costs ×2 and with a delay; the earlier and later periods should look similar.",
    "bt.r.hassas": "Parameter sensitivity",
    "bt.r.hassas.alt": "(expectancy / trade)",
    "bt.r.hassas.kose": "Stop ↓ / Target →",
    "bt.r.hassas.ipucu": "{n} trades, win rate {k}",
    "bt.r.hassas.not": "The framed cell is your setting. If neighbouring cells are green too, the result is robust (a \"plateau\"); if only a single cell is good, it may be luck/overfitting.",
    "bt.r.yillik": "Year by year",
    "bt.th.yil": "Year",
    "bt.th.portfoy": "Portfolio",
    "bt.r.yillik.not": "The first and last years may be partial.",
    "bt.r.cikis": "Exit reasons",
    "bt.r.kurallar": "<b>Rules:</b> signals are computed on the daily close and entered at the next day's open. If both stop and target are hit on the same day, the stop is assumed first. If the day opens below the stop, the trade exits at the open.",
    "bt.r.islemler": "Trades taken by the portfolio",
    "bt.r.islemler.alt": "(last {n} · click a row to open the chart)",
    "bt.th.hisse": "Stock",
    "bt.th.giris": "Entry",
    "bt.th.girisF": "Entry $",
    "bt.th.cikis": "Exit",
    "bt.th.cikisF": "Exit $",
    "bt.th.gun": "Days",
    "bt.th.getiri": "Return",
    "bt.th.neden": "Reason",
    "bt.th.puan": "Score",
  },
  tr: {
    "bt.f.evren": "Hisse evreni",
    "bt.f.evren.sp500": "S&P 500 (~500 hisse)",
    "bt.f.evren.ndx": "Nasdaq-100",
    "bt.f.evren.ikisi": "S&P 500 + Nasdaq-100",
    "bt.f.evren.liste": "Kendi listem",
    "bt.f.evren.sepet": "Sepetim",
    "bt.f.semboller": "Semboller (virgülle, en fazla 300)",
    "bt.f.strateji": "Strateji",
    "bt.f.onerilen": "bu strateji için önerilen ayarlar",
    "bt.f.esik": "AL eşiği (puan ≥)",
    "bt.f.yil": "Test süresi",
    "bt.f.yil.n": "{n} yıl",
    "bt.f.stop": "Stop (× ATR, 0 = yok)",
    "bt.f.hedef": "Hedef (× ATR, 0 = yok)",
    "bt.f.gun": "En fazla tutma (gün, 0 = sınırsız)",
    "bt.f.iz": "İz süren stop",
    "bt.f.iz.ipucu": "Stop, pozisyon açıldıktan sonraki en yüksek kapanışın 'Stop × ATR' altına çekilir; fiyat yükseldikçe stop da yükselir",
    "bt.f.rejim": "Piyasa filtresi (SPY > SMA200)",
    "bt.f.rejim.ipucu": "SPY kapanışı 200 günlük ortalamasının altındayken yeni işlem açılmaz (açık işlemler kurallarına göre kapanır)",
    "bt.f.maliyet": "İşlem maliyeti (bps / yön)",
    "bt.f.poz": "Pozisyon büyüklüğü (% özsermaye)",
    "bt.f.makspoz": "Aynı anda en fazla pozisyon",
    "bt.f.sira": "Yer yetmezse hangi sinyal?",
    "bt.f.sira.ipucu": "Aynı gün maks. pozisyondan fazla sinyal gelirse hangileri alınsın",
    "bt.f.sira.puan": "Tarayıcı puanı en yüksek olan",
    "bt.f.sira.guc": "Son 6 ayda en çok yükselen",
    "bt.f.sira.rastgele": "Karışık (tarafsız, tekrarlanabilir)",
    "bt.f.baslat": "▶ Backtest'i başlat",
    "bt.f.not": "İlk çalıştırmada her hisse için 10 yıllık günlük veri Yahoo'dan indirilir (S&amp;P 500 için ~3 dk); sonra 12 saat diskte saklanır ve aynı test birkaç saniye sürer.<br>Sinyal kuralları tarayıcıyla birebir aynıdır. 100 bps = %1.",
    "bt.bos": "Ayarları seçip <b>Backtest'i başlat</b>'a basın. Sonuçta strateji, backtest-expert ölçütleriyle (örneklem, beklenen getiri, risk, sağlamlık, maliyet) puanlanır.",
    "bt.uyari": "⚠️ Geçmiş performans gelecekteki sonuçları garanti etmez. Eğitim amaçlıdır, yatırım tavsiyesi DEĞİLDİR.",
    "bt.s.puan": "Tarayıcının AL sinyali (puan)",
    "bt.s.ema": "EMA 5/22 yukarı kesişim",
    "bt.s.ema_trend": "EMA 5/22 kesişim + SMA200 üstü",
    "bt.s.kirilim": "52 hafta zirve kırılımı",
    "bt.s.rsi2": "RSI(2) geri çekilme (SMA200 üstü)",

    "bt.karar.DEPLOY": "Kullanılabilir",
    "bt.karar.DEPLOY.a": "Tüm testlerden geçti. Yine de önce küçük pozisyonla canlı takip önerilir.",
    "bt.karar.REFINE": "Geliştirilmeli",
    "bt.karar.REFINE.a": "Temel mantık çalışıyor ama puan yeterince yüksek değil; kuralları/parametreleri iyileştirin.",
    "bt.karar.ABANDON": "Bırakılmalı",
    "bt.karar.ABANDON.a": "Puan çok düşük; strateji güvenilir bir avantaj göstermiyor.",
    "bt.karar.REJECT": "Reddedildi",
    "bt.karar.REJECT.a": "Engelleyici bir sorun var (zarar ettiren ya da çok büyük düşüş yaşatan strateji).",
    "bt.karar.VALIDATION_REQUIRED": "Doğrulama gerekli",
    "bt.karar.VALIDATION_REQUIRED.a": "Sonuç umut verici olabilir ama test eksik (kısa dönem vb.).",
    "bt.karar.NOT_EVALUABLE": "Değerlendirilemez",
    "bt.karar.NOT_EVALUABLE.a": "Yeterli işlem yok (en az 30 gerekir).",
    "bt.engel.small_sample": "30'dan az işlem — istatistiksel olarak anlamsız",
    "bt.engel.negative_expectancy": "Beklenen getiri negatif — ortalamada zarar ettiriyor",
    "bt.engel.zero_expectancy": "Beklenen getiri sıfır",
    "bt.engel.excessive_drawdown": "Portföy %50 veya daha fazla düştü",
    "bt.engel.no_slippage_test": "Maliyet/kayma test edilmedi",
    "bt.engel.short_test_period": "5 yıldan kısa test — farklı piyasa dönemlerini kaçırabilir",
    "bt.engel.too_good": "Sonuç gerçek olamayacak kadar iyi — veri hatası/geleceği görme şüphesi",
    "bt.engel.below_benchmark": "Portföy aynı dönemde SPY al-tut'un gerisinde kaldı — bu stratejinin yerine endeks fonu tutmak daha iyi olurdu",
    "bt.boyut.0": "Örneklem (işlem sayısı)",
    "bt.boyut.1": "Beklenen getiri",
    "bt.boyut.2": "Risk (düşüş + kâr faktörü)",
    "bt.boyut.3": "Sağlamlık (yıl + parametre)",
    "bt.boyut.4": "Maliyet gerçekçiliği",

    "bt.strat.puan": "Tarayıcı AL sinyali (puan ≥ {esik})",
    "bt.strat.ema": "EMA 5/22 yukarı kesişim",
    "bt.strat.ema_trend": "EMA 5/22 kesişim + SMA200 üstü",
    "bt.strat.kirilim": "52 hafta zirve kırılımı (SMA50 > SMA200)",
    "bt.strat.rsi2": "RSI(2) < 10 geri çekilme (SMA200 üstü)",
    "bt.strat.rejim": " + piyasa filtresi",
    "bt.evren.sp500": "S&P 500",
    "bt.evren.ndx": "Nasdaq-100",
    "bt.evren.ikisi": "S&P 500 + Nasdaq-100",
    "bt.evren.liste": "Kendi listem",
    "bt.evren.sepet": "Sepetim",
    "bt.cikis.puan": "SAT sinyali gelince çık",
    "bt.cikis.ema": "Aşağı kesişimde çık",
    "bt.cikis.ema_trend": "Aşağı kesişimde çık",
    "bt.cikis.kirilim": "SMA50 altında kapanınca çık",
    "bt.cikis.rsi2": "SMA5 üstünde kapanınca çık",
    "bt.cikis.varsayilan": "Çıkış sinyalinde çık",
    "bt.sira.puan": "yüksek puan önce",
    "bt.sira.guc": "6 ayda en çok yükselen önce",
    "bt.sira.rastgele": "karışık sıra",
    "bt.neden.stop": "stop",
    "bt.neden.stop_bosluk": "stop (boşluk)",
    "bt.neden.hedef": "hedef",
    "bt.neden.hedef_bosluk": "hedef (boşluk)",
    "bt.neden.sure": "süre doldu",
    "bt.neden.acik": "açık (son fiyat)",
    "bt.neden.sat": "SAT sinyali",
    "bt.neden.asagi": "aşağı kesişim",
    "bt.neden.sma50": "SMA50 altı",
    "bt.neden.sma5": "SMA5 üstü",
    "bt.asama.liste": "Hisse listesi",
    "bt.asama.veri": "Veri indiriliyor",
    "bt.asama.gosterge": "Göstergeler hesaplanıyor",
    "bt.asama.simulasyon": "İşlemler simüle ediliyor",
    "bt.asama.stres": "Stres testleri",
    "bt.asama.bitti": "Bitti",
    "bt.asama.hata": "Hata",
    "bt.stres.temel": "Temel test",
    "bt.stres.maliyet2": "Maliyet ×2 ({bps} bps)",
    "bt.stres.gecikme": "Girişte 1 gün gecikme",
    "bt.stres.once": "Önceki dönem (… – {tarih})",
    "bt.stres.sonra": "Sonraki dönem ({tarih} – …)",

    "bt.hata.gecersiz": "geçersiz ayar",
    "bt.hata.baslatilamadi": "Backtest başlatılamadı: {e}\nAyarları kontrol edin.",
    "bt.hata": "Hata: {e}",

    "bt.u.maliyet": "Maliyet iki katına çıkınca beklenen getiri negatife dönüyor — avantaj maliyete dayanıksız.",
    "bt.u.sonrakiNeg": "Sonraki dönemde (son %40) beklenen getiri negatif — strateji son yıllarda çalışmıyor olabilir.",
    "bt.u.sonrakiYari": "Sonraki dönem performansı önceki dönemin yarısından az (aşırı uyum işareti).",
    "bt.u.hassas": "Parametre hassasiyeti: 9 stop/hedef kombinasyonunun {n}'ünde beklenen getiri ≤ 0 — sonuç parametre seçimine bağlı, geniş bir \"plato\" yok.",
    "bt.u.gecikme": "Girişi 1 gün geciktirmek sonucu yarıdan fazla bozuyor — zamanlamaya çok hassas.",
    "bt.u.yillar": "Yılların çoğunda ({neg}/{top}) beklenen getiri negatif.",
    "bt.u.spy": "Portföy yıllık {pf} getirdi; aynı dönemde SPY al-tut {spy} getirdi.",
    "bt.u.secim": "Portföyün aldığı {n} işlemin ortalaması {pf}, tüm sinyallerin ortalaması {ist}. Yer yetmediğinde hangi sinyalin seçildiği (\"{sira}\") sonucu belirgin biçimde değiştiriyor; diğer seçim kuralıyla da deneyin.",
    "bt.u.hayatta": "Evren bugünkü endeks üyeleri: geçmişte endeksten çıkan/batan şirketler test dışı (hayatta kalan yanlılığı) — gerçek sonuç muhtemelen daha kötüdür.",

    "bt.r.karar": "Karar (backtest-expert ölçütleri)",
    "bt.r.kalite": "Kalite puanı",
    "bt.r.hisse": "{n} hisse",
    "bt.r.yil": "{n} yıl",
    "bt.r.stop": "stop {v}",
    "bt.r.izSuren": " (iz süren)",
    "bt.r.hedef": "hedef {v}",
    "bt.r.yok": "yok",
    "bt.r.maksGun": "en fazla {n} gün",
    "bt.r.maliyet": "maliyet {bps} bps/yön",
    "bt.r.veriYok": "veri yok: {l}",
    "bt.r.engeller": "Engelleyen nedenler:",
    "bt.r.dikkat": "Dikkat edilmesi gerekenler:",
    "bt.r.sinyal": "Sinyal istatistikleri",
    "bt.r.sinyal.alt": "(her sinyal ayrı işlem; hisse başına aynı anda 1 pozisyon)",
    "bt.k.islem": "İşlem sayısı",
    "bt.k.ortGun": "ort. {n} gün",
    "bt.k.kazanma": "Kazanma oranı",
    "bt.k.ortKK": "Ort. kazanç / kayıp",
    "bt.k.beklenen": "Beklenen getiri / işlem",
    "bt.k.maliyetDusulmus": "maliyet düşülmüş",
    "bt.k.karFaktoru": "Kâr faktörü",
    "bt.k.karFaktoru.a": "toplam kazanç ÷ toplam kayıp",
    "bt.k.kelly": "Yarım Kelly risk",
    "bt.k.kelly.aktar": "Pozisyon hesaplayıcıya aktar",
    "bt.k.kelly.yok": "pozitif avantaj yok",
    "bt.k.aktarildi": "✓ Aktarıldı",
    "bt.r.portfoy": "Portföy simülasyonu",
    "bt.r.portfoy.alt": "(100.000 $ · her işleme özsermayenin {poz}'u · en fazla {maks} pozisyon · yer yetmezse {sira})",
    "bt.k.sonDeger": "Son değer",
    "bt.k.cagr": "Yıllık getiri (CAGR)",
    "bt.k.maksDd": "Maksimum düşüş",
    "bt.k.alinan": "Alınan işlem",
    "bt.k.alinan.a": "ort. {ort} · piyasada {maruz}",
    "bt.r.egri": "Sermaye eğrisi",
    "bt.r.strateji": "Strateji",
    "bt.r.spyAlTut": "SPY al-tut",
    "bt.r.stres": "Stres testleri",
    "bt.th.test": "Test",
    "bt.th.islem": "İşlem",
    "bt.th.kazanma": "Kazanma",
    "bt.th.beklenen": "Beklenen/işlem",
    "bt.th.karFaktoru": "Kâr faktörü",
    "bt.r.stres.not": "İyi bir strateji maliyet ×2 ve gecikmede de pozitif kalmalı; önceki ve sonraki dönem benzer olmalı.",
    "bt.r.hassas": "Parametre hassasiyeti",
    "bt.r.hassas.alt": "(beklenen getiri / işlem)",
    "bt.r.hassas.kose": "Stop ↓ / Hedef →",
    "bt.r.hassas.ipucu": "{n} işlem, kazanma {k}",
    "bt.r.hassas.not": "Çerçeveli hücre sizin ayarınız. Komşu hücreler de yeşilse sonuç sağlam (\"plato\"); yalnızca tek hücre iyiyse şans/aşırı uyum olabilir.",
    "bt.r.yillik": "Yıl yıl",
    "bt.th.yil": "Yıl",
    "bt.th.portfoy": "Portföy",
    "bt.r.yillik.not": "İlk ve son yıl kısmi olabilir.",
    "bt.r.cikis": "Çıkış nedenleri",
    "bt.r.kurallar": "<b>Kurallar:</b> sinyal günün kapanışıyla hesaplanır, ertesi gün açılışta girilir. Gün içinde hem stop hem hedef görülürse önce stop varsayılır. Gün stopun altında açılırsa açılıştan çıkılır.",
    "bt.r.islemler": "Portföyün aldığı işlemler",
    "bt.r.islemler.alt": "(son {n} · satıra tıklayınca grafik açılır)",
    "bt.th.hisse": "Hisse",
    "bt.th.giris": "Giriş",
    "bt.th.girisF": "Giriş $",
    "bt.th.cikis": "Çıkış",
    "bt.th.cikisF": "Çıkış $",
    "bt.th.gun": "Gün",
    "bt.th.getiri": "Getiri",
    "bt.th.neden": "Neden",
    "bt.th.puan": "Puan",
  },
});
(() => {
  const $ = (s) => document.querySelector(s);
  const kac = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sayi = (v, d = 2) => sayiYaz(v, d);
  // yüzde metni (Türkçede % başta); eksi işareti yüzde işaretinin önüne gelir: "−%3,2" / "-3.2%"
  const yz = (v, d = 2, arti = false) => (v === null || v === undefined || !isFinite(v)) ? "—"
    : (v < 0 ? "−" : arti && v > 0 ? "+" : "") + yuzdeYaz(Math.abs(v), d);
  const yuzde = (v, d = 2, isaret = true) => (v === null || v === undefined) ? "—"
    : `<span class="${v > 0 ? "art" : v < 0 ? "eks" : ""}">${yz(v, d, isaret)}</span>`;
  const dolar = (v) => "$" + sayi(v, 0);
  const duz = (v) => Number(v).toLocaleString(LOC(), { maximumFractionDigits: 2 });   // 1.5 / 1,5 (gereksiz sıfırsız)

  const KARAR_RENK = { DEPLOY: "#22c55e", REFINE: "#eab308", ABANDON: "#ef4444", REJECT: "#ef4444",
    VALIDATION_REQUIRED: "#f97316", NOT_EVALUABLE: "#8a92a3" };
  const ALANLAR = ["evren", "semboller", "strateji", "yil", "esik", "stop_atr", "hedef_atr", "maks_gun", "sat_cikis", "maliyet_bps", "poz_yuzde", "maks_poz", "siralama", "iz", "rejim"];
  const STRATEJILER = ["puan", "ema", "ema_trend", "kirilim", "rsi2"];
  const EVRENLER = ["sp500", "ndx", "ikisi", "liste", "sepet"];
  const SIRALAR = ["puan", "guc", "rastgele"];
  // sunucunun gönderdiği Türkçe veri değerleri → sözlük kodu (bilinmeyen değer olduğu gibi gösterilir)
  const NEDEN_KOD = { "stop": "stop", "stop (boşluk)": "stop_bosluk", "hedef": "hedef", "hedef (boşluk)": "hedef_bosluk",
    "süre doldu": "sure", "açık (son fiyat)": "acik", "SAT sinyali": "sat", "aşağı kesişim": "asagi",
    "SMA50 altı": "sma50", "SMA5 üstü": "sma5" };
  const ASAMA_KOD = { "Hisse listesi": "liste", "Veri indiriliyor": "veri", "Göstergeler hesaplanıyor": "gosterge",
    "İşlemler simüle ediliyor": "simulasyon", "Stres testleri": "stres", "Bitti": "bitti", "Hata": "hata" };
  const nedenAd = (n) => NEDEN_KOD[n] ? t("bt.neden." + NEDEN_KOD[n]) : n;
  const asamaAd = (a) => ASAMA_KOD[a] ? t("bt.asama." + ASAMA_KOD[a]) : a;
  const siraAd = (s) => SIRALAR.includes(s) ? t("bt.sira." + s) : s;
  const stresAd = (s) => s.kod ? t("bt.stres." + s.kod, { bps: duz(s.bps), tarih: s.tarih }) : s.ad;
  // Araştırmada kullanılan ayarlar (README, "Strateji araştırması")
  const ONERILEN = {
    puan: { esik: 4, stop_atr: 1.5, hedef_atr: 3, maks_gun: 20, sat_cikis: true, iz: false, siralama: "puan" },
    ema: { stop_atr: 1.5, hedef_atr: 3, maks_gun: 20, sat_cikis: true, iz: false, siralama: "rastgele" },
    ema_trend: { stop_atr: 2, hedef_atr: 0, maks_gun: 0, sat_cikis: true, iz: false, siralama: "guc" },
    kirilim: { stop_atr: 3, hedef_atr: 0, maks_gun: 0, sat_cikis: true, iz: true, siralama: "guc" },
    rsi2: { stop_atr: 0, hedef_atr: 0, maks_gun: 10, sat_cikis: true, iz: false, siralama: "rastgele" },
  };
  let zaman = null, sonSonuc = null, islemSirala = { k: "giris_t", azalan: true };

  // ------------------------------------------------------------ sayfa ve form
  // index.html'deki sol menü Backtest sayfasını açınca çağırır: önceki/süren testin sonucunu getir
  window.btSayfaAcildi = () => { if (!sonSonuc) yokla(true); };
  function formOku() {
    const g = {};
    for (const a of ALANLAR) {
      const el = $("#bt_" + a); if (!el) continue;
      g[a] = el.type === "checkbox" ? el.checked : el.value;
    }
    return g;
  }
  function formYaz(g) {
    for (const a of ALANLAR) {
      const el = $("#bt_" + a); if (!el || g[a] === undefined) continue;
      if (el.type === "checkbox") el.checked = !!g[a]; else el.value = g[a];
    }
    formGorunum();
  }
  function formGorunum() {
    $("#bt_liste_kutu").style.display = $("#bt_evren").value === "liste" ? "" : "none";
    $("#bt_esik_kutu").style.display = $("#bt_strateji").value === "puan" ? "" : "none";
    const st = $("#bt_strateji").value;
    $("#bt_cikis_yazi").textContent = t(STRATEJILER.includes(st) ? "bt.cikis." + st : "bt.cikis.varsayilan");
  }

  async function baslat() {
    const g = formOku();
    localStorage.setItem("btAyar", JSON.stringify(g));
    for (const k of ["yil", "esik", "stop_atr", "hedef_atr", "maks_gun", "maliyet_bps", "poz_yuzde", "maks_poz"]) g[k] = parseFloat(String(g[k]).replace(",", "."));
    try {
      const r = await fetch("/api/backtest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(g) });
      if (!r.ok) throw new Error((await r.json()).hata || t("bt.hata.gecersiz"));
    } catch (e) { alert(t("bt.hata.baslatilamadi", { e: e.message })); return; }
    $("#btSonuc").innerHTML = "";
    clearInterval(zaman); zaman = setInterval(yokla, 800); yokla();
  }

  async function yokla(ilk) {
    let d;
    try { d = await (await fetch("/api/backtest/durum")).json(); } catch { return; }
    const il = $("#btIlerleme");
    if (d.calisiyor) {
      il.style.display = "block";
      il.querySelector(".cubuk div").style.width = (d.toplam ? (100 * d.biten / d.toplam) : 3) + "%";
      il.querySelector(".yazi").textContent = `${asamaAd(d.asama)}… ${d.toplam ? d.biten + "/" + d.toplam : ""}`;
      $("#btBaslat").disabled = true;
      if (ilk) { clearInterval(zaman); zaman = setInterval(yokla, 800); }
      return;
    }
    clearInterval(zaman); il.style.display = "none"; $("#btBaslat").disabled = false;
    if (d.hata) { $("#btSonuc").innerHTML = `<div class="bt-kutu" style="color:var(--sat)">${kac(t("bt.hata", { e: d.hata }))}</div>`; return; }
    if (d.sonuc) { sonSonuc = d.sonuc; ciz(d.sonuc); }
  }

  // ------------------------------------------------------------ sonuç
  function ciz(r) {
    const k = r.karar, renk = KARAR_RENK[k.karar] || "#8a92a3";
    const ad = KARAR_RENK[k.karar] ? t("bt.karar." + k.karar) : k.karar, aciklama = KARAR_RENK[k.karar] ? t("bt.karar." + k.karar + ".a") : "";
    const ist = r.istatistik, pf = r.portfoy, spy = r.spy, p = r.parametreler;
    const stratAd = (STRATEJILER.includes(p.strateji) ? t("bt.strat." + p.strateji, { esik: p.esik }) : p.strateji)
      + (p.rejim ? t("bt.strat.rejim") : "");
    const evrenAd = EVRENLER.includes(p.evren) ? t("bt.evren." + p.evren) : p.evren;
    const sira = siraAd(p.siralama);

    // ek uyarılar (skill'lerdeki stres kriterleri)
    const uyari = [];
    if (!r.maliyet_dayanir) uyari.push(t("bt.u.maliyet"));
    const sonraki = r.stres[4];
    if (sonraki && sonraki.islem >= 30 && sonraki.beklenen <= 0) uyari.push(t("bt.u.sonrakiNeg"));
    else if (sonraki && r.stres[3].beklenen > 0 && sonraki.beklenen < r.stres[3].beklenen * 0.5) uyari.push(t("bt.u.sonrakiYari"));
    const negHucre = r.hassasiyet.flat().filter((c) => c.beklenen <= 0).length;
    if (negHucre >= 3) uyari.push(t("bt.u.hassas", { n: negHucre }));
    if (r.stres[2].beklenen < ist.beklenen * 0.5) uyari.push(t("bt.u.gecikme"));
    const yilNeg = r.yillik.filter((y) => y.islem >= 10 && y.beklenen <= 0).length, yilTop = r.yillik.filter((y) => y.islem >= 10).length;
    if (yilTop && yilNeg > yilTop / 2) uyari.push(t("bt.u.yillar", { neg: yilNeg, top: yilTop }));
    if (pf.cagr !== undefined && spy.cagr !== undefined && pf.cagr < spy.cagr) uyari.push(t("bt.u.spy", { pf: yz(pf.cagr), spy: yz(spy.cagr) }));
    if (pf.beklenen !== undefined && pf.islem >= 30 && Math.abs(pf.beklenen - ist.beklenen) > Math.max(0.1, Math.abs(ist.beklenen) * 0.5))
      uyari.push(t("bt.u.secim", { n: pf.islem, pf: yz(pf.beklenen, 3), ist: yz(ist.beklenen, 3), sira }));
    uyari.push(t("bt.u.hayatta"));

    const yokYa = (v) => (v ? duz(v) + " ATR" : t("bt.r.yok"));
    const engelAd = (e) => { const s = t("bt.engel." + e); return s === "bt.engel." + e ? e : s; };
    const kpi = (b, d, alt = "") => `<div class="bt-kpi"><div class="e">${b}</div><div class="s">${d}</div>${alt ? `<div class="a">${alt}</div>` : ""}</div>`;
    let h = `
    <div class="bt-karar" style="border-color:${renk}">
      <div><div class="e">${t("bt.r.karar")}</div><div class="s" style="color:${renk}">${kac(ad)}</div>
        <div class="a">${kac(aciklama)}</div></div>
      <div class="bt-puan"><div class="e">${t("bt.r.kalite")}</div><div class="s">${k.puan}<small>/100</small></div></div>
      <div class="bt-boyut">${k.boyutlar.map(([b, v], i) => `<div><span>${kac(i < 5 ? t("bt.boyut." + i) : b)}</span><i><b style="width:${v * 5}%"></b></i><em>${v}/20</em></div>`).join("")}</div>
    </div>
    <div class="bt-ozet">${kac(stratAd)} · ${kac(evrenAd)} (${kac(t("bt.r.hisse", { n: r.hisse }))}) · ${kac(r.bas)} – ${kac(r.son)} (${kac(t("bt.r.yil", { n: sayi(r.yil, 1) }))}) ·
      ${kac(t("bt.r.stop", { v: yokYa(p.stop_atr) }))}${p.stop_atr && p.iz ? kac(t("bt.r.izSuren")) : ""}, ${kac(t("bt.r.hedef", { v: yokYa(p.hedef_atr) }))}, ${kac(t("bt.r.maksGun", { n: p.maks_gun || "∞" }))} · ${kac(t("bt.r.maliyet", { bps: duz(p.maliyet_bps) }))}
      ${r.eksik.length ? `· ${kac(t("bt.r.veriYok", { l: r.eksik.join(", ") }))}` : ""}</div>
    ${k.engeller.length ? `<div class="bt-kutu bt-engel"><b>${t("bt.r.engeller")}</b><ul>${k.engeller.map((e) => `<li>${kac(engelAd(e))}</li>`).join("")}</ul></div>` : ""}
    <div class="bt-kutu bt-uyari"><b>${t("bt.r.dikkat")}</b><ul>${uyari.map((u) => `<li>${kac(u)}</li>`).join("")}</ul></div>

    <h3>${t("bt.r.sinyal")} <small>${t("bt.r.sinyal.alt")}</small></h3>
    <div class="bt-kpiler">
      ${kpi(t("bt.k.islem"), sayi(ist.islem, 0), t("bt.k.ortGun", { n: sayi(ist.ort_gun, 1) }))}
      ${kpi(t("bt.k.kazanma"), yz(ist.kazanma, 1))}
      ${kpi(t("bt.k.ortKK"), `<span class="art">${yz(ist.ort_kazanc, 2, true)}</span> / <span class="eks">${yz(-ist.ort_kayip)}</span>`)}
      ${kpi(t("bt.k.beklenen"), yuzde(ist.beklenen, 3), t("bt.k.maliyetDusulmus"))}
      ${kpi(t("bt.k.karFaktoru"), sayi(ist.kar_faktoru), t("bt.k.karFaktoru.a"))}
      ${kpi(t("bt.k.kelly"), r.kelly !== null ? yz(r.kelly / 2, 2) : "—", r.kelly !== null ? `<button id="btKellyKaydet" class="mini-btn">${t("bt.k.kelly.aktar")}</button>` : t("bt.k.kelly.yok"))}
    </div>
    <h3>${t("bt.r.portfoy")} <small>${kac(t("bt.r.portfoy.alt", { poz: yz(p.poz_yuzde, 0), maks: p.maks_poz, sira }))}</small></h3>
    <div class="bt-kpiler">
      ${kpi(t("bt.k.sonDeger"), dolar(pf.son_deger), yuzde(pf.toplam, 1))}
      ${kpi(t("bt.k.cagr"), yuzde(pf.cagr), "SPY: " + yuzde(spy.cagr))}
      ${kpi(t("bt.k.maksDd"), `<span class="eks">${yz(-pf.maks_dd, 1)}</span>`, "SPY: " + yz(-spy.maks_dd, 1))}
      ${kpi(t("bt.k.alinan"), sayi(pf.islem, 0), t("bt.k.alinan.a", { ort: pf.beklenen !== undefined ? yuzde(pf.beklenen, 3) : "—", maruz: yz(pf.maruz, 0) }))}
    </div>
    <div class="bt-kutu"><div class="bt-grafik-ust"><b>${t("bt.r.egri")}</b><span><i style="background:#3b82f6"></i>${t("bt.r.strateji")}</span><span><i style="background:#9598a1"></i>${t("bt.r.spyAlTut")}</span></div>
      <canvas id="btEgri" height="260"></canvas><canvas id="btDusus" height="110"></canvas></div>

    <div class="bt-iki">
      <div class="bt-kutu"><b>${t("bt.r.stres")}</b>
        <table class="bt-tablo"><tr><th>${t("bt.th.test")}</th><th>${t("bt.th.islem")}</th><th>${t("bt.th.kazanma")}</th><th>${t("bt.th.beklenen")}</th><th>${t("bt.th.karFaktoru")}</th></tr>
        ${r.stres.map((s) => `<tr><td>${kac(stresAd(s))}</td><td>${sayi(s.islem, 0)}</td><td>${yz(s.kazanma, 1)}</td><td>${yuzde(s.beklenen, 3)}</td><td>${sayi(s.kar_faktoru)}</td></tr>`).join("")}</table>
        <div class="not">${t("bt.r.stres.not")}</div></div>
      <div class="bt-kutu"><b>${t("bt.r.hassas")}</b> <span class="not">${t("bt.r.hassas.alt")}</span>
        <table class="bt-isi"><tr><th>${t("bt.r.hassas.kose")}</th>${r.hassasiyet[0].map((c) => `<th>${c.hedef_atr ? sayi(c.hedef_atr, 1) + " ATR" : t("bt.r.yok")}</th>`).join("")}</tr>
        ${r.hassasiyet.map((row, a) => `<tr><th>${row[0].stop_atr ? sayi(row[0].stop_atr, 1) + " ATR" : t("bt.r.yok")}</th>${row.map((c, b) => {
          const v = c.beklenen, yog = Math.min(1, Math.abs(v) / 0.5);
          const bg = v > 0 ? `rgba(34,197,94,${0.12 + 0.5 * yog})` : `rgba(239,68,68,${0.12 + 0.5 * yog})`;
          return `<td style="background:${bg}" class="${c.sizin ?? (a === 1 && b === 1) ? "merkez" : ""}" title="${kac(t("bt.r.hassas.ipucu", { n: sayi(c.islem, 0), k: yz(c.kazanma, 1) }))}">${yz(v, 3, true)}</td>`;
        }).join("")}</tr>`).join("")}</table>
        <div class="not">${kac(t("bt.r.hassas.not"))}</div></div>
    </div>

    <div class="bt-iki">
      <div class="bt-kutu"><b>${t("bt.r.yillik")}</b>
        <table class="bt-tablo"><tr><th>${t("bt.th.yil")}</th><th>${t("bt.th.islem")}</th><th>${t("bt.th.kazanma")}</th><th>${t("bt.th.beklenen")}</th><th>${t("bt.th.portfoy")}</th><th>SPY</th></tr>
        ${r.yillik.map((y) => `<tr><td>${y.yil}</td><td>${sayi(y.islem, 0)}</td><td>${y.islem ? yz(y.kazanma, 1) : "—"}</td><td>${y.islem ? yuzde(y.beklenen, 3) : "—"}</td><td>${yuzde(y.portfoy, 1)}</td><td>${yuzde(y.spy, 1)}</td></tr>`).join("")}</table>
        <div class="not">${t("bt.r.yillik.not")}</div></div>
      <div class="bt-kutu"><b>${t("bt.r.cikis")}</b>
        ${(() => { const top = Object.values(r.cikis_nedenleri).reduce((a, b) => a + b, 0) || 1;
          return Object.entries(r.cikis_nedenleri).sort((a, b) => b[1] - a[1]).map(([n, c]) =>
            `<div class="bt-cubuk"><span>${kac(nedenAd(n))}</span><i><b style="width:${100 * c / top}%"></b></i><em>${sayi(c, 0)} (${yz(100 * c / top, 0)})</em></div>`).join(""); })()}
        <div class="not" style="margin-top:10px">${t("bt.r.kurallar")}</div></div>
    </div>

    <div class="bt-kutu"><b>${t("bt.r.islemler")}</b> <span class="not">${t("bt.r.islemler.alt", { n: sayi(r.islemler.length, 0) })}</span>
      <div id="btIslemler" class="bt-islemler"></div></div>`;
    $("#btSonuc").innerHTML = h;
    egriCiz(r);
    islemTablo(r.islemler);
    const kb = $("#btKellyKaydet");
    if (kb) kb.onclick = () => {
      localStorage.setItem("btKelly", JSON.stringify({ yarim: r.kelly / 2, tam: r.kelly, strateji: stratAd, evren: evrenAd, islem: ist.islem, kazanma: ist.kazanma, tarih: r.son }));
      kb.textContent = t("bt.k.aktarildi"); kb.disabled = true;
    };
  }

  function islemTablo(l) {
    const K = [["sembol", "bt.th.hisse"], ["giris_t", "bt.th.giris"], ["giris", "bt.th.girisF"], ["cikis_t", "bt.th.cikis"], ["cikis", "bt.th.cikisF"], ["gun", "bt.th.gun"], ["getiri", "bt.th.getiri"], ["neden", "bt.th.neden"], ["puan", "bt.th.puan"]];
    const s = [...l].sort((a, b) => { const x = a[islemSirala.k], y = b[islemSirala.k]; const r = typeof x === "string" ? x.localeCompare(y) : x - y; return islemSirala.azalan ? -r : r; });
    $("#btIslemler").innerHTML = `<table class="bt-tablo"><tr>${K.map(([k, e]) => `<th data-k="${k}">${t(e)}${islemSirala.k === k ? (islemSirala.azalan ? " ▼" : " ▲") : ""}</th>`).join("")}</tr>
      ${s.map((x) => `<tr data-s="${kac(x.sembol)}"><td><b>${kac(x.sembol)}</b></td><td>${x.giris_t}</td><td>${sayi(x.giris)}</td><td>${x.cikis_t}</td><td>${sayi(x.cikis)}</td><td>${x.gun}</td><td>${yuzde(x.getiri)}</td><td>${kac(nedenAd(x.neden))}</td><td>${x.puan}</td></tr>`).join("")}</table>`;
    document.querySelectorAll("#btIslemler th").forEach((th) => th.onclick = () => {
      islemSirala = { k: th.dataset.k, azalan: islemSirala.k === th.dataset.k ? !islemSirala.azalan : true }; islemTablo(l);
    });
    document.querySelectorAll("#btIslemler tr[data-s]").forEach((tr) => tr.onclick = () => sembolGrafikAc(tr.dataset.s));
  }

  // ------------------------------------------------------------ sermaye ve düşüş grafikleri
  function egriCiz(r) {
    const e = r.egri, cv = $("#btEgri"), cv2 = $("#btDusus");
    const dus = (a) => { let m = a[0]; return a.map((v) => { m = Math.max(m, v); return 100 * (v / m - 1); }); };
    const seri = [{ ad: t("bt.r.strateji"), renk: "#3b82f6", v: e.strateji }, { ad: "SPY", renk: "#9598a1", v: e.spy }];
    const dseri = [{ ad: t("bt.r.strateji"), renk: "#3b82f6", v: dus(e.strateji) }, { ad: "SPY", renk: "#9598a1", v: dus(e.spy) }];
    let fare = null;
    const ciz1 = (c, sr, bicim, sifirCizgi) => {
      const dpr = devicePixelRatio || 1, W = c.clientWidth, H = c.height / (c._dpr || 1);
      if (!c._dpr) { c._h = c.height; }
      const Hh = c._h; c.width = W * dpr; c.height = Hh * dpr; c._dpr = dpr;
      const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const SAGB = 70, ALTB = c === cv2 ? 22 : 8, pw = W - SAGB, ph = Hh - ALTB - 8;
      x.fillStyle = "#131722"; x.fillRect(0, 0, W, Hh);
      const tum = sr.flatMap((s) => s.v); let lo = Math.min(...tum), hi = Math.max(...tum);
      if (sifirCizgi) hi = Math.max(hi, 0);
      const pad = (hi - lo || 1) * 0.06; lo -= pad; hi += pad;
      const n = e.t.length, X = (i) => (i / (n - 1)) * pw, Y = (v) => 8 + (1 - (v - lo) / (hi - lo)) * ph;
      x.font = "11px -apple-system,sans-serif"; x.fillStyle = "#787b86"; x.textBaseline = "middle";
      for (let k = 0; k <= 4; k++) {
        const v = lo + (hi - lo) * k / 4, yy = Math.round(Y(v)) + 0.5;
        x.strokeStyle = "#1e222d"; x.beginPath(); x.moveTo(0, yy); x.lineTo(pw, yy); x.stroke();
        x.fillText(bicim(v), pw + 6, yy);
      }
      if (c === cv2) {
        let son = ""; x.textAlign = "center";
        e.t.forEach((g, i) => { const y = g.slice(0, 4); if (y !== son && i > 0) { x.fillText(y, X(i), Hh - 10); x.strokeStyle = "#1e222d"; x.beginPath(); x.moveTo(X(i), 0); x.lineTo(X(i), Hh - ALTB); x.stroke(); } son = y; });
        x.textAlign = "left";
      }
      for (const s of sr) {
        x.strokeStyle = s.renk; x.lineWidth = 1.6; x.beginPath();
        s.v.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v)))); x.stroke();
      }
      if (fare !== null && fare >= 0 && fare < n) {
        const xx = Math.round(X(fare)) + 0.5;
        x.strokeStyle = "#9598a1"; x.setLineDash([4, 4]); x.lineWidth = 1; x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, Hh - ALTB); x.stroke(); x.setLineDash([]);
        const satir = [e.t[fare], ...sr.map((s) => `${s.ad}: ${bicim(s.v[fare])}`)];
        x.font = "12px -apple-system,sans-serif";
        const w = Math.max(...satir.map((m) => x.measureText(m).width)) + 16, bx = Math.min(xx + 10, pw - w);
        x.fillStyle = "rgba(30,34,45,.95)"; x.fillRect(bx, 10, w, satir.length * 17 + 8);
        satir.forEach((m, k) => { x.fillStyle = k === 0 ? "#d1d4dc" : sr[k - 1].renk; x.fillText(m, bx + 8, 22 + k * 17); });
      }
    };
    const hepsi = () => { ciz1(cv, seri, (v) => "$" + sayi(v / 1000, 0) + "K"); ciz1(cv2, dseri, (v) => yz(v, 0), true); };
    for (const c of [cv, cv2]) {
      c.onmousemove = (ev) => { fare = Math.round((ev.offsetX / (c.clientWidth - 70)) * (e.t.length - 1)); hepsi(); };
      c.onmouseleave = () => { fare = null; hepsi(); };
    }
    hepsi();
    window.addEventListener("resize", () => { if ($("#btEgri") === cv) hepsi(); });
  }

  // ------------------------------------------------------------ kurulum
  document.addEventListener("DOMContentLoaded", () => {
    $("#bt_evren").onchange = formGorunum; $("#bt_strateji").onchange = formGorunum;
    $("#btOnerilen").onclick = (e) => { e.preventDefault(); formYaz(ONERILEN[$("#bt_strateji").value] || {}); };
    $("#btBaslat").onclick = baslat;
    try { formYaz(JSON.parse(localStorage.getItem("btAyar") || "{}")); } catch { formGorunum(); }
  });
  // dil değişince dinamik içeriği yeniden çiz
  document.addEventListener("dilDegisti", () => {
    formGorunum();
    if (sonSonuc) ciz(sonSonuc);
  });
})();
