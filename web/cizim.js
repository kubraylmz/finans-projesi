// Çizim araçları + fiyat alarmı katmanı (grafik.js'in ana paneli üzerinde çalışır).
// Noktalar {t: zaman (sn), p: fiyat} olarak saklanır; böylece periyot değişse de
// çizim aynı tarih/fiyatta kalır. Her hissenin çizimleri tarayıcıda (localStorage) tutulur.
"use strict";

const FIB_SEV = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618];
const FIBU_SEV = [0, 0.382, 0.618, 1, 1.272, 1.618, 2, 2.618];
const FIB_RENKLER = ["#787b86", "#f23645", "#ff9800", "#4caf50", "#089981", "#00bcd4", "#787b86", "#2962ff", "#e91e63"];
// 0 = serbest (fırça), diğerleri tıklanacak nokta sayısı
const NOKTA_SAYISI = {
  trend: 2, isin: 2, uzatilmis: 2, ok: 2, yatay: 1, yatayIsin: 1, dikey: 1, kanal: 3,
  fib: 2, fibUzatma: 3, xabcd: 5, abcd: 4, basomuz: 7, elliott: 6,
  uzun: 2, kisa: 2, fiyatAraligi: 2, tarihAraligi: 2, tarihFiyat: 2,
  dikdortgen: 2, elips: 2, ucgen: 3, metin: 1, simge: 1, firca: 0, vurgulayici: 0,
  cetvel: 2, yakinlastir: 2, alarm: 1,
};
const VARS_RENK = {
  fib: "#787b86", fibUzatma: "#787b86", abcd: "#089981", basomuz: "#ff9800", elliott: "#2962ff",
  firca: "#f5c542", vurgulayici: "#f5c542", metin: "#d1d4dc", simge: "#d1d4dc", dikdortgen: "#9c27b0",
  elips: "#00bcd4", ucgen: "#e91e63", cetvel: "#2962ff", yakinlastir: "#9598a1",
};
const RENK_PALET = ["#2962ff", "#f23645", "#089981", "#f5c542", "#ff9800", "#9c27b0", "#00bcd4", "#d1d4dc"];

function alfa(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function segMesafe(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
  let u = L ? ((px - x1) * dx + (py - y1) * dy) / L : 0;
  u = Math.max(0, Math.min(1, u));
  return Math.hypot(px - x1 - u * dx, py - y1 - u * dy);
}
function poligonIci(pl, x, y) {
  let ic = false;
  for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
    const a = pl[i], b = pl[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) ic = !ic;
  }
  return ic;
}
i18nEkle({
  en: { "c.g": "d", "c.s": "h", "c.dk": "m", "c.solOmuz": "Left shoulder", "c.bas": "Head", "c.sagOmuz": "Right shoulder",
    "c.hedef": "Target", "c.stop": "Stop", "c.uzun": "Long", "c.kisa": "Short", "c.giris": "Entry", "c.adet": "{n} sh",
    "c.metin": "Text:", "c.alarm": "🔔 Alert {yon} {f} — drag to move", "c.alarmSil": "Delete alert", "c.renk": "Color",
    "c.boyut": "Size", "c.kalinlik": "Thickness", "c.metinDuzenle": "Edit text", "c.kilitAc": "Unlock",
    "c.kilitle": "Lock this drawing", "c.kopyala": "Duplicate", "c.sil": "Delete (Del)" },
  tr: { "c.g": "g", "c.s": "s", "c.dk": "dk", "c.solOmuz": "Sol omuz", "c.bas": "Baş", "c.sagOmuz": "Sağ omuz",
    "c.hedef": "Hedef", "c.stop": "Stop", "c.uzun": "Uzun", "c.kisa": "Kısa", "c.giris": "Giriş", "c.adet": "{n} adet",
    "c.metin": "Metin:", "c.alarm": "🔔 Alarm {yon} {f} — sürükleyerek taşı", "c.alarmSil": "Alarmı sil", "c.renk": "Renk",
    "c.boyut": "Boyut", "c.kalinlik": "Kalınlık", "c.metinDuzenle": "Metni düzenle", "c.kilitAc": "Kilidi aç",
    "c.kilitle": "Bu çizimi kilitle", "c.kopyala": "Kopyala", "c.sil": "Sil (Delete)" },
});
function sureYazi(sn) {
  const g = Math.floor(sn / 86400), s = Math.floor((sn % 86400) / 3600), d = Math.floor((sn % 3600) / 60);
  if (g >= 1) return g + t("c.g") + (s ? " " + s + t("c.s") : "");
  if (s >= 1) return s + t("c.s") + (d ? " " + d + t("c.dk") : "");
  return d + t("c.dk");
}
const kopya = (o) => JSON.parse(JSON.stringify(o));

class CizimKatmani {
  constructor(g) {
    this.g = g; g.katman = this;
    this.cizimler = []; this.sembol = null; this.arac = "imlec";
    this.taslak = null; this.secili = null; this.olcum = null; this.surukle = null;
    this.gecmis = []; this.simge = "🚀"; this.geo = new WeakMap();
    this.alarmlar = []; this.seciliAlarm = null;
    const a = JSON.parse(localStorage.getItem("cizimAyar") || "{}");
    this.miknatis = !!a.miknatis; this.moddaKal = !!a.moddaKal; this.kilit = !!a.kilit; this.gizli = !!a.gizli;
    // sayfanın bağlayacağı geri çağrılar
    this.onDegisim = () => {};
    this.onAlarmEkle = null; this.onAlarmTasi = null; this.onAlarmSil = null;
    this.menu = document.createElement("div"); this.menu.className = "cizim-menu";
    g.kap.appendChild(this.menu);
    this.menuGuncelle();
  }

  // ------------------------------------------------------------ durum
  ayarKaydet() {
    localStorage.setItem("cizimAyar", JSON.stringify({ miknatis: this.miknatis, moddaKal: this.moddaKal, kilit: this.kilit, gizli: this.gizli }));
    if (this.gizli) this.secili = null;
    this.menuGuncelle(); this.onDegisim(); this.g.ciz();
  }
  yukle(sembol) {
    this.sembol = sembol;
    try { this.cizimler = JSON.parse(localStorage.getItem("cizim:" + sembol) || "[]"); } catch { this.cizimler = []; }
    this.secili = this.taslak = this.olcum = this.seciliAlarm = null; this.gecmis = [];
    this.menuGuncelle();
  }
  kaydet() { if (this.sembol) localStorage.setItem("cizim:" + this.sembol, JSON.stringify(this.cizimler)); }
  anlik() { this.gecmis.push(JSON.stringify(this.cizimler)); if (this.gecmis.length > 100) this.gecmis.shift(); }
  geriAl() {
    if (!this.gecmis.length) return;
    this.cizimler = JSON.parse(this.gecmis.pop()); this.secili = null;
    this.kaydet(); this.menuGuncelle(); this.g.ciz();
  }
  aracSec(a) {
    this.arac = a; this.taslak = null; this.cizimDevam = false;
    if (a !== "imlec") { this.secili = null; this.seciliAlarm = null; }
    this.menuGuncelle(); this.onDegisim(); this.g.ciz();
  }
  aracBitti() {
    if (!this.moddaKal || ["yakinlastir", "cetvel", "alarm"].includes(this.arac)) this.arac = "imlec";
    this.menuGuncelle(); this.onDegisim();
  }
  hepsiniSil() {
    if (!this.cizimler.length) return;
    this.anlik(); this.cizimler = []; this.secili = null;
    this.kaydet(); this.menuGuncelle(); this.g.ciz();
  }
  seciliSil() {
    if (!this.secili) return;
    this.anlik(); this.cizimler = this.cizimler.filter((c) => c !== this.secili); this.secili = null;
    this.kaydet(); this.menuGuncelle(); this.g.ciz();
  }

  // ------------------------------------------------------------ koordinatlar
  veriDegisti() {
    const t = this.g.d.t, n = t.length, med = (a, b) => {
      const d = []; for (let i = Math.max(1, a); i < Math.min(n, b); i++) d.push(t[i] - t[i - 1]);
      d.sort((x, y) => x - y); return d[d.length >> 1] || 86400;
    };
    this.adimBas = med(1, 31); this.adimSon = med(n - 30, n);
    this.taslak = null;
  }
  tdenI(T) {   // zaman → (ondalıklı) bar indeksi; veri dışında bar aralığıyla uzatılır
    const t = this.g.d.t, n = t.length;
    if (T <= t[0]) return (T - t[0]) / this.adimBas;
    if (T >= t[n - 1]) return n - 1 + (T - t[n - 1]) / this.adimSon;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m] <= T) lo = m; else hi = m; }
    return lo + (T - t[lo]) / (t[hi] - t[lo]);
  }
  idenT(i) {
    const t = this.g.d.t, n = t.length;
    if (i <= 0) return t[0] + i * this.adimBas;
    if (i >= n - 1) return t[n - 1] + (i - n + 1) * this.adimSon;
    const lo = Math.floor(i); return t[lo] + (i - lo) * (t[lo + 1] - t[lo]);
  }
  px(N) { return { x: this.g.x(this.tdenI(N.t)), y: this.g.anaP.yv(N.p) }; }
  nokta(x, y, miknatisli) {
    const g = this.g, pw = g.W - SAG;
    let i = g.son - 0.5 - (pw - x) / g.barW(), p = g.anaP.vy(y);
    if (miknatisli && this.miknatis) {
      const k = Math.round(i), d = g.d;
      if (k >= 0 && k < d.c.length) {
        i = k; let en = d.o[k];
        for (const v of [d.h[k], d.l[k], d.c[k]]) if (Math.abs(v - p) < Math.abs(en - p)) en = v;
        p = en;
      }
    }
    return { t: this.idenT(i), p };
  }
  cizgiFiyat(n0, n1, T) {
    const i0 = this.tdenI(n0.t), i1 = this.tdenI(n1.t), iT = this.tdenI(T);
    return i1 === i0 ? n0.p : n0.p + ((n1.p - n0.p) * (iT - i0)) / (i1 - i0);
  }
  pozisyonNoktalari(c) {
    if (c.noktalar.length >= 3) return c.noktalar;
    const [g0, h] = c.noktalar, d = Math.abs(h.p - g0.p) || g0.p * 0.02, t2 = Math.max(h.t, g0.t + this.adimSon * 10);
    return c.tip === "uzun"
      ? [g0, { t: t2, p: g0.p + d }, { t: t2, p: g0.p - d / 2 }]
      : [g0, { t: t2, p: g0.p - d }, { t: t2, p: g0.p + d / 2 }];
  }
  anaIci(x, y) { const A = this.g.anaP; return A && y >= A.y && y < A.y + A.h && x < this.g.W - SAG; }

  // ------------------------------------------------------------ çizim
  ciz(cx) {
    this.geo = new WeakMap();
    if (!this.gizli) for (const c of this.cizimler) this.sekil(cx, c);
    if (this.olcum) this.sekil(cx, this.olcum);
    if (this.taslak) this.sekil(cx, this.taslak);
    for (const a of this.alarmlar) this.alarmCiz(cx, a);
  }

  eksenEtiketleri() {
    const l = this.alarmlar.map((a) => ({ f: a.fiyat, renk: "#ff9800" }));
    if (!this.gizli) for (const c of this.cizimler)
      if (c.tip === "yatay" || c.tip === "yatayIsin") l.push({ f: c.noktalar[0].p, renk: c.renk });
    return l;
  }

  alarmCiz(cx, a) {
    const y = Math.round(this.g.anaP.yv(a.fiyat)) + 0.5, pw = this.g.W - SAG, sec = a === this.seciliAlarm;
    cx.save();
    cx.strokeStyle = "#ff9800"; cx.lineWidth = sec ? 2 : 1; cx.setLineDash([2, 3]);
    cx.beginPath(); cx.moveTo(0, y); cx.lineTo(pw, y); cx.stroke(); cx.setLineDash([]);
    cx.font = "12px -apple-system,sans-serif"; cx.textAlign = "right"; cx.textBaseline = "bottom"; cx.fillStyle = "#ff9800";
    cx.fillText(`🔔 Alarm ${a.yon === "yukari" ? "↑" : "↓"} ${fmt(a.fiyat)}`, pw - 8, y - 3);
    cx.restore();
  }

  sekil(cx, c) {
    const g = this.g, A = g.anaP, pw = g.W - SAG, yv = (f) => A.yv(f);
    const N = (c.tip === "uzun" || c.tip === "kisa") ? this.pozisyonNoktalari(c) : c.noktalar;
    const P = N.map((n) => this.px(n));
    const geo = { seg: [], alan: [], tut: c.tip === "firca" || c.tip === "vurgulayici" ? [] : P };
    this.geo.set(c, geo);
    const renk = c.renk || "#2962ff", kal = c.kalinlik || 2;
    cx.save();
    cx.strokeStyle = renk; cx.fillStyle = renk; cx.lineWidth = kal; cx.lineJoin = "round"; cx.lineCap = "round";

    const cizgi = (a, b, kesik, kayit = true) => {
      if (kesik) cx.setLineDash([5, 4]);
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); cx.setLineDash([]);
      if (kayit) geo.seg.push([a.x, a.y, b.x, b.y]);
    };
    const yazi = (s, x, y, hiza = "center", taban = "middle", font = "12px", r) => {
      cx.font = font + " -apple-system,sans-serif"; cx.textAlign = hiza; cx.textBaseline = taban;
      cx.fillStyle = r || renk; cx.fillText(s, x, y);
    };
    const etiket = (s, x, y, arka) => {
      cx.font = "12px -apple-system,sans-serif";
      const w = cx.measureText(s).width + 12;
      cx.fillStyle = arka; cx.beginPath(); cx.roundRect(x - w / 2, y - 10, w, 20, 4); cx.fill();
      yazi(s, x, y, "center", "middle", "12px", "#fff");
    };
    const uzat = (a, b, sol, sag) => {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, M = 1e4;
      return [sol ? { x: a.x - ux * M, y: a.y - uy * M } : a, sag ? { x: b.x + ux * M, y: b.y + uy * M } : b];
    };
    const okUcu = (a, b, L = 10) => {
      const aci = Math.atan2(b.y - a.y, b.x - a.x);
      cx.beginPath(); cx.moveTo(b.x, b.y);
      cx.lineTo(b.x - L * Math.cos(aci - 0.45), b.y - L * Math.sin(aci - 0.45));
      cx.lineTo(b.x - L * Math.cos(aci + 0.45), b.y - L * Math.sin(aci + 0.45));
      cx.closePath(); cx.fill();
    };
    const dolgu = (pl, a = 0.12, r = renk) => {
      cx.fillStyle = alfa(r, a); cx.beginPath();
      pl.forEach((q, k) => (k ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y)));
      cx.closePath(); cx.fill(); geo.alan.push(pl);
    };
    const tepeMi = (k) => {
      const o = P[k - 1], s = P[k + 1];
      return (o ? P[k].y <= o.y : true) && (s ? P[k].y <= s.y : true);
    };
    const [a, b, c3] = P;

    try {
    switch (c.tip) {
      case "trend": cizgi(a, b); break;
      case "isin": { const [U, V] = uzat(a, b, false, true); cizgi(U, V); break; }
      case "uzatilmis": { const [U, V] = uzat(a, b, true, true); cizgi(U, V); break; }
      case "ok": cizgi(a, b); okUcu(a, b, 10 + kal * 2); break;
      case "yatay": cizgi({ x: -10, y: a.y }, { x: pw + 10, y: a.y }); break;
      case "yatayIsin": cizgi(a, { x: pw + 10, y: a.y }); break;
      case "dikey": cizgi({ x: a.x, y: -10 }, { x: a.x, y: A.y + A.h + 10 }); break;

      case "kanal": {
        cizgi(a, b);
        if (P.length < 3) break;
        const dp = N[2].p - this.cizgiFiyat(N[0], N[1], N[2].t);
        const a2 = { x: a.x, y: yv(N[0].p + dp) }, b2 = { x: b.x, y: yv(N[1].p + dp) };
        cizgi(a2, b2);
        cizgi({ x: a.x, y: (a.y + a2.y) / 2 }, { x: b.x, y: (b.y + b2.y) / 2 }, true, false);
        dolgu([a, b, b2, a2], 0.1);
        break;
      }

      case "fib": {
        if (P.length < 2) break;
        cizgi(a, b, true);
        const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x, x1 + 40);
        let onceki = null;
        FIB_SEV.forEach((l, k) => {
          const f = N[1].p + (N[0].p - N[1].p) * l, y = yv(f), r = FIB_RENKLER[k];
          if (onceki !== null) { cx.fillStyle = alfa(r, 0.07); cx.fillRect(x1, Math.min(onceki, y), x2 - x1, Math.abs(y - onceki)); }
          cx.strokeStyle = r; cx.lineWidth = 1; cizgi({ x: x1, y }, { x: x2, y });
          yazi(`${l} (${fmt(f)})`, x1 - 6, y, "right", "middle", "11px", r);
          onceki = y;
        });
        break;
      }
      case "fibUzatma": {
        cizgi(a, b, true);
        if (P.length < 3) break;
        cizgi(b, c3, true);
        const d = N[1].p - N[0].p, x1 = c3.x, x2 = c3.x + Math.max(80, Math.abs(b.x - a.x));
        FIBU_SEV.forEach((l, k) => {
          const f = N[2].p + d * l, y = yv(f), r = FIB_RENKLER[(k + 1) % FIB_RENKLER.length];
          cx.strokeStyle = r; cx.lineWidth = 1; cizgi({ x: x1, y }, { x: x2, y });
          yazi(`${l} (${fmt(f)})`, x2 + 6, y, "left", "middle", "11px", r);
        });
        break;
      }

      case "xabcd": case "abcd": case "elliott": case "basomuz": {
        const harf = { xabcd: ["X", "A", "B", "C", "D"], abcd: ["A", "B", "C", "D"],
          elliott: ["(0)", "(1)", "(2)", "(3)", "(4)", "(5)"], basomuz: ["", t("c.solOmuz"), "", t("c.bas"), "", t("c.sagOmuz"), ""] }[c.tip];
        if (c.tip === "xabcd") {
          if (P.length >= 3) dolgu([P[0], P[1], P[2]], 0.15);
          if (P.length >= 5) dolgu([P[2], P[3], P[4]], 0.15);
        }
        if (c.tip === "basomuz" && P.length >= 3) dolgu(P, 0.1);
        for (let k = 0; k + 1 < P.length; k++) cizgi(P[k], P[k + 1]);
        const oran = (i, j, k2, l2) => Math.abs(N[j].p - N[i].p) / (Math.abs(N[l2].p - N[k2].p) || 1e-9);
        const oranCiz = (i, j, o) => {
          if (P.length <= j) return;
          cizgi(P[i], P[j], true, false);
          yazi(o.toFixed(3), (P[i].x + P[j].x) / 2, (P[i].y + P[j].y) / 2 - 8, "center", "middle", "11px");
        };
        if (c.tip === "xabcd") {
          if (P.length > 2) oranCiz(0, 2, oran(1, 2, 0, 1));
          if (P.length > 3) oranCiz(1, 3, oran(2, 3, 1, 2));
          if (P.length > 4) { oranCiz(2, 4, oran(3, 4, 2, 3)); oranCiz(0, 4, oran(1, 4, 0, 1)); }
        }
        if (c.tip === "abcd") { if (P.length > 2) oranCiz(0, 2, oran(1, 2, 0, 1)); if (P.length > 3) oranCiz(1, 3, oran(2, 3, 1, 2)); }
        if (c.tip === "basomuz" && P.length >= 5) { const [U, V] = uzat(P[2], P[4], true, true); cizgi(U, V, true, false); }
        P.forEach((q, k) => { if (harf[k]) { const ust = tepeMi(k); etiket(harf[k], q.x, q.y + (ust ? -16 : 16), renk); } });
        break;
      }

      case "uzun": case "kisa": {
        const [G, H, S] = P, x1 = G.x, x2 = Math.max(H.x, G.x + 20), w = x2 - x1;
        const yesil = "#089981", kirmizi = "#f23645";
        cx.fillStyle = alfa(yesil, 0.22); cx.fillRect(x1, Math.min(G.y, H.y), w, Math.abs(H.y - G.y));
        cx.fillStyle = alfa(kirmizi, 0.22); cx.fillRect(x1, Math.min(G.y, S.y), w, Math.abs(S.y - G.y));
        geo.alan.push([{ x: x1, y: H.y }, { x: x2, y: H.y }, { x: x2, y: S.y }, { x: x1, y: S.y }]);
        cx.strokeStyle = "#9598a1"; cx.lineWidth = 1; cizgi({ x: x1, y: G.y }, { x: x2, y: G.y }, false, false);
        const gf = N[0].p, hf = N[1].p, sf = N[2].p;
        const kz = ((hf - gf) / gf) * 100, zr = ((sf - gf) / gf) * 100, rr = Math.abs(hf - gf) / (Math.abs(sf - gf) || 1e-9);
        const xm = x1 + w / 2;
        etiket(`${t("c.hedef")} ${fmt(hf)} (${kz >= 0 ? "+" : ""}${fmt(kz, 2)}%)`, xm, H.y + (H.y < G.y ? -14 : 14), yesil);
        etiket(`${t("c.stop")} ${fmt(sf)} (${zr >= 0 ? "+" : ""}${fmt(zr, 2)}%)`, xm, S.y + (S.y < G.y ? -14 : 14), kirmizi);
        const adet = window.pozisyonAdet ? window.pozisyonAdet(gf, sf) : null;   // paneller.js: hesap/risk ayarına göre
        etiket(`${c.tip === "uzun" ? t("c.uzun") : t("c.kisa")} · ${t("c.giris")} ${fmt(gf)} · R/R ${fmt(rr, 2)}${adet ? ` · ${t("c.adet", { n: adet })}` : ""}`, xm, G.y, "#434651");
        geo.tut = [G, { x: x2, y: H.y }, { x: x2, y: S.y }];
        break;
      }

      case "fiyatAraligi": case "tarihAraligi": case "tarihFiyat": case "cetvel": {
        if (P.length < 2) break;
        const dp = N[1].p - N[0].p, yz = (dp / N[0].p) * 100;
        const bar = Math.round(this.tdenI(N[1].t) - this.tdenI(N[0].t)), sure = Math.abs(N[1].t - N[0].t);
        const r = c.tip === "cetvel" ? (dp >= 0 ? "#2962ff" : "#f23645") : renk;
        const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x), y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
        const xm = (x1 + x2) / 2, ym = (y1 + y2) / 2;
        dolgu([{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }], 0.15, r);
        cx.strokeStyle = cx.fillStyle = r; cx.lineWidth = 1;
        const fiyatli = c.tip !== "tarihAraligi", tarihli = c.tip !== "fiyatAraligi";
        if (fiyatli) { cizgi({ x: xm, y: a.y }, { x: xm, y: b.y }, false, false); if (Math.abs(b.y - a.y) > 12) okUcu({ x: xm, y: a.y }, { x: xm, y: b.y }, 8); }
        if (tarihli) { cizgi({ x: a.x, y: ym }, { x: b.x, y: ym }, false, false); if (Math.abs(b.x - a.x) > 12) okUcu({ x: a.x, y: ym }, { x: b.x, y: ym }, 8); }
        const parca = [];
        if (fiyatli) parca.push(`${dp >= 0 ? "+" : ""}${fmt(dp)} (${dp >= 0 ? "+" : ""}${fmt(yz, 2)}%)`);
        if (tarihli) parca.push(`${Math.abs(bar)} bar, ${sureYazi(sure)}`);
        etiket(parca.join(" · "), xm, b.y < a.y ? y1 - 16 : y2 + 16, r);
        if (c.tip !== "cetvel") geo.seg.push([x1, y1, x2, y1], [x1, y2, x2, y2]);
        break;
      }

      case "dikdortgen": {
        if (P.length < 2) break;
        const pl = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
        dolgu(pl, 0.15); pl.forEach((q, k) => cizgi(q, pl[(k + 1) % 4]));
        break;
      }
      case "elips": {
        if (P.length < 2) break;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2;
        cx.beginPath(); cx.ellipse(mx, my, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2);
        cx.fillStyle = alfa(renk, 0.15); cx.fill(); cx.stroke();
        const pl = []; for (let k = 0; k < 32; k++) { const u = (k / 32) * Math.PI * 2; pl.push({ x: mx + rx * Math.cos(u), y: my + ry * Math.sin(u)}); }
        geo.alan.push(pl);
        break;
      }
      case "ucgen": {
        if (P.length >= 3) dolgu(P, 0.15);
        for (let k = 0; k < P.length; k++) cizgi(P[k], P[(k + 1) % P.length]);
        break;
      }
      case "firca": case "vurgulayici": {
        if (c.tip === "vurgulayici") { cx.strokeStyle = alfa(renk, 0.35); cx.lineWidth = Math.max(10, kal * 5); }
        cx.beginPath(); P.forEach((q, k) => (k ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y))); cx.stroke();
        for (let k = 0; k + 1 < P.length; k++) geo.seg.push([P[k].x, P[k].y, P[k + 1].x, P[k + 1].y]);
        break;
      }
      case "metin": {
        const boy = 10 + kal * 2;
        cx.font = `${boy}px -apple-system,sans-serif`;
        const w = cx.measureText(c.yazi || "").width;
        yazi(c.yazi || "", a.x, a.y, "left", "middle", boy + "px");
        geo.alan.push([{ x: a.x, y: a.y - boy / 2 - 2 }, { x: a.x + w, y: a.y - boy / 2 - 2 }, { x: a.x + w, y: a.y + boy / 2 + 2 }, { x: a.x, y: a.y + boy / 2 + 2 }]);
        break;
      }
      case "simge": {
        const boy = 16 + kal * 5;
        yazi(c.yazi || "⭐", a.x, a.y, "center", "middle", boy + "px");
        geo.alan.push([{ x: a.x - boy / 2, y: a.y - boy / 2 }, { x: a.x + boy / 2, y: a.y - boy / 2 }, { x: a.x + boy / 2, y: a.y + boy / 2 }, { x: a.x - boy / 2, y: a.y + boy / 2 }]);
        break;
      }
      case "yakinlastir": {
        if (P.length < 2) break;
        cx.setLineDash([4, 4]); cx.lineWidth = 1; cx.strokeStyle = "#9598a1";
        cx.fillStyle = "rgba(149,152,161,0.1)";
        cx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); cx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
        break;
      }
    }

    // tutamaçlar: seçili çizimde ve çizilmekte olanda
    if (c === this.secili || c === this.taslak) {
      for (const q of geo.tut) {
        cx.beginPath(); cx.arc(q.x, q.y, 4.5, 0, Math.PI * 2);
        cx.fillStyle = "#131722"; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = "#2962ff"; cx.stroke();
      }
    }
    } finally { cx.setLineDash([]); cx.restore(); }
  }

  // ------------------------------------------------------------ isabet testi
  vurus(x, y) {
    if (this.gizli) return null;
    for (let k = this.cizimler.length - 1; k >= 0; k--) {
      const c = this.cizimler[k], geo = this.geo.get(c);
      if (!geo) continue;
      for (let j = 0; j < geo.tut.length; j++)
        if (Math.hypot(geo.tut[j].x - x, geo.tut[j].y - y) <= 7) return { c, tut: j };
    }
    for (let k = this.cizimler.length - 1; k >= 0; k--) {
      const c = this.cizimler[k], geo = this.geo.get(c);
      if (!geo) continue;
      const tol = Math.max(5, (c.kalinlik || 2) / 2 + 3) + (c.tip === "vurgulayici" ? 6 : 0);
      for (const s of geo.seg) if (segMesafe(x, y, ...s) <= tol) return { c, tut: -1 };
      for (const pl of geo.alan) if (poligonIci(pl, x, y)) return { c, tut: -1 };
    }
    return null;
  }
  alarmVurus(x, y) {
    for (const a of this.alarmlar) if (Math.abs(this.g.anaP.yv(a.fiyat) - y) <= 5) return a;
    return null;
  }

  imlecStili(x, y) {
    if (this.arac !== "imlec") return "crosshair";
    if (this.surukle) return this.surukle.tur === "alarm" ? "ns-resize" : "move";
    if (!this.anaIci(x, y)) return null;
    if (!this.kilit && this.alarmVurus(x, y)) return "ns-resize";
    const v = this.vurus(x, y);
    if (!v) return null;
    return this.kilit || v.c.kilitli ? "pointer" : v.tut >= 0 ? "pointer" : "move";
  }

  // ------------------------------------------------------------ fare
  asagi(x, y, e) {
    if (this.arac === "imlec") {
      this.olcum = null;
      if (!this.anaIci(x, y)) return false;
      if (!this.kilit) {
        const al = this.alarmVurus(x, y);
        if (al) { this.seciliAlarm = al; this.secili = null; this.surukle = { tur: "alarm", al, oynadi: false }; this.menuGuncelle(); return true; }
      }
      const v = this.vurus(x, y);
      this.seciliAlarm = null;
      if (!v) { this.secili = null; this.menuGuncelle(); return false; }   // boş alan → grafik kayar
      this.secili = v.c; this.menuGuncelle();
      if (this.kilit || v.c.kilitli) return true;
      this.anlik();
      this.surukle = { tur: v.tut >= 0 ? "tut" : "tasi", c: v.c, k: v.tut, bas: this.nokta(x, y, false),
                       orj: kopya((v.c.tip === "uzun" || v.c.tip === "kisa") ? this.pozisyonNoktalari(v.c) : v.c.noktalar), oynadi: false };
      if (v.c.tip === "uzun" || v.c.tip === "kisa") v.c.noktalar = kopya(this.surukle.orj);
      return true;
    }
    if (!this.anaIci(x, y)) return true;
    const P = this.nokta(x, y, true);
    this.basXY = { x, y };
    if (this.arac === "firca" || this.arac === "vurgulayici") {
      this.taslak = { tip: this.arac, noktalar: [P], renk: VARS_RENK[this.arac], kalinlik: 2 };
      this.cizimDevam = true; return true;
    }
    if (!this.taslak) {
      const c = { tip: this.arac, noktalar: [P], renk: VARS_RENK[this.arac] || "#2962ff", kalinlik: 2 };
      if (this.arac === "simge") c.yazi = this.simge;
      if (NOKTA_SAYISI[this.arac] === 1) { this.bitir(c); return true; }
      c.noktalar.push({ ...P }); this.taslak = c; return true;
    }
    const T = this.taslak;
    T.noktalar[T.noktalar.length - 1] = P;
    if (T.noktalar.length >= NOKTA_SAYISI[T.tip]) this.bitir(T); else T.noktalar.push({ ...P });
    return true;
  }

  hareket(x, y) {
    if (this.cizimDevam && this.taslak) { this.taslak.noktalar.push(this.nokta(x, y, false)); return true; }
    if (this.taslak) { this.taslak.noktalar[this.taslak.noktalar.length - 1] = this.nokta(x, y, true); return true; }
    const s = this.surukle;
    if (!s) return false;
    s.oynadi = true;
    if (s.tur === "alarm") { s.al.fiyat = this.g.anaP.vy(y); return true; }
    const n = s.c.noktalar;
    if (s.tur === "tut") {
      const P = this.nokta(x, y, true);
      if ((s.c.tip === "uzun" || s.c.tip === "kisa") && s.k > 0) { n[s.k] = { ...P }; n[3 - s.k].t = P.t; }
      else n[s.k] = { ...P };
    } else {
      const P = this.nokta(x, y, false), di = this.tdenI(P.t) - this.tdenI(s.bas.t), dp = P.p - s.bas.p;
      s.c.noktalar = s.orj.map((q) => ({ t: this.idenT(this.tdenI(q.t) + di), p: q.p + dp }));
    }
    return true;
  }

  yukari(x, y) {
    if (this.cizimDevam) {
      this.cizimDevam = false;
      const T = this.taslak; this.taslak = null;
      if (T && T.noktalar.length > 1) this.bitir(T); else this.aracBitti();
      return true;
    }
    // ilk noktadan sürükleyerek 2 noktalı çizim
    const T = this.taslak;
    if (T && this.basXY && NOKTA_SAYISI[T.tip] === 2 && T.noktalar.length === 2 &&
        Math.hypot(x - this.basXY.x, y - this.basXY.y) > 6) {
      T.noktalar[1] = this.nokta(x, y, true); this.bitir(T);
    }
    this.basXY = null;
    const s = this.surukle; this.surukle = null;
    if (!s) return !!T;
    if (s.tur === "alarm") { if (s.oynadi && this.onAlarmTasi) this.onAlarmTasi(s.al); }
    else if (s.oynadi) this.kaydet();
    else this.gecmis.pop();
    return true;
  }

  cift(x, y) {
    if (this.arac !== "imlec" || !this.anaIci(x, y)) return false;
    const v = this.vurus(x, y);
    if (!v) return false;
    if (v.c.tip === "metin" && !this.kilit) this.metinDuzenle(v.c);
    return true;
  }

  bitir(c) {
    this.taslak = null;
    if (c.tip === "uzun" || c.tip === "kisa") c.noktalar = this.pozisyonNoktalari(c);
    if (c.tip === "yakinlastir") {
      const i0 = this.tdenI(c.noktalar[0].t), i1 = this.tdenI(c.noktalar[1].t);
      const a = Math.max(0, Math.round(Math.min(i0, i1))), b = Math.round(Math.max(i0, i1));
      if (b - a >= 3) { this.g.sayi = b - a + 1; this.g.son = b + 1; this.g.sinirla(); }
    } else if (c.tip === "cetvel") {
      this.olcum = c;
    } else if (c.tip === "alarm") {
      if (this.onAlarmEkle) this.onAlarmEkle(c.noktalar[0].p);
    } else {
      if (c.tip === "metin") {
        const s = prompt(t("c.metin"), "");
        if (!s) { this.aracBitti(); return; }
        c.yazi = s;
      }
      this.anlik(); this.cizimler.push(c); this.kaydet();
      this.secili = c;
    }
    this.aracBitti();
  }

  metinDuzenle(c) {
    const s = prompt(t("c.metin"), c.yazi || "");
    if (s === null) return;
    this.anlik(); c.yazi = s; this.kaydet(); this.g.ciz();
  }

  tus(e) {
    const k = e.key;
    if (k === "Escape") {
      if (this.taslak || this.cizimDevam) { this.taslak = null; this.cizimDevam = false; this.aracBitti(); this.g.ciz(); return true; }
      if (this.arac !== "imlec") { this.aracSec("imlec"); return true; }
      if (this.secili || this.seciliAlarm || this.olcum) { this.secili = this.seciliAlarm = this.olcum = null; this.menuGuncelle(); this.g.ciz(); return true; }
      return false;
    }
    if (k === "Delete" || k === "Backspace") {
      if (this.secili) { this.seciliSil(); return true; }
      if (this.seciliAlarm && this.onAlarmSil) { this.onAlarmSil(this.seciliAlarm); this.seciliAlarm = null; this.menuGuncelle(); return true; }
      return false;
    }
    if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === "z") { this.geriAl(); return true; }
    return false;
  }

  // ------------------------------------------------------------ seçili çizim menüsü
  menuGuncelle() {
    const m = this.menu, c = this.secili;
    if (!c && !this.seciliAlarm) { m.style.display = "none"; return; }
    m.style.display = "flex"; m.innerHTML = "";
    const dugme = (html, baslik, fn, sinif = "") => {
      const b = document.createElement("button"); b.innerHTML = html; b.title = baslik; b.className = sinif;
      b.onclick = (e) => { e.stopPropagation(); fn(); }; m.appendChild(b); return b;
    };
    if (this.seciliAlarm) {
      const a = this.seciliAlarm, s = document.createElement("span");
      s.textContent = t("c.alarm", { yon: a.yon === "yukari" ? "↑" : "↓", f: fmt(a.fiyat) }); m.appendChild(s);
      dugme("🗑", t("c.alarmSil"), () => { this.onAlarmSil && this.onAlarmSil(a); this.seciliAlarm = null; this.menuGuncelle(); });
      return;
    }
    const degis = (fn) => { this.anlik(); fn(); this.kaydet(); this.menuGuncelle(); this.g.ciz(); };
    if (!["fib", "uzun", "kisa", "simge", "cetvel"].includes(c.tip))
      for (const r of RENK_PALET) {
        const b = dugme("", t("c.renk"), () => degis(() => (c.renk = r)), "renk" + (c.renk === r ? " secili" : ""));
        b.style.background = r;
      }
    if (!["uzun", "kisa"].includes(c.tip))
      for (const w of [1, 2, 3, 4])
        dugme(`<i style="height:${w}px"></i>`, c.tip === "metin" || c.tip === "simge" ? t("c.boyut") : t("c.kalinlik"),
              () => degis(() => (c.kalinlik = w)), "kalin" + ((c.kalinlik || 2) === w ? " secili" : ""));
    if (c.tip === "metin") dugme("✎", t("c.metinDuzenle"), () => this.metinDuzenle(c));
    dugme(c.kilitli ? "🔒" : "🔓", c.kilitli ? t("c.kilitAc") : t("c.kilitle"), () => degis(() => (c.kilitli = !c.kilitli)));
    dugme("⧉", t("c.kopyala"), () => degis(() => {
      const y = kopya(c), di = 5;
      y.noktalar = y.noktalar.map((q) => ({ t: this.idenT(this.tdenI(q.t) + di), p: q.p }));
      delete y.kilitli; this.cizimler.push(y); this.secili = y;
    }));
    dugme("🗑", t("c.sil"), () => this.seciliSil());
  }
}
window.CizimKatmani = CizimKatmani;
