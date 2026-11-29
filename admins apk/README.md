# Sihhat.uz Hamkorlar APK (`Sihhat Partner / Admin APK`) — UI Konsepsiyasi va Namuna Rasmlar

**Yaratilgan:** 2026-11-29 · **Mo‘ljallangan rollar:** Sanatoriya **Direktori** (`DIRECTOR`), **Resepshn** (`RECEPTION`) va **Hisobchi** (`ACCOUNTANT`)

- **Interaktiv oflayn galereyani ochish (1-klikda `T6 Tungi Aurora` ↔ `T5 Zumrad & Aqua` solishtirish bilan):** [index.html](index.html)

---

## Nima uchun Hamkorlar web panelini (`/hamkorlar`) alohida Android APK qilish katta ustunlik beradi?

1. **📷 Kamera orqali 1 soniyada QR-Vaucher & Pasport MRZ skaneri (`02A`, `02B`):**
   - Mijoz sanatoriyaga kelganda resepshn xodimi kompyuterda kod terib o‘tirmasdan telefon kamerasini mijozning elektron QR-vaucheriga (`BR-48219`) tutadi va **1 tugmada Check-in (Joylashtirish)** qiladi.
   - Pasport yoki ID-kartaning pastki MRZ qatorini kamera orqali o‘qib, seriya va 14 xonali JShShIR (PINFL) maydonlarini xatosiz to‘ldiradi.
2. **🖨️ Wi-Fi / Bluetooth Printer va Telegram PDF orqali «E-mehmon anketasi» (`02C`):**
   - Android native `Printing` / `Share` moduli orqali rasmiy **«E-mehmon anketasi»** bevosita resepshndagi Wi-Fi printerga chop etiladi yoki PDF shaklida ulashiladi.
3. **📅 Barmoq bilan boshqariladigan Mobil Shaxmatka va Xona Pasporti (`03A`, `03B`, `03C`):**
   - Kichik ekranga moslashtirilgan gorizontal kunlar matritsasi: **Butun xona** va **Erkaklar / Ayollar 4 o‘rinli koyka-xonalari** (`●●●○ 3/4 band · 1 o‘rin bo‘sh`) bir qarashda ko‘rinadi.
   - Bo‘sh koyka ustiga bosib, telefon orqali murojaat qilgan mijoz yoki kutish ro‘yxatidagi mehmon uchun 15 soniyada qo‘lda bron yaratiladi.
4. **🔔 Firebase FCM HTTP v1 Jonli Push Bildirishnomalar:**
   - Ekran o‘chiq bo‘lsa ham yangi onlayn bron (`BR-XXXXX`), Superadmin biriktirgan mijoz murojaati (`06A`), joyida kassa to‘lovi tasdig‘i (`05A`) yoki xavfsizlik ogohlantirishlari darhol ovozli push bo‘lib keladi.
5. **📶 Tog‘li hududlar uchun Internetsiz Kesh (`Offline-first` — `06C`):**
   - Zomin, Chimyon, Oqtosh kabi tog‘ hududlarida mobil internet uzilib qolsa ham, bugun keladigan mehmonlar ro‘yxati, QR-vaucher tekshiruvi va Shaxmatka keshdan uzluksiz ishlaydi; aloqa tiklanganda avtomatik sinxronlanadi.
6. **🫆 Biometrik Kirish (FaceID / Barmoq izi + 4-xonali PIN) va Qat’iy RBAC (`01A`, `05B`, `06B`):**
   - Har safar uzun parol yozmasdan barmoq izi bilan kirish, `X-Device-Label: Smartfon · Sihhat Partner APK` orqali `AuthEvent` qurilmalar nazorati hamda **Hisobchi** (`ACCOUNTANT`) kirganda faqat `Hisobotlar` va `CSV/PDF eksport` ochiladigan qat’iy rol izolyatsiyasi.

---

## Tayyorlangan UI namuna rasmlari (`T6 Tungi Aurora` — asosiy papkada)

| № | Rasm fayli | O‘lcham | Ekranlar va qamrab olingan imkoniyatlar |
| --- | --- | --- | --- |
| **00** | [00-hamkorlar-apk-barcha-ekranlar-t6.png](00-hamkorlar-apk-barcha-ekranlar-t6.png) | `1840 × 2780` | **Barcha 12 ta asosiy Hamkorlar APK ekrani bitta umumiy posterda (3×4)** |
| **01** | [01-kirish-va-direktor-bosh-sahifa.png](01-kirish-va-direktor-bosh-sahifa.png) | `1560 × 1040` | `01A` Kirish, Rollar va FaceID/PIN · `01B` Direktor Bosh sahifasi (Bento KPI, 0% komissiya) · `01C` Bugungi ishlar (Check-in / Check-out) |
| **02** | [02-qr-skaner-bron-va-emehmon.png](02-qr-skaner-bron-va-emehmon.png) | `1560 × 1040` | `02A` Kamera QR-Vaucher skaneri (`BR-48219`) · `02B` Bron tafsiloti, Pasport/JShShIR va Joyida kassa · `02C` Rasmiy «🖨️ E-mehmon anketasi» |
| **03** | [03-mobil-shaxmatka-va-xona-pasporti.png](03-mobil-shaxmatka-va-xona-pasporti.png) | `1560 × 1040` | `03A` Mobil Shaxmatka (Butun xona va `3/4` koykalar) · `03B` Xona Pasporti (`104-xona · 4 koyka`) · `03C` Qo‘lda yangi bron yaratish |
| **04** | [04-bronlar-crm-kutish-va-profsoyuz.png](04-bronlar-crm-kutish-va-profsoyuz.png) | `1560 × 1040` | `04A` Bronlar CRM va `BR-` tezkor qidiruv · `04B` Kutish ro‘yxati va 6+ oy qayta chaqirish · `04C` Kasaba uyushmalari (Profsoyuz) kvotasi |
| **05** | [05-moliya-hisobchi-va-tolovlar.png](05-moliya-hisobchi-va-tolovlar.png) | `1560 × 1040` | `05A` Direktor joyida kassa tasdig‘i va Bank o‘tkazmalari · `05B` Hisobchi maxsus kabineti (`CSV/Excel` va `PDF`) · `05C` Sanatoriya profili va tariflar |
| **06** | [06-yordam-jamoa-va-kunduzgi-y6.png](06-yordam-jamoa-va-kunduzgi-y6.png) | `1560 × 1040` | `06A` Superadmin biriktirgan mijoz yordam chati · `06B` Jamoa (RBAC), `AuthEvent` qurilmalar va Telegram bot · `06C` Y6 Kunduzgi rejim va Offline kesh |

## `T5 — Chuqur Zumrad & Yorqin Aqua` muqobil palitrasi (`T5/` papkasida)

- [T5/00-hamkorlar-apk-barcha-ekranlar-t5.png](T5/00-hamkorlar-apk-barcha-ekranlar-t5.png) · [T5/01](T5/01-kirish-va-direktor-bosh-sahifa.png) · [T5/02](T5/02-qr-skaner-bron-va-emehmon.png) · [T5/03](T5/03-mobil-shaxmatka-va-xona-pasporti.png) · [T5/04](T5/04-bronlar-crm-kutish-va-profsoyuz.png) · [T5/05](T5/05-moliya-hisobchi-va-tolovlar.png) · [T5/06](T5/06-yordam-jamoa-va-kunduzgi-y6.png)

---

## Rasmlarni qayta generatsiya qilish

```powershell
node "admins apk/render-partner-apk.cjs"
```
