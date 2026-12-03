// Kendi mum grafiğimiz — dış kütüphane yok, sadece <canvas>.
// Mum + hacim + SMA20/50/200 + Bollinger, RSI ve MACD panelleri,
// tekerlekle yakınlaştırma, sürükleyerek kaydırma, imleç (crosshair) ve lejant.
"use strict";

const RENK = {
  arka: "#131722", izgara: "#1e222d", ayrac: "#2a2e39", eksen: "#787b86", yazi: "#d1d4dc",
  arti: "#9598a1", yuk: "#26a69a", dus: "#ef5350",
  sma20: "#f5c542", sma50: "#2962ff", sma200: "#e040fb", bb: "#7e57c2",
  ema5: "#00bcd4", ema22: "#ff7043",
  rsi: "#7e57c2", macd: "#2962ff", sinyal: "#ff6d00",
};
const SAG = 74, ALT = 26;
i18nEkle({
  en: { "g.aylar": "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec", "g.yukleniyor": "Loading…",
    "g.yukselis": "▲ Uptrend", "g.dusus": "▼ Downtrend", "g.buMumda": "(crossed on this bar)", "g.mumdur": "({n} bars)",
    "g.A": "O", "g.Y": "H", "g.D": "L", "g.K": "C", "g.hacim": "Vol", "g.al": "BUY", "g.sat": "SELL" },
  tr: { "g.aylar": "Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara", "g.yukleniyor": "Yükleniyor…",
    "g.yukselis": "▲ Yükseliş trendi", "g.dusus": "▼ Düşüş trendi", "g.buMumda": "(bu mumda kesişim)", "g.mumdur": "({n} mumdur)",
    "g.A": "A", "g.Y": "Y", "g.D": "D", "g.K": "K", "g.hacim": "Hacim", "g.al": "AL", "g.sat": "SAT" },
});
const ay = (i) => t("g.aylar").split(" ")[i];

// ------------------------------------------------------------- göstergeler
function sma(x, n) {
  const o = new Array(x.length).fill(null); let t = 0;
  for (let i = 0; i < x.length; i++) {
    t += x[i]; if (i >= n) t -= x[i - n];
    if (i >= n - 1) o[i] = t / n;
  }
  return o;
}
function ema(x, n) {
  const k = 2 / (n + 1), o = [x[0]];
  for (let i = 1; i < x.length; i++) o.push(x[i] * k + o[i - 1] * (1 - k));
  return o;
}
function emaSeri(x, n) {
  const e = ema(x, n);
  return e.map((v, i) => (i < n - 1 ? null : v));
}
// EMA5 / EMA22 kesişimleri: yon +1 = 5, 22'yi yukarı kesti (AL), −1 = aşağı kesti (SAT)
function kesisimler(h, y) {
  const l = [];
  for (let i = 1; i < h.length; i++) {
    if (h[i] === null || y[i] === null || h[i - 1] === null || y[i - 1] === null) continue;
    const once = h[i - 1] - y[i - 1], simdi = h[i] - y[i];
    if (once <= 0 && simdi > 0) l.push({ i, yon: 1 });
    else if (once >= 0 && simdi < 0) l.push({ i, yon: -1 });
  }
  return l;
}
function rsi(c, n = 14) {
  const o = new Array(c.length).fill(null);
  if (c.length <= n) return o;
  let g = 0, l = 0;
  for (let i = 1; i <= n; i++) { const d = c[i] - c[i - 1]; g += Math.max(d, 0); l += Math.max(-d, 0); }
  g /= n; l /= n;
  const r = () => (l === 0 ? 100 : 100 - 100 / (1 + g / l));
  o[n] = r();
  for (let i = n + 1; i < c.length; i++) {          // Wilder yumuşatma
    const d = c[i] - c[i - 1];
    g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n;
    o[i] = r();
  }
  return o;
}
function bollinger(c, n = 20, k = 2) {
  const m = sma(c, n), ust = [], alt = [];
  for (let i = 0; i < c.length; i++) {
    if (m[i] === null) { ust.push(null); alt.push(null); continue; }
    let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j] - m[i]) ** 2;
    const sd = Math.sqrt(s / n); ust.push(m[i] + k * sd); alt.push(m[i] - k * sd);
  }
  return { orta: m, ust, alt };
}
function macd(c) {
  const e12 = ema(c, 12), e26 = ema(c, 26);
  const hat = e12.map((v, i) => v - e26[i]), sin = ema(hat, 9);
  const gizle = (a) => a.map((v, i) => (i < 33 ? null : v));   // ısınma dönemini çizme
  return { hat: gizle(hat), sinyal: gizle(sin), hist: gizle(hat.map((v, i) => v - sin[i])) };
}

// ------------------------------------------------------------- yardımcılar
function guzelAdim(aralik, hedef) {
  const ham = aralik / Math.max(hedef, 1), us = 10 ** Math.floor(Math.log10(ham)), f = ham / us;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * us;
}
function fmt(v, ondalik) {
  if (v === null || v === undefined || isNaN(v)) return "—";
  const a = Math.abs(v), d = ondalik ?? (a >= 10000 ? 0 : a < 1 ? 4 : 2);
  return v.toLocaleString(LOC(), { minimumFractionDigits: d, maximumFractionDigits: d });
}
function hacimFmt(v) {
  return v >= 1e9 ? (v / 1e9).toFixed(2) + "B" : v >= 1e6 ? (v / 1e6).toFixed(2) + "M"
    : v >= 1e3 ? (v / 1e3).toFixed(1) + "K" : String(Math.round(v));
}
const iki = (n) => String(n).padStart(2, "0");
const tarih = (t) => new Date(t * 1000);   // t zaten borsa saatine kaydırılmış; UTC alanlarıyla okunur

// ------------------------------------------------------------- grafik
class Grafik {
  constructor(kap) {
    this.kap = kap;
    this.cv = document.createElement("canvas");
    this.cv.style.cssText = "display:block;width:100%;height:100%;cursor:crosshair;touch-action:none";
    kap.appendChild(this.cv);
    this.cx = this.cv.getContext("2d");
    this.goster = { sma20: true, sma50: true, sma200: true, bb: false, ema: true, kesisim: true,
                    hacim: true, rsi: true, macd: true };
    try { Object.assign(this.goster, JSON.parse(localStorage.getItem("gosterge") || "{}")); } catch { /* yok say */ }
    this.seviyeler = []; this.fare = null; this.d = null; this.mesaj = t("g.yukleniyor");
    this.W = 0; this.H = 0;

    const cv = this.cv;
    cv.addEventListener("wheel", (e) => {
      e.preventDefault(); if (!this.d) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {      // trackpad yatay kaydırma
        this.son += e.deltaX / this.barW(); this.sinirla();
      } else this.yakinlas(Math.exp(e.deltaY * 0.0015), e.offsetX);
      this.ciz();
    }, { passive: false });
    // Önce çizim katmanına sorulur (çizim aracı, çizim seçme/taşıma, alarm sürükleme);
    // katman işlemezse grafik kaydırılır.
    cv.addEventListener("pointerdown", (e) => {
      if (!this.d || e.button !== 0) return;
      cv.setPointerCapture(e.pointerId);
      if (this.katman && this.katman.asagi(e.offsetX, e.offsetY, e)) { this.imlecGuncelle(e); this.ciz(); return; }
      this.surukle = { x: e.offsetX, son: this.son }; cv.style.cursor = "grabbing";
    });
    cv.addEventListener("pointerup", (e) => {
      if (this.katman && this.katman.yukari(e.offsetX, e.offsetY, e)) this.ciz();
      this.surukle = null; this.imlecGuncelle(e);
    });
    cv.addEventListener("pointermove", (e) => {
      this.fare = { x: e.offsetX, y: e.offsetY };
      if (this.d && this.katman && this.katman.hareket(e.offsetX, e.offsetY, e)) {
        /* katman işledi */
      } else if (this.surukle) {
        this.son = this.surukle.son - (e.offsetX - this.surukle.x) / this.barW(); this.sinirla();
      }
      this.imlecGuncelle(e);
      this.ciz();
    });
    cv.addEventListener("pointerleave", () => { this.fare = null; this.ciz(); });
    cv.addEventListener("dblclick", (e) => {
      if (this.katman && this.katman.cift(e.offsetX, e.offsetY)) { this.ciz(); return; }
      this.sifirla(); this.ciz();
    });

    this.ro = new ResizeObserver(() => this.boyutla());
    this.ro.observe(kap);
  }

  yok() { this.ro.disconnect(); this.cv.remove(); }

  imlecGuncelle(e) {
    if (this.surukle) { this.cv.style.cursor = "grabbing"; return; }
    const st = this.d && this.katman ? this.katman.imlecStili(e.offsetX, e.offsetY) : null;
    this.cv.style.cursor = st || "crosshair";
  }

  boyutla() {
    const r = this.kap.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    this.W = r.width; this.H = r.height;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ciz();
  }

  yukle(d, baslik) {
    this.d = d; this.baslik = baslik; this.mesaj = null;
    const c = d.c;
    this.ind = { sma20: sma(c, 20), sma50: sma(c, 50), sma200: sma(c, 200),
                 bb: bollinger(c), rsi: rsi(c), macd: macd(c),
                 ema5: emaSeri(c, 5), ema22: emaSeri(c, 22) };
    this.ind.kesisim = kesisimler(this.ind.ema5, this.ind.ema22);
    if (this.katman) this.katman.veriDegisti();
    this.sifirla(); this.ciz();
  }
  durumMesaji(m) { this.d = null; this.mesaj = m; this.ciz(); }

  // ---- görünüm: 'son' sağ kenarın bar indeksi (ondalıklı), 'sayi' görünen bar adedi
  sifirla() {
    if (!this.d) return;
    const n = this.d.c.length;
    this.sayi = Math.min(n + 5, this.d.gun_ici ? 160 : 180);
    this.son = n + 4; this.sinirla();
  }
  barW() { return (this.W - SAG) / this.sayi; }
  sinirla() {
    const n = this.d.c.length;
    this.sayi = Math.max(12, Math.min(this.sayi, n + 40));
    this.son = Math.max(Math.min(8, n), Math.min(this.son, n + this.sayi * 0.6));
  }
  yakinlas(f, mx) {
    const pw = this.W - SAG, w = pw / this.sayi;
    const i = this.son - (pw - mx) / w;               // imlecin altındaki bar sabit kalsın
    this.sayi *= f; this.sinirla();
    this.son = i + (pw - mx) / (pw / this.sayi); this.sinirla();
  }
  x(i) { const pw = this.W - SAG; return pw - (this.son - i - 0.5) * this.barW(); }
  idx(x) { const pw = this.W - SAG; return Math.floor(this.son - (pw - x) / this.barW()); }

  paneller() {
    const ph = this.H - ALT, alt = [];
    if (this.goster.rsi) alt.push("rsi");
    if (this.goster.macd) alt.push("macd");
    const ah = alt.length ? Math.max(70, ph * (alt.length === 2 ? 0.17 : 0.22)) : 0;
    const p = [{ ad: "ana", y: 0, h: ph - ah * alt.length }];
    alt.forEach((ad, k) => p.push({ ad, y: p[0].h + k * ah, h: ah }));
    return p;
  }

  // -------------------------------------------------------------- çizim
  ciz() {
    const cx = this.cx, W = this.W, H = this.H;
    if (!W || !H) return;
    cx.fillStyle = RENK.arka; cx.fillRect(0, 0, W, H);
    if (!this.d) {
      cx.fillStyle = RENK.eksen; cx.font = "14px -apple-system,sans-serif"; cx.textAlign = "center";
      cx.fillText(this.mesaj || "", W / 2, H / 2); return;
    }
    const d = this.d, n = d.c.length, pw = W - SAG, w = this.barW();
    const i0 = Math.max(0, Math.floor(this.son - this.sayi) - 1), i1 = Math.min(n - 1, Math.ceil(this.son));
    const P = this.paneller();

    // ölçekler
    for (const p of P) {
      let lo = Infinity, hi = -Infinity;
      const ekle = (v) => { if (v !== null && v !== undefined && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
      if (p.ad === "ana") {
        for (let i = i0; i <= i1; i++) {
          ekle(d.l[i]); ekle(d.h[i]);
          if (this.goster.bb) { ekle(this.ind.bb.ust[i]); ekle(this.ind.bb.alt[i]); }
        }
        if (lo === Infinity) { lo = d.l[n - 1]; hi = d.h[n - 1]; }
        const pad = (hi - lo || hi * 0.01) * 0.06;
        p.min = lo - pad; p.max = hi + pad;
        p.ust = p.y + 42; p.alt = p.y + p.h * (this.goster.hacim ? 0.8 : 1) - 6;
      } else if (p.ad === "rsi") {
        p.min = 0; p.max = 100; p.ust = p.y + 18; p.alt = p.y + p.h - 4;
      } else {
        for (let i = i0; i <= i1; i++) { ekle(this.ind.macd.hat[i]); ekle(this.ind.macd.sinyal[i]); ekle(this.ind.macd.hist[i]); }
        if (lo === Infinity) { lo = -1; hi = 1; }
        const pad = (hi - lo || 1) * 0.08; p.min = lo - pad; p.max = hi + pad;
        p.ust = p.y + 18; p.alt = p.y + p.h - 4;
      }
      p.yv = (v) => p.alt - ((v - p.min) / (p.max - p.min)) * (p.alt - p.ust);
      p.vy = (y) => p.min + ((p.alt - y) / (p.alt - p.ust)) * (p.max - p.min);
    }

    this.anaP = P[0];

    // zaman ekseni etiketleri + dikey ızgara
    const etiketler = this.zamanEtiketleri(i0, i1, pw);
    cx.strokeStyle = RENK.izgara; cx.lineWidth = 1;
    for (const e of etiketler) { const xx = Math.round(this.x(e.i)) + 0.5; cx.beginPath(); cx.moveTo(xx, 0); cx.lineTo(xx, H - ALT); cx.stroke(); }

    // her panel
    for (const p of P) {
      // yatay ızgara + fiyat ekseni
      const adim = p.ad === "rsi" ? 10 : guzelAdim(p.max - p.min, Math.max(2, (p.alt - p.ust) / 45));
      const izler = [];
      if (p.ad === "rsi") izler.push(30, 50, 70);
      else for (let k = Math.ceil(p.min / adim); k * adim <= p.max; k++) izler.push(k === 0 ? 0 : k * adim);
      cx.font = "11px -apple-system,sans-serif"; cx.textAlign = "left"; cx.textBaseline = "middle";
      for (const v of izler) {
        const yy = Math.round(p.yv(v)) + 0.5;
        if (yy < p.y + 6 || yy > p.y + p.h - 4) continue;
        cx.strokeStyle = RENK.izgara; cx.beginPath(); cx.moveTo(0, yy); cx.lineTo(pw, yy); cx.stroke();
        cx.fillStyle = RENK.eksen; cx.fillText(fmt(v, p.ad === "rsi" ? 0 : adim < 1 ? (adim < 0.1 ? 3 : 2) : (p.ad === "ana" && p.max < 10000 ? 2 : 0)), pw + 6, yy);
      }

      cx.save(); cx.beginPath(); cx.rect(0, p.y, pw, p.h); cx.clip();
      if (p.ad === "ana") {
        this.anaPanel(p, i0, i1, w);
        if (this.katman) {   // hatalı bir çizim grafiğin geri kalanını bozmasın
          cx.save();
          try { this.katman.ciz(cx); } catch (err) { console.error("çizim hatası:", err); }
          cx.restore();
        }
      }
      else if (p.ad === "rsi") this.rsiPanel(p, i0, i1);
      else this.macdPanel(p, i0, i1, w);
      cx.restore();

      // ayraç
      cx.strokeStyle = RENK.ayrac; cx.beginPath(); cx.moveTo(0, p.y + p.h + 0.5); cx.lineTo(W, p.y + p.h + 0.5); cx.stroke();
    }
    cx.strokeStyle = RENK.ayrac; cx.beginPath(); cx.moveTo(pw + 0.5, 0); cx.lineTo(pw + 0.5, H); cx.stroke();

    // zaman ekseni yazıları
    cx.fillStyle = RENK.eksen; cx.textAlign = "center"; cx.textBaseline = "middle";
    for (const e of etiketler) {
      cx.font = e.kalin ? "bold 11px -apple-system,sans-serif" : "11px -apple-system,sans-serif";
      cx.fillText(e.yazi, this.x(e.i), H - ALT / 2);
    }

    // seviye etiketleri (son fiyat, stop, hedef) sağ eksende
    const ana = P[0];
    const sonF = d.c[n - 1], sonR = sonF >= d.o[n - 1] ? RENK.yuk : RENK.dus;
    const ekSev = this.katman ? this.katman.eksenEtiketleri() : [];
    for (const s of [...this.seviyeler, ...ekSev, { f: sonF, renk: sonR }]) {
      const yy = ana.yv(s.f); if (yy < ana.y || yy > ana.y + ana.h) continue;
      this.eksenEtiketi(yy, fmt(s.f), s.renk);
    }

    this.imlec(P, n);
    this.lejant(P, n);
  }

  anaPanel(p, i0, i1, w) {
    const cx = this.cx, d = this.d, g = this.goster, pw = this.W - SAG;
    // hacim
    if (g.hacim) {
      let vmax = 0; for (let i = i0; i <= i1; i++) vmax = Math.max(vmax, d.v[i]);
      const taban = p.y + p.h, yuk = p.h * 0.18;
      for (let i = i0; i <= i1; i++) {
        const hh = vmax ? (d.v[i] / vmax) * yuk : 0;
        cx.fillStyle = (d.c[i] >= d.o[i] ? RENK.yuk : RENK.dus) + "55";
        cx.fillRect(this.x(i) - Math.max(1, w * 0.8) / 2, taban - hh, Math.max(1, w * 0.8), hh);
      }
    }
    // Bollinger
    if (g.bb) {
      const b = this.ind.bb;
      cx.fillStyle = "rgba(126,87,194,0.08)"; cx.beginPath(); let basla = true;
      for (let i = i0; i <= i1; i++) if (b.ust[i] !== null) { const xx = this.x(i), yy = p.yv(b.ust[i]); basla ? cx.moveTo(xx, yy) : cx.lineTo(xx, yy); basla = false; }
      for (let i = i1; i >= i0; i--) if (b.alt[i] !== null) cx.lineTo(this.x(i), p.yv(b.alt[i]));
      cx.fill();
      this.cizgi(b.ust, p, i0, i1, RENK.bb, 1); this.cizgi(b.alt, p, i0, i1, RENK.bb, 1); this.cizgi(b.orta, p, i0, i1, RENK.bb + "99", 1);
    }
    // seviyeler (stop / hedef) ve son fiyat çizgisi
    cx.setLineDash([4, 4]); cx.lineWidth = 1;
    const n = d.c.length;
    for (const s of [...this.seviyeler, { f: d.c[n - 1], renk: d.c[n - 1] >= d.o[n - 1] ? RENK.yuk : RENK.dus }]) {
      const yy = Math.round(p.yv(s.f)) + 0.5;
      cx.strokeStyle = s.renk; cx.beginPath(); cx.moveTo(0, yy); cx.lineTo(pw, yy); cx.stroke();
      if (s.ad) { cx.fillStyle = s.renk; cx.font = "11px -apple-system,sans-serif"; cx.textAlign = "right"; cx.textBaseline = "bottom"; cx.fillText(s.ad, pw - 6, yy - 2); }
    }
    cx.setLineDash([]);
    // mumlar
    const gov = Math.max(1, Math.min(w * 0.72, w - 1));
    for (let i = i0; i <= i1; i++) {
      const xx = Math.round(this.x(i)), yuk = d.c[i] >= d.o[i];
      cx.strokeStyle = cx.fillStyle = yuk ? RENK.yuk : RENK.dus;
      cx.beginPath(); cx.moveTo(xx + 0.5, p.yv(d.h[i])); cx.lineTo(xx + 0.5, p.yv(d.l[i])); cx.stroke();
      const y1 = p.yv(Math.max(d.o[i], d.c[i])), y2 = p.yv(Math.min(d.o[i], d.c[i]));
      if (gov > 2) cx.fillRect(Math.round(xx - gov / 2) + 0.5, y1, Math.round(gov), Math.max(1, y2 - y1));
    }
    // ortalamalar
    if (g.sma20) this.cizgi(this.ind.sma20, p, i0, i1, RENK.sma20, 1.4);
    if (g.sma50) this.cizgi(this.ind.sma50, p, i0, i1, RENK.sma50, 1.4);
    if (g.sma200) this.cizgi(this.ind.sma200, p, i0, i1, RENK.sma200, 1.6);
    if (g.ema) this.emaTrend(p, i0, i1);
    if (g.kesisim) this.kesisimIsaretleri(p, i0, i1, w);
  }

  // EMA 5/22: iki çizgi + aralarında trend bandı (5 > 22 yeşil, 5 < 22 kırmızı)
  emaTrend(p, i0, i1) {
    const cx = this.cx, h = this.ind.ema5, y = this.ind.ema22;
    for (let i = Math.max(i0, 1); i <= i1; i++) {
      if (h[i - 1] === null || y[i - 1] === null || h[i] === null || y[i] === null) continue;
      const x0 = this.x(i - 1), x1 = this.x(i);
      cx.fillStyle = h[i] >= y[i] ? "rgba(38,166,154,0.16)" : "rgba(239,83,80,0.16)";
      cx.beginPath();
      cx.moveTo(x0, p.yv(h[i - 1])); cx.lineTo(x1, p.yv(h[i]));
      cx.lineTo(x1, p.yv(y[i])); cx.lineTo(x0, p.yv(y[i - 1]));
      cx.closePath(); cx.fill();
    }
    this.cizgi(y, p, i0, i1, RENK.ema22, 1.6);
    this.cizgi(h, p, i0, i1, RENK.ema5, 1.4);
  }

  // 5/22 kesişim işaretleri: yukarı kesişim mumun altında ▲ AL, aşağı kesişim üstünde ▼ SAT
  kesisimIsaretleri(p, i0, i1, w) {
    const cx = this.cx, d = this.d, b = Math.max(5, Math.min(8, w * 0.6));
    cx.font = "bold 10px -apple-system,sans-serif"; cx.textAlign = "center";
    for (const k of this.ind.kesisim) {
      if (k.i < i0 || k.i > i1) continue;
      const xx = this.x(k.i), al = k.yon > 0;
      const renk = al ? RENK.yuk : RENK.dus;
      const uc = al ? p.yv(d.l[k.i]) + 6 : p.yv(d.h[k.i]) - 6;      // üçgenin sivri ucu muma bakar
      const taban = al ? uc + b * 1.4 : uc - b * 1.4;
      cx.fillStyle = renk; cx.beginPath();
      cx.moveTo(xx, uc); cx.lineTo(xx - b, taban); cx.lineTo(xx + b, taban); cx.closePath(); cx.fill();
      if (w >= 4) {
        cx.textBaseline = al ? "top" : "bottom";
        cx.fillText(al ? t("g.al") : t("g.sat"), xx, al ? taban + 2 : taban - 2);
      }
    }
  }

  rsiPanel(p, i0, i1) {
    const cx = this.cx, pw = this.W - SAG;
    cx.fillStyle = "rgba(126,87,194,0.07)"; cx.fillRect(0, p.yv(70), pw, p.yv(30) - p.yv(70));
    cx.setLineDash([3, 4]); cx.strokeStyle = RENK.eksen + "aa"; cx.lineWidth = 1;
    for (const v of [30, 70]) { const yy = Math.round(p.yv(v)) + 0.5; cx.beginPath(); cx.moveTo(0, yy); cx.lineTo(pw, yy); cx.stroke(); }
    cx.setLineDash([]);
    this.cizgi(this.ind.rsi, p, i0, i1, RENK.rsi, 1.4);
  }

  macdPanel(p, i0, i1, w) {
    const cx = this.cx, m = this.ind.macd, sifir = p.yv(0), gov = Math.max(1, w * 0.6);
    for (let i = i0; i <= i1; i++) {
      const v = m.hist[i]; if (v === null) continue;
      const once = m.hist[i - 1] ?? v;
      cx.fillStyle = v >= 0 ? (v >= once ? "#26a69a" : "#b2dfdb") : (v <= once ? "#ef5350" : "#ffcdd2");
      const yy = p.yv(v); cx.fillRect(this.x(i) - gov / 2, Math.min(yy, sifir), gov, Math.max(1, Math.abs(yy - sifir)));
    }
    this.cizgi(m.hat, p, i0, i1, RENK.macd, 1.3);
    this.cizgi(m.sinyal, p, i0, i1, RENK.sinyal, 1.3);
  }

  cizgi(a, p, i0, i1, renk, kalinlik) {
    const cx = this.cx; cx.strokeStyle = renk; cx.lineWidth = kalinlik; cx.beginPath();
    let ilk = true;
    for (let i = i0; i <= i1; i++) {
      if (a[i] === null || a[i] === undefined) { ilk = true; continue; }
      const xx = this.x(i), yy = p.yv(a[i]);
      ilk ? cx.moveTo(xx, yy) : cx.lineTo(xx, yy); ilk = false;
    }
    cx.stroke(); cx.lineWidth = 1;
  }

  zamanEtiketleri(i0, i1, pw) {
    const t = this.d.t, gi = this.d.gun_ici;
    const rutbe = (i) => {
      if (i === 0) return 6;
      const a = tarih(t[i - 1]), b = tarih(t[i]);
      if (a.getUTCFullYear() !== b.getUTCFullYear()) return b.getUTCFullYear() % 5 === 0 ? 7 : 6;
      if (a.getUTCMonth() !== b.getUTCMonth()) return b.getUTCMonth() % 3 === 0 ? 5 : 4;
      if (a.getUTCDate() !== b.getUTCDate())
        return (b.getUTCDay() < a.getUTCDay() || t[i] - t[i - 1] >= 7 * 86400) ? 3 : 2;
      return b.getUTCHours() !== a.getUTCHours() ? 1 : 0;
    };
    const r = []; for (let i = Math.max(1, i0); i <= i1; i++) r.push([i, rutbe(i)]);
    let esik = 7;
    for (let L = 1; L <= 7; L++) if (r.filter(([, k]) => k >= L).length * 80 <= pw) { esik = L; break; }
    const sonuc = []; let sonX = -1e9;
    for (const [i, k] of r) {
      if (k < esik) continue;
      const xx = this.x(i); if (xx - sonX < 60 || xx < 20 || xx > pw - 20) continue;
      const b = tarih(t[i]);
      const yazi = k >= 6 ? String(b.getUTCFullYear())
        : k >= 4 ? ay(b.getUTCMonth())
        : k >= 2 ? (gi ? `${b.getUTCDate()} ${ay(b.getUTCMonth())}` : String(b.getUTCDate()))
        : `${iki(b.getUTCHours())}:${iki(b.getUTCMinutes())}`;
      sonuc.push({ i, yazi, kalin: k >= 6 || (gi && k >= 2) }); sonX = xx;
    }
    return sonuc;
  }

  tarihYazi(i) {
    const b = tarih(this.d.t[i]), p = this.d.periyot;
    const g = `${b.getUTCDate()} ${ay(b.getUTCMonth())} ${b.getUTCFullYear()}`;
    if (this.d.gun_ici) return `${g}  ${iki(b.getUTCHours())}:${iki(b.getUTCMinutes())}`;
    if (p === "M") return `${ay(b.getUTCMonth())} ${b.getUTCFullYear()}`;
    return g;
  }

  eksenEtiketi(yy, yazi, renk) {
    const cx = this.cx, pw = this.W - SAG;
    cx.fillStyle = renk; cx.fillRect(pw + 1, yy - 9, SAG - 2, 18);
    cx.fillStyle = "#fff"; cx.font = "11px -apple-system,sans-serif"; cx.textAlign = "left"; cx.textBaseline = "middle";
    cx.fillText(yazi, pw + 6, yy);
  }

  imlec(P, n) {
    const f = this.fare; if (!f || f.x > this.W - SAG || f.y > this.H - ALT) return;
    const cx = this.cx, pw = this.W - SAG;
    const i = Math.max(0, Math.min(n - 1, this.idx(f.x))), xx = Math.round(this.x(i)) + 0.5;
    cx.setLineDash([4, 4]); cx.strokeStyle = RENK.arti; cx.lineWidth = 1;
    cx.beginPath(); cx.moveTo(xx, 0); cx.lineTo(xx, this.H - ALT); cx.stroke();
    cx.beginPath(); cx.moveTo(0, Math.round(f.y) + 0.5); cx.lineTo(pw, Math.round(f.y) + 0.5); cx.stroke();
    cx.setLineDash([]);
    const p = P.find((q) => f.y >= q.y && f.y < q.y + q.h);
    if (p) this.eksenEtiketi(f.y, fmt(p.vy(f.y), p.ad === "rsi" ? 1 : undefined), "#363a45");
    const yazi = this.tarihYazi(i);
    cx.font = "11px -apple-system,sans-serif"; const tw = cx.measureText(yazi).width + 14;
    const lx = Math.max(0, Math.min(pw - tw, xx - tw / 2));
    cx.fillStyle = "#363a45"; cx.fillRect(lx, this.H - ALT + 2, tw, ALT - 4);
    cx.fillStyle = "#fff"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(yazi, lx + tw / 2, this.H - ALT / 2);
  }

  lejant(P, n) {
    const cx = this.cx, d = this.d, g = this.goster;
    const i = this.fare && this.fare.x < this.W - SAG ? Math.max(0, Math.min(n - 1, this.idx(this.fare.x))) : n - 1;
    const parca = (x, y, dizi) => {
      cx.font = "12px -apple-system,sans-serif"; cx.textAlign = "left"; cx.textBaseline = "middle";
      for (const [yazi, renk, kalin] of dizi) {
        cx.font = (kalin ? "bold " : "") + "12px -apple-system,sans-serif";
        cx.fillStyle = renk; cx.fillText(yazi, x, y); x += cx.measureText(yazi).width + 6;
      }
      return x;
    };
    const once = i > 0 ? d.c[i - 1] : d.o[i], deg = d.c[i] - once, yuz = (deg / once) * 100;
    const r = d.c[i] >= d.o[i] ? RENK.yuk : RENK.dus, s = RENK.eksen;
    parca(8, 11, [[this.baslik, RENK.yazi, true], [t("g.A"), s], [fmt(d.o[i]), r], [t("g.Y"), s], [fmt(d.h[i]), r], [t("g.D"), s], [fmt(d.l[i]), r],
      [t("g.K"), s], [fmt(d.c[i]), r], [`${deg >= 0 ? "+" : ""}${fmt(deg, Math.abs(d.c[i]) < 1 ? 4 : 2)} (${deg >= 0 ? "+" : ""}${fmt(yuz, 2)}%)`, r],
      ...(g.hacim ? [[t("g.hacim"), s], [hacimFmt(d.v[i]), RENK.yazi]] : [])]);
    const ma = [];
    if (g.sma20) ma.push(["SMA20", RENK.sma20], [fmt(this.ind.sma20[i]), RENK.sma20]);
    if (g.sma50) ma.push(["SMA50", RENK.sma50], [fmt(this.ind.sma50[i]), RENK.sma50]);
    if (g.sma200) ma.push(["SMA200", RENK.sma200], [fmt(this.ind.sma200[i]), RENK.sma200]);
    if (g.bb) ma.push(["BB 20 2", RENK.bb], [`${fmt(this.ind.bb.ust[i])} / ${fmt(this.ind.bb.alt[i])}`, RENK.bb]);
    if (g.ema || g.kesisim) {
      const e5 = this.ind.ema5[i], e22 = this.ind.ema22[i];
      if (g.ema) ma.push(["EMA5", RENK.ema5], [fmt(e5), RENK.ema5], ["EMA22", RENK.ema22], [fmt(e22), RENK.ema22]);
      if (e5 !== null && e22 !== null) {
        // trendin hangi kesişimden beri sürdüğü
        const son = this.ind.kesisim.filter((k) => k.i <= i).at(-1);
        const kac = son ? i - son.i : null;
        ma.push(e5 >= e22 ? [t("g.yukselis"), RENK.yuk, true] : [t("g.dusus"), RENK.dus, true]);
        if (kac !== null) ma.push([kac === 0 ? t("g.buMumda") : t("g.mumdur", { n: kac }), RENK.eksen]);
      }
    }
    if (ma.length) parca(8, 28, ma);
    for (const p of P.slice(1)) {
      if (p.ad === "rsi") parca(8, p.y + 10, [["RSI 14", s], [fmt(this.ind.rsi[i], 1), RENK.rsi]]);
      else { const m = this.ind.macd; parca(8, p.y + 10, [["MACD 12 26 9", s], [fmt(m.hist[i]), m.hist[i] >= 0 ? RENK.yuk : RENK.dus], [fmt(m.hat[i]), RENK.macd], [fmt(m.sinyal[i]), RENK.sinyal]]); }
    }
  }
}
window.Grafik = Grafik;
