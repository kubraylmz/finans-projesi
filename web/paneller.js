// Grafik panelinin sağındaki kartlar: 💼 Pozisyon hesaplayıcı ve 📊 Hisse karnesi.
// index.html'deki global `secili` ve `grafik` değişkenlerini kullanır. Metinler i18n.js üzerinden (pz.* / kr.*).
"use strict";
(() => {
  // ------------------------------------------------------------ sözlük
  const Y = (v, d = 1) => yuzdeYaz(v, d), S = (v, d = 2) => sayiYaz(v, d);
  const isaretliY = (v, d = 1) => (v < 0 ? "−" : "") + yuzdeYaz(Math.abs(v), d);   // −%29,3 / −29.3%
  i18nEkle({
    en: {
      "pz.dugme": "💼 Position", "pz.dugme.ipucu": "Calculates how many shares to buy from your account size and risk per trade",
      "pz.baslik": "💼 Position size",
      "pz.hesap": "Account size ($)", "pz.risk": "Risk per trade (%)", "pz.maks": "Max single position (% of account)",
      "pz.giris": "Entry price ($)", "pz.stop": "Stop ($)",
      "pz.stopTarayici": "scanner stop (1.5 ATR)", "pz.stopVarsayilan": "default 5%",
      "pz.kelly": (p) => `Use half Kelly from the backtest (${Y(p.v, 2)})`,
      "pz.kellyNot": (p) => `${p.strateji} · ${p.evren} · ${S(p.islem, 0)} trades, win rate ${Y(p.kazanma, 1)} (${p.tarih})`,
      "pz.kellySinir": " · capped at 5%",
      "pz.kellyIpucu": "If the Backtest tab gives a positive result, you can send its half-Kelly risk here and use it instead of a fixed risk %.",
      "pz.yontem": "Method: fixed-fractional risk. If the stop is hit you lose at most the chosen percentage of the account. Slippage and opening gaps can make the actual loss larger. Not investment advice.",
      "pz.hata": "Account, entry and stop must be positive, and the stop must differ from the entry.",
      "pz.adet": "shares", "pz.yon": "Direction", "pz.uzun": "Long (buy)", "pz.kisa": "Short (sell short)",
      "pz.deger": "Position value", "pz.mesafe": "Distance to stop", "pz.kayip": "Loss if stopped out",
      "pz.kazanc": (p) => `Gain at target (${p.hedef})`,
      "pz.riskKullanilan": "Risk used", "pz.yarimKelly": " (half Kelly)",
      "pz.bag": (p) => `Binding constraint: <b>${p.ad}</b> — the risk rule allows ${p.risk} shares, the position cap ${p.maks} shares.`,
      "pz.bag.risk": "risk percentage", "pz.bag.maks": "single-position cap",
      "pz.sifir": "These settings don't allow even 1 share (the share price / stop distance is too large for the account).",

      "kr.dugme": "📊 Scorecard", "kr.dugme.ipucu": "Revenue, margins, cash flow, debt, EPS and analyst data",
      "kr.baslik": "📊 Scorecard",
      "kr.yukleniyor": "Fetching fundamentals from nasdaq.com…",
      "kr.hata": (p) => `Couldn't load fundamentals for ${p.s} (no data for this symbol, or the source is unreachable).`,
      "kr.sonYil": (p) => `Last fiscal year: ${p.d} · Market cap ${p.pd}`,
      "kr.guclu": "✓ Strengths", "kr.dikkat": "⚠ Watch out",
      "kr.degerleme": "Valuation",
      "kr.fk": "P/E (TTM)", "kr.fk.ipucu": "Price ÷ earnings per share of the last 4 quarters",
      "kr.fkIleri": "Forward P/E", "kr.fkIleri.ipucu": "Price ÷ analysts' EPS estimate for the next 4 quarters",
      "kr.temettu": "Dividend yield", "kr.52h": "52-week range",
      "kr.buyume": "Growth & profitability", "kr.buyume.not": "(last year, ▲▼ prior year)",
      "kr.satis": "Revenue", "kr.netKar": "Net income", "kr.brutMarj": "Gross margin",
      "kr.faaliyetMarj": "Operating margin", "kr.netMarj": "Net margin", "kr.roe": "Return on equity (ROE)",
      "kr.ozkNegatif": "negative equity",
      "kr.nakit": "Cash & balance sheet", "kr.fcf": "Free cash flow", "kr.fcfMarj": (p) => `(margin ${Y(p.v)})`,
      "kr.nakitDonusum": "Cash conversion",
      "kr.nakitDonusum.ipucu": "Operating cash flow ÷ net income. Below 1 can mean earnings aren't turning into cash.",
      "kr.cariOran": "Current ratio", "kr.cariOran.ipucu": "Current assets ÷ current liabilities",
      "kr.borcOzk": "Debt / equity",
      "kr.eps": "Earnings (EPS)", "kr.ceyrek": "Quarter", "kr.beklenti": "Estimate", "kr.gerceklesen": "Actual",
      "kr.asti": "✓ beat", "kr.kacirdi": "✗ missed", "kr.veriYok": "No data",
      "kr.analist": "Analysts", "kr.gorus": "Consensus rating",
      "kr.gorus.Strong Buy": "Strong buy", "kr.gorus.Buy": "Buy", "kr.gorus.Hold": "Hold",
      "kr.gorus.Sell": "Sell", "kr.gorus.Strong Sell": "Strong sell",
      "kr.analistSayi": (p) => `Based on ${p.n} analyst recommendation${p.n == 1 ? "" : "s"}`,
      "kr.hedef": "1-year price target",
      "kr.kaynak": "Source: nasdaq.com (summary, annual financial statements, EPS, analyst ratings). EPS figures may be the company's adjusted (non-GAAP) numbers. Rules adapted from the red-flag list of the us-stock-analysis skill. Not investment advice.",
      // güçlü yön / dikkat maddeleri (temel.py kodları)
      "kr.tur.brut": "Gross", "kr.tur.faaliyet": "Operating", "kr.tur.net": "Net",
      "kr.m.satis_artti": (p) => `Revenue up ${Y(p.v)} year over year`,
      "kr.m.satis_azaldi": (p) => `Revenue down ${Y(p.v)} year over year`,
      "kr.m.marj_dusuyor": (p) => `${t("kr.tur." + p.tur)} margin falling (${isaretliY(p.once)} → ${isaretliY(p.simdi)})`,
      "kr.m.net_marj_yuksek": (p) => `High net profit margin (${Y(p.v)})`,
      "kr.m.zarar": "The company is losing money (net income negative last year)",
      "kr.m.fcf_negatif": "Free cash flow is negative",
      "kr.m.fcf_dustu": "Free cash flow fell more than 20%",
      "kr.m.fcf_guclu": (p) => `Strong free cash flow (${Y(p.v)} of revenue)`,
      "kr.m.nakit_donusum_zayif": (p) => `Weak cash conversion: operating cash flow is ${S(p.v)}× net income (expected near or above 1)`,
      "kr.m.nakit_donusum_iyi": (p) => `Earnings convert to cash (operating cash flow / net income = ${S(p.v)})`,
      "kr.m.likidite_iyi": (p) => `Healthy liquidity (current ratio ${S(p.v)})`,
      "kr.m.cari_oran_dusuk": (p) => `Current ratio below 1 (${S(p.v)}): short-term liabilities exceed current assets`,
      "kr.m.ozk_negatif": "Negative shareholders' equity (buybacks or accumulated losses)",
      "kr.m.borc_yuksek": (p) => `High leverage (debt/equity ${S(p.v)})`,
      "kr.m.borc_artti": (p) => `Debt up ${Y(p.v)} while revenue didn't grow`,
      "kr.m.alacak_stok": (p) => `Receivables + inventory (${Y(p.v)}) growing faster than revenue (${Y(p.satis)})`,
      "kr.m.roe_yuksek": (p) => `High return on equity (ROE ${Y(p.v)})`,
      "kr.m.eps_beat": (p) => (p.n == 4 ? "Beat earnings estimates in all of the last 4 quarters" : `Beat earnings estimates in ${p.n} of the last 4 quarters`),
      "kr.m.eps_beat_yok": "Missed earnings estimates in all of the last 4 quarters",
      "kr.m.eps_beat_bir": "Met earnings estimates in only 1 of the last 4 quarters",
      "kr.m.eps_negatif": "Loss per share over the last 12 months (P/E not meaningful)",
      "kr.m.fk_pahali": (p) => `Looks expensive: P/E ${S(p.v, 1)}`,
      "kr.m.fk_dusuk": (p) => `Low P/E (${S(p.v, 1)})`,
      "kr.m.ileri_fk_dusuk": "Analysts expect earnings growth over the next 4 quarters (forward P/E is lower)",
    },
    tr: {
      "pz.dugme": "💼 Pozisyon", "pz.dugme.ipucu": "Hesap ve risk yüzdesine göre kaç adet alınacağını hesaplar",
      "pz.baslik": "💼 Pozisyon hesaplayıcı",
      "pz.hesap": "Hesap büyüklüğü ($)", "pz.risk": "İşlem başına risk (%)", "pz.maks": "Tek pozisyon en fazla (% hesap)",
      "pz.giris": "Giriş fiyatı ($)", "pz.stop": "Stop ($)",
      "pz.stopTarayici": "tarayıcı stopu (1,5 ATR)", "pz.stopVarsayilan": "varsayılan %5",
      "pz.kelly": (p) => `Backtest'teki yarım Kelly'yi kullan (${Y(p.v, 2)})`,
      "pz.kellyNot": (p) => `${p.strateji} · ${p.evren} · ${S(p.islem, 0)} işlem, kazanma ${Y(p.kazanma, 1)} (${p.tarih})`,
      "pz.kellySinir": " · %5 ile sınırlandı",
      "pz.kellyIpucu": "Backtest sekmesinde pozitif sonuç alırsanız \"Pozisyon hesaplayıcıya aktar\" ile Kelly tabanlı risk de kullanılabilir.",
      "pz.yontem": "Yöntem: sabit kesir risk. Stop'a gelirseniz hesabın en fazla seçtiğiniz yüzdesini kaybedersiniz. Kayma ve açılış boşlukları gerçek kaybı artırabilir. Yatırım tavsiyesi değildir.",
      "pz.hata": "Hesap, giriş ve stop pozitif olmalı; stop girişten farklı olmalı.",
      "pz.adet": "adet", "pz.yon": "Yön", "pz.uzun": "Uzun (al)", "pz.kisa": "Kısa (açığa sat)",
      "pz.deger": "Pozisyon değeri", "pz.mesafe": "Stop'a kadar mesafe", "pz.kayip": "Stop olursa kayıp",
      "pz.kazanc": (p) => `Hedefte kazanç (${p.hedef})`,
      "pz.riskKullanilan": "Kullanılan risk", "pz.yarimKelly": " (yarım Kelly)",
      "pz.bag": (p) => `Bağlayıcı kısıt: <b>${p.ad}</b> — risk kuralı ${p.risk} adet, üst sınır ${p.maks} adet izin veriyor.`,
      "pz.bag.risk": "risk yüzdesi", "pz.bag.maks": "tek pozisyon üst sınırı",
      "pz.sifir": "Bu ayarlarla 1 adet bile alınamıyor (hisse fiyatı/stop mesafesi hesaba göre büyük).",

      "kr.dugme": "📊 Karne", "kr.dugme.ipucu": "Satış, marj, nakit akışı, borç, EPS ve analist verileri",
      "kr.baslik": "📊 Hisse karnesi",
      "kr.yukleniyor": "Temel veriler nasdaq.com'dan alınıyor…",
      "kr.hata": (p) => `${p.s} için temel veri alınamadı (bu hisse için veri yok ya da kaynağa ulaşılamadı).`,
      "kr.sonYil": (p) => `Son mali yıl: ${p.d} · Piyasa değeri ${p.pd}`,
      "kr.guclu": "✓ Güçlü yönler", "kr.dikkat": "⚠ Dikkat",
      "kr.degerleme": "Değerleme",
      "kr.fk": "F/K (son 12 ay)", "kr.fk.ipucu": "Fiyat ÷ son 4 çeyreğin hisse başı kârı",
      "kr.fkIleri": "İleri F/K", "kr.fkIleri.ipucu": "Fiyat ÷ gelecek 4 çeyreğin analist EPS beklentisi",
      "kr.temettu": "Temettü verimi", "kr.52h": "52 hafta aralığı",
      "kr.buyume": "Büyüme ve kârlılık", "kr.buyume.not": "(son yıl, ▲▼ önceki yıl)",
      "kr.satis": "Satışlar", "kr.netKar": "Net kâr", "kr.brutMarj": "Brüt marj",
      "kr.faaliyetMarj": "Faaliyet marjı", "kr.netMarj": "Net marj", "kr.roe": "Özsermaye kârlılığı (ROE)",
      "kr.ozkNegatif": "özsermaye negatif",
      "kr.nakit": "Nakit ve bilanço", "kr.fcf": "Serbest nakit akışı", "kr.fcfMarj": (p) => `(marj ${Y(p.v)})`,
      "kr.nakitDonusum": "Nakit dönüşümü",
      "kr.nakitDonusum.ipucu": "Faaliyet nakit akışı ÷ net kâr. 1'in altı kârın nakde dönmediğini gösterebilir.",
      "kr.cariOran": "Cari oran", "kr.cariOran.ipucu": "Dönen varlıklar ÷ kısa vadeli borçlar",
      "kr.borcOzk": "Borç / özsermaye",
      "kr.eps": "Kâr açıklamaları (EPS)", "kr.ceyrek": "Çeyrek", "kr.beklenti": "Beklenti", "kr.gerceklesen": "Gerçekleşen",
      "kr.asti": "✓ aştı", "kr.kacirdi": "✗ kaçırdı", "kr.veriYok": "Veri yok",
      "kr.analist": "Analistler", "kr.gorus": "Genel görüş",
      "kr.gorus.Strong Buy": "Güçlü al", "kr.gorus.Buy": "Al", "kr.gorus.Hold": "Tut",
      "kr.gorus.Sell": "Sat", "kr.gorus.Strong Sell": "Güçlü sat",
      "kr.analistSayi": (p) => `${p.n} analistin önerisine göre`,
      "kr.hedef": "1 yıllık hedef fiyat",
      "kr.kaynak": "Kaynak: nasdaq.com (özet, yıllık mali tablolar, EPS, analist). EPS değerleri şirketin düzeltilmiş (adjusted, GAAP dışı) rakamları olabilir. Kurallar us-stock-analysis skill'indeki kırmızı bayrak listesinden uyarlandı. Yatırım tavsiyesi değildir.",
      "kr.tur.brut": "Brüt", "kr.tur.faaliyet": "Faaliyet", "kr.tur.net": "Net",
      "kr.m.satis_artti": (p) => `Satışlar yıllık ${Y(p.v)} arttı`,
      "kr.m.satis_azaldi": (p) => `Satışlar yıllık ${Y(p.v)} azaldı`,
      "kr.m.marj_dusuyor": (p) => `${t("kr.tur." + p.tur)} marjı düşüyor (${isaretliY(p.once)} → ${isaretliY(p.simdi)})`,
      "kr.m.net_marj_yuksek": (p) => `Yüksek net kâr marjı (${Y(p.v)})`,
      "kr.m.zarar": "Şirket zarar ediyor (son yıl net kâr negatif)",
      "kr.m.fcf_negatif": "Serbest nakit akışı negatif",
      "kr.m.fcf_dustu": "Serbest nakit akışı %20'den fazla düştü",
      "kr.m.fcf_guclu": (p) => `Güçlü serbest nakit akışı (satışların ${Y(p.v)}'i)`,
      "kr.m.nakit_donusum_zayif": (p) => `Zayıf nakit dönüşümü: faaliyet nakdi net kârın ${S(p.v)} katı (1'e yakın veya üstü beklenir)`,
      "kr.m.nakit_donusum_iyi": (p) => `Kârlar nakde dönüşüyor (faaliyet nakdi / net kâr = ${S(p.v)})`,
      "kr.m.likidite_iyi": (p) => `Sağlıklı likidite (cari oran ${S(p.v)})`,
      "kr.m.cari_oran_dusuk": (p) => `Cari oran 1'in altında (${S(p.v)}): kısa vadeli borçlar dönen varlıklardan fazla`,
      "kr.m.ozk_negatif": "Özkaynak negatif (geri alımlar veya birikmiş zarar)",
      "kr.m.borc_yuksek": (p) => `Yüksek borçluluk (borç/özkaynak ${S(p.v)})`,
      "kr.m.borc_artti": (p) => `Borç ${Y(p.v)} arttı ama satışlar büyümedi`,
      "kr.m.alacak_stok": (p) => `Alacak + stok (${Y(p.v)}) satışlardan (${Y(p.satis)}) hızlı artıyor`,
      "kr.m.roe_yuksek": (p) => `Yüksek özkaynak kârlılığı (ROE ${Y(p.v)})`,
      "kr.m.eps_beat": (p) => `Son 4 çeyreğin ${p.n}'ünde kâr beklentisi aşıldı`,
      "kr.m.eps_beat_yok": "Son 4 çeyreğin hiçbirinde kâr beklentisi karşılanmadı",
      "kr.m.eps_beat_bir": "Son 4 çeyreğin yalnızca birinde kâr beklentisi karşılandı",
      "kr.m.eps_negatif": "Son 12 ayda hisse başı zarar var (F/K hesaplanamaz)",
      "kr.m.fk_pahali": (p) => `Pahalı görünüyor: F/K ${S(p.v, 1)}`,
      "kr.m.fk_dusuk": (p) => `Düşük F/K (${S(p.v, 1)})`,
      "kr.m.ileri_fk_dusuk": "Analistler önümüzdeki 4 çeyrekte kâr artışı bekliyor (ileri F/K daha düşük)",
    },
  });

  // ------------------------------------------------------------ yardımcılar
  const $ = (s) => document.querySelector(s);
  const kac = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const yok = (v) => v === null || v === undefined || !isFinite(v);
  const sayi = (v, d = 2) => sayiYaz(v, d);
  const dolar = (v, d = 2) => paraYaz(v, d);
  // EN "$124.0B / $7.0M / $3.85T", TR "$124,0 Mr / $7,0 Mn / $3,85 T"
  const buyuk = (v) => {
    if (yok(v)) return "—";
    const a = Math.abs(v), i = v < 0 ? "−" : "", tr = dil() === "tr";
    const b = (x, d, en, trk) => `${i}$${sayi(x, d)}${tr ? " " + trk : en}`;
    return a >= 1e12 ? b(a / 1e12, 2, "T", "T") : a >= 1e9 ? b(a / 1e9, 1, "B", "Mr") : a >= 1e6 ? b(a / 1e6, 1, "M", "Mn") : `${i}$${sayi(a, 0)}`;
  };
  const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
  // Kutuya yazılacak değer: geçerli dilin ondalık ayırıcısıyla, binlik ayırıcısız (geri okurken belirsizlik olmasın)
  const kutuYaz = (v) => (v === "" || yok(v)) ? "" : Number(v).toLocaleString(LOC(), { useGrouping: false, maximumFractionDigits: 6 });
  // Sayı okuma. İki ayırıcı birlikteyse sondaki ondalıktır ("1,234.56" / "1.234,56").
  // Tek ayırıcı varsa dile göre: EN'de "," yalnızca 1,234 / 1,234,567 düzenindeyse binliktir, yoksa ondalık;
  // TR'de "." yalnızca 10.000 düzenindeyse binliktir, yoksa ondalık; aynı ayırıcı birden çok kez geçiyorsa her dilde binliktir.
  // Böylece "95.40" her iki dilde 95,4 olur.
  const sayiOku = (el) => {
    let t = String(el.value).trim().replace(/[\s$]/g, "");
    const v = t.lastIndexOf(","), n = t.lastIndexOf(".");
    if (v >= 0 && n >= 0) {
      t = v > n ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    } else if (v >= 0) {
      t = (dil() === "en" && /^-?\d{1,3}(,\d{3})+$/.test(t)) || t.indexOf(",") !== v ? t.replace(/,/g, "") : t.replace(",", ".");
    } else if (n >= 0 && ((dil() === "tr" && /^-?\d{1,3}(\.\d{3})+$/.test(t)) || t.indexOf(".") !== n)) {
      t = t.replace(/\./g, "");
    }
    return parseFloat(t);
  };
  const VARSAYILAN = { hesap: 10000, risk: 1, maksPoz: 20, kelly: false };
  let acik = null;   // "pozisyon" | "karne" | null
  let sonGirdi = null;   // dil değişince kullanıcının yazdığı giriş/stop kaybolmasın

  // ------------------------------------------------------------ pozisyon hesabı (position-sizer mantığı)
  // Sabit kesir yöntemi: adet = (hesap × risk%) ÷ |giriş − stop|, sonra tek pozisyon üst sınırı
  // (hesap × maks%) ÷ giriş ile kırpılır; küsurat aşağı yuvarlanır. Hangisi daha küçükse "bağlayıcı kısıt" odur.
  function hesapla(giris, stop, ayar = oku("pozisyonAyar", VARSAYILAN)) {
    const a = { ...VARSAYILAN, ...ayar };
    const bt = oku("btKelly", null);
    const riskYuzde = a.kelly && bt && bt.yarim > 0 ? Math.min(bt.yarim, 5) : a.risk;
    const fark = Math.abs(giris - stop);
    if (!(giris > 0) || !(stop > 0) || !(fark > 0) || !(a.hesap > 0)) return null;
    const riskAdet = Math.floor((a.hesap * riskYuzde / 100) / fark);
    const maksAdet = Math.floor((a.hesap * a.maksPoz / 100) / giris);
    const adet = Math.max(0, Math.min(riskAdet, maksAdet));
    return {
      adet, yon: stop < giris ? "uzun" : "kısa", riskYuzde, fark,
      deger: adet * giris, degerYuzde: (adet * giris) / a.hesap * 100,
      riskDolar: adet * fark, riskGercek: (adet * fark) / a.hesap * 100,
      baglayici: riskAdet <= maksAdet ? "risk" : "maksPoz", riskAdet, maksAdet,
      kellyKullanildi: riskYuzde !== a.risk, ayar: a,
    };
  }
  // cizim.js uzun/kısa pozisyon aracının etiketinde adet göstermek için
  window.pozisyonAdet = (giris, stop) => { const h = hesapla(giris, stop); return h ? h.adet : null; };

  function sonFiyat() {
    const k = grafik && grafik.d && grafik.d.c;   // yüklü mumların kapanışı
    return (k && k.length ? k[k.length - 1] : null) || (secili && secili.fiyat) || null;
  }

  function pozisyonCiz(onceki = null) {
    const a = { ...VARSAYILAN, ...oku("pozisyonAyar", VARSAYILAN) }, bt = oku("btKelly", null);
    let giris = sonFiyat(), stop = secili && secili.stop > 0 ? secili.stop : giris ? +(giris * 0.95).toFixed(2) : "";
    if (onceki) { if (isFinite(onceki.g)) giris = onceki.g; if (isFinite(onceki.s)) stop = onceki.s; }
    $("#yanIcerik").innerHTML = `
      <div class="yk-form">
        <label>${t("pz.hesap")}<input id="pzHesap" inputmode="decimal" value="${kutuYaz(a.hesap)}"></label>
        <label>${t("pz.risk")}<input id="pzRisk" inputmode="decimal" value="${kutuYaz(a.risk)}"></label>
        <label>${t("pz.maks")}<input id="pzMaks" inputmode="decimal" value="${kutuYaz(a.maksPoz)}"></label>
        <label>${t("pz.giris")}<input id="pzGiris" inputmode="decimal" value="${kutuYaz(giris ?? "")}"></label>
        <label>${t("pz.stop")} <small>${secili && secili.stop > 0 ? t("pz.stopTarayici") : t("pz.stopVarsayilan")}</small><input id="pzStop" inputmode="decimal" value="${kutuYaz(stop)}"></label>
        ${bt && bt.yarim > 0 ? `<label class="satir"><input type="checkbox" id="pzKelly" ${a.kelly ? "checked" : ""}>
          ${t("pz.kelly", { v: Math.min(bt.yarim, 5) })}</label>
          <div class="not">${t("pz.kellyNot", { strateji: kac(bt.strateji), evren: kac(bt.evren), islem: bt.islem, kazanma: bt.kazanma, tarih: kac(bt.tarih) })}${bt.yarim > 5 ? t("pz.kellySinir") : ""}</div>`
          : `<div class="not">${t("pz.kellyIpucu")}</div>`}
      </div>
      <div id="pzSonuc"></div>
      <div class="not">${t("pz.yontem")}</div>`;
    const guncelle = () => {
      const yeni = { hesap: sayiOku($("#pzHesap")), risk: sayiOku($("#pzRisk")), maksPoz: sayiOku($("#pzMaks")), kelly: !!($("#pzKelly") && $("#pzKelly").checked) };
      if (yeni.hesap > 0 && yeni.risk > 0 && yeni.maksPoz > 0) localStorage.setItem("pozisyonAyar", JSON.stringify(yeni));
      const g = sayiOku($("#pzGiris")), s = sayiOku($("#pzStop")), h = hesapla(g, s, yeni);
      sonGirdi = { g, s, sembol: secili && secili.sembol };
      if (!h) { $("#pzSonuc").innerHTML = `<div class="yk-hata">${t("pz.hata")}</div>`; return; }
      const hedef = secili && secili.hedef > 0 ? secili.hedef : null;
      const kazanc = hedef && h.yon === "uzun" && hedef > g ? (hedef - g) * h.adet : null;
      $("#pzSonuc").innerHTML = `
        <div class="yk-buyuk">${sayi(h.adet, 0)} <small>${t("pz.adet")}</small></div>
        <div class="yk-satir"><span>${t("pz.yon")}</span><b>${h.yon === "uzun" ? t("pz.uzun") : t("pz.kisa")}</b></div>
        <div class="yk-satir"><span>${t("pz.deger")}</span><b>${dolar(h.deger)} <small>(${yuzdeYaz(h.degerYuzde, 1)})</small></b></div>
        <div class="yk-satir"><span>${t("pz.mesafe")}</span><b>${dolar(h.fark)} <small>(${yuzdeYaz(h.fark / g * 100, 2)})</small></b></div>
        <div class="yk-satir"><span>${t("pz.kayip")}</span><b class="eks">−${dolar(h.riskDolar)} <small>(${yuzdeYaz(h.riskGercek, 2)})</small></b></div>
        ${kazanc ? `<div class="yk-satir"><span>${t("pz.kazanc", { hedef: dolar(hedef) })}</span><b class="art">+${dolar(kazanc)} <small>R/R ${sayi((hedef - g) / h.fark, 2)}</small></b></div>` : ""}
        <div class="yk-satir"><span>${t("pz.riskKullanilan")}</span><b>${yuzdeYaz(h.riskYuzde, 2)}${h.kellyKullanildi ? t("pz.yarimKelly") : ""}</b></div>
        <div class="yk-bag">${t("pz.bag", { ad: h.baglayici === "risk" ? t("pz.bag.risk") : t("pz.bag.maks"), risk: sayi(h.riskAdet, 0), maks: sayi(h.maksAdet, 0) })}</div>
        ${h.adet === 0 ? `<div class="yk-hata">${t("pz.sifir")}</div>` : ""}`;
      if (grafik) grafik.ciz();   // çizimdeki uzun/kısa etiketlerindeki adet güncellensin
    };
    document.querySelectorAll("#yanIcerik input").forEach((i) => (i.oninput = guncelle));
    guncelle();
  }

  // ------------------------------------------------------------ hisse karnesi (us-stock-analysis mantığı)
  const karneOnbellek = new Map();   // sembol → Promise<veri>; dil değişince yeniden istek atılmaz
  // temel.py'nin {k: kod, ...parametreler} maddesini geçerli dilde metne çevirir; bilinmeyen kod olduğu gibi gösterilir
  const madde = (it) => {
    if (typeof it === "string") return it;
    const k = it && it.k ? "kr.m." + it.k : "";
    const s = k ? t(k, it) : "";
    return s && s !== k ? s : String((it && it.k) || "?");
  };
  async function karneCiz() {
    const s = secili.sembol, ist = sonFiyat();
    let istek = karneOnbellek.get(s);
    if (!istek) {
      istek = fetch(`/api/temel?sembol=${encodeURIComponent(s)}${ist ? "&fiyat=" + ist : ""}`).then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = new Error(j.hata || ""); e.sunucu = j.hata; throw e; }
        return j;
      });
      karneOnbellek.set(s, istek);
      istek.catch(() => karneOnbellek.delete(s));
    }
    let m = null;
    const bekle = setTimeout(() => {   // önbellekteyse "yükleniyor" yazısı yanıp sönmesin
      if (!m && acik === "karne" && secili.sembol === s) $("#yanIcerik").innerHTML = `<div class="not" style="padding:20px 0">${t("kr.yukleniyor")}</div>`;
    }, 0);
    try {
      m = await istek;
    } catch (e) {
      clearTimeout(bekle);
      // sunucu hata mesajları Türkçe; TR'de onu, EN'de genel mesajı göster
      if (acik === "karne" && secili.sembol === s)
        $("#yanIcerik").innerHTML = `<div class="yk-hata">${kac(dil() === "tr" && e.sunucu ? e.sunucu : t("kr.hata", { s }))}</div>`;
      return;
    }
    clearTimeout(bekle);
    if (acik !== "karne" || secili.sembol !== s) return;
    const yz = (v, d = 1) => yok(v) ? "—" : `<span class="${v > 0 ? "art" : v < 0 ? "eks" : ""}">${v > 0 ? "+" : v < 0 ? "−" : ""}${yuzdeYaz(Math.abs(v), d)}</span>`;
    const marj = (a, b) => yok(a) ? "—" : `${yuzdeYaz(a, 1)}${!yok(b) ? ` <small class="${a >= b ? "art" : "eks"}">${a >= b ? "▲" : "▼"} ${yuzdeYaz(b, 1)}</small>` : ""}`;
    const satir = (e, d, ip = "") => `<div class="yk-satir" ${ip ? `title="${kac(ip)}"` : ""}><span>${e}</span><b>${d}</b></div>`;
    const bin = (v) => (v === null || v === undefined ? null : v * 1000);   // nasdaq mali tabloları bin $ cinsinden
    const an = typeof m.analist_ozet === "string" ? m.analist_ozet : "";
    const anSayi = an.match(/^Based on (\d+) analysts? offering recommendations for /);
    const gorus = m.analist ? (t("kr.gorus." + m.analist) !== "kr.gorus." + m.analist ? t("kr.gorus." + m.analist) : m.analist) : "—";
    const guclu = m.guclu || [], dikkat = m.dikkat || [];
    $("#yanIcerik").innerHTML = `
      <div class="not">${kac(m.sektor ? sektorAd(m.sektor) : "")}${m.sanayi ? " · " + kac(m.sanayi) : ""}${m.borsa ? " · " + kac(m.borsa) : ""}<br>
        ${t("kr.sonYil", { d: kac(m.donem || "—"), pd: buyuk(m.piyasa_degeri) })}</div>
      ${guclu.length ? `<div class="yk-liste art-k"><b>${t("kr.guclu")}</b><ul>${guclu.map((g) => `<li>${kac(madde(g))}</li>`).join("")}</ul></div>` : ""}
      ${dikkat.length ? `<div class="yk-liste eks-k"><b>${t("kr.dikkat")}</b><ul>${dikkat.map((g) => `<li>${kac(madde(g))}</li>`).join("")}</ul></div>` : ""}
      <h4>${t("kr.degerleme")}</h4>
      ${satir(t("kr.fk"), m.fk ? sayi(m.fk, 1) : "—", t("kr.fk.ipucu"))}
      ${satir(t("kr.fkIleri"), m.fk_ileri ? sayi(m.fk_ileri, 1) : "—", t("kr.fkIleri.ipucu"))}
      ${satir(t("kr.temettu"), m.temettu_verimi ? yuzdeYaz(m.temettu_verimi, 2) : "—")}
      ${satir(t("kr.52h"), kac(m["52h"] || "—"))}
      <h4>${t("kr.buyume")} <small>${t("kr.buyume.not")}</small></h4>
      ${satir(t("kr.satis"), `${buyuk(bin(m.satis))} ${yz(m.satis_buyume)}`)}
      ${satir(t("kr.netKar"), `${buyuk(bin(m.net_kar))} ${yz(m.net_buyume)}`)}
      ${satir(t("kr.brutMarj"), marj(m.brut_marj, m.brut_marj_once))}
      ${satir(t("kr.faaliyetMarj"), marj(m.faaliyet_marj, m.faaliyet_marj_once))}
      ${satir(t("kr.netMarj"), marj(m.net_marj, m.net_marj_once))}
      ${satir(t("kr.roe"), !yok(m.roe) ? yuzdeYaz(m.roe, 1) : m.ozk_negatif ? t("kr.ozkNegatif") : "—")}
      <h4>${t("kr.nakit")}</h4>
      ${satir(t("kr.fcf"), `${buyuk(bin(m.fcf))}${!yok(m.fcf_marj) ? ` <small>${t("kr.fcfMarj", { v: m.fcf_marj })}</small>` : ""}`)}
      ${satir(t("kr.nakitDonusum"), m.nakit_donusum ? sayi(m.nakit_donusum, 2) + "×" : "—", t("kr.nakitDonusum.ipucu"))}
      ${satir(t("kr.cariOran"), m.cari_oran ? sayi(m.cari_oran, 2) : "—", t("kr.cariOran.ipucu"))}
      ${satir(t("kr.borcOzk"), !yok(m.borc_ozk) ? sayi(m.borc_ozk, 2) : m.ozk_negatif ? t("kr.ozkNegatif") : "—")}
      <h4>${t("kr.eps")}</h4>
      ${m.eps_ceyrek && m.eps_ceyrek.length ? `<table class="yk-tablo"><tr><th>${t("kr.ceyrek")}</th><th>${t("kr.beklenti")}</th><th>${t("kr.gerceklesen")}</th><th></th></tr>
        ${m.eps_ceyrek.map((e) => { const ok = e.gerceklesen !== null && e.beklenti !== null ? e.gerceklesen >= e.beklenti : null;
          return `<tr><td>${kac(e.donem)}</td><td>${dolar(e.beklenti)}</td><td>${dolar(e.gerceklesen)}</td><td class="${ok ? "art" : ok === false ? "eks" : ""}">${ok ? t("kr.asti") : ok === false ? t("kr.kacirdi") : ""}</td></tr>`; }).join("")}</table>` : `<div class="not">${t("kr.veriYok")}</div>`}
      <h4>${t("kr.analist")}</h4>
      ${satir(t("kr.gorus"), kac(gorus))}
      ${an ? `<div class="not">${kac(anSayi ? t("kr.analistSayi", { n: anSayi[1] }) : an)}</div>` : ""}
      ${satir(t("kr.hedef"), `${dolar(m.hedef_fiyat)} ${!yok(m.hedef_uzaklik) ? yz(m.hedef_uzaklik) : ""}`)}
      <div class="not" style="margin-top:12px">${t("kr.kaynak")}</div>`;
  }

  // ------------------------------------------------------------ kart aç/kapa
  const baslikYaz = () => { $("#yanBaslik").textContent = acik === "pozisyon" ? t("pz.baslik") : acik === "karne" ? t("kr.baslik") : ""; };
  function ac(ad) {
    acik = acik === ad ? null : ad;
    $("#yanKart").classList.toggle("acik", !!acik);
    $("#pozisyonBtn").classList.toggle("aktif", acik === "pozisyon");
    $("#karneBtn").classList.toggle("aktif", acik === "karne");
    baslikYaz();
    if (grafik) { grafik.boyutla(); grafik.ciz(); }
    yenile();
  }
  function yenile() {
    if (!acik || !secili) return;
    if (acik === "pozisyon") pozisyonCiz(); else karneCiz();
  }
  window.yanKartYenile = yenile;
  // grafik verisi gelince giriş fiyatı son kapanışla güncellensin
  window.yanKartVeriGeldi = () => { if (acik === "pozisyon" && !document.activeElement?.closest?.("#yanKart")) pozisyonCiz(); };

  // dil değişince açık kart yeniden çizilsin (karne verisi önbellekten gelir; pozisyonda yazılan giriş/stop korunur)
  document.addEventListener("dilDegisti", () => {
    baslikYaz();
    if (!acik || !secili) return;
    if (acik === "pozisyon") pozisyonCiz(sonGirdi && sonGirdi.sembol === secili.sembol ? sonGirdi : null);
    else karneCiz();
  });

  document.addEventListener("DOMContentLoaded", () => {
    $("#pozisyonBtn").onclick = () => ac("pozisyon");
    $("#karneBtn").onclick = () => ac("karne");
    $("#yanKapat").onclick = () => ac(acik);
  });
})();
