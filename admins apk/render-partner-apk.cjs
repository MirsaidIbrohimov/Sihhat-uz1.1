"use strict";
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

const OUT_DIR = path.resolve(__dirname);
const OUT_T5 = path.join(OUT_DIR, "T5");
const ROOT_DIR = path.resolve(OUT_DIR, "..");

const FONT_DM = pathToFileURL(path.join(ROOT_DIR, "apps/superadmin-web/public/fonts/DMSans.ttf")).href;
const FONT_MANROPE = pathToFileURL(path.join(ROOT_DIR, "apps/superadmin-web/public/fonts/Manrope.ttf")).href;
const BRAND_DIR = path.join(ROOT_DIR, "apps/superadmin-web/public/branding");

function toDataUrl(filePath, mime) {
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString("base64")}`;
}

const IMG = {
  logo: toDataUrl(path.join(BRAND_DIR, "sihhat-logo.png"), "image/png"),
  partnerLogin: toDataUrl(path.join(BRAND_DIR, "login-partner-retreat.jpg"), "image/jpeg"),
  hero: toDataUrl(path.join(BRAND_DIR, "hero-retreat.jpg"), "image/jpeg"),
  davolash: toDataUrl(path.join(BRAND_DIR, "category-davolash.jpg"), "image/jpeg"),
  wellness: toDataUrl(path.join(BRAND_DIR, "category-wellness.jpg"), "image/jpeg"),
};

const SVG = {
  home: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
  qr: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3h-3M14 20h3M20 20h.01"/></svg>`,
  cal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>`,
  crm: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 12h6M9 16h6"/></svg>`,
  user: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 14.5-4 16 0"/></svg>`,
  chart: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16v-3"/></svg>`,
  comp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>`,
  dl: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  doc: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
  fingerprint: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/></svg>`,
  idcard: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4M14 14h4"/></svg>`,
};

function qrSvg(accent = "#38bdf8", dark = "#0a0f1f") {
  const m = [
    "111111101011011111111",
    "100000100101101000001",
    "101110101110001011101",
    "101110100011011011101",
    "101110101010101011101",
    "100000100101001000001",
    "111111101010101111111",
    "000000001101010000000",
    "110101110110111011011",
    "011010001001100101100",
    "101111101101011100111",
    "010010010010100011010",
    "111011101101111010101",
    "000000001011001011001",
    "111111100101111010110",
    "100000101110001101001",
    "101110100011101011111",
    "101110101101011100010",
    "101110100110101011011",
    "100000101001011001101",
    "111111101110101110011",
  ];
  let rects = "";
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (m[y][x] === "1") {
        rects += `<rect x="${x * 6 + 7}" y="${y * 6 + 7}" width="5.2" height="5.2" rx="1.1" fill="${dark}"/>`;
      }
    }
  }
  return `<svg viewBox="0 0 140 140" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <rect width="140" height="140" rx="14" fill="#ffffff"/>
    ${rects}
    <rect x="55" y="55" width="30" height="30" rx="7" fill="${dark}" stroke="${accent}" stroke-width="2.2"/>
    <text x="70" y="74" text-anchor="middle" fill="#ffffff" font-family="Manrope,sans-serif" font-weight="800" font-size="11">BR</text>
  </svg>`;
}

function bottomNav(activeIdx, isAccountant = false) {
  const items = isAccountant
    ? [
        { icon: SVG.chart, label: "Hisobotlar" },
        { icon: SVG.comp, label: "Solishtirish" },
        { icon: SVG.dl, label: "Eksport" },
        { icon: SVG.doc, label: "Shartlar" },
        { icon: SVG.user, label: "Kabinet" },
      ]
    : [
        { icon: SVG.home, label: "Bosh sahifa" },
        { icon: SVG.qr, label: "Bugun & QR" },
        { icon: SVG.cal, label: "Shaxmatka" },
        { icon: SVG.crm, label: "Bronlar CRM" },
        { icon: SVG.user, label: "Kabinet" },
      ];
  return `<div class="bnav">
    ${items
      .map(
        (it, i) => `<div class="bnav-item ${i === activeIdx ? "active" : ""}">
          <span class="bnav-ic">${it.icon}</span>
          <span class="bnav-lbl">${it.label}</span>
        </div>`
      )
      .join("")}
  </div>`;
}

function statusBar(light = false) {
  return `<div class="sbar ${light ? "sbar-light" : ""}">
    <span class="stime">9:41</span>
    <div class="sisland"></div>
    <div class="sicons">
      <span>4G</span>
      <span class="sbat">100%</span>
    </div>
  </div>`;
}

const SCREENS = {
  "01A": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="hero-login" style="background-image:linear-gradient(180deg,rgba(10,15,31,0.22) 0%,rgba(10,15,31,0.92) 100%),url('${IMG.partnerLogin}')">
          <div class="row-between">
            <span class="pill pill-accent">✨ Hamkorlar APK v1.0</span>
            <span class="pill pill-glass">0% komissiya</span>
          </div>
          <div class="login-brand">
            <img src="${IMG.logo}" class="brand-logo" alt=""/>
            <div>
              <div class="h-title">Sihhat.uz Hamkor</div>
              <div class="h-sub">Sanatoriya CRM · Resepshn · Hisobchi</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-6">
            <span class="card-title">Tizimga kirish</span>
            <span class="badge-ok">● API Himoyalangan</span>
          </div>
          <div class="role-pills mb-8">
            <span class="rpill active">Direktor</span>
            <span class="rpill">Resepshn</span>
            <span class="rpill">Hisobchi</span>
          </div>
          <div class="field-lbl">Login yoki ishchi email</div>
          <div class="input-box mb-6">
            <span>👤</span>
            <span class="input-val">zomin.direktor@sihhat.uz</span>
            <span class="badge-mini">✓ Faol</span>
          </div>
          <div class="field-lbl">Maxfiy parol</div>
          <div class="input-box mb-8">
            <span>🔒</span>
            <span class="input-val">••••••••••••</span>
            <span class="muted">👁️</span>
          </div>
          <div class="btn-primary mb-6">Kirish · Boshqaruv paneli →</div>
          <div class="bio-box">
            <div class="bio-ic">${SVG.fingerprint}</div>
            <div style="flex:1">
              <div class="bio-title">FaceID / Barmoq izi va 4-xonali PIN</div>
              <div class="bio-sub">Resepshn xodimlari uchun 1 soniyada tezkor kirish</div>
            </div>
            <span class="pill pill-mint">Yoqilgan</span>
          </div>
        </div>

        <div class="card card-soft">
          <div class="row-between">
            <div>
              <div class="card-title">Yangi sanatoriya qo‘shish</div>
              <div class="muted-xs">Onlayn anketa · Superadmin tasdig‘i bilan</div>
            </div>
            <span class="btn-outline-sm">Ariza topshirish →</span>
          </div>
        </div>
      </div>
    </div>
  `,

  "01B": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div class="row-gap">
            <img src="${IMG.logo}" class="top-logo" alt=""/>
            <div>
              <div class="top-sub">Zomin Sog‘lomlik Maskani ▾</div>
              <div class="top-title">Bahrom Jo‘rayev <span class="id-chip">#519204</span></div>
            </div>
          </div>
          <div class="row-gap">
            <span class="role-tag">DIREKTOR</span>
            <div class="icon-btn">🔔<span class="dot-badge">3</span></div>
          </div>
        </div>

        <div class="search-br">
          <span class="br-prefix">BR-</span>
          <span class="search-ph">48219 kodi, #ID yoki pasport...</span>
          <span class="qr-mini-btn">📷 QR</span>
        </div>

        <div class="kpi-hero">
          <div class="row-between">
            <span class="kpi-h-lbl">TASDIQLANGAN TUSHUM (NOYABR)</span>
            <span class="pill pill-mint">0% komissiya</span>
          </div>
          <div class="kpi-h-val">68 400 000 <small>so‘m</small></div>
          <div class="kpi-h-sub">54,2 mln onlayn · 14,2 mln joyida kassa · ▲ +18.4%</div>
        </div>

        <div class="grid-3">
          <div class="mini-kpi">
            <div class="mk-lbl">Faol bronlar</div>
            <div class="mk-val">48 <small>ta</small></div>
            <div class="mk-tag ok">32 xona · 16 koyka</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">Xona bandligi</div>
            <div class="mk-val">86.4<small>%</small></div>
            <div class="mk-tag info">42/48 band · 6 bo‘sh</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">Bugun navbat</div>
            <div class="mk-val">9 / 5</div>
            <div class="mk-tag warn">9 kelish · 5 ketish</div>
          </div>
        </div>

        <div class="qactions">
          <div class="qa-btn"><span class="qa-ic">📷</span><span>QR Check-in</span></div>
          <div class="qa-btn"><span class="qa-ic">📅</span><span>Shaxmatka</span></div>
          <div class="qa-btn"><span class="qa-ic">➕</span><span>Qo‘lda bron</span></div>
          <div class="qa-btn"><span class="qa-ic">🖨️</span><span>E-mehmon</span></div>
        </div>

        <div class="card">
          <div class="row-between mb-6">
            <span class="card-title">Bugun keladigan mehmonlar (9)</span>
            <span class="link-xs">Barchasi →</span>
          </div>
          <div class="list-row">
            <div>
              <div class="row-gap"><span class="br-badge">BR-48219</span><strong class="txt-sm">Mirsaid Ibrohimov</strong></div>
              <div class="muted-xs">201-Lyuks (Butun xona) · 10 kun · 4,5 mln to‘langan</div>
            </div>
            <span class="btn-ok-xs">✓ Joylashtirish</span>
          </div>
          <div class="list-row" style="border-bottom:0;padding-bottom:0">
            <div>
              <div class="row-gap"><span class="br-badge">BR-73904</span><strong class="txt-sm">Rustam Karimov</strong></div>
              <div class="muted-xs">104-xona · 1-koyka (Erkaklar) · Profsoyuz yo‘llanma</div>
            </div>
            <span class="btn-ok-xs">✓ Joylashtirish</span>
          </div>
        </div>
      </div>
      ${bottomNav(0)}
    </div>
  `,

  "01C": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Resepshn va Operatsion markaz</div>
            <div class="top-title">Bugungi ishlar · 29-Noyabr</div>
          </div>
          <span class="pill pill-mint">● Jonli (20s)</span>
        </div>

        <div class="seg-tabs">
          <span class="seg active">Keladiganlar (9)</span>
          <span class="seg">Ketadiganlar (5)</span>
          <span class="seg">To‘lovi qolgan (2)</span>
        </div>

        <div class="guest-card">
          <div class="row-between mb-4">
            <div class="row-gap">
              <span class="br-badge">BR-48219</span>
              <span class="src-tag">📱 Mobil ilova</span>
            </div>
            <span class="badge-ok">● To‘langan (4,5 mln)</span>
          </div>
          <div class="gc-name">Mirsaid Ibrohimov</div>
          <div class="gc-meta">Pasport: AD 4829104 · +998 90 123 45 67</div>
          <div class="gc-room">🏠 201-xona · Standart (Butun xona · 2 kishi) · 10 tun</div>
          <div class="row-gap mt-6">
            <span class="btn-primary-sm" style="flex:1">✓ 1-klik Joylashtirish (Check-in)</span>
            <span class="btn-icon-sm">🖨️ E-mehmon</span>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-4">
            <div class="row-gap">
              <span class="br-badge">BR-73904</span>
              <span class="src-tag">🏢 Kasaba uyushmasi</span>
            </div>
            <span class="badge-info">● Tasdiqlangan</span>
          </div>
          <div class="gc-name">Karimov Rustam Abdullayevich</div>
          <div class="gc-meta">AD 3190412 · Navoiy KMK yo‘llanmasi #NKMK-14</div>
          <div class="gc-room">🛏️ 104-xona · 1-koyka (Erkaklar 4 o‘rinli xonasi)</div>
          <div class="row-gap mt-6">
            <span class="btn-primary-sm" style="flex:1">✓ Joylashtirish</span>
            <span class="btn-icon-sm">🖨️ E-mehmon</span>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-4">
            <div class="row-gap">
              <span class="br-badge">BR-61520</span>
              <span class="src-tag">📞 Telefon bron</span>
            </div>
            <span class="badge-warn">● Joyida to‘lov: 660 000 so‘m</span>
          </div>
          <div class="gc-name">Dilfuza Saidova</div>
          <div class="gc-meta">AC 1190442 · +998 97 400 11 22</div>
          <div class="gc-room">🛏️ 105-xona · 2-koyka (Ayollar 4 o‘rinli xonasi)</div>
          <div class="row-gap mt-6">
            <span class="btn-warn-sm" style="flex:1">💳 To‘lov qabuli (Naqd / Terminal)</span>
            <span class="btn-icon-sm">🖨️</span>
          </div>
        </div>
      </div>
      ${bottomNav(1)}
    </div>
  `,

  "02A": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Resepshn Tezkor Skaneri</div>
            <div class="top-title">QR-Vaucher & Pasport Skaner</div>
          </div>
          <span class="pill pill-glass">🔦 Chiroq</span>
        </div>

        <div class="scanner-box">
          <div class="scan-frame">
            <div class="corner tl"></div><div class="corner tr"></div>
            <div class="corner bl"></div><div class="corner br"></div>
            <div class="qr-inside">${qrSvg("#38bdf8", "#0a0f1f")}</div>
            <div class="scan-laser"></div>
          </div>
          <div class="scan-hint">Mijoz ilovasidagi QR-Vaucherni ramkaga tuting</div>
        </div>

        <div class="search-br">
          <span class="br-prefix">BR-</span>
          <span class="input-val" style="flex:1;font-weight:800">48219</span>
          <span class="badge-ok">✓ Topildi (0.1s)</span>
        </div>

        <div class="card card-highlight">
          <div class="row-between mb-4">
            <div class="row-gap">
              <span class="br-badge">BR-48219</span>
              <span class="badge-ok">✓ Elektron QR-Vaucher haqiqiy</span>
            </div>
            <span class="id-chip">#482910</span>
          </div>
          <div class="gc-name">Mirsaid Ibrohimov</div>
          <div class="gc-meta">+998 90 123 45 67 · Pasport: AD 4829104</div>
          <div class="divider"></div>
          <div class="grid-2 mb-6">
            <div>
              <div class="muted-xs">Xona va joylashish</div>
              <div class="txt-xs-b">201-xona · Standart (2 kishilik)</div>
            </div>
            <div>
              <div class="muted-xs">To‘lov holati</div>
              <div class="txt-xs-b mint">4 500 000 so‘m (To‘langan)</div>
            </div>
          </div>
          <div class="row-gap">
            <div class="btn-primary" style="flex:1">✓ Darhol joylashtirish (Check-in) →</div>
            <span class="btn-icon-sm">🖨️</span>
          </div>
        </div>
      </div>
      ${bottomNav(1)}
    </div>
  `,

  "02B": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div class="row-gap">
            <span class="back-btn">‹</span>
            <div>
              <div class="top-sub">Bron tafsiloti va kassa</div>
              <div class="top-title">Bron #BR-48219</div>
            </div>
          </div>
          <span class="badge-ok">● JOYLASHGAN</span>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">Mehmon va Pasport / JShShIR</span>
            <span class="pill pill-accent">📷 MRZ Skan</span>
          </div>
          <div class="info-grid">
            <div class="ig-item">
              <span class="ig-lbl">F.I.Sh.</span>
              <span class="ig-val">Karimov Rustam Abdullayevich</span>
            </div>
            <div class="ig-item">
              <span class="ig-lbl">Telefon</span>
              <span class="ig-val mint">+998 90 123 45 67</span>
            </div>
            <div class="ig-item">
              <span class="ig-lbl">Pasport / ID seriya</span>
              <span class="ig-val">AD 4829104 (14.08.1985)</span>
            </div>
            <div class="ig-item">
              <span class="ig-lbl">JShShIR (PINFL)</span>
              <span class="ig-val">31408851920041</span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">Ajratilgan xona va koyka</span>
            <span class="link-xs">Ko‘chirish ✎</span>
          </div>
          <div class="room-box">
            <div>
              <div class="txt-sm-b">104-xona · 1-koyka (Erkaklar xonasi)</div>
              <div class="muted-xs">22.11.2026 (14:00) — 29.11.2026 (12:00) · 7 tun</div>
              <div class="muted-xs">Manba: Navoiy KMK Kasaba uyushmasi (#NKMK-2026/14)</div>
            </div>
            <span class="pill pill-glass">1-koyka</span>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">To‘lov va Joyida kassa qaydlari</span>
            <span class="badge-ok">To‘liq to‘langan</span>
          </div>
          <div class="pay-row">
            <div>
              <div class="txt-xs-b">Shartnoma / Profsoyuz kvotasi</div>
              <div class="muted-xs">Blank #PU-88412 · 22.11 · 09:15</div>
            </div>
            <div class="text-right">
              <div class="txt-xs-b">2 000 000 so‘m</div>
              <span class="badge-mini">Tasdiqlangan</span>
            </div>
          </div>
          <div class="pay-row" style="border-bottom:0">
            <div>
              <div class="txt-xs-b">Joyida to‘lov · Terminal (Uzcard)</div>
              <div class="muted-xs">Chek #004918 · 22.11 · 09:20</div>
            </div>
            <div class="text-right">
              <div class="txt-xs-b mint">660 000 so‘m</div>
              <span class="badge-mini">Direktor tasdiqlagan</span>
            </div>
          </div>
          <div class="row-gap mt-6">
            <span class="btn-outline-sm" style="flex:1">+ Joyida to‘lov qaydi</span>
            <span class="btn-primary-sm" style="flex:1">🖨️ E-mehmon anketasi</span>
          </div>
        </div>
      </div>
      ${bottomNav(1)}
    </div>
  `,

  "02C": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div class="row-gap">
            <span class="back-btn">‹</span>
            <div>
              <div class="top-sub">1-tugmada rasmiy blanka</div>
              <div class="top-title">🖨️ E-Mehmon Anketasi</div>
            </div>
          </div>
          <span class="pill pill-mint">Tayyor PDF</span>
        </div>

        <div class="emehmon-sheet">
          <div class="em-head">
            <div class="row-gap">
              <img src="${IMG.logo}" class="em-logo" alt=""/>
              <div>
                <div class="em-org">ZOMIN SOG‘LOMLIK MASKANI</div>
                <div class="em-sub">MEHMONNI RO‘YXATGA OLISH ANKETASI (E-MEHMON)</div>
              </div>
            </div>
            <div class="text-right">
              <div class="em-br">BR-48219</div>
              <div class="em-date">29.11.2026</div>
            </div>
          </div>

          <table class="em-table">
            <tr><td>Mehmon F.I.Sh.</td><td><strong>Karimov Rustam Abdullayevich</strong></td></tr>
            <tr><td>Telefon raqami</td><td>+998 90 123 45 67</td></tr>
            <tr><td>Pasport / ID seriya</td><td><strong>AD 4829104</strong> (14.08.1985)</td></tr>
            <tr><td>JShShIR (PINFL)</td><td>31408851920041</td></tr>
            <tr><td>Joylashish turi</td><td>1 kishilik joy (Erkaklar xonasi · 1 o‘rin)</td></tr>
            <tr><td>Ajratilgan xona</td><td><strong>104-xona · 1-koyka</strong></td></tr>
            <tr><td>Kelish va ketish</td><td>22.11.2026 (14:00) — 29.11.2026 (12:00)</td></tr>
            <tr><td>Yo‘llanma manbasi</td><td>Navoiy KMK Kasaba uyushmasi (SH-14)</td></tr>
            <tr><td>Jami to‘lov summasi</td><td><strong style="color:#059669">2 660 000 so‘m (To‘langan)</strong></td></tr>
          </table>

          <div class="em-note">
            Sanatoriya ichki tartib-qoidalari, yong‘in xavfsizligi va shifokor belgilagan davolanish rejimi bilan tanishdim.
          </div>

          <div class="em-foot">
            <div>
              <div class="em-sign">Mehmon imzosi: ___________________</div>
              <div class="em-staff">Resepshn xodimi: <u>Umarova M. (#682011)</u></div>
            </div>
            <div class="em-qr">${qrSvg("#0284c7", "#0f172a")}</div>
          </div>
        </div>

        <div class="row-gap mt-6">
          <div class="btn-primary" style="flex:1">🖨️ Wi-Fi / Bluetooth Printer</div>
          <div class="btn-outline-sm">📤 PDF ulashish</div>
        </div>
      </div>
      ${bottomNav(1)}
    </div>
  `,

  "03A": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">48 xona · 112 koyka-o‘rin</div>
            <div class="top-title">Bandlik Kalendari (Shaxmatka)</div>
          </div>
          <span class="btn-primary-xs">+ Bron</span>
        </div>

        <div class="date-strip">
          <span class="ds-nav">‹</span>
          <span class="ds-title">📅 22-Noyabr — 28-Noyabr 2026</span>
          <span class="ds-nav">›</span>
        </div>

        <div class="legend-row">
          <span class="leg"><i class="dot-b ok"></i>Band</span>
          <span class="leg"><i class="dot-b info"></i>●●●○ Koyka</span>
          <span class="leg"><i class="dot-b warn"></i>Kutilmoqda</span>
          <span class="leg"><i class="dot-b err"></i>Ta’mirda</span>
        </div>

        <div class="shax-card">
          <div class="row-between mb-3">
            <div>
              <div class="txt-sm-b">101 · Standart (Butun xona · 2 kishi)</div>
              <div class="muted-xs">450 000 so‘m/tun · 3 mahal ovqat + muolaja</div>
            </div>
            <span class="badge-ok">Band (2/2)</span>
          </div>
          <div class="shax-days">
            <div class="sd ok">22<span>Band</span></div>
            <div class="sd ok">23<span>Band</span></div>
            <div class="sd ok">24<span>Band</span></div>
            <div class="sd free">25<span>+Bo‘sh</span></div>
            <div class="sd free">26<span>+Bo‘sh</span></div>
            <div class="sd ok">27<span>Band</span></div>
          </div>
        </div>

        <div class="shax-card active-shax">
          <div class="row-between mb-3">
            <div>
              <div class="txt-sm-b">104 · Erkaklar koyka-xonasi (4 o‘rin)</div>
              <div class="muted-xs">👦 Erkaklar xonasi · 380 000 so‘m / koyka</div>
            </div>
            <span class="badge-info">3/4 Koyka · 1 bo‘sh</span>
          </div>
          <div class="shax-days">
            <div class="sd koyka">22<span>●●●○</span></div>
            <div class="sd koyka">23<span>●●●○</span></div>
            <div class="sd koyka sel">24<span>3/4</span></div>
            <div class="sd koyka">25<span>●●●○</span></div>
            <div class="sd koyka">26<span>●●●○</span></div>
            <div class="sd free">27<span>+Bo‘sh</span></div>
          </div>
        </div>

        <div class="shax-card">
          <div class="row-between mb-3">
            <div>
              <div class="txt-sm-b">105 · Ayollar koyka-xonasi (4 o‘rin)</div>
              <div class="muted-xs">👩 Ayollar xonasi · 380 000 so‘m / koyka</div>
            </div>
            <span class="badge-info">2/4 Koyka · 2 bo‘sh</span>
          </div>
          <div class="shax-days">
            <div class="sd koyka">22<span>●●○○</span></div>
            <div class="sd koyka">23<span>●●○○</span></div>
            <div class="sd koyka">24<span>●●○○</span></div>
            <div class="sd koyka">25<span>●●○○</span></div>
            <div class="sd free">26<span>+Bo‘sh</span></div>
            <div class="sd free">27<span>+Bo‘sh</span></div>
          </div>
        </div>

        <div class="shax-card">
          <div class="row-between">
            <div>
              <div class="txt-sm-b">202 · Lyuks Panorama (2 kishilik)</div>
              <div class="muted-xs">Santexnika ko‘rigi (22–24 Noyabr)</div>
            </div>
            <span class="badge-err">🔒 Ta’mirda</span>
          </div>
        </div>
      </div>
      ${bottomNav(2)}
    </div>
  `,

  "03B": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div class="row-gap">
            <span class="back-btn">‹</span>
            <div>
              <div class="top-sub">Shaxmatka · Xona pasporti</div>
              <div class="top-title">104-xona · 24-Noyabr</div>
            </div>
          </div>
          <span class="badge-info">3/4 Band · 1 bo‘sh</span>
        </div>

        <div class="card card-soft mb-6">
          <div class="row-between">
            <div>
              <div class="txt-sm-b">👦 Erkaklar 4 o‘rinli koyka-xonasi</div>
              <div class="muted-xs">1-qavat · Balkonli · 380 000 so‘m / koyka-tun</div>
            </div>
            <span class="pill pill-mint">●●●○</span>
          </div>
        </div>

        <div class="bed-card">
          <div class="row-between">
            <span class="bed-num">🛏️ 1-koyka · Band</span>
            <span class="pill pill-glass">22.11 — 29.11</span>
          </div>
          <div class="txt-sm-b mt-2">Rustam Karimov</div>
          <div class="muted-xs">🏢 Navoiy KMK Profsoyuz · Pasport: AD 4829104</div>
        </div>

        <div class="bed-card">
          <div class="row-between">
            <span class="bed-num">🛏️ 2-koyka · Band</span>
            <span class="pill pill-glass">21.11 — 27.11</span>
          </div>
          <div class="txt-sm-b mt-2">Otabek Nurmatov</div>
          <div class="muted-xs">📱 Mobil ilova (BR-51209) · Pasport: AB 3319021</div>
        </div>

        <div class="bed-card">
          <div class="row-between">
            <span class="bed-num">🛏️ 3-koyka · Band</span>
            <span class="pill pill-glass">23.11 — 28.11</span>
          </div>
          <div class="txt-sm-b mt-2">Shavkatbek Mirzayev</div>
          <div class="muted-xs">📞 Telefon bron (BR-54810) · Pasport: AC 8820144</div>
        </div>

        <div class="bed-card bed-free">
          <div class="row-between">
            <span class="bed-num mint">✨ 4-koyka · BO‘SH O‘RIN</span>
            <span class="badge-ok">24.11 dan bo‘sh</span>
          </div>
          <div class="txt-xs-b mt-2">Yangi erkak mehmon joylashtirish mumkin</div>
          <div class="muted-xs mb-4">Narxi: 380 000 so‘m/tun (3 mahal ovqat + muolaja)</div>
          <div class="row-gap">
            <span class="btn-primary-sm" style="flex:1">+ 4-koykaga bron qo‘shish</span>
            <span class="btn-outline-sm">🔔 Kutishdan</span>
          </div>
        </div>

        <div class="row-gap mt-4">
          <span class="btn-outline-sm" style="flex:1">⇄ Xonani ko‘chirish</span>
          <span class="btn-err-sm" style="flex:1">🔒 Ta’mirga yopish</span>
        </div>
      </div>
      ${bottomNav(2)}
    </div>
  `,

  "03C": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div class="row-gap">
            <span class="back-btn">‹</span>
            <div>
              <div class="top-sub">104-xona · 4-koyka (Erkaklar)</div>
              <div class="top-title">Qo‘lda yangi bron yaratish</div>
            </div>
          </div>
          <span class="pill pill-accent">BR-Avto</span>
        </div>

        <div class="card">
          <div class="field-lbl">Bron manbasi</div>
          <div class="role-pills mb-6">
            <span class="rpill active">📞 Telefon / Qabul</span>
            <span class="rpill">🏢 Profsoyuz</span>
            <span class="rpill">🔔 Kutish</span>
          </div>

          <div class="field-lbl">Joylashish turi</div>
          <div class="grid-2 mb-6">
            <div class="sel-box">🏠 Butun xona</div>
            <div class="sel-box active">🛏️ 1 kishilik koyka</div>
          </div>

          <div class="field-lbl">Muddat va sanalar (3 / 7 / 10 / 12 / 14 kun)</div>
          <div class="day-chips mb-6">
            <span class="dchip">3 kun</span>
            <span class="dchip active">7 kun</span>
            <span class="dchip">10 kun</span>
            <span class="dchip">12 kun</span>
            <span class="dchip">14 kun</span>
          </div>

          <div class="grid-2 mb-6">
            <div class="input-box"><span>📅</span><span class="input-val">24 Noy 2026</span></div>
            <div class="input-box"><span>📅</span><span class="input-val">01 Dek 2026</span></div>
          </div>

          <div class="field-lbl">Mehmon F.I.Sh. va Telefon</div>
          <div class="input-box mb-4"><span>👤</span><span class="input-val">Tursunov Ulug‘bek</span></div>
          <div class="input-box mb-4"><span>📞</span><span class="input-val">+998 90 345 67 89</span></div>
          <div class="input-box mb-6"><span style="color:#38bdf8;display:inline-flex">${SVG.idcard}</span><span class="input-val">AD 7741209 · JShShIR</span><span class="pill pill-accent">📷</span></div>

          <div class="total-bar mb-6">
            <div>
              <div class="muted-xs">7 tun × 380 000 so‘m (0% komissiya)</div>
              <div class="txt-sm-b">Jami yo‘llanma:</div>
            </div>
            <div class="tot-val">2 660 000 so‘m</div>
          </div>

          <div class="btn-primary">✓ Bronni saqlash va BR-kod berish →</div>
        </div>
      </div>
      ${bottomNav(2)}
    </div>
  `,

  "04A": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">3-Tabli Mijozlar va Bronlar Tizimi</div>
            <div class="top-title">Bronlar va Mijozlar CRM</div>
          </div>
          <span class="btn-primary-xs">+ Qo‘shish</span>
        </div>

        <div class="seg-tabs">
          <span class="seg active">📋 Bronlar (48)</span>
          <span class="seg">🔔 Kutish (9)</span>
          <span class="seg">🏢 Profsoyuz (4)</span>
        </div>

        <div class="search-br">
          <span class="br-prefix">BR-</span>
          <span class="search-ph">5 xonali raqam, ism yoki telefon...</span>
          <span class="pill pill-glass">Filtr ▾</span>
        </div>

        <div class="guest-card">
          <div class="row-between mb-3">
            <span class="br-badge">BR-48219</span>
            <span class="badge-ok">● Tasdiqlangan · Ilova</span>
          </div>
          <div class="gc-name">Mirsaid Ibrohimov <span class="id-chip">#482910</span></div>
          <div class="gc-meta">05 Dek – 15 Dek (10 tun) · 201-xona Standart (Butun xona)</div>
          <div class="row-between mt-4">
            <strong class="txt-sm mint">4 500 000 so‘m</strong>
            <div class="row-gap">
              <span class="btn-outline-xs">🖨️ E-mehmon</span>
              <span class="btn-ok-xs">✓ Check-in</span>
            </div>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-3">
            <span class="br-badge">BR-73904</span>
            <span class="badge-info">● Joylashgan · Profsoyuz</span>
          </div>
          <div class="gc-name">Rustam Karimov</div>
          <div class="gc-meta">22 Noy – 29 Noy (7 tun) · 104-xona · 1-koyka (Erkaklar)</div>
          <div class="row-between mt-4">
            <strong class="txt-sm">2 660 000 so‘m</strong>
            <div class="row-gap">
              <span class="btn-outline-xs">🖨️ Anketa</span>
              <span class="btn-outline-xs">Tafsilot →</span>
            </div>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-3">
            <span class="br-badge">BR-61520</span>
            <span class="badge-warn">● Joyida to‘lov · Telefon</span>
          </div>
          <div class="gc-name">Dilfuza Saidova</div>
          <div class="gc-meta">24 Noy – 01 Dek (7 tun) · 105-xona · 2-koyka (Ayollar)</div>
          <div class="row-between mt-4">
            <strong class="txt-sm" style="color:#fbbf24">660 000 so‘m qoldiq</strong>
            <span class="btn-warn-xs">💳 To‘lov qabuli</span>
          </div>
        </div>
      </div>
      ${bottomNav(3)}
    </div>
  `,

  "04B": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Bo‘sh joy chiqsa xabar & Qayta taklif</div>
            <div class="top-title">Kutish ro‘yxati va CRM</div>
          </div>
          <span class="btn-primary-xs">+ So‘rov</span>
        </div>

        <div class="seg-tabs">
          <span class="seg">📋 Bronlar (48)</span>
          <span class="seg active">🔔 Kutish & CRM (9)</span>
          <span class="seg">🏢 Profsoyuz (4)</span>
        </div>

        <div class="grid-2 mb-6">
          <div class="mini-kpi">
            <div class="mk-lbl">Kutish ro‘yxati</div>
            <div class="mk-val">9 <small>mijoz</small></div>
            <div class="mk-tag warn">5 koyka · 4 butun xona</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">6+ oy qayta taklif</div>
            <div class="mk-val">18 <small>mijoz</small></div>
            <div class="mk-tag info">Doimiy dam oluvchilar</div>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-3">
            <span class="badge-warn">🔔 Kutish ro‘yxati</span>
            <span class="muted-xs">29.11.2026 dan</span>
          </div>
          <div class="gc-name">Rustamov Mahmudjon</div>
          <div class="gc-meta">📞 +998 90 123 45 67 · 🛏️ 1 joy (Erkaklar koyka)</div>
          <div class="gc-room">🫁 Nafas yo‘llari va Tuzli g‘or · 104-xona bo‘shasa</div>
          <div class="row-gap mt-4">
            <span class="btn-outline-sm">📞 Qo‘ng‘iroq</span>
            <span class="btn-primary-sm" style="flex:1">✓ Bo‘sh koykaga bron qilish</span>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-3">
            <span class="badge-info">🔄 6+ oy qayta chaqirish</span>
            <span class="muted-xs">May oyida bo‘lgan</span>
          </div>
          <div class="gc-name">Dilnoza Rahimova</div>
          <div class="gc-meta">📞 +998 93 555 44 33 · 🏠 Butun xona (Standart)</div>
          <div class="gc-room">❤️ Yurak-qon tomir profilaktikasi · 10 kun</div>
          <div class="row-gap mt-4">
            <span class="btn-outline-sm">💬 Taklif yuborish</span>
            <span class="btn-primary-sm" style="flex:1">✓ Bron qilish</span>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-3">
            <span class="badge-warn">🔔 Kutish ro‘yxati</span>
            <span class="muted-xs">02.12.2026 dan</span>
          </div>
          <div class="gc-name">Sabohat Toshpo‘latova</div>
          <div class="gc-meta">📞 +998 97 701 22 88 · 🛏️ 1 joy (Ayollar koyka)</div>
        </div>
      </div>
      ${bottomNav(3)}
    </div>
  `,

  "04C": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Shartnoma asosida ajratilgan o‘rinlar</div>
            <div class="top-title">Kasaba uyushmalari kvotasi</div>
          </div>
          <span class="btn-primary-xs">+ Kvota</span>
        </div>

        <div class="seg-tabs">
          <span class="seg">📋 Bronlar (48)</span>
          <span class="seg">🔔 Kutish (9)</span>
          <span class="seg active">🏢 Profsoyuz (4)</span>
        </div>

        <div class="kpi-hero mb-6">
          <div class="row-between">
            <span class="kpi-h-lbl">KASABA UYUSHMALARI KVOTASI</span>
            <span class="pill pill-mint">68.5% bajarildi</span>
          </div>
          <div class="kpi-h-val">24 / 35 <small>yo‘llanma</small></div>
          <div class="kpi-h-sub">4 ta faol korxona shartnomasi · Qolgan kvota: 11 ta</div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-2">
            <strong class="txt-sm">O‘zbekiston Kasaba uyushmalari federatsiyasi</strong>
            <span class="badge-ok">14 / 20</span>
          </div>
          <div class="muted-xs mb-4">Shartnoma: SH-2026/08 · Aloqa: +998 71 256 00 00</div>
          <div class="pbar"><div class="pfill" style="width:70%"></div></div>
          <div class="row-between mt-4">
            <span class="muted-xs">Qolgan bo‘sh kvota: <strong>6 ta yo‘llanma</strong></span>
            <span class="btn-primary-xs">+1 Yo‘llanma keldi</span>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-2">
            <strong class="txt-sm">Navoiy KMK Kasaba uyushmasi qo‘mitasi</strong>
            <span class="badge-ok">8 / 10</span>
          </div>
          <div class="muted-xs mb-4">Shartnoma: NKMK-2026/14 · Aloqa: +998 79 223 44 55</div>
          <div class="pbar"><div class="pfill" style="width:80%"></div></div>
          <div class="row-between mt-4">
            <span class="muted-xs">Qolgan bo‘sh kvota: <strong>2 ta yo‘llanma</strong></span>
            <span class="btn-primary-xs">+1 Yo‘llanma keldi</span>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-2">
            <strong class="txt-sm">O‘zbekiston Temir Yo‘llari AJ</strong>
            <span class="badge-info">2 / 5</span>
          </div>
          <div class="muted-xs mb-4">Shartnoma: TY-2026/03 · Aloqa: +998 71 238 80 00</div>
          <div class="pbar"><div class="pfill" style="width:40%"></div></div>
          <div class="row-between mt-4">
            <span class="muted-xs">Qolgan bo‘sh kvota: <strong>3 ta yo‘llanma</strong></span>
            <span class="btn-primary-xs">+1 Yo‘llanma keldi</span>
          </div>
        </div>
      </div>
      ${bottomNav(3)}
    </div>
  `,

  "05A": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Direktor Moliya va Kassa nazorati</div>
            <div class="top-title">To‘lovlar va O‘tkazmalar</div>
          </div>
          <span class="pill pill-mint">Ledger 4/4</span>
        </div>

        <div class="grid-2 mb-6">
          <div class="mini-kpi">
            <div class="mk-lbl">Bankka o‘tkazilgan</div>
            <div class="mk-val">49,8 <small>mln</small></div>
            <div class="mk-tag ok">4,4 mln so‘m yo‘lda</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">Joyida kassa (Noyabr)</div>
            <div class="mk-val">14,2 <small>mln</small></div>
            <div class="mk-tag info">8,4 naqd · 5,8 terminal</div>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">Direktor tasdig‘ini kutayotgan (2)</span>
            <span class="badge-warn">● Kassa qaydi</span>
          </div>

          <div class="pay-approve">
            <div class="row-between">
              <span class="br-badge">BR-61520 · Dilfuza Saidova</span>
              <strong class="txt-sm" style="color:#fbbf24">660 000 so‘m</strong>
            </div>
            <div class="muted-xs mt-2">Terminal (Uzcard) · Chek #004918 · Kiritdi: Umarova M.</div>
            <div class="row-gap mt-4">
              <span class="btn-ok-xs" style="flex:1;text-align:center">✓ Tasdiqlash</span>
              <span class="btn-outline-xs" style="flex:1;text-align:center">✎ Tuzatish (CORRECTED)</span>
            </div>
          </div>

          <div class="pay-approve" style="margin-bottom:0">
            <div class="row-between">
              <span class="br-badge">BR-59104 · Anvar Qodirov</span>
              <strong class="txt-sm" style="color:#fbbf24">1 520 000 so‘m</strong>
            </div>
            <div class="muted-xs mt-2">Naqd kassa · Kvitansiya #118 · Kiritdi: Umarova M.</div>
            <div class="row-gap mt-4">
              <span class="btn-ok-xs" style="flex:1;text-align:center">✓ Tasdiqlash</span>
              <span class="btn-outline-xs" style="flex:1;text-align:center">✎ Tuzatish</span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">So‘nggi bank o‘tkazmalari (Payouts)</span>
            <span class="badge-ok">0% komissiya</span>
          </div>
          <div class="list-row">
            <div>
              <div class="txt-xs-b">O‘tkazma #PO-2026-114</div>
              <div class="muted-xs">Agrobank MFO 00394 · 25.11.2026</div>
            </div>
            <div class="text-right">
              <div class="txt-xs-b mint">28 400 000 so‘m</div>
              <span class="badge-mini">Bank tasdiqlagan</span>
            </div>
          </div>
          <div class="list-row" style="border-bottom:0;padding-bottom:0">
            <div>
              <div class="txt-xs-b">O‘tkazma #PO-2026-119</div>
              <div class="muted-xs">Agrobank MFO 00394 · 29.11.2026</div>
            </div>
            <div class="text-right">
              <div class="txt-xs-b">4 400 000 so‘m</div>
              <span class="badge-warn">Yo‘lda (In-transit)</span>
            </div>
          </div>
        </div>
      </div>
      ${bottomNav(4)}
    </div>
  `,

  "05B": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Jamshid Xolmatov <span class="id-chip">#840192</span></div>
            <div class="top-title">Hisobchi Moliyaviy Paneli</div>
          </div>
          <span class="role-tag" style="background:rgba(52,211,153,0.2);color:#34d399">HISOBCHI</span>
        </div>

        <div class="day-chips mb-6">
          <span class="dchip">Bugun</span>
          <span class="dchip">7 kun</span>
          <span class="dchip">30 kun</span>
          <span class="dchip active">Noyabr</span>
          <span class="dchip">☑ Solishtirish</span>
        </div>

        <div class="grid-2 mb-6">
          <div class="mini-kpi">
            <div class="mk-lbl">Sof onlayn tushum</div>
            <div class="mk-val">54,2 <small>mln</small></div>
            <div class="mk-tag ok">▲ +16.2% (Oktabrga)</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">Joyida tasdiqlangan</div>
            <div class="mk-val">14,2 <small>mln</small></div>
            <div class="mk-tag info">▲ +9.4% · Naqd+Term</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">Qaytarilgan (Refund)</div>
            <div class="mk-val">1,2 <small>mln</small></div>
            <div class="mk-tag ok">▼ -35% · 1 ta bron</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">Bankka tushgan</div>
            <div class="mk-val">49,8 <small>mln</small></div>
            <div class="mk-tag warn">4,4 mln so‘m yo‘lda</div>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">Noyabr vs Oktabr solishtiruvi</span>
            <span class="badge-mini">RepeatableRead</span>
          </div>
          <div class="comp-row">
            <span>Onlayn bron tushumi (GMV)</span>
            <strong>55 400 000 so‘m</strong>
            <span class="mint">+15.1%</span>
          </div>
          <div class="comp-row">
            <span>Joyida naqd (Tasdiqlangan)</span>
            <strong>8 400 000 so‘m</strong>
            <span class="mint">+10.5%</span>
          </div>
          <div class="comp-row">
            <span>Joyida terminal (Uzcard/Humo)</span>
            <strong>5 800 000 so‘m</strong>
            <span class="mint">+7.8%</span>
          </div>
          <div class="comp-row">
            <span>Tasdiqlanmagan joyida qaydlar</span>
            <strong style="color:#fbbf24">660 000 so‘m</strong>
            <span class="muted-xs">Kutilmoqda</span>
          </div>
          <div class="comp-row" style="border-bottom:0">
            <span>Sotilgan xona-tun / Bandlik</span>
            <strong>394 tun (86.4%)</strong>
            <span class="mint">+10.1%</span>
          </div>
        </div>

        <div class="row-gap mt-4">
          <div class="btn-primary" style="flex:1">📊 CSV (Excel) yuklash</div>
          <div class="btn-outline-sm">🖨️ PDF / Chop</div>
        </div>
      </div>
      ${bottomNav(0, true)}
    </div>
  `,

  "05C": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Katalog vitrinasi va narxlar</div>
            <div class="top-title">Sanatoriya profili va tariflar</div>
          </div>
          <span class="badge-ok">● Nashrda</span>
        </div>

        <div class="prof-cover" style="background-image:linear-gradient(180deg,rgba(10,15,31,0.18),rgba(10,15,31,0.88)),url('${IMG.hero}')">
          <div class="row-between">
            <span class="pill pill-mint">⭐ Bosh sahifada (Mashhur)</span>
            <span class="pill pill-glass">📷 18 / 30 surat</span>
          </div>
          <div>
            <div class="txt-sm-b">Zomin Sog‘lomlik Maskani</div>
            <div class="muted-xs" style="color:#e2e8f0">Jizzax viloyati, Zomin milliy bog‘i · 2000m balandlik</div>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">«Qaysi dardga davo?» yo‘nalishlari</span>
            <span class="link-xs">Tahrirlash ✎</span>
          </div>
          <div class="tag-wrap">
            <span class="dtag active">🫁 Nafas yo‘llari</span>
            <span class="dtag active">🦴 Bel va bo‘g‘im</span>
            <span class="dtag active">🧠 Asab tizimi</span>
            <span class="dtag active">❤️ Yurak-qon tomir</span>
            <span class="dtag">+ Qo‘shish</span>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">Xona turlari va kunlik tariflar (5)</span>
            <span class="btn-primary-xs">+ Tarif</span>
          </div>
          <div class="list-row">
            <div>
              <div class="txt-xs-b">Standart · 2 kishilik (Butun xona)</div>
              <div class="muted-xs">3 mahal parhez + fizioterapiya + tuz g‘ori</div>
            </div>
            <strong class="txt-xs-b mint">450 000 so‘m</strong>
          </div>
          <div class="list-row">
            <div>
              <div class="txt-xs-b">Erkaklar / Ayollar koyka-o‘rin (4 o‘rinli)</div>
              <div class="muted-xs">1 kishilik joy · 3 mahal ovqat + muolaja</div>
            </div>
            <strong class="txt-xs-b mint">380 000 so‘m</strong>
          </div>
          <div class="list-row" style="border-bottom:0;padding-bottom:0">
            <div>
              <div class="txt-xs-b">Lyuks Oilaviy Panorama (4 kishilik)</div>
              <div class="muted-xs">2 xonali + SPA basseyn + individual shifokor</div>
            </div>
            <strong class="txt-xs-b mint">690 000 so‘m</strong>
          </div>
        </div>

        <div class="btn-outline-sm" style="text-align:center;width:100%">📷 Kamera yoki Galereyadan yangi surat yuklash</div>
      </div>
      ${bottomNav(4)}
    </div>
  `,

  "06A": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div class="row-gap">
            <span class="back-btn">‹</span>
            <div>
              <div class="top-sub">Superadmin biriktirgan murojaat</div>
              <div class="top-title">BR-48219 · Mirsaid Ibrohimov</div>
            </div>
          </div>
          <span class="badge-ok">● Onlayn</span>
        </div>

        <div class="assign-banner">
          <span>🛡️ Superadmin murojaatni <strong>Zomin resepshn</strong>ga biriktirdi</span>
          <span class="id-chip">#482910</span>
        </div>

        <div class="chat-area">
          <div class="cmsg cust">
            <div class="cmsg-head">Mirsaid Ibrohimov · Mijoz (#482910)</div>
            <div class="cmsg-txt">Assalomu alaykum! BR-48219 bronim bo‘yicha kirish sanasini 6-dekabrga ko‘chira olamizmi? Samolyot reysimiz 1 kunga surildi.</div>
            <div class="cmsg-time">14:18</div>
          </div>

          <div class="cmsg sys">
            <span>🔄 Bron BR-48219 Shaxmatkada tekshirildi: 201-xona 06–16 Dekabr bo‘sh</span>
          </div>

          <div class="cmsg staff">
            <div class="cmsg-head">Malika Umarova · Resepshn (#682011)</div>
            <div class="cmsg-txt">Va alaykum assalom! Ha, albatta. 201-Standart xonangizni 06.12.2026 – 16.12.2026 sanasiga o‘zgartirdik. Yangilangan QR-vaucher ilovangizga yuborildi.</div>
            <div class="cmsg-time">14:21 ✓✓</div>
          </div>

          <div class="cmsg cust">
            <div class="cmsg-txt">Katta rahmat! Yangilangan QR-vaucher ko‘rindi.</div>
            <div class="cmsg-time">14:22</div>
          </div>
        </div>

        <div class="card card-soft mb-4">
          <div class="row-between">
            <span class="txt-xs-b">⭐ So‘nggi mehmon sharhi (4.9 / 5.0)</span>
            <span class="link-xs">Javob yozish →</span>
          </div>
          <div class="muted-xs mt-2">«Tuzli g‘or va shifokorlar muomalasi a’lo darajada!» — Rustam K.</div>
        </div>

        <div class="chat-input">
          <span>📎</span>
          <span class="chat-ph">Mijozga javob yozing...</span>
          <span class="send-btn">➤</span>
        </div>
      </div>
      ${bottomNav(4)}
    </div>
  `,

  "06B": () => `
    <div class="scr">
      ${statusBar()}
      <div class="scontent">
        <div class="topbar">
          <div>
            <div class="top-sub">Jamoa, Xavfsizlik va Sessiyalar</div>
            <div class="top-title">Kabinet va Jamoa (8)</div>
          </div>
          <span class="id-chip">#519204</span>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">Sanatoriya jamoasi (RBAC)</span>
            <span class="btn-primary-xs">+ Xodim taklif</span>
          </div>
          <div class="list-row">
            <div>
              <div class="txt-xs-b">Bahrom Jo‘rayev <span class="id-chip">#519204</span></div>
              <div class="muted-xs">DIREKTOR · Barcha 24 ta ruxsat faol</div>
            </div>
            <span class="badge-ok">Faol</span>
          </div>
          <div class="list-row">
            <div>
              <div class="txt-xs-b">Malika Umarova <span class="id-chip">#682011</span></div>
              <div class="muted-xs">RESEPSHN · Check-in, QR, Shaxmatka, E-mehmon</div>
            </div>
            <span class="badge-ok">Onlayn</span>
          </div>
          <div class="list-row" style="border-bottom:0;padding-bottom:0">
            <div>
              <div class="txt-xs-b">Jamshid Xolmatov <span class="id-chip">#840192</span></div>
              <div class="muted-xs">HISOBCHI · Faqat Hisobotlar va CSV/PDF eksport</div>
            </div>
            <span class="badge-info">Hisobchi</span>
          </div>
        </div>

        <div class="card">
          <div class="row-between mb-4">
            <span class="card-title">Kirilgan qurilmalar (AuthEvent)</span>
            <span class="link-xs">Tarix →</span>
          </div>
          <div class="list-row">
            <div>
              <div class="txt-xs-b">📱 Smartfon · Sihhat Partner APK v1.0</div>
              <div class="muted-xs">Android 15 · IP: 84.54.72.18 · Hozir faol</div>
            </div>
            <span class="badge-ok">Joriy</span>
          </div>
          <div class="list-row" style="border-bottom:0;padding-bottom:0">
            <div>
              <div class="txt-xs-b">💻 Kompyuter · Chrome 131 (Windows 11)</div>
              <div class="muted-xs">IP: 84.54.72.18 · Bugun 09:12</div>
            </div>
            <span class="btn-err-xs">Chiqarish</span>
          </div>
        </div>

        <div class="card card-soft">
          <div class="row-between mb-3">
            <span class="txt-xs-b">🤖 Telegram Bot (@sihhat_admins_bot)</span>
            <span class="badge-ok">Ulangan ✓</span>
          </div>
          <div class="row-between">
            <span class="txt-xs-b">🌙 Tungi Aurora / Kunduzgi rejim</span>
            <span class="toggle-pill"><i class="tknob"></i></span>
          </div>
        </div>
      </div>
      ${bottomNav(4)}
    </div>
  `,

  "06C": () => `
    <div class="scr scr-light">
      ${statusBar(true)}
      <div class="scontent">
        <div class="topbar">
          <div class="row-gap">
            <img src="${IMG.logo}" class="top-logo" alt=""/>
            <div>
              <div class="top-sub">Kunduzgi rejim · Zomin Resepshn</div>
              <div class="top-title">Malika Umarova <span class="id-chip">#682011</span></div>
            </div>
          </div>
          <span class="pill pill-accent">☀️ Kunduzgi</span>
        </div>

        <div class="search-br">
          <span class="br-prefix">BR-</span>
          <span class="search-ph">48219 raqami yoki pasport...</span>
          <span class="qr-mini-btn">📷 Skan</span>
        </div>

        <div class="grid-2 mb-6">
          <div class="mini-kpi">
            <div class="mk-lbl">Bugun kelish</div>
            <div class="mk-val">9 <small>mehmon</small></div>
            <div class="mk-tag ok">6 joylashdi · 3 yo‘lda</div>
          </div>
          <div class="mini-kpi">
            <div class="mk-lbl">Bo‘sh koyka-o‘rin</div>
            <div class="mk-val">6 <small>o‘rin</small></div>
            <div class="mk-tag info">4 erkak · 2 ayol xona</div>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-4">
            <span class="br-badge">BR-48219</span>
            <span class="badge-ok">● To‘langan · QR tasdiqlangan</span>
          </div>
          <div class="gc-name">Mirsaid Ibrohimov</div>
          <div class="gc-meta">201-xona · Standart (Butun xona · 2 kishi) · 10 tun</div>
          <div class="row-gap mt-4">
            <span class="btn-primary-sm" style="flex:1">✓ Joylashtirish</span>
            <span class="btn-outline-sm">🖨️ E-mehmon</span>
          </div>
        </div>

        <div class="guest-card">
          <div class="row-between mb-4">
            <span class="br-badge">BR-73904</span>
            <span class="badge-info">● Kasaba uyushmasi (#NKMK-14)</span>
          </div>
          <div class="gc-name">Rustam Karimov</div>
          <div class="gc-meta">104-xona · 1-koyka (Erkaklar xonasi) · 7 tun</div>
          <div class="row-gap mt-4">
            <span class="btn-primary-sm" style="flex:1">✓ Joylashtirish</span>
            <span class="btn-outline-sm">🖨️ E-mehmon</span>
          </div>
        </div>

        <div class="card card-soft">
          <div class="row-between">
            <div>
              <div class="txt-xs-b">📶 Internetsiz kesh (Offline-first)</div>
              <div class="muted-xs">Tog‘ hududida internet uzilsa ham QR va bronlar ochiladi</div>
            </div>
            <span class="badge-ok">Sinxron ✓</span>
          </div>
        </div>
      </div>
      ${bottomNav(1)}
    </div>
  `,
};

const SHEETS = [
  {
    file: "01-kirish-va-direktor-bosh-sahifa.png",
    num: "01",
    title: "Kirish (Biometrik PIN), Direktor Bosh sahifasi va Bugungi ishlar",
    sub: "Direktor / Resepshn / Hisobchi kirishi · Bento KPI va 0% komissiya · 1-klik Check-in navbati",
    screens: [
      { id: "01A", cap: "01A · Kirish, Rollar va FaceID / PIN" },
      { id: "01B", cap: "01B · Direktor Bosh sahifasi (Bento KPI)" },
      { id: "01C", cap: "01C · Bugungi ishlar (Check-in / Check-out)" },
    ],
  },
  {
    file: "02-qr-skaner-bron-va-emehmon.png",
    num: "02",
    title: "Kamera QR-Vaucher Skaneri, Bron Tafsiloti va «🖨️ E-Mehmon Anketasi»",
    sub: "1 soniyada QR-Vaucher orqali Check-in · Pasport/JShShIR MRZ skaneri · Wi-Fi/PDF E-mehmon blankasi",
    screens: [
      { id: "02A", cap: "02A · Kamera QR-Vaucher Skaneri (BR-48219)" },
      { id: "02B", cap: "02B · Bron tafsiloti, Pasport va Kassa" },
      { id: "02C", cap: "02C · Rasmiy «🖨️ E-mehmon anketasi» (PDF/Print)" },
    ],
  },
  {
    file: "03-mobil-shaxmatka-va-xona-pasporti.png",
    num: "03",
    title: "Mobil Shaxmatka (Bandlik Kalendari), Xona Pasporti va Qo‘lda Bron",
    sub: "Butun xona va Erkaklar/Ayollar koyka-o‘rinlari (3/4 band) · 4 koykali Xona pasporti · Tezkor bron",
    screens: [
      { id: "03A", cap: "03A · Mobil Shaxmatka (Xona va Koykalar)" },
      { id: "03B", cap: "03B · Xona Pasporti (104-xona · 4 koyka)" },
      { id: "03C", cap: "03C · Bo‘sh koykaga qo‘lda bron yaratish" },
    ],
  },
  {
    file: "04-bronlar-crm-kutish-va-profsoyuz.png",
    num: "04",
    title: "3-Tabli Bronlar CRM, Kutish Ro‘yxati va Kasaba Uyushmalari Kvotasi",
    sub: "Oldindan BR- yozilgan 5 xonali qidiruv · Bo‘sh joy kutayotganlar & 6+ oy qayta chaqirish · Profsoyuz kvotasi",
    screens: [
      { id: "04A", cap: "04A · Barcha bronlar va BR-XXXXX qidiruv" },
      { id: "04B", cap: "04B · Kutish ro‘yxati va 6+ oy qayta taklif" },
      { id: "04C", cap: "04C · Kasaba uyushmalari (Profsoyuz) kvotasi" },
    ],
  },
  {
    file: "05-moliya-hisobchi-va-tolovlar.png",
    num: "05",
    title: "To‘lovlar Tasdig‘i, Hisobchi Maxsus Kabineti va Sanatoriya Profili",
    sub: "Joyida kassa tasdig‘i (CORRECTED auditi) · Hisobchi davr solishtiruvi va CSV/PDF · Kameradan rasm yuklash",
    screens: [
      { id: "05A", cap: "05A · Joyida kassa tasdig‘i va Bank o‘tkazma" },
      { id: "05B", cap: "05B · Hisobchi kabineti (XLSX / CSV / PDF)" },
      { id: "05C", cap: "05C · Sanatoriya profili, suratlar va tariflar" },
    ],
  },
  {
    file: "06-yordam-jamoa-va-kunduzgi-y6.png",
    num: "06",
    title: "Biriktirilgan Mijoz Chati, Jamoa/Qurilmalar Auditi va Kunduzgi Rejim",
    sub: "Superadmin biriktirgan murojaat chati · Jamoa RBAC va AuthEvent qurilmalar · Kunduzgi yorqin resepshn rejimi",
    screens: [
      { id: "06A", cap: "06A · Biriktirilgan mijoz yordam chati" },
      { id: "06B", cap: "06B · Jamoa, AuthEvent qurilmalar va Bot" },
      { id: "06C", cap: "06C · Kunduzgi rejim va Offline-first kesh" },
    ],
  },
];

const POSTER_SCREENS = [
  { id: "01A", cap: "01A · Kirish va Biometrik PIN" },
  { id: "01B", cap: "01B · Direktor Bosh sahifasi (KPI)" },
  { id: "01C", cap: "01C · Bugungi ishlar (Check-in)" },
  { id: "02A", cap: "02A · Kamera QR-Vaucher Skaneri" },
  { id: "02B", cap: "02B · Bron tafsiloti va Pasport" },
  { id: "02C", cap: "02C · 🖨️ E-mehmon anketasi (PDF)" },
  { id: "03A", cap: "03A · Mobil Shaxmatka kalendari" },
  { id: "03B", cap: "03B · Xona pasporti (3/4 koyka)" },
  { id: "04A", cap: "04A · Bronlar CRM va BR- qidiruv" },
  { id: "04C", cap: "04C · Kasaba uyushmalari kvotasi" },
  { id: "05B", cap: "05B · Hisobchi moliyaviy paneli" },
  { id: "06A", cap: "06A · Biriktirilgan mijoz chati" },
];

function buildCss(theme) {
  const isT6 = theme === "T6";
  const c = isT6
    ? {
        bgOuter: "radial-gradient(900px 520px at 10% 0%, rgba(99,102,241,0.22), transparent 60%), radial-gradient(850px 520px at 92% 100%, rgba(14,165,233,0.18), transparent 60%), #070b18",
        phoneBg: "#0a0f1f",
        phoneBorder: "#26345c",
        cardBg: "rgba(20, 29, 56, 0.92)",
        cardSoft: "rgba(28, 40, 74, 0.72)",
        cardBorder: "rgba(129, 140, 248, 0.22)",
        primaryGrad: "linear-gradient(135deg, #6366f1 0%, #0ea5e9 100%)",
        heroGrad: "linear-gradient(135deg, #4f46e5 0%, #0284c7 52%, #059669 100%)",
        accent: "#38bdf8",
        accentSoft: "rgba(56, 189, 248, 0.16)",
        mint: "#34d399",
        mintSoft: "rgba(52, 211, 153, 0.16)",
        textSub: "#8fa2c9",
        bnavBg: "rgba(14, 21, 42, 0.96)",
        lightBg: "#f5f7fd",
        lightCard: "#ffffff",
        lightBorder: "rgba(79, 70, 229, 0.16)",
      }
    : {
        bgOuter: "radial-gradient(900px 520px at 10% 0%, rgba(16,185,129,0.24), transparent 60%), radial-gradient(850px 520px at 92% 100%, rgba(34,211,238,0.18), transparent 60%), #041311",
        phoneBg: "#061b18",
        phoneBorder: "#174e45",
        cardBg: "rgba(11, 40, 35, 0.94)",
        cardSoft: "rgba(18, 56, 49, 0.76)",
        cardBorder: "rgba(52, 211, 153, 0.24)",
        primaryGrad: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)",
        heroGrad: "linear-gradient(135deg, #059669 0%, #0d9488 52%, #0284c7 100%)",
        accent: "#2dd4bf",
        accentSoft: "rgba(45, 212, 191, 0.16)",
        mint: "#34d399",
        mintSoft: "rgba(52, 211, 153, 0.18)",
        textSub: "#7bb3a2",
        bnavBg: "rgba(7, 29, 25, 0.96)",
        lightBg: "#f1fbf8",
        lightCard: "#ffffff",
        lightBorder: "rgba(5, 150, 105, 0.18)",
      };

  return `
    @font-face { font-family: "DM Sans"; src: url("${FONT_DM}") format("truetype"); font-weight: 100 900; }
    @font-face { font-family: "Manrope"; src: url("${FONT_MANROPE}") format("truetype"); font-weight: 100 900; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "DM Sans", sans-serif;
      background: ${c.bgOuter};
      color: #f8fafc;
      -webkit-font-smoothing: antialiased;
    }
    .sheet {
      width: 1560px;
      height: 1040px;
      padding: 28px 40px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .poster {
      width: 1840px;
      height: 2780px;
      padding: 34px 42px 32px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 24px;
      border-radius: 20px;
      background: ${c.cardBg};
      border: 1px solid ${c.cardBorder};
      box-shadow: 0 16px 40px rgba(0,0,0,0.35);
    }
    .b-left { display: flex; align-items: center; gap: 16px; }
    .b-logo { width: 46px; height: 46px; border-radius: 13px; object-fit: cover; border: 1px solid ${c.cardBorder}; }
    .b-title { font-family: "Manrope", sans-serif; font-size: 21px; font-weight: 800; color: #ffffff; }
    .b-title span { color: ${c.accent}; }
    .b-sub { font-size: 13px; color: ${c.textSub}; margin-top: 2px; }
    .b-pills { display: flex; gap: 8px; }
    .b-pill {
      padding: 7px 14px; border-radius: 999px; font-size: 12px; font-weight: 700;
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder}; color: #e2e8f0;
    }
    .phones-row {
      display: grid;
      grid-template-columns: repeat(3, 392px);
      justify-content: space-between;
      align-items: start;
      margin-top: 10px;
    }
    .phones-grid {
      display: grid;
      grid-template-columns: repeat(4, 392px);
      grid-template-rows: repeat(3, auto);
      justify-content: space-between;
      row-gap: 22px;
      margin-top: 16px;
    }
    .pwrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .pcap { font-size: 13px; font-weight: 700; color: ${c.textSub}; letter-spacing: 0.2px; }
    .phone {
      width: 392px;
      height: 838px;
      border-radius: 46px;
      padding: 10px;
      background: linear-gradient(160deg, ${c.phoneBorder}, #0c1326);
      box-shadow: 0 24px 60px rgba(0,0,0,0.55), inset 0 1px 1px rgba(255,255,255,0.18);
    }
    .scr {
      width: 100%;
      height: 100%;
      border-radius: 37px;
      background: ${c.phoneBg};
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      border: 1px solid rgba(255,255,255,0.06);
    }
    .sbar {
      height: 36px;
      padding: 8px 22px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 800;
      color: #f8fafc;
      flex-shrink: 0;
    }
    .sbar-light { color: #0f172a; }
    .sisland { width: 92px; height: 20px; border-radius: 999px; background: #020617; }
    .sicons { display: flex; align-items: center; gap: 6px; font-size: 11px; }
    .sbat {
      padding: 1px 6px; border-radius: 6px;
      background: rgba(52, 211, 153, 0.22); color: #34d399; font-weight: 800;
    }
    .scontent {
      flex: 1;
      padding: 10px 14px 10px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      overflow: hidden;
    }
    .bnav {
      height: 58px;
      margin: 0 10px 8px;
      padding: 4px 6px;
      border-radius: 20px;
      background: ${c.bnavBg};
      border: 1px solid ${c.cardBorder};
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      align-items: center;
      flex-shrink: 0;
    }
    .bnav-item {
      display: flex; flex-direction: column; align-items: center; gap: 3px;
      padding: 5px 2px; border-radius: 14px; color: ${c.textSub};
    }
    .bnav-item.active {
      background: ${c.primaryGrad};
      color: #ffffff;
      box-shadow: 0 6px 16px rgba(14,165,233,0.28);
    }
    .bnav-ic { display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
    .bnav-lbl { font-size: 9.5px; font-weight: 700; white-space: nowrap; }

    .topbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .top-logo { width: 34px; height: 34px; border-radius: 10px; object-fit: cover; border: 1px solid ${c.cardBorder}; }
    .top-sub { font-size: 10.5px; color: ${c.textSub}; font-weight: 600; }
    .top-title { font-family: "Manrope", sans-serif; font-size: 15px; font-weight: 800; color: #ffffff; display: flex; align-items: center; gap: 5px; }
    .id-chip {
      padding: 2px 6px; border-radius: 6px; font-size: 10px; font-weight: 800;
      background: ${c.accentSoft}; color: ${c.accent}; border: 1px solid ${c.cardBorder};
    }
    .role-tag {
      padding: 4px 8px; border-radius: 8px; font-size: 10px; font-weight: 800;
      background: ${c.accentSoft}; color: ${c.accent}; letter-spacing: 0.4px;
    }
    .icon-btn {
      width: 32px; height: 32px; border-radius: 10px;
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      display: flex; align-items: center; justify-content: center; position: relative; font-size: 13px;
    }
    .dot-badge {
      position: absolute; top: -4px; right: -4px;
      background: #ef4444; color: #fff; font-size: 9px; font-weight: 800;
      padding: 1px 4px; border-radius: 999px;
    }
    .back-btn {
      width: 28px; height: 28px; border-radius: 9px;
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 17px; font-weight: 800; color: #fff;
    }
    .row-between { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .row-gap { display: flex; align-items: center; gap: 6px; }
    .mb-2 { margin-bottom: 3px; }
    .mb-3 { margin-bottom: 5px; }
    .mb-4 { margin-bottom: 6px; }
    .mb-6 { margin-bottom: 8px; }
    .mb-8 { margin-bottom: 10px; }
    .mt-2 { margin-top: 3px; }
    .mt-4 { margin-top: 6px; }
    .mt-6 { margin-top: 8px; }

    .pill {
      padding: 4px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800;
      display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;
    }
    .pill-accent { background: ${c.primaryGrad}; color: #ffffff; }
    .pill-mint { background: ${c.mintSoft}; color: ${c.mint}; border: 1px solid rgba(52,211,153,0.34); }
    .pill-glass { background: rgba(15, 23, 42, 0.72); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.18); }

    .hero-login {
      height: 186px; border-radius: 20px; padding: 12px 14px;
      background-size: cover; background-position: center;
      display: flex; flex-direction: column; justify-content: space-between;
      border: 1px solid ${c.cardBorder};
    }
    .login-brand { display: flex; align-items: center; gap: 10px; }
    .brand-logo { width: 42px; height: 42px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.3); object-fit: cover; }
    .h-title { font-family: "Manrope", sans-serif; font-size: 18px; font-weight: 800; color: #fff; }
    .h-sub { font-size: 11px; color: #cbd5e1; }

    .card {
      background: ${c.cardBg};
      border: 1px solid ${c.cardBorder};
      border-radius: 18px;
      padding: 11px 12px;
    }
    .card-soft { background: ${c.cardSoft}; }
    .card-highlight { border-color: ${c.accent}; box-shadow: 0 8px 24px rgba(14,165,233,0.18); }
    .card-title { font-family: "Manrope", sans-serif; font-size: 12.5px; font-weight: 800; color: #ffffff; }

    .role-pills {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px;
      background: rgba(6, 10, 22, 0.55); padding: 4px; border-radius: 12px;
      border: 1px solid ${c.cardBorder};
    }
    .rpill {
      text-align: center; padding: 5px 4px; border-radius: 9px;
      font-size: 10.5px; font-weight: 800; color: ${c.textSub};
    }
    .rpill.active { background: ${c.primaryGrad}; color: #fff; }

    .field-lbl { font-size: 10.5px; font-weight: 700; color: ${c.textSub}; margin-bottom: 4px; }
    .input-box {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 10px; border-radius: 12px;
      background: rgba(6, 11, 25, 0.65); border: 1px solid ${c.cardBorder};
      font-size: 11.5px; color: #f8fafc;
    }
    .input-val { flex: 1; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .btn-primary {
      background: ${c.primaryGrad}; color: #ffffff;
      text-align: center; padding: 10px 12px; border-radius: 13px;
      font-family: "Manrope", sans-serif; font-size: 12px; font-weight: 800;
      box-shadow: 0 8px 20px rgba(14,165,233,0.25);
    }
    .btn-primary-sm {
      background: ${c.primaryGrad}; color: #ffffff;
      text-align: center; padding: 7px 10px; border-radius: 10px;
      font-size: 11px; font-weight: 800; display: inline-block;
    }
    .btn-primary-xs {
      background: ${c.primaryGrad}; color: #ffffff;
      padding: 5px 9px; border-radius: 8px; font-size: 10.5px; font-weight: 800;
    }
    .btn-outline-sm {
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
      color: #e2e8f0; padding: 6px 10px; border-radius: 10px;
      font-size: 10.5px; font-weight: 700; display: inline-block;
    }
    .btn-outline-xs {
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
      color: #e2e8f0; padding: 4px 8px; border-radius: 8px; font-size: 10px; font-weight: 700;
    }
    .btn-icon-sm {
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
      color: #f8fafc; padding: 7px 9px; border-radius: 10px; font-size: 10.5px; font-weight: 700;
    }
    .btn-ok-xs {
      background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(52, 211, 153, 0.4);
      color: #34d399; padding: 5px 8px; border-radius: 8px; font-size: 10px; font-weight: 800;
    }
    .btn-warn-sm, .btn-warn-xs {
      background: rgba(245, 158, 11, 0.2); border: 1px solid rgba(251, 191, 36, 0.45);
      color: #fbbf24; padding: 6px 9px; border-radius: 9px; font-size: 10.5px; font-weight: 800; text-align: center;
    }
    .btn-err-sm, .btn-err-xs {
      background: rgba(239, 68, 68, 0.16); border: 1px solid rgba(248, 113, 113, 0.36);
      color: #f87171; padding: 5px 8px; border-radius: 8px; font-size: 10px; font-weight: 800; text-align: center;
    }

    .bio-box {
      display: flex; align-items: center; gap: 9px;
      padding: 8px 10px; border-radius: 13px;
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
    }
    .bio-ic {
      width: 32px; height: 32px; border-radius: 10px;
      background: ${c.accentSoft}; color: ${c.accent};
      display: flex; align-items: center; justify-content: center;
    }
    .bio-title { font-size: 11px; font-weight: 800; color: #fff; }
    .bio-sub { font-size: 9.5px; color: ${c.textSub}; }

    .search-br {
      display: flex; align-items: center; gap: 7px;
      padding: 7px 10px; border-radius: 14px;
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
    }
    .br-prefix {
      padding: 3px 7px; border-radius: 7px;
      background: ${c.primaryGrad}; color: #fff;
      font-family: "Manrope", sans-serif; font-size: 11px; font-weight: 800;
    }
    .search-ph { flex: 1; font-size: 11px; color: ${c.textSub}; }
    .qr-mini-btn {
      padding: 4px 8px; border-radius: 8px;
      background: ${c.accentSoft}; color: ${c.accent};
      font-size: 10.5px; font-weight: 800;
    }

    .kpi-hero {
      background: ${c.heroGrad};
      border-radius: 18px;
      padding: 12px 14px;
      box-shadow: 0 12px 26px rgba(2, 132, 199, 0.25);
      border: 1px solid rgba(255,255,255,0.18);
    }
    .kpi-h-lbl { font-size: 10px; font-weight: 800; letter-spacing: 0.5px; color: rgba(255,255,255,0.86); }
    .kpi-h-val { font-family: "Manrope", sans-serif; font-size: 22px; font-weight: 800; color: #fff; margin: 3px 0 2px; }
    .kpi-h-val small { font-size: 12px; font-weight: 700; opacity: 0.9; }
    .kpi-h-sub { font-size: 10.5px; color: rgba(255,255,255,0.88); font-weight: 600; }

    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; }
    .mini-kpi {
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      border-radius: 14px; padding: 8px 9px;
    }
    .mk-lbl { font-size: 10px; color: ${c.textSub}; font-weight: 700; }
    .mk-val { font-family: "Manrope", sans-serif; font-size: 16px; font-weight: 800; color: #fff; margin: 2px 0 3px; }
    .mk-val small { font-size: 10.5px; font-weight: 600; color: ${c.textSub}; }
    .mk-tag { font-size: 9.5px; font-weight: 700; padding: 2px 5px; border-radius: 6px; display: inline-block; }
    .mk-tag.ok { background: rgba(16,185,129,0.16); color: #34d399; }
    .mk-tag.info { background: rgba(56,189,248,0.16); color: #38bdf8; }
    .mk-tag.warn { background: rgba(245,158,11,0.16); color: #fbbf24; }

    .qactions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .qa-btn {
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
      border-radius: 13px; padding: 7px 4px;
      display: flex; flex-direction: column; align-items: center; gap: 3px;
      font-size: 10px; font-weight: 700; color: #e2e8f0;
    }
    .qa-ic { font-size: 15px; }

    .list-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 7px 0; border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    }
    .br-badge {
      padding: 2px 6px; border-radius: 6px;
      background: ${c.accentSoft}; color: ${c.accent};
      font-family: "Manrope", sans-serif; font-size: 10px; font-weight: 800;
    }
    .badge-ok {
      padding: 3px 7px; border-radius: 999px; font-size: 10px; font-weight: 800;
      background: rgba(16, 185, 129, 0.18); color: #34d399;
    }
    .badge-info {
      padding: 3px 7px; border-radius: 999px; font-size: 10px; font-weight: 800;
      background: rgba(56, 189, 248, 0.18); color: #38bdf8;
    }
    .badge-warn {
      padding: 3px 7px; border-radius: 999px; font-size: 10px; font-weight: 800;
      background: rgba(245, 158, 11, 0.18); color: #fbbf24;
    }
    .badge-err {
      padding: 3px 7px; border-radius: 999px; font-size: 10px; font-weight: 800;
      background: rgba(239, 68, 68, 0.18); color: #f87171;
    }
    .badge-mini {
      padding: 2px 6px; border-radius: 6px; font-size: 9.5px; font-weight: 700;
      background: rgba(52, 211, 153, 0.16); color: #34d399;
    }

    .txt-sm { font-size: 12px; }
    .txt-sm-b { font-size: 12px; font-weight: 800; color: #fff; }
    .txt-xs-b { font-size: 11px; font-weight: 800; color: #fff; }
    .muted-xs { font-size: 10px; color: ${c.textSub}; }
    .link-xs { font-size: 10.5px; font-weight: 700; color: ${c.accent}; }
    .mint { color: #34d399 !important; }
    .text-right { text-align: right; }

    .seg-tabs {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px;
      padding: 4px; border-radius: 13px;
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
    }
    .seg {
      text-align: center; padding: 6px 4px; border-radius: 9px;
      font-size: 10.5px; font-weight: 800; color: ${c.textSub}; white-space: nowrap;
    }
    .seg.active { background: ${c.primaryGrad}; color: #fff; }

    .guest-card {
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      border-radius: 16px; padding: 10px 11px;
    }
    .src-tag { font-size: 10px; color: ${c.textSub}; font-weight: 700; }
    .gc-name { font-family: "Manrope", sans-serif; font-size: 13px; font-weight: 800; color: #fff; }
    .gc-meta { font-size: 10.5px; color: ${c.textSub}; margin-top: 2px; }
    .gc-room {
      margin-top: 5px; padding: 5px 8px; border-radius: 9px;
      background: ${c.cardSoft}; font-size: 10.5px; font-weight: 700; color: #e2e8f0;
    }

    .scanner-box {
      height: 248px; border-radius: 20px;
      background: radial-gradient(circle at center, rgba(56,189,248,0.16), rgba(6,10,24,0.95));
      border: 1px solid ${c.cardBorder};
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      position: relative; gap: 10px;
    }
    .scan-frame {
      width: 168px; height: 168px; border-radius: 20px;
      padding: 12px; position: relative;
      background: rgba(255,255,255,0.04);
      display: flex; align-items: center; justify-content: center;
    }
    .qr-inside { width: 136px; height: 136px; }
    .corner {
      position: absolute; width: 22px; height: 22px;
      border-color: ${c.accent}; border-style: solid; border-width: 0;
    }
    .corner.tl { top: 0; left: 0; border-top-width: 3.5px; border-left-width: 3.5px; border-top-left-radius: 12px; }
    .corner.tr { top: 0; right: 0; border-top-width: 3.5px; border-right-width: 3.5px; border-top-right-radius: 12px; }
    .corner.bl { bottom: 0; left: 0; border-bottom-width: 3.5px; border-left-width: 3.5px; border-bottom-left-radius: 12px; }
    .corner.br { bottom: 0; right: 0; border-bottom-width: 3.5px; border-right-width: 3.5px; border-bottom-right-radius: 12px; }
    .scan-laser {
      position: absolute; left: 10px; right: 10px; top: 52%;
      height: 2.5px; background: linear-gradient(90deg, transparent, #34d399, ${c.accent}, transparent);
      box-shadow: 0 0 12px ${c.accent};
    }
    .scan-hint { font-size: 10.5px; color: #cbd5e1; font-weight: 600; }
    .divider { height: 1px; background: rgba(148,163,184,0.16); margin: 7px 0; }

    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .ig-item {
      background: ${c.cardSoft}; padding: 6px 8px; border-radius: 10px;
      display: flex; flex-direction: column; gap: 2px;
    }
    .ig-lbl { font-size: 9.5px; color: ${c.textSub}; }
    .ig-val { font-size: 10.5px; font-weight: 800; color: #fff; }
    .room-box {
      background: ${c.cardSoft}; padding: 8px 10px; border-radius: 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .pay-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 6px 0; border-bottom: 1px solid rgba(148,163,184,0.14);
    }

    .emehmon-sheet {
      background: #ffffff; color: #0f172a;
      border-radius: 16px; padding: 12px;
      border: 2px solid ${c.accent};
      box-shadow: 0 12px 28px rgba(0,0,0,0.3);
    }
    .em-head {
      display: flex; align-items: center; justify-content: space-between;
      padding-bottom: 8px; border-bottom: 1.5px solid #e2e8f0; margin-bottom: 8px;
    }
    .em-logo { width: 32px; height: 32px; border-radius: 8px; object-fit: cover; }
    .em-org { font-family: "Manrope", sans-serif; font-size: 11px; font-weight: 800; color: #0f172a; }
    .em-sub { font-size: 8.5px; font-weight: 700; color: #475569; }
    .em-br { font-family: "Manrope", sans-serif; font-size: 11px; font-weight: 800; color: #0284c7; }
    .em-date { font-size: 9px; color: #64748b; }
    .em-table { width: 100%; border-collapse: collapse; font-size: 10px; }
    .em-table td {
      padding: 4.5px 6px; border-bottom: 1px solid #e2e8f0;
    }
    .em-table td:first-child { color: #64748b; width: 42%; font-weight: 600; }
    .em-note {
      margin-top: 7px; padding: 6px 8px; border-radius: 8px;
      background: #f1f5f9; font-size: 9px; color: #475569; line-height: 1.35;
    }
    .em-foot {
      margin-top: 8px; display: flex; align-items: center; justify-content: space-between;
    }
    .em-sign { font-size: 9.5px; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
    .em-staff { font-size: 9px; color: #475569; }
    .em-qr { width: 48px; height: 48px; }

    .date-strip {
      display: flex; align-items: center; justify-content: space-between;
      padding: 7px 10px; border-radius: 12px;
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      font-size: 11.5px; font-weight: 800;
    }
    .ds-nav {
      width: 24px; height: 24px; border-radius: 7px;
      background: ${c.cardSoft}; display: inline-flex; align-items: center; justify-content: center;
    }
    .legend-row { display: flex; align-items: center; justify-content: space-between; padding: 0 4px; }
    .leg { font-size: 10px; color: ${c.textSub}; display: inline-flex; align-items: center; gap: 4px; font-weight: 700; }
    .dot-b { width: 8px; height: 8px; border-radius: 3px; display: inline-block; }
    .dot-b.ok { background: #10b981; }
    .dot-b.info { background: #38bdf8; }
    .dot-b.warn { background: #f59e0b; }
    .dot-b.err { background: #ef4444; }

    .shax-card {
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      border-radius: 15px; padding: 9px 10px;
    }
    .active-shax { border-color: ${c.accent}; box-shadow: 0 0 0 1px ${c.accent}; }
    .shax-days { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; margin-top: 4px; }
    .sd {
      padding: 4px 2px; border-radius: 8px; text-align: center;
      font-size: 10px; font-weight: 800; display: flex; flex-direction: column; gap: 1px;
    }
    .sd span { font-size: 8.5px; font-weight: 700; }
    .sd.ok { background: rgba(16,185,129,0.18); color: #34d399; border: 1px solid rgba(52,211,153,0.3); }
    .sd.koyka { background: rgba(56,189,248,0.18); color: #38bdf8; border: 1px solid rgba(56,189,248,0.34); }
    .sd.koyka.sel { background: ${c.primaryGrad}; color: #fff; }
    .sd.free { background: rgba(255,255,255,0.04); color: ${c.textSub}; border: 1px dashed rgba(148,163,184,0.28); }

    .bed-card {
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      border-radius: 14px; padding: 8px 10px;
    }
    .bed-free {
      border: 1.5px dashed #34d399;
      background: rgba(16, 185, 129, 0.08);
    }
    .bed-num { font-size: 10.5px; font-weight: 800; color: ${c.accent}; }

    .sel-box {
      padding: 8px; border-radius: 11px; text-align: center;
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
      font-size: 11px; font-weight: 700; color: ${c.textSub};
    }
    .sel-box.active {
      background: ${c.accentSoft}; border-color: ${c.accent}; color: #fff; font-weight: 800;
    }
    .day-chips { display: flex; gap: 5px; }
    .dchip {
      flex: 1; text-align: center; padding: 6px 4px; border-radius: 9px;
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
      font-size: 10px; font-weight: 700; color: ${c.textSub}; white-space: nowrap;
    }
    .dchip.active { background: ${c.primaryGrad}; color: #fff; border-color: transparent; }
    .total-bar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 9px 11px; border-radius: 13px;
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
    }
    .tot-val { font-family: "Manrope", sans-serif; font-size: 15px; font-weight: 800; color: #34d399; }

    .pbar { height: 7px; border-radius: 999px; background: rgba(15,23,42,0.7); overflow: hidden; }
    .pfill { height: 100%; border-radius: 999px; background: ${c.primaryGrad}; }

    .pay-approve {
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder};
      border-radius: 12px; padding: 8px 9px; margin-bottom: 7px;
    }
    .comp-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 6px 0; border-bottom: 1px solid rgba(148,163,184,0.14);
      font-size: 10.5px;
    }
    .comp-row span:first-child { color: ${c.textSub}; flex: 1; }
    .comp-row strong { margin-right: 8px; color: #fff; }

    .prof-cover {
      height: 112px; border-radius: 16px; padding: 10px 12px;
      background-size: cover; background-position: center;
      display: flex; flex-direction: column; justify-content: space-between;
      border: 1px solid ${c.cardBorder};
    }
    .tag-wrap { display: flex; flex-wrap: wrap; gap: 5px; }
    .dtag {
      padding: 5px 8px; border-radius: 9px; font-size: 10px; font-weight: 700;
      background: ${c.cardSoft}; border: 1px solid ${c.cardBorder}; color: ${c.textSub};
    }
    .dtag.active { background: ${c.accentSoft}; border-color: ${c.accent}; color: #fff; }

    .assign-banner {
      display: flex; align-items: center; justify-content: space-between;
      padding: 7px 10px; border-radius: 12px;
      background: ${c.accentSoft}; border: 1px solid ${c.cardBorder};
      font-size: 10px; color: #e2e8f0;
    }
    .chat-area {
      flex: 1; display: flex; flex-direction: column; gap: 7px;
      padding: 4px 0;
    }
    .cmsg {
      max-width: 88%; padding: 8px 10px; border-radius: 14px;
      font-size: 10.5px; line-height: 1.38;
    }
    .cmsg.cust {
      align-self: flex-start;
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
      border-bottom-left-radius: 4px;
    }
    .cmsg.staff {
      align-self: flex-end;
      background: ${c.primaryGrad}; color: #fff;
      border-bottom-right-radius: 4px;
    }
    .cmsg.sys {
      align-self: center; max-width: 100%;
      padding: 4px 9px; border-radius: 999px;
      background: rgba(52,211,153,0.14); color: #34d399;
      font-size: 9.5px; font-weight: 700;
    }
    .cmsg-head { font-size: 9.5px; font-weight: 800; opacity: 0.85; margin-bottom: 2px; }
    .cmsg-time { font-size: 8.5px; opacity: 0.75; text-align: right; margin-top: 2px; }
    .chat-input {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 10px; border-radius: 14px;
      background: ${c.cardBg}; border: 1px solid ${c.cardBorder};
    }
    .chat-ph { flex: 1; font-size: 11px; color: ${c.textSub}; }
    .send-btn {
      width: 26px; height: 26px; border-radius: 8px;
      background: ${c.primaryGrad}; color: #fff;
      display: inline-flex; align-items: center; justify-content: center; font-size: 11px;
    }
    .toggle-pill {
      width: 36px; height: 20px; border-radius: 999px;
      background: ${c.primaryGrad}; padding: 2px;
      display: inline-flex; align-items: center; justify-content: flex-end;
    }
    .tknob { width: 16px; height: 16px; border-radius: 50%; background: #fff; display: block; }

    /* Light Mode Screen 06C */
    .scr-light {
      background: ${c.lightBg};
      color: #0f172a;
    }
    .scr-light .top-title,
    .scr-light .gc-name,
    .scr-light .txt-xs-b,
    .scr-light .mk-val { color: #0f172a; }
    .scr-light .top-sub,
    .scr-light .gc-meta,
    .scr-light .muted-xs,
    .scr-light .mk-lbl,
    .scr-light .search-ph { color: #475569; }
    .scr-light .card,
    .scr-light .guest-card,
    .scr-light .mini-kpi,
    .scr-light .search-br {
      background: ${c.lightCard};
      border-color: ${c.lightBorder};
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05);
    }
    .scr-light .card-soft { background: rgba(255,255,255,0.85); }
    .scr-light .btn-outline-sm {
      background: #f1f5f9; border-color: #cbd5e1; color: #0f172a;
    }
    .scr-light .bnav {
      background: #ffffff; border-color: ${c.lightBorder};
      box-shadow: 0 8px 24px rgba(15,23,42,0.08);
    }
    .scr-light .bnav-item { color: #64748b; }
    .scr-light .bnav-item.active { color: #ffffff; }
  `;
}

function buildSheetHtml(sheet, theme) {
  const isT6 = theme === "T6";
  const badgeText = isT6 ? "T6 Tungi Aurora + Y6" : "T5 Zumrad & Aqua + Y3";
  return `<!doctype html>
  <html lang="uz">
    <head>
      <meta charset="utf-8"/>
      <style>${buildCss(theme)}</style>
    </head>
    <body>
      <div class="sheet" id="stage">
        <div class="banner">
          <div class="b-left">
            <img src="${IMG.logo}" class="b-logo" alt=""/>
            <div>
              <div class="b-title">${sheet.num} · <span>${sheet.title}</span></div>
              <div class="b-sub">${sheet.sub}</div>
            </div>
          </div>
          <div class="b-pills">
            <span class="b-pill">Hamkorlar APK · Direktor / Resepshn / Hisobchi</span>
            <span class="b-pill">${badgeText}</span>
          </div>
        </div>
        <div class="phones-row">
          ${sheet.screens
            .map(
              (s) => `<div class="pwrap">
                <div class="phone">${SCREENS[s.id]()}</div>
                <div class="pcap">${s.cap}</div>
              </div>`
            )
            .join("")}
        </div>
      </div>
    </body>
  </html>`;
}

function buildPosterHtml(theme) {
  const isT6 = theme === "T6";
  const titleAccent = isT6
    ? "Hamkorlar & Resepshn APK — T6 Tungi Aurora UI (12 ta asosiy ekran)"
    : "Hamkorlar & Resepshn APK — T5 Zumrad & Aqua UI (12 ta asosiy ekran)";
  const subText = isT6
    ? "Direktor · Resepshn · Hisobchi rollari · Kamera QR-Vaucher skaneri · Mobil Shaxmatka · 3-tabli CRM · 🖨️ E-mehmon anketasi"
    : "Chuqur Zumrad (#061B18) + Emerald/Aqua (#10B981 → #22D3EE) · Direktor · Resepshn · Hisobchi · QR Skaner & Shaxmatka";
  return `<!doctype html>
  <html lang="uz">
    <head>
      <meta charset="utf-8"/>
      <style>${buildCss(theme)}</style>
    </head>
    <body>
      <div class="poster" id="stage">
        <div class="banner">
          <div class="b-left">
            <img src="${IMG.logo}" class="b-logo" alt=""/>
            <div>
              <div class="b-title">Sihhat.uz — <span>${titleAccent}</span></div>
              <div class="b-sub">${subText}</div>
            </div>
          </div>
          <div class="b-pills">
            <span class="b-pill">Android Partner APK</span>
            <span class="b-pill">${isT6 ? "T6 Tungi Aurora + Y6" : "T5 Zumrad & Aqua + Y3"}</span>
          </div>
        </div>
        <div class="phones-grid">
          ${POSTER_SCREENS.map(
            (s) => `<div class="pwrap">
              <div class="phone">${SCREENS[s.id]()}</div>
              <div class="pcap">${s.cap}</div>
            </div>`
          ).join("")}
        </div>
      </div>
    </body>
  </html>`;
}

(async () => {
  fs.mkdirSync(OUT_T5, { recursive: true });
  const tmpHtmlPath = path.join(OUT_DIR, "_tmp_stage.html");
  const tmpHtmlUrl = pathToFileURL(tmpHtmlPath).href;
  const browser = await chromium.launch();

  for (const theme of ["T6", "T5"]) {
    const targetDir = theme === "T6" ? OUT_DIR : OUT_T5;
    const posterName =
      theme === "T6"
        ? "00-hamkorlar-apk-barcha-ekranlar-t6.png"
        : "00-hamkorlar-apk-barcha-ekranlar-t5.png";

    // Render 12-screen poster
    const posterCtx = await browser.newContext({
      viewport: { width: 1840, height: 2780 },
      deviceScaleFactor: 1,
    });
    const posterPage = await posterCtx.newPage();
    fs.writeFileSync(tmpHtmlPath, buildPosterHtml(theme), "utf8");
    await posterPage.goto(tmpHtmlUrl, { waitUntil: "networkidle" });
    await posterPage.evaluate(() => document.fonts.ready);
    const posterPath = path.join(targetDir, posterName);
    await posterPage.locator("#stage").screenshot({ path: posterPath, type: "png" });
    console.log(`[${theme}] Rendered ${posterName} (${(fs.statSync(posterPath).size / 1024).toFixed(1)} KB)`);
    await posterCtx.close();

    // Render 6 sheets (3 screens each = 18 screens)
    const sheetCtx = await browser.newContext({
      viewport: { width: 1560, height: 1040 },
      deviceScaleFactor: 1,
    });
    const sheetPage = await sheetCtx.newPage();
    for (const sheet of SHEETS) {
      fs.writeFileSync(tmpHtmlPath, buildSheetHtml(sheet, theme), "utf8");
      await sheetPage.goto(tmpHtmlUrl, { waitUntil: "networkidle" });
      await sheetPage.evaluate(() => document.fonts.ready);
      const outPath = path.join(targetDir, sheet.file);
      await sheetPage.locator("#stage").screenshot({ path: outPath, type: "png" });
      console.log(`[${theme}] Rendered ${sheet.file} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
    }
    await sheetCtx.close();
  }

  if (fs.existsSync(tmpHtmlPath)) fs.unlinkSync(tmpHtmlPath);
  await browser.close();
  console.log("All Partner APK UI mockups rendered successfully!");
})();
