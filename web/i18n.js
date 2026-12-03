// Dil desteği (İngilizce varsayılan, Türkçe). Diğer betiklerden ÖNCE yüklenir.
//   i18nEkle({en:{anahtar:"..."}, tr:{anahtar:"..."}})  → her modül kendi sözlüğünü ekler
//   t("anahtar", {x:1})   → "{x}" yer tutucularını doldurur; değer fonksiyonsa fonksiyon(p) çağrılır
//   LOC()                 → sayı/tarih biçimi için "en-US" ya da "tr-TR"
//   HTML: data-i18n (metin), data-i18n-html, data-i18n-ph (placeholder), data-i18n-title (ipucu)
//   Dil değişince document üzerinde "dilDegisti" olayı tetiklenir; dinamik içerik onu dinleyip yeniden çizer.
"use strict";
(() => {
  const SOZLUK = { en: {}, tr: {} };
  let dil = localStorage.getItem("dil") === "tr" ? "tr" : "en";
  document.documentElement.lang = dil;

  window.i18nEkle = (s) => { for (const d in s) Object.assign((SOZLUK[d] ||= {}), s[d]); };
  window.t = (k, p) => {
    let s = SOZLUK[dil][k] ?? SOZLUK.en[k] ?? k;
    if (typeof s === "function") return s(p || {});
    if (p) s = s.replace(/\{(\w+)\}/g, (m, a) => (p[a] ?? m));
    return s;
  };
  window.dil = () => dil;
  window.LOC = () => (dil === "tr" ? "tr-TR" : "en-US");
  window.dilUygula = (kok = document) => {
    kok.querySelectorAll("[data-i18n]").forEach((e) => (e.textContent = t(e.dataset.i18n)));
    kok.querySelectorAll("[data-i18n-html]").forEach((e) => (e.innerHTML = t(e.dataset.i18nHtml)));
    kok.querySelectorAll("[data-i18n-ph]").forEach((e) => (e.placeholder = t(e.dataset.i18nPh)));
    kok.querySelectorAll("[data-i18n-title]").forEach((e) => (e.title = t(e.dataset.i18nTitle)));
    document.title = t("uygulama.baslik");
  };
  window.dilDegistir = (d) => {
    dil = d === "tr" ? "tr" : "en";
    localStorage.setItem("dil", dil);
    document.documentElement.lang = dil;
    dilUygula();
    document.dispatchEvent(new CustomEvent("dilDegisti"));
    sunucuyaBildir();
  };
  // Mac bildirimleri (sunucuda üretilir) aynı dilde olsun
  const sunucuyaBildir = () => fetch("/api/dil", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dil }) }).catch(() => {});

  // ortak yardımcılar
  window.sayiYaz = (v, d = 2) => (v === null || v === undefined || !isFinite(v)) ? "—"
    : Number(v).toLocaleString(LOC(), { minimumFractionDigits: d, maximumFractionDigits: d });
  window.paraYaz = (v, d = 2) => (v === null || v === undefined || !isFinite(v)) ? "—" : "$" + sayiYaz(v, d);
  window.yuzdeYaz = (v, d = 2) => (v === null || v === undefined || !isFinite(v)) ? "—"
    : (dil === "tr" ? "%" + sayiYaz(v, d) : sayiYaz(v, d) + "%");   // Türkçede yüzde işareti başta

  // GICS sektör adları (S&P 500 listesi İngilizce gelir)
  const SEKTOR_TR = {
    "Information Technology": "Bilgi Teknolojisi", "Technology": "Teknoloji", "Health Care": "Sağlık",
    "Healthcare": "Sağlık", "Financials": "Finans", "Finance": "Finans", "Financial Services": "Finansal Hizmetler",
    "Consumer Discretionary": "Tüketici (İsteğe Bağlı)", "Consumer Cyclical": "Tüketici (Döngüsel)",
    "Consumer Staples": "Tüketici (Temel)", "Consumer Defensive": "Tüketici (Temel)",
    "Communication Services": "İletişim Hizmetleri", "Telecommunications": "Telekomünikasyon",
    "Industrials": "Sanayi", "Energy": "Enerji", "Utilities": "Kamu Hizmetleri", "Real Estate": "Gayrimenkul",
    "Materials": "Hammadde", "Basic Materials": "Hammadde", "Basic Industries": "Temel Sanayi",
    "Capital Goods": "Sermaye Malları", "Consumer Services": "Tüketici Hizmetleri",
    "Consumer Non-Durables": "Dayanıksız Tüketim", "Consumer Durables": "Dayanıklı Tüketim",
    "Public Utilities": "Kamu Hizmetleri", "Transportation": "Ulaştırma", "Miscellaneous": "Diğer",
    "ETF": "ETF", "Other": "Diğer",
  };
  window.sektorAd = (s) => (dil === "tr" ? SEKTOR_TR[s] || s : s) || "—";

  document.addEventListener("DOMContentLoaded", () => { dilUygula(); sunucuyaBildir(); });
})();
