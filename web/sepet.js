// Sepet (izleme listesi): kategoriler, hisse kartları, sürükle-bırak, ekleme penceresi ve üstteki genel arama.
// index.html'deki global yardımcıları kullanır: sembolGrafikAc, sinyalRozet, degisim, para, kacis, bildir, sayfa.
"use strict";
(() => {
  const $ = (s) => document.querySelector(s);
  const kac = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const katAd = (k) => (k === "Other" ? t("Other") : sektorAd(k));   // otomatik (sektör) kategoriler çevrilir
  let veri = { kategoriler: [], hisseler: [] }, analizler = {}, analizZaman = 0, yukleniyor = false;
  let modalHisse = null, duzenleme = false;

  async function istek(yol, govde) {
    const r = await fetch(yol, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.hata || r.status);
    return j;
  }
  const varMi = (s) => veri.hisseler.some((h) => h.sembol === s);

  // sepet değişince her yer güncellensin: menü sayacı, tarayıcı yıldızları, grafik başlığı, sepet sayfası
  function degisti(yeni) {
    if (yeni && yeni.hisseler) veri = yeni;
    $("#sepetSay").textContent = veri.hisseler.length || "";
    if (typeof window.ciz === "function") window.ciz();
    if (typeof secili !== "undefined" && secili && $("#panel").classList.contains("acik")) panelBasligi();   // index.html'deki global
    if (!$("#sSepet").hidden) ciz();
    if ($("#aramaSonuc").classList.contains("acik")) aramaCiz();
  }
  async function yukle() {
    try { degisti(await (await fetch("/api/sepet")).json()); } catch { /* sunucu yok */ }
  }
  async function analizYukle(zorla) {
    if (!veri.hisseler.length || yukleniyor) return;
    const eksik = veri.hisseler.some((h) => !analizler[h.sembol]);
    if (!zorla && !eksik && Date.now() - analizZaman < 120000) return;
    yukleniyor = true; ciz();
    try { analizler = await (await fetch("/api/sepet/analiz")).json(); analizZaman = Date.now(); } catch { /* yoksay */ }
    yukleniyor = false; ciz();
  }

  // ------------------------------------------------------------ görünüm ayarları (tarayıcıda saklanır)
  // kart: büyük kartlar · liste: TradingView izleme listesi gibi seçilebilir sütunlu tablo · kompakt: sembol, son, değişim, %
  const SUTUNLAR = ["ad", "kategori", "fiyat", "degisim", "gunluk_%", "haftalik_%", "aylik_%", "grafik",
    "sinyal", "puan", "rsi", "hacim_x", "atr_%", "stop", "hedef", "not"];
  const KOMPAKT = ["fiyat", "degisim", "gunluk_%"];
  const METIN = new Set(["sembol", "ad", "kategori", "not"]);           // metin sütunları: A→Z başlar, sola yaslanır
  const IPUCU = new Set(["puan", "hacim_x", "atr_%", "stop", "hedef", "rsi", "degisim", "grafik"]);
  const VARSAYILAN = { gorunum: "kart", grup: "kategori", sutunlar: ["ad", "fiyat", "gunluk_%", "haftalik_%", "grafik", "sinyal", "rsi"],
    sirala: null, azalan: true, kapali: [] };
  const AYAR_ANAHTAR = "sepetGorunum";
  const ayar = (() => {
    let a = {};
    try { a = JSON.parse(localStorage.getItem(AYAR_ANAHTAR) || "{}") || {}; } catch { /* gizli pencere vb. */ }
    return {
      gorunum: ["kart", "liste", "kompakt"].includes(a.gorunum) ? a.gorunum : VARSAYILAN.gorunum,
      grup: ["kategori", "yok"].includes(a.grup) ? a.grup : VARSAYILAN.grup,
      sutunlar: Array.isArray(a.sutunlar) ? SUTUNLAR.filter((k) => a.sutunlar.includes(k)) : [...VARSAYILAN.sutunlar],
      sirala: a.sirala === "sembol" || SUTUNLAR.includes(a.sirala) ? a.sirala : null,
      azalan: a.azalan !== false,
      kapali: Array.isArray(a.kapali) ? a.kapali.filter((x) => typeof x === "string") : [],
    };
  })();
  function ayarYaz() { try { localStorage.setItem(AYAR_ANAHTAR, JSON.stringify(ayar)); } catch { /* yoksay */ } }

  const etiket = (k) => (k === "kategori" ? t("sp.kategori") : k === "not" ? t("sp.not") : t("kol." + k));
  // sıralama ve hücreler için ham değer; fiyat verisi yoksa null (en sona gider)
  function deger(h, k) {
    if (k === "sembol") return h.sembol;
    if (k === "ad") return h.ad || "";
    if (k === "kategori") return katAd(h.kategori);
    if (k === "not") return h.not || "";
    const a = analizler[h.sembol];
    if (!a) return null;
    const s = a.seri || [];
    if (k === "degisim") return s.length > 1 ? a.fiyat - s[s.length - 2] : null;
    if (k === "grafik") return s.length > 1 ? (s[s.length - 1] / s[0] - 1) * 100 : null;
    if (k === "sinyal") return a.puan;                                   // sinyal puandan gelir
    return a[k] ?? null;
  }
  function sirali(l) {
    const k = ayar.sirala, ab = (x, y) => x.sembol.localeCompare(y.sembol);
    if (!k) return [...l].sort(ab);
    const yon = ayar.azalan ? -1 : 1;
    return [...l].sort((x, y) => {
      const a = deger(x, k), b = deger(y, k);
      if (a === null || b === null) return (a === null) - (b === null) || ab(x, y);
      const c = typeof a === "string" ? a.localeCompare(b, LOC()) : a - b;
      return c * yon || ab(x, y);
    });
  }
  // başlığa tıklama: azalan → artan → sıralama yok (metin sütunlarında artan → azalan → yok)
  function siraDegistir(k) {
    const ilk = !METIN.has(k);
    if (ayar.sirala !== k) { ayar.sirala = k; ayar.azalan = ilk; }
    else if (ayar.azalan === ilk) ayar.azalan = !ilk;
    else ayar.sirala = null;
    ayarYaz(); ciz();
  }
  const ok = (k) => (ayar.sirala === k ? (ayar.azalan ? " ▼" : " ▲") : "");

  function gruplar() {
    if (ayar.grup === "yok") return [{ kat: null, l: sirali(veri.hisseler) }];
    const katlar = [...veri.kategoriler];
    for (const h of veri.hisseler) if (!katlar.includes(h.kategori)) katlar.push(h.kategori);
    return katlar.map((kat) => ({ kat, l: sirali(veri.hisseler.filter((h) => h.kategori === kat)) }));
  }
  const kapaliMi = (kat) => ayar.kapali.includes(kat);
  function grupUst(g) {
    const gun = g.l.map((h) => analizler[h.sembol]?.["gunluk_%"]).filter((v) => v !== undefined);
    const ort = gun.length ? gun.reduce((a, b) => a + b, 0) / gun.length : null, kapali = kapaliMi(g.kat);
    return `<div class="kat-ust"><button class="kat-ac" data-katac title="${kac(t(kapali ? "sp.katAc" : "sp.katKapat"))}">${kapali ? "▸" : "▾"}</button>
      <h3>${kac(katAd(g.kat))}</h3><span class="say">${g.l.length}</span>
      ${ort !== null ? `<span class="ort not">${t("sp.ort", { v: degisim(ort) })}</span>` : ""}
      <div class="kat-btn"><button class="hayalet" data-adlandir>✎ ${t("sp.katAdlandir")}</button><button class="hayalet" data-katsil title="${kac(t("sp.katSil"))}">🗑</button></div></div>`;
  }

  // ------------------------------------------------------------ sayfa
  function spark(seri, sinif = "hk-spark") {
    if (!seri || seri.length < 2) return `<svg class="${sinif}"></svg>`;
    const lo = Math.min(...seri), hi = Math.max(...seri), w = 220, h = 42, n = seri.length;
    const p = seri.map((v, i) => `${((i / (n - 1)) * w).toFixed(1)},${(h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 6)).toFixed(1)}`).join(" ");
    const r = seri[n - 1] >= seri[0] ? "#22c55e" : "#ef4444";
    return `<svg class="${sinif}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polygon points="0,${h} ${p} ${w},${h}" fill="${r}" opacity=".10"/>
      <polyline points="${p}" fill="none" stroke="${r}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function kart(h) {
    const a = analizler[h.sembol];
    return `<div class="hisse-kart" draggable="true" data-s="${kac(h.sembol)}">
      <div class="hk-ust"><b>${kac(h.sembol)}</b>${a ? sinyalRozet(a.sinyal) : ""}</div>
      <div class="hk-menu"><button data-duzenle title="${kac(t("sp.duzenle"))}">✎</button><button data-kaldir title="${kac(t("sp.kaldir"))}">✕</button></div>
      <div class="hk-ad" title="${kac(h.ad)}">${kac(h.ad || "—")}</div>
      ${a ? `<div class="hk-fiyat"><span class="f">${para(a.fiyat)}</span><span class="d">${degisim(a["gunluk_%"])}</span></div>
        ${spark(a.seri)}
        <div class="hk-alt"><span>RSI <b>${sayiYaz(a.rsi, 0)}</b></span><span>${t("sp.hafta")} ${degisim(a["haftalik_%"], 1)}</span></div>`
        : `<div class="not" style="padding:22px 0">${yukleniyor ? t("sp.yukleniyor") : t("sp.veriYok")}</div>`}
      ${h.not ? `<div class="hk-not" title="${kac(h.not)}">${kac(h.not)}</div>` : ""}
    </div>`;
  }
  function hucre(h, k) {
    if (k === "ad") return `<td class="sl-sol sl-ad" title="${kac(h.ad)}">${kac(h.ad || "—")}</td>`;
    if (k === "kategori") return `<td class="sl-sol">${kac(katAd(h.kategori))}</td>`;
    if (k === "not") return `<td class="sl-sol sl-not" title="${kac(h.not)}">${kac(h.not || "")}</td>`;
    const a = analizler[h.sembol];
    if (!a) return `<td class="not">—</td>`;
    switch (k) {
      case "fiyat": return `<td class="sl-fiyat">${para(a.fiyat)}</td>`;
      case "degisim": { const v = deger(h, k); return `<td>${v === null ? "—" : `<span class="${v > 0 ? "art" : v < 0 ? "eks" : ""}">${v > 0 ? "+" : ""}${sayiYaz(v)}</span>`}</td>`; }
      case "gunluk_%": case "haftalik_%": case "aylik_%": return `<td>${degisim(a[k])}</td>`;
      case "grafik": return `<td class="sl-spark">${spark(a.seri, "")}</td>`;
      case "sinyal": return `<td>${sinyalRozet(a.sinyal)}</td>`;
      case "puan": return `<td>${a.puan > 0 ? "+" : ""}${a.puan}</td>`;
      case "rsi": return `<td>${sayiYaz(a.rsi, 0)}</td>`;
      case "hacim_x": return `<td>${sayiYaz(a.hacim_x)}×</td>`;
      case "atr_%": return `<td>${yuzdeYaz(a["atr_%"])}</td>`;
      default: return `<td>${para(a[k])}</td>`;                       // stop, hedef
    }
  }
  function liste(G, kompakt) {
    const kol = kompakt ? KOMPAKT : ayar.sutunlar, n = kol.length + 2, gruplu = ayar.grup !== "yok";
    const th = (k) => `<th data-k="${k}" class="${METIN.has(k) ? "sl-sol" : ""}" ${IPUCU.has(k) ? `title="${kac(t("kol.i." + k))}"` : ""}>${kac(etiket(k))}${ok(k)}</th>`;
    const satir = (h) => {
      const a = analizler[h.sembol];
      return `<tr class="sl-satir" ${gruplu ? 'draggable="true"' : ""} data-s="${kac(h.sembol)}">
        <td class="sl-sol"><i class="sl-nokta ${a ? a.sinyal : ""}" ${a ? `title="${kac(t("sinyal." + a.sinyal))}"` : ""}></i><b>${kac(h.sembol)}</b></td>
        ${kol.map((k) => hucre(h, k)).join("")}
        <td class="sl-islem"><button data-duzenle title="${kac(t("sp.duzenle"))}">✎</button><button data-kaldir title="${kac(t("sp.kaldir"))}">✕</button></td></tr>`;
    };
    const govde = G.map((g) => {
      if (g.kat === null) return `<tbody>${g.l.map(satir).join("")}</tbody>`;
      const ic = kapaliMi(g.kat) ? "" : g.l.map(satir).join("") || `<tr class="sl-bos"><td colspan="${n}">${t("sp.katBos")}</td></tr>`;
      return `<tbody data-kat="${kac(g.kat)}"><tr class="sl-grup"><td colspan="${n}">${grupUst(g)}</td></tr>${ic}</tbody>`;
    }).join("");
    return `<div class="sl-kap ${kompakt ? "kompakt" : ""}"><table class="sl-tablo"><thead><tr>${th("sembol")}${kol.map(th).join("")}<th class="sl-islem"></th></tr></thead>${govde}</table></div>`;
  }
  function araclarCiz() {
    document.querySelectorAll("#spGorunum button").forEach((b) => b.classList.toggle("aktif", b.dataset.v === ayar.gorunum));
    document.querySelectorAll("#spGrup button").forEach((b) => b.classList.toggle("aktif", b.dataset.v === ayar.grup));
    $("#spSutunBtn").hidden = ayar.gorunum !== "liste";
    if ($("#spSutunBtn").hidden) $("#spSutunMenu").hidden = true;
    // kartlarda sütun başlığı yok: listede seçilen sıralama kartlara da uygulanır, burada görünür ve kaldırılabilir
    const sira = $("#spSira");
    sira.hidden = !(ayar.gorunum === "kart" && ayar.sirala);
    if (!sira.hidden) {
      sira.innerHTML = `${kac(t("sp.sira", { k: etiket(ayar.sirala) }))}${ok(ayar.sirala)}<button title="${kac(t("sp.siraTemizle"))}">✕</button>`;
      sira.querySelector("button").onclick = () => { ayar.sirala = null; ayarYaz(); ciz(); };
    }
  }
  function sutunMenuCiz() {
    const m = $("#spSutunMenu");
    m.innerHTML = SUTUNLAR.map((k) => `<label><input type="checkbox" data-k="${k}" ${ayar.sutunlar.includes(k) ? "checked" : ""}>${kac(etiket(k))}</label>`).join("")
      + `<div class="alt"><button class="hayalet" data-sifirla>${kac(t("sp.sutun.varsayilan"))}</button></div>`;
    m.querySelectorAll("input").forEach((i) => (i.onchange = () => {
      ayar.sutunlar = SUTUNLAR.filter((k) => (k === i.dataset.k ? i.checked : ayar.sutunlar.includes(k)));
      if (!i.checked && ayar.sirala === i.dataset.k) ayar.sirala = null;
      ayarYaz(); ciz();
    }));
    m.querySelector("[data-sifirla]").onclick = () => { ayar.sutunlar = [...VARSAYILAN.sutunlar]; ayarYaz(); sutunMenuCiz(); ciz(); };
  }
  function ciz() {
    const k = $("#sepetIcerik");
    araclarCiz();
    if (!veri.hisseler.length && !veri.kategoriler.length) {
      $("#sepetBilgi").textContent = "";
      k.innerHTML = `<div class="bos-durum"><div class="ikon">⭐</div><h3>${t("sp.bos.baslik")}</h3><p>${t("sp.bos.metin")}</p>
        <div class="dugmeler"><button class="birincil" id="spBosAra">${t("sp.bos.ara")}</button><button id="spBosTara">${t("sp.bos.tarayici")}</button></div></div>`;
      $("#spBosAra").onclick = aramayaOdaklan; $("#spBosTara").onclick = () => sayfaAc("tarama");
      return;
    }
    const G = gruplar(), katSay = new Set([...veri.kategoriler, ...veri.hisseler.map((h) => h.kategori)]).size;
    $("#sepetBilgi").textContent = yukleniyor ? t("sp.yukleniyor") : t("sp.bilgi", { n: veri.hisseler.length, k: katSay });
    if (ayar.gorunum === "kart") {
      k.innerHTML = G.map((g) => g.kat === null ? `<div class="hisse-izgara">${g.l.map(kart).join("")}</div>`
        : `<div class="kategori ${kapaliMi(g.kat) ? "kapali" : ""}" data-kat="${kac(g.kat)}">${grupUst(g)}
          <div class="hisse-izgara">${g.l.map(kart).join("") || `<div class="kat-bos">${t("sp.katBos")}</div>`}</div></div>`).join("");
    } else {
      const kap = k.querySelector(".sl-kap"), kaydir = kap ? kap.scrollTop : 0;   // 30 sn'lik yenilemede kaydırma yerinde kalsın
      k.innerHTML = liste(G, ayar.gorunum === "kompakt");
      const yeni = k.querySelector(".sl-kap"); if (yeni) yeni.scrollTop = kaydir;
    }
    baglantilar();
  }
  function baglantilar() {
    const bul = (el) => veri.hisseler.find((h) => h.sembol === el.closest("[data-s]").dataset.s);
    document.querySelectorAll("#sepetIcerik [data-s]").forEach((el) => {
      el.onclick = (e) => { if (e.target.closest("button")) return; const h = bul(el); sembolGrafikAc(h.sembol, { ad: h.ad, sektor: h.sektor }); };
      el.ondragstart = (e) => { e.dataTransfer.setData("text/plain", el.dataset.s); el.classList.add("suruklenen"); };
      el.ondragend = () => el.classList.remove("suruklenen");
    });
    document.querySelectorAll("#sepetIcerik [data-duzenle]").forEach((b) => (b.onclick = () => ekleAc(bul(b), true)));
    document.querySelectorAll("#sepetIcerik [data-kaldir]").forEach((b) => (b.onclick = () => kaldir(bul(b).sembol)));
    document.querySelectorAll("#sepetIcerik th[data-k]").forEach((th) => (th.onclick = () => siraDegistir(th.dataset.k)));
    document.querySelectorAll("#sepetIcerik [data-kat]").forEach((k) => {
      const kat = k.dataset.kat, hedef = k.querySelector(".hisse-izgara") || k;   // kartta ızgara, listede tbody
      hedef.ondragover = (e) => { e.preventDefault(); hedef.classList.add("surukle-ustu"); };
      hedef.ondragleave = (e) => { if (!hedef.contains(e.relatedTarget)) hedef.classList.remove("surukle-ustu"); };
      hedef.ondrop = async (e) => {
        e.preventDefault(); hedef.classList.remove("surukle-ustu");
        const s = e.dataTransfer.getData("text/plain"), h = veri.hisseler.find((x) => x.sembol === s);
        if (!h || h.kategori === kat) return;
        h.kategori = kat; ciz();                                   // hemen göster, sonra kaydet
        try { degisti(await istek("/api/sepet/guncelle", { sembol: s, kategori: kat })); } catch (er) { bildir(kac(t("sp.hataEkle", { e: er.message }))); yukle(); }
      };
      k.querySelector("[data-katac]").onclick = () => {
        ayar.kapali = kapaliMi(kat) ? ayar.kapali.filter((x) => x !== kat) : [...ayar.kapali, kat];
        ayarYaz(); ciz();
      };
      k.querySelector("[data-adlandir]").onclick = async () => {
        const yeni = prompt(t("sp.katAdSoru", { k: katAd(kat) }), katAd(kat));
        if (!yeni || !yeni.trim() || yeni.trim() === kat) return;
        try { degisti(await istek("/api/sepet/kategori", { islem: "adlandir", ad: kat, yeni: yeni.trim() })); } catch (er) { bildir(kac(t("sp.hataEkle", { e: er.message }))); }
      };
      k.querySelector("[data-katsil]").onclick = async () => {
        const n = veri.hisseler.filter((h) => h.kategori === kat).length;
        if (n && !confirm(t("sp.katSilSoru", { k: katAd(kat), n }))) return;
        try { degisti(await istek("/api/sepet/kategori", { islem: "sil", ad: kat })); } catch (er) { bildir(kac(t("sp.hataEkle", { e: er.message }))); }
      };
    });
  }
  async function kaldir(sembol) {
    const eski = veri.hisseler.find((h) => h.sembol === sembol);
    if (!eski) return;
    try { degisti(await istek("/api/sepet/sil", { sembol })); } catch (er) { return bildir(kac(t("sp.hataEkle", { e: er.message }))); }
    bildir(kac(t("sp.silindi", { s: sembol })), { eylem: { ad: t("genel.geriAl"), f: async () => {
      let d = await istek("/api/sepet/ekle", { sembol, ad: eski.ad, sektor: eski.sektor, kategori: eski.kategori });
      if (eski.not) d = await istek("/api/sepet/guncelle", { sembol, not: eski.not });
      degisti(d);
    } } });
  }
  // tarayıcıdaki ☆ ve grafik başlığındaki düğme: varsa çıkar, yoksa sektörüne göre hemen ekle
  async function yildiz(sembol, bilgi = {}) {
    if (varMi(sembol)) return kaldir(sembol);
    try {
      const d = await istek("/api/sepet/ekle", { sembol, ad: bilgi.ad || "", sektor: bilgi.sektor || "" });
      degisti(d);
      const h = d.hisseler.find((x) => x.sembol === sembol);
      bildir(kac(t("sp.eklendi", { s: sembol, k: katAd(h.kategori) })), { eylem: { ad: t("sp.degistir"), f: () => ekleAc(h, true) } });
      analizZaman = 0;
    } catch (er) { bildir(kac(t("sp.hataEkle", { e: er.message }))); }
  }

  // ------------------------------------------------------------ ekleme / düzenleme penceresi
  function ekleAc(h, duzenle = false) {
    modalHisse = h; duzenleme = duzenle;
    $("#emBaslik").textContent = t(duzenle ? "sp.duzenleBaslik" : "sp.ekleBaslik");
    $("#emAlt").textContent = duzenle ? "" : t("sp.ekleAlt");
    $("#emHisse").innerHTML = `<b>${kac(h.sembol)}</b><div><div>${kac(h.ad || "")}</div><div class="not">${kac(h.sektor ? sektorAd(h.sektor) : "")}${h.borsa ? " · " + kac(h.borsa) : ""}</div></div>`;
    const katlar = [...veri.kategoriler];
    const oneri = h.sektor || (h.tur === "ETF" ? "ETF" : "Other");
    const secim = duzenle ? h.kategori : oneri;
    let ops = katlar.map((k) => `<option value="${kac(k)}">${kac(k === oneri && !duzenle ? t("sp.otomatik", { k: katAd(k) }) : katAd(k))}</option>`);
    if (!katlar.includes(secim)) ops.unshift(`<option value="${kac(secim)}">${kac(duzenle ? katAd(secim) : t("sp.otomatik", { k: katAd(secim) }))}</option>`);
    ops.push(`<option value="__yeni__">${kac(t("sp.yeniSec"))}</option>`);
    $("#emKategori").innerHTML = ops.join("");
    $("#emKategori").value = secim;
    $("#emYeniKutu").hidden = true; $("#emYeni").value = "";
    $("#emNot").value = (duzenle && h.not) || "";
    $("#emKaydet").textContent = t(duzenle ? "genel.kaydet" : "sp.ekleKaydet");
    $("#ekleModal").classList.add("acik");
    aramaKapat();
    setTimeout(() => $("#emKategori").focus(), 30);
  }
  function modalKapat() { $("#ekleModal").classList.remove("acik"); modalHisse = null; }
  async function modalKaydet() {
    const h = modalHisse; if (!h) return;
    let kat = $("#emKategori").value;
    if (kat === "__yeni__") { kat = $("#emYeni").value.trim(); if (!kat) return $("#emYeni").focus(); }
    const not = $("#emNot").value.trim();
    try {
      let d;
      if (duzenleme) d = await istek("/api/sepet/guncelle", { sembol: h.sembol, kategori: kat, not });
      else {
        d = await istek("/api/sepet/ekle", { sembol: h.sembol, ad: h.ad || "", sektor: h.sektor || "", kategori: kat });
        if (not) d = await istek("/api/sepet/guncelle", { sembol: h.sembol, not });
      }
      modalKapat(); degisti(d); analizZaman = 0;
      if (!$("#sSepet").hidden) analizYukle();
      bildir(kac(duzenleme ? t("sp.guncellendi") : t("sp.eklendi", { s: h.sembol, k: katAd(kat) })));
    } catch (er) { bildir(kac(t("sp.hataEkle", { e: er.message }))); }
  }
  $("#emKategori").onchange = () => { $("#emYeniKutu").hidden = $("#emKategori").value !== "__yeni__"; if (!$("#emYeniKutu").hidden) $("#emYeni").focus(); };
  $("#emIptal").onclick = modalKapat;
  $("#emKaydet").onclick = modalKaydet;
  $("#ekleModal").onclick = (e) => { if (e.target.id === "ekleModal") modalKapat(); };
  $("#ekleModal").onkeydown = (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") modalKaydet(); };

  // ------------------------------------------------------------ genel arama (isim ya da sembol)
  let aramaSonuc = [], aramaSecili = -1, aramaNo = 0, aramaZaman = null, aramaDurum = "";
  const giris = $("#genelAra");
  function aramaKapat() { $("#aramaSonuc").classList.remove("acik"); aramaSecili = -1; }
  function aramayaOdaklan() { giris.focus(); giris.select(); if (giris.value.trim()) $("#aramaSonuc").classList.add("acik"); }
  function aramaCiz() {
    const k = $("#aramaSonuc"), q = giris.value.trim();
    if (!q) return aramaKapat();
    if (aramaDurum === "araniyor" && !aramaSonuc.length) k.innerHTML = `<div class="ar-satir not">${t("ara.araniyor")}</div>`;
    else if (aramaDurum === "hata") k.innerHTML = `<div class="ar-satir not">${t("ara.hata")}</div>`;
    else if (!aramaSonuc.length) k.innerHTML = `<div class="ar-satir not">${kac(t("ara.yok", { q }))}</div>`;
    else k.innerHTML = aramaSonuc.map((h, i) => `<div class="ar-satir ${i === aramaSecili ? "secili" : ""}" data-i="${i}">
      <span class="ar-sembol">${kac(h.sembol)}</span>
      <div class="ar-bilgi"><div>${kac(h.ad)}</div><div class="not">${[h.sektor && sektorAd(h.sektor), h.borsa, h.tur === "ETF" ? "ETF" : ""].filter(Boolean).map(kac).join(" · ")}</div></div>
      ${varMi(h.sembol) ? `<button class="sepette" tabindex="-1">${t("ara.sepette")}</button>` : `<button data-ekle="${i}">${t("ara.ekle")}</button>`}
      <button class="hayalet" data-grafik="${i}">${t("ara.grafik")} ↗</button></div>`).join("");
    k.classList.add("acik");
    k.querySelectorAll(".ar-satir[data-i]").forEach((r) => (r.onclick = (e) => {
      const h = aramaSonuc[+r.dataset.i];
      if (e.target.closest("[data-ekle]")) return ekleAc(h);
      if (e.target.closest(".sepette")) return;
      aramaKapat(); giris.blur(); sembolGrafikAc(h.sembol, h);
    }));
  }
  async function ara() {
    const q = giris.value.trim(), no = ++aramaNo;
    if (!q) { aramaSonuc = []; return aramaKapat(); }
    aramaDurum = "araniyor"; aramaCiz();
    try {
      const l = await (await fetch("/api/ara?q=" + encodeURIComponent(q))).json();
      if (no !== aramaNo) return;
      aramaSonuc = l; aramaDurum = ""; aramaSecili = l.length ? 0 : -1;
    } catch { if (no !== aramaNo) return; aramaSonuc = []; aramaDurum = "hata"; }
    aramaCiz();
  }
  giris.oninput = () => { clearTimeout(aramaZaman); aramaZaman = setTimeout(ara, 220); };
  giris.onfocus = () => { if (giris.value.trim()) aramaCiz(); };
  giris.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!aramaSonuc.length) return;
      aramaSecili = (aramaSecili + (e.key === "ArrowDown" ? 1 : -1) + aramaSonuc.length) % aramaSonuc.length; aramaCiz();
    } else if (e.key === "Enter" && aramaSecili >= 0) {
      const h = aramaSonuc[aramaSecili]; aramaKapat(); giris.blur();
      if (e.shiftKey && !varMi(h.sembol)) ekleAc(h); else sembolGrafikAc(h.sembol, h);
    } else if (e.key === "Escape") { aramaKapat(); giris.blur(); }
  };
  document.addEventListener("mousedown", (e) => { if (!e.target.closest("#aramaKutu")) aramaKapat(); });

  // ------------------------------------------------------------ düğmeler ve kurulum
  $("#sepetEkleBtn").onclick = aramayaOdaklan;
  $("#sepetYenileBtn").onclick = () => analizYukle(true);
  document.querySelectorAll("#spGorunum button").forEach((b) => (b.onclick = () => { ayar.gorunum = b.dataset.v; ayarYaz(); ciz(); }));
  document.querySelectorAll("#spGrup button").forEach((b) => (b.onclick = () => { ayar.grup = b.dataset.v; ayarYaz(); ciz(); }));
  $("#spSutunBtn").onclick = () => { const m = $("#spSutunMenu"); m.hidden = !m.hidden; if (!m.hidden) sutunMenuCiz(); };
  document.addEventListener("mousedown", (e) => { if (!e.target.closest("#spSutunMenu, #spSutunBtn")) $("#spSutunMenu").hidden = true; });
  $("#kategoriEkleBtn").onclick = async () => {
    const ad = prompt(t("sp.katYeniSoru"), "");
    if (!ad || !ad.trim()) return;
    try { degisti(await istek("/api/sepet/kategori", { islem: "ekle", ad: ad.trim() })); } catch (er) { bildir(kac(t("sp.hataEkle", { e: er.message }))); }
  };
  setInterval(() => { if (!$("#sSepet").hidden && !document.hidden) analizYukle(); }, 30000);
  document.addEventListener("dilDegisti", () => {
    if (!$("#sSepet").hidden) ciz();
    if (!$("#spSutunMenu").hidden) sutunMenuCiz();
    if ($("#aramaSonuc").classList.contains("acik")) aramaCiz();
    if (modalHisse) ekleAc(modalHisse, duzenleme);
  });

  window.Sepet = {
    var: varMi, yildiz, ekleAc, modalKapat,
    analiz: (s) => analizler[s] || null,
    sayfaAcildi: () => { ciz(); yukle().then(() => analizYukle()); },
  };
  yukle();
})();
