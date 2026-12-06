# Sihhat uz — amalga oshirish holati

Yangilangan: 2026-12-06. Asos: ISHLAB_CHIQISH_REJASI.md va SIHHAT_UZ_ARXITEKTURA.md.

## 2026-12-06 Superadmin uchun «Parol tiklash arizalari» bo‘limi va parolni unutgan hamkorlar oqimini tuzatish (`apps/api`, `packages/ui`, `test`)

- **Ma’lumotlar bazasi va backend API (`apps/api`)**:
  - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma), [`apps/api/prisma/migrations/202612060001_password_reset_requests/migration.sql`](../apps/api/prisma/migrations/202612060001_password_reset_requests/migration.sql) va [`apps/api/src/common/request-meta.ts`](../apps/api/src/common/request-meta.ts): `PasswordResetRequest` jadvali (`PENDING` / `RESOLVED` / `REJECTED`, login/email/telefon/izoh/xodim/sanatoriya/IP/qurilma/ko‘rib chiqish ma’lumotlari va optimistic `version`) hamda `AuthService.onModuleInit` idempotent DDL himoyasi qo‘shildi.
  - [`apps/api/src/auth/auth.service.ts`](../apps/api/src/auth/auth.service.ts) va [`auth.controller.ts`](../apps/api/src/auth/auth.controller.ts): `POST /auth/partner-forgot-password` endi `STAFF` hisoblarini username va email bo‘yicha case-insensitive izlaydi, `extractRequestMeta` orqali real IP va qurilmani saqlaydi, `PasswordResetRequest` yozuvini yaratadi, Superadmin uchun **darhol `IN_APP` bildirishnoma** yaratadi va `partner.password_reset_requested` outbox hodisasini `request_id` bilan yuboradi.
  - [`apps/api/src/auth/password-reset.service.ts`](../apps/api/src/auth/password-reset.service.ts), [`password-reset.controller.ts`](../apps/api/src/auth/password-reset.controller.ts), [`email.ts`](../apps/api/src/auth/email.ts), [`staff.service.ts`](../apps/api/src/auth/staff.service.ts), [`sanatorium.service.ts`](../apps/api/src/sanatoriums/sanatorium.service.ts), [`openapi.ts`](../apps/api/src/common/openapi.ts), [`docs/openapi.json`](openapi.json):
    - `GET /superadmin/password-resets` (`status`, `q` jumladan `#publicId`, sahifalash va `pending_count` / `resolved_count` / `rejected_count`), `GET /superadmin/password-resets/:id`, `POST /superadmin/password-resets/:id/resolve` (yangi parol o‘rnatish, topilmagan login uchun qo‘lda `user_id` bog‘lash, faol sessiyalarni yopish + `SESSION_REVOKED`, shu xodimning dublikat `PENDING` arizalarini yopish, xodimga `IN_APP` va ochiq parolsiz email xabarnoma, `AuditLog`), `POST /superadmin/password-resets/:id/reject` (sabab bilan rad etish).
    - `StaffService.reset` orqali Jamoa bo‘limidan parol tiklanganda ochiq `PENDING` `PasswordResetRequest`lar avtomatik `RESOLVED` qilinadi; `PasswordResetService.backfillFromOutbox()` eski `partner.password_reset_requested` outbox yozuvlarini idempotent tarzda yangi jadvalga ko‘chiradi.
  - [`apps/api/src/common/admin-alerts.ts`](../apps/api/src/common/admin-alerts.ts), [`telegram.service.ts`](../apps/api/src/telegram/telegram.service.ts), [`views.ts`](../apps/api/src/telegram/views.ts), [`engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts), [`outbox.service.ts`](../apps/api/src/outbox/outbox.service.ts): Superadmin Email va Telegram ogohlantirishlari hamda Telegram `Tasdiqlash navbati` bevosita `password-resets` bo‘limiga ulandi.
- **Superadmin paneli UI (`packages/ui`)**:
  - [`packages/ui/src/password-resets.tsx`](../packages/ui/src/password-resets.tsx), [`portal.tsx`](../packages/ui/src/portal.tsx), [`modules.tsx`](../packages/ui/src/modules.tsx), [`components.tsx`](../packages/ui/src/components.tsx), [`governance.tsx`](../packages/ui/src/governance.tsx), [`communication.tsx`](../packages/ui/src/communication.tsx), [`account.tsx`](../packages/ui/src/account.tsx): Superadmin yon menyusiga (`Ish jarayoni → Parol tiklash arizalari`, `/superadmin/password-resets`) jonli kutilayotgan arizalar nishoni (`pendingPasswordResets`), 3 ta KPI karta, qidiruv va status tablari, batafsil ko‘rish oynasi, kuchli tasodifiy parol yaratish va topilmagan login uchun xodimni qo‘lda tanlash imkoniyatli `ResolvePasswordResetModal`, 1-klik nusxalanadigan parol kartasi, rad etish formasi, `Jamoa va ruxsatlar` sahifasida kutilayotgan arizalar banneri hamda `Bildirishnomalar` oynasidan to‘g‘ridan-to‘g‘ri o‘tish tugmasi qo‘shildi.
- **Tekshirilgan lokal natijalar (`2026-12-06`, lokal unit, real PostgreSQL 18 integratsiya, build va headless Chromium Playwright tekshiruvlari; rasmiy production/provider qabuli emas; GitHubga push qilinmagan)**:
  - `npm run db:generate`, `npm run check` (`5/5` workspace TypeScript typecheck: **0 xato**), `npm run openapi` (`docs/openapi.json`).
  - [`apps/api/test/password-reset.unit.test.ts`](../apps/api/test/password-reset.unit.test.ts) (**1/1 pass**), `npm run test:portal-routes` (**2/2 pass**).
  - Real lokal PostgreSQL 18 (`127.0.0.1:55432`, `sihhat_test`): [`apps/api/test/password-reset-requests.test.ts`](../apps/api/test/password-reset-requests.test.ts) (**2/2 pass**) va [`apps/api/test/security-alerts-customers.test.ts`](../apps/api/test/security-alerts-customers.test.ts) (**3/3 pass**) — jami **5/5 pass**; `apps/api/scripts/migration-check.ts` (**24 ta migratsiya**, inventar `exclusion` cheklovi va **4 ta ledger triggeri** toza bazada tasdiqlandi).
  - `npm run build:api`, `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), Playwright [`test/web/password-resets.spec.ts`](../test/web/password-resets.spec.ts) (**1/1 pass** — `/hamkorlar` ariza yuborish, `/superadmin` menyu nishoni, `/superadmin/password-resets` batafsil oyna, parol tiklash va rad etish oqimlari), `npm run check:secrets` (`matches: []`) — **0 xato**.

## 2026-12-06 Real `https://www.sihhat.uz/hamkorlar` panelining nativ Android APK ilovasi (`apps/partner-android`, `scripts/build-partner-apk.mjs`, `apps/mobile`)

- **Qo‘lda kiritilgan namunaviy Hamkor prototipini olib tashlash (`apps/mobile`)**:
  - Avvalgi `d2b93ff` commitida `apps/mobile` ichiga qo‘shilgan qo‘lda kiritilgan statik ma’lumotli hamkor prototipi (`apps/mobile/lib/partner/*`, `apps/mobile/lib/partner_main.dart`, `apps/mobile/test/partner_app_test.dart`, ortiqcha `isPartnerApp` shoxlari va eski mock `sihhat-hamkor-t6.apk` fayllari) olib tashlandi; `apps/mobile` faqat mijoz Flutter ilovasi (`uz.sihhat.sihhat_mobile`) sifatida toza saqlandi.
- **Yangi nativ Kotlin Android Hamkorlar ilovasi (`apps/partner-android`, `uz.sihhat.partner`, `Sihhat Hamkor`, `v1.0.0+14`)**:
  - [`apps/partner-android/app/src/main/java/uz/sihhat/partner/PartnerWebActivity.kt`](../apps/partner-android/app/src/main/java/uz/sihhat/partner/PartnerWebActivity.kt) va [`PartnerUrlPolicy.kt`](../apps/partner-android/app/src/main/java/uz/sihhat/partner/PartnerUrlPolicy.kt): hech qanday qo‘lda kiritilgan demo/soxta ma’lumotlarsiz bevosita jonli **`https://www.sihhat.uz/hamkorlar`** panelini ochuvchi yengil (`1.88 MB`, universal, `minSdk 24`, `targetSdk 36`) nativ Android WebView ilovasi yaratildi.
  - **Real panel bilan to‘liq moslik**: haqiqiy `POST /api/auth/staff/login` va doimiy HttpOnly cookie sessiyasi (`CookieManager.flush()`), `Direktor`/`Resepshn`/`Hisobchi` rol izolyatsiyasi, barcha `/hamkorlar/*` deep-link va SPA orqaga qaytish (`OnBackInvokedCallback` + ikki bosishda chiqish), Android 15/16 edge-to-edge + klaviatura (`WindowInsets`), T6/Y6 mavzu bo‘yicha tizim paneli rang sinxronizatsiyasi, bitta va ko‘p faylli yuklash (`<input type="file" multiple>`), `.xlsx` (`blob:`/`data:` -> `MediaStore.Downloads`) va `.csv` (`DownloadManager` + session `Cookie`) yuklab olish, `window.print()` va **E-mehmon anketasi** (`window.open("", "_blank")` -> nativ `PrintManager`), `tel:`/`mailto:`/`t.me` tashqi havolalari, `onReceivedSslError` qat’iy rad etish hamda `ConnectivityManager` orqali oflayn/avto-qayta ulanish ekrani.
  - [`scripts/build-partner-apk.mjs`](../scripts/build-partner-apk.mjs), [`scripts/brand-assets.mjs`](../scripts/brand-assets.mjs), [`.gitignore`](../.gitignore): `npm run mobile:partner:release` JUnit testlar, R8 release build, `apksigner` `v1+v2+v3` imzolash va `aapt` manifest tekshiruvini bajarib, tayyor APKni `apk/sihhat-hamkor.apk`, `admins apk/sihhat-hamkor.apk` va `.local/releases/sihhat-hamkor.apk` manzillariga chiqaradi.
- **Tekshirilgan lokal natijalar (`2026-12-06`, lokal build, JUnit, apksigner/aapt, maxfiylik skaneri va jonli HTTPS endpoint tekshiruvi; jismoniy Android qurilmada UI qabuli alohida bajariladi; GitHubga push qilinmagan)**:
  - `PartnerUrlPolicyTest` (`:app:testDebugUnitTest`): **8/8 pass** (`0` xato).
  - `:app:assembleRelease` (R8 shrink + LintVital) + `apksigner verify --min-sdk-version 21`: **v1 + v2 + v3 imzo tasdiqlangan** (`CN=Sihhat.uz Android Pilot`, SHA-256 `6eabc05bc2186f8dd1cfc8de6c7da1ffe1cce21e10512d668512544dcc9677f3`, hajmi `1,882.3 KB`).
  - `aapt dump xmltree` / `badging`: `uz.sihhat.partner`, `versionCode=14`, `versionName=1.0.0`, `debuggable=false`, `usesCleartextTraffic=false`, `allowBackup=false`.
  - Jonli manzil tekshiruvi: `https://sihhat.uz/hamkorlar` -> `308` -> `https://www.sihhat.uz/hamkorlar` (`200 OK`), `https://www.sihhat.uz/api/health/ready` (`200 OK`).
  - `python scripts/check-apk-secrets.py apk/sihhat-hamkor.apk`: `credential_patterns_checked: 66`, `secret_matches: []`.
  - `npm run check:secrets`: `matches: []` (**0 xato**).
  - `npm run mobile:check` (mijoz Flutter ilovasi regressiya tekshiruvi): `dart format` (**51 fayl, 0 o‘zgarish**), `flutter analyze` (**No issues found!**), `flutter test` (**77 pass**, avvaldan mavjud 4 ta mijoz testi — `appearance_test`, `demo_otp_test`, `login_gate_test` xatolik qaytardi).

## 2026-12-06 Superadmin uchun «Xabarlar nazorati» bo‘limi — bildirishnoma holatlari va kanallarini yoqib-o‘chirish (`apps/api`, `packages/ui`, `test`)

- **Ma’lumotlar bazasi, qoidalar katalogi va API (`apps/api`)**:
  - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) va [`apps/api/prisma/migrations/202612060002_notification_rules/migration.sql`](../apps/api/prisma/migrations/202612060002_notification_rules/migration.sql): `NotificationRule` jadvali (`topic` PK, `enabled`, `inAppEnabled`, `pushEnabled`, `telegramEnabled`, `emailEnabled`, `updatedBy`, `createdAt`, `updatedAt`) qo‘shildi va `NotificationRulesService.onModuleInit()` da idempotent `CREATE TABLE IF NOT EXISTS` himoyasi ulandi.
  - [`apps/api/src/outbox/notification-rules.catalog.ts`](../apps/api/src/outbox/notification-rules.catalog.ts), [`notification-rules.service.ts`](../apps/api/src/outbox/notification-rules.service.ts), [`notification-rules.controller.ts`](../apps/api/src/outbox/notification-rules.controller.ts), [`apps/api/src/common/openapi.ts`](../apps/api/src/common/openapi.ts), [`docs/openapi.json`](openapi.json): 5 ta guruh (`Bronlar va mehmonlar`, `To‘lovlar va moliya`, `Hamkorlar va moderatsiya`, `Aloqa va yordam xizmati`, `Xavfsizlik va tizim`) bo‘yicha barcha **33 ta** real bildirishnoma hodisasi kataloglashtirildi; faqat `SUPERADMIN` uchun `GET /superadmin/notification-rules`, `PATCH /superadmin/notification-rules`, `POST /superadmin/notification-rules/bulk` va `POST /superadmin/notification-rules/reset` endpointlari hamda `AuditLog` (`notification_rule.updated`, `notification_rule.bulk_updated`, `notification_rule.reset`) yozuvi qo‘shildi.
  - **Barcha yetkazish kanallarida real nazorat**: [`outbox.service.ts`](../apps/api/src/outbox/outbox.service.ts) (`process`, `push`, `flushFcm`, `flushEmails`), [`telegram.service.ts`](../apps/api/src/telegram/telegram.service.ts) (`flushNotifications`, `schedule`), [`engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts) (`send`, `verifyDelivery`, `ticketAssign`, `ticketReply`, `notifications`) va [`partner-registration.service.ts`](../apps/api/src/auth/partner-registration.service.ts) (`submit`, `approve`, `reject`) har bir hodisa va kanal (`IN_APP`, `PUSH`, `TELEGRAM`, `EMAIL`) holatini `NotificationRulesService` orqali tekshiradi; o‘chirilgan holatlar navbatga qo‘shilmaydi va navbatdagi kutilayotgan xabarlar `CANCELLED` (`DISABLED_BY_SUPERADMIN`) qilinadi. Kirish/xavfsizlik OTP tasdiqlash kodlari kirish bloklanmasligi uchun doimo faol qoldirildi.
- **Superadmin paneli UI (`packages/ui`)**:
  - [`packages/ui/src/notification-rules.tsx`](../packages/ui/src/notification-rules.tsx), [`portal.tsx`](../packages/ui/src/portal.tsx), [`modules.tsx`](../packages/ui/src/modules.tsx), [`communication.tsx`](../packages/ui/src/communication.tsx), [`portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): faqat Superadmin yon menyusida (`Aloqa` → **«Xabarlar nazorati»**, `/superadmin/notification-rules`) hamda `Bildirishnomalar` sahifasi tezkor tugmasida yangi bo‘lim qo‘shildi. Unda 4 ta KPI karta, bo‘lim tablari, holat filtrlari, tezkor qidiruv, har bir holat uchun alohida yoqish/o‘chirish tugmasi (`switch`), kanal chiplari (`Ilova/Panel`, `Push`, `Telegram`, `Email`), bo‘lim bo‘yicha ommaviy yoqish/o‘chirish va tasdiqlash oynali «Standart holatga qaytarish» imkoniyatlari mavjud; Hamkor panelida ko‘rinmaydi va to‘g‘ridan-to‘g‘ri kirish cheklanadi.
- **Tekshirilgan lokal natijalar (`2026-12-06`, lokal unit, build va headless Chromium Playwright tekshiruvlari; `sihhat_test` DB `127.0.0.1:55432` yoqilmagani sababli jonli DB integratsiya testi ushbu muhitda ishga tushmadi; rasmiy production/provider qabuli emas; GitHubga push qilinmagan)**:
  - `npm run db:generate`, `npm run openapi`, `npm run check` (`5/5` workspace TypeScript typecheck: **0 xato**).
  - [`apps/api/test/notification-rules.unit.test.ts`](../apps/api/test/notification-rules.unit.test.ts) + `app-version.test.ts` (**10/10 pass**), `npm run test:portal-routes` (**2/2 pass**), `npm run test:report-periods` (**3/3 pass**).
  - `npm run build:api`, `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), Playwright [`test/web/notification-rules.spec.ts`](../test/web/notification-rules.spec.ts) (desktop + `390×844` mobil + Hamkor cheklovi: **2/2 pass**, **0 sahifa xatosi**) va `npm run check:secrets` (`matches: []`) — **0 xato**.

## 2026-11-29 `sihhat.uz` veb-sayti orqali Email OTP mijoz kirishi, hisobsiz bron cheklovi va 5 bo‘limli shaxsiy kabinet (`packages/ui`, `apps/api`, `apps/superadmin-web`, `test`)

- **«Kirish → Foydalanuvchi» Email OTP kirish va hisobsiz bron qilish cheklovi**:
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx) va [`packages/ui/src/customer-api.ts`](../packages/ui/src/customer-api.ts): `sihhat.uz` yuqori panelidagi **«Kirish»** tugmasi bosilganda **«Foydalanuvchi»** tanlovi chiqadi; tanlangach foydalanuvchidan elektron pochta so‘raladi (`POST /auth/customer/otp/request`) va pochtaga borgan 6 xonali kod (`POST /auth/customer/otp/verify`) orqali mijoz akkaunti avtomatik yaratiladi (yoki mavjud hisobiga kiriladi). Kirgunga qadar foydalanuvchi saytning joriy ommaviy holatini ko‘rib turadi; hisobsiz holda sanatoriyada **«Bron qilish»** bosilsa tizim `pendingBookingIntent`ni eslab qolib, avval Email OTP oynasini ochadi va tasdiqlangach bevosita o‘sha sanatoriyaning bron oynasiga o‘tkazadi.
  - [`apps/api/src/auth/auth.controller.ts`](../apps/api/src/auth/auth.controller.ts), [`apps/api/src/payments/payment.controller.ts`](../apps/api/src/payments/payment.controller.ts), [`apps/superadmin-web/app/api/payments/quick-checkout/route.ts`](../apps/superadmin-web/app/api/payments/quick-checkout/route.ts): mijoz Bearer sessiyasini yangilash (`POST /auth/refresh`) va chiqish (`POST /auth/logout`) bitta brauzerdagi Superadmin/Hamkor cookie sessiyalariga ta’sir qilmaydigan qilib ajratildi; `POST /payments/quick-checkout` esa haqiqiy `CUSTOMER` Bearer tokenisiz kelgan so‘rovlarni `401 UNAUTHENTICATED` bilan rad etadi.
- **Akkauntga kirgandan so‘ng mobil ilovaning veb shaklidagi 5 ta bo‘lim (`CustomerWebApp`)**:
  - [`packages/ui/src/customer-web-app.tsx`](../packages/ui/src/customer-web-app.tsx), [`packages/ui/src/customer-web-app.css`](../packages/ui/src/customer-web-app.css), [`packages/ui/src/qr-svg.tsx`](../packages/ui/src/qr-svg.tsx): T6 Tungi Aurora va Y6 Kunduzgi mavzularda kompyuter yuqori menyusi hamda smartfon pastki 5-tab shisha paneli bilan ishlaydigan shaxsiy kabinet:
    1. **Bosh sahifa**: shaxsiy salomlashuv, `#ID` nishoni, faol bron tezkor kartasi, tezkor qidiruv, 4 ta xizmat tugmasi, mashhur sanatoriyalar, reklamalar va maqolalar.
    2. **Sanatoriyalar**: jonli katalog, viloyat/«Qaysi dardga davo?»/byudjet filtrlari, `/customer/favorites` bilan sinxron sevimlilar, 3 tagacha taqqoslash, to‘liq tafsilot va haqiqiy autentifikatsiyalangan bron yaratish (`POST /customer/quotes` + `POST /customer/bookings/hold`, zaxira `quick-checkout` bilan).
    3. **Bronlar**: `/customer/bookings` ro‘yxati, `BR-` tezkor qidiruvi, perforatsiyali shisha chipta, TezCheck/lokal to‘lov va jonli 8 soniyalik holat yangilanishi, bekor qilish, qaytarish so‘rovi, 5 yulduzli sharh hamda skanerlanadigan ISO/IEC 18004 `QrCodeSvg` vaucher va muolaja kundaligi.
    4. **AI chat**: rozilik nazorati va suhbat tarixi bilan haqiqiy `POST /ai/messages` integratsiyasi hamda chat ichidan tavsiya etilgan sanatoriyani ochish/bron qilish.
    5. **Profil**: rasm (galereya/fayl), ism va telefonni tahrirlash (`PATCH /auth/profile`), `ID: #XXXXXX` nusxalash, **Bildirishnomalar** (`/notifications`), **Yordam xizmati — Jonli chat** (`/support/tickets`), **Kirish tarixi** (`/auth/login-history`), kunduzgi/tungi rejim, shartlar va **Hisobdan chiqish** (qayta ommaviy `sihhat.uz` ko‘rinishiga o‘tish bilan).
- **Tekshirilgan lokal natijalar (`2026-11-29`, lokal unit, build va Chromium Playwright tekshiruvlari; rasmiy production/provider qabuli emas; GitHubga push qilinmagan)**:
  - `npm run check` (`5/5` workspace TypeScript typecheck: **0 xato**), `packages/ui/test/customer-web.test.ts` (**2/2 pass**), `apps/api/test/customer-web-controller.unit.test.ts` (**2/2 pass**), `npm run test:portal-routes` (**2/2 pass**).
  - `npm run build:api`, `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), Playwright `test/web/customer-booking-flow.spec.ts` (desktop + `390×844` mobil 5-tab tekshiruvi: **1/1 pass**), `npm run check:secrets` (`matches: []`) — **0 xato**.

## 2026-11-29 Web panellarda maxsus o‘zbekcha sana va davr tanlagich (`DatePicker` / `MonthPicker`) (`packages/ui`)

- **Brauzer defolt sana oynasini almashtirish ([`packages/ui/src/date-calendar.ts`](../packages/ui/src/date-calendar.ts), [`packages/ui/src/date-time.tsx`](../packages/ui/src/date-time.tsx), [`packages/ui/src/styles.css`](../packages/ui/src/styles.css), [`packages/ui/src/portal-enhancements.css`](../packages/ui/src/portal-enhancements.css))**:
  - Brauzerning standart inglizcha `<input type="date">` va `<input type="month">` oynalari o‘rniga **T6/Y6 Aurora** dizayn tizimiga mos (kunduzgi va tungi rejimlarni qo‘llab-quvvatlovchi) maxsus o‘zbekcha `DatePicker` hamda `MonthPicker` komponentlari yaratildi.
  - Dushanbadan boshlanuvchi o‘zbekcha hafta kunlari (`Du..Ya`), 12 oylik tezkor oy/yil tanlash panjarasi, `Asia/Tashkent` bo‘yicha «Bugun» belgisi, davr oralig‘ini uzluksiz lenta bilan ajratib ko‘rsatish, tezkor davr tugmalari (`Bugun`, `7 kun`, `30 kun`, `Bu oy`, `O‘tgan oy`), `Escape` va tashqi bosishda yopilish, ekrandan chiqib ketmaslik uchun portal joylashuvi hamda `FormData` / klaviatura (`YYYY-MM-DD` va `DD.MM.YYYY`) mosligi ta’minlandi.
- **Panellar bo‘ylab ulash**:
  - [`packages/ui/src/governance.tsx`](../packages/ui/src/governance.tsx) (`Dashboard` `.date-filter-pro` kapsula paneli — bitta yagona kalendar belgisi, `01.11.2026 — 01.12.2026` formati va moslashtirilgan hisob mezoni tanlovi), [`accounting.tsx`](../packages/ui/src/accounting.tsx) (`Hisobot oyi`, `Davr boshi`/`oxiri`), [`list-filters.tsx`](../packages/ui/src/list-filters.tsx), [`operations.tsx`](../packages/ui/src/operations.tsx) (`Kalendar boshi`), [`today.tsx`](../packages/ui/src/today.tsx) (`Ish kuni`) va [`components.tsx`](../packages/ui/src/components.tsx) (`FormDialog` `type="date"`).
- **Tekshirilgan lokal natijalar (`2026-11-29`, lokal unit, build va headless Chromium tekshiruvlari; rasmiy production qabuli emas; GitHubga push qilinmagan)**:
  - `npm run check` (`5/5` workspace TypeScript typecheck: **0 xato**).
  - [`packages/ui/test/date-calendar.test.ts`](../packages/ui/test/date-calendar.test.ts) va mavjud UI/yo‘l/davr testlari (`16/16 pass`).
  - `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`) hamda `npm run check:secrets` (`581` fayl, `matches: []`) — **0 xato**.
  - Headless Chromium (`Playwright`) orqali `/superadmin` boshqaruv panelida kunduzgi, tungi va `390px` mobil holatlarda ochiq/yopiq sana paneli, oy tanlagich, tezkor davrlar, `.fill()`/`selectOption()`/`Escape` mosligi va **0 sahifa xatosi** vizual tasdiqlandi.

## 2026-11-28 Sanatoriyani admin paroli yoki email kodi bilan o‘chirish, bronlardagi namunalarni tozalash va yuqori Sozlamalar tugmasini «Mening hisobim»ga ulash (`apps/api`, `packages/ui`, `test`)

- **Sanatoriyani xavfsiz o‘chirish (`Sanatoriyalar` bo‘limi)**:
  - [`apps/api/src/sanatoriums/sanatorium.controller.ts`](../apps/api/src/sanatoriums/sanatorium.controller.ts), [`sanatorium.service.ts`](../apps/api/src/sanatoriums/sanatorium.service.ts), [`apps/api/src/auth/email.ts`](../apps/api/src/auth/email.ts), [`apps/api/src/common/openapi.ts`](../apps/api/src/common/openapi.ts):
    - `POST /superadmin/sanatoriums/:id/delete-code` (`@Roles('SUPERADMIN')`): Superadmin email manziliga 5 daqiqalik 6 xonali xavfsizlik kodi (`DELETE_SANATORIUM` `OtpChallenge` + HMAC-SHA256 xesh + 30 soniyalik cooldown + rate-limit) yuboradi va niqoblangan emailni (`masked_email`) qaytaradi.
    - `POST /superadmin/sanatoriums/:id/delete` va `DELETE /superadmin/sanatoriums/:id` (`@Roles('SUPERADMIN')`): `PASSWORD` (`passwordMatches`) yoki `EMAIL_CODE` (bir martalik 6 xonali kod) tasdiqlangach, barcha bog‘liq jadvallarni FK-xavfsiz tartibda tozalaydi, faqat shu sanatoriyaga biriktirilgan xodim sessiyalarini yopadi va `sanatorium.deleted` audit yozuvini saqlaydi.
  - [`packages/ui/src/governance.tsx`](../packages/ui/src/governance.tsx) va [`communication.tsx`](../packages/ui/src/communication.tsx): `Sanatoriyalar` jadvali va profil ko‘rinishiga **«O‘chirish»** tugmasi hamda 2 usulli (`Admin paroli` / `Email kodi orqali`) `DeleteSanatoriumModal` oynasi qo‘shildi.
- **Bronlar bo‘limidagi namuna kutish ro‘yxati va kvota yozuvlarini olib tashlash**:
  - [`packages/ui/src/operations.tsx`](../packages/ui/src/operations.tsx): `Bookings` komponentidagi 2 ta kutish ro‘yxati namunasi (`lead-sample-1` Rustam Karimov, `lead-sample-2` Dilnoza Rahimova) va 1 ta korporativ kvota namunasi (`corp-sample-1`) koddan olib tashlandi hamda `localStorage` (`sihhat-crm-leads`, `sihhat-corporate-quotas`) o‘qilganda avtomatik tozalanadigan qilindi.
- **Web panellarda yuqori Sozlamalar (`⚙️`) tugmasi**:
  - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) va [`test/web/portal.spec.ts`](../test/web/portal.spec.ts): yuqori paneldagi `<Settings />` tugmasi parol oynasini emas, bevosita **«Mening hisobim»** (`go("account")`) bo‘limini ochadigan qilindi.
- **Tekshirilgan lokal natijalar (`2026-11-28`, lokal unit va build tekshiruvlari; rasmiy production qabuli emas; GitHubga push qilinmagan)**:
  - **Render API build tuzatishi ([`apps/api/package.json`](../apps/api/package.json), [`apps/api/tsconfig.build.json`](../apps/api/tsconfig.build.json), [`apps/api/test/media-perf.test.ts`](../apps/api/test/media-perf.test.ts)):** `sharp` root `devDependencies`dan `@sihhat/api` production `dependencies`ga ham qo‘shildi (`package-lock.json` yangilandi), production `npm run build`dan `test/` papkasi ajratildi (`tsconfig.build.json`) va `media-perf.test.ts` statik `import sharp`dan xavfsiz dinamik yuklashga o‘tkazildi (`TS2307` bartaraf etildi).
  - `apps/api/test/sanatorium-delete.test.ts` (**5/5 pass** — ruxsatsiz xodimga `403`, xato parol va xato email kodni rad etish, to‘g‘ri admin paroli va bir martalik 6 xonali email kodi bilan sanatoriyani to‘liq o‘chirish + sessiyalarni yopish + audit yozuvi, admin email yo‘qligida aniq `422` xabari).
  - `npm run check` (`5/5` workspace), `npm run openapi`, `npm run build:api`, `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), `npm run check:secrets` (`matches: []`) — **0 xato**.

## 2026-11-28 Sayt, web panellar va mobil ilova tezligini oshirish, suratlarni WebP siqish hamda skroll qotishlarini bartaraf etish (`apps/api`, `packages/ui`, `apps/superadmin-web`, `apps/partner-web`, `apps/mobile`, `scripts`)

- **Backend media WebP/thumbnail siqish, 1-so‘rovli SQL JOIN va `ETag` keshi**:
  - [`apps/api/src/media/media.service.ts`](../apps/api/src/media/media.service.ts), [`media.controller.ts`](../apps/api/src/media/media.controller.ts), [`openapi.ts`](../apps/api/src/common/openapi.ts): katta rasmlar yuklanishda o‘z formatida avtomatik siqiladi (`<= 1920px`), `GET /media/:id?w=480|640|960|1280|1600` esa `sharp` orqali tezkor WebP thumbnail qaytaradi (`16 MB` xotira keshi + disk sidecar `.w<N>.webp`), 3 ta ketma-ket DB so‘rovi yagona SQL `LEFT JOIN`ga birlashtirildi, `ETag` (`304 Not Modified`) va `immutable` `Cache-Control` qo‘shildi (`?w=` berilmaganda avvalgi original MIME to‘liq saqlanadi).
  - [`apps/api/src/catalog/catalog.service.ts`](../apps/api/src/catalog/catalog.service.ts): `publicRows()` ichidagi 4 ta ketma-ket baza so‘rovi `Promise.all` orqali parallel bajariladigan qilindi.
- **Statik brend aktivlar va Next.js optimizatsiyasi**:
  - [`scripts/web-assets.mjs`](../scripts/web-assets.mjs): `favicon.png` (`588 KB → 3.6 KB`), `sihhat-logo.png` (`588 KB → 26.5 KB`), `sihhat-logo.jpg` (`2.6 MB → 6.8 KB`), `hero-retreat.jpg` (`279 KB → 119.6 KB`) va barcha turkum muqovalari `sharp` bilan siqildi.
  - [`apps/superadmin-web/next.config.ts`](../apps/superadmin-web/next.config.ts) va [`apps/partner-web/next.config.ts`](../apps/partner-web/next.config.ts): `compress: true`, `optimizePackageImports: ["lucide-react"]` va `/branding/*`, `/fonts/*` uchun 1 yillik `immutable` kesh sarlavhalari yoqildi.
- **`sihhat.uz`, `/superadmin` va `/hamkorlar` tez ochilishi hamda ichki qotishlarni yo‘qotish**:
  - [`apps/superadmin-web/app/[[...section]]/page.tsx`](../apps/superadmin-web/app/%5B%5B...section%5D%5D/page.tsx), [`apps/partner-web/app/[[...section]]/page.tsx`](../apps/partner-web/app/%5B%5B...section%5D%5D/page.tsx), [`portal-client.tsx`](../apps/superadmin-web/app/portal-client.tsx): `Portal` `next/dynamic` orqali bosh sahifa JS paketidan ajratildi; bosh sahifa katalogi va reklamalari serverda (`revalidate: 30`) oldindan yuklab uzatiladi.
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx), [`landing.css`](../packages/ui/src/landing.css), [`styles.css`](../packages/ui/src/styles.css), [`session-idle.ts`](../packages/ui/src/session-idle.ts), [`photo-gallery.tsx`](../packages/ui/src/photo-gallery.tsx): sun’iy `920 ms` splash kutishi olib tashlandi; skroll paytida butun sahifani 100 marta qayta render qilgan `scrollProgress` state va `getBoundingClientRect()` o‘rniga `requestAnimationFrame` + GPU `scaleX` ref ulandi; qidiruvga `useDeferredValue`, rasmlarga `?w=640|1280` + `loading="lazy" decoding="async"` + keyingi slayd preload qo‘shildi; GPU ni qotirgan `filter: blur(84px)`, tinimsiz fon animatsiyalari, kartalardagi takroriy `backdrop-filter` va `pointermove` tinglovchisi olib tashlandi.
- **Mobil ilova (`apps/mobile`) surat yuklash tezligi**:
  - [`apps/mobile/lib/data/api.dart`](../apps/mobile/lib/data/api.dart), [`catalog_cache.dart`](../apps/mobile/lib/data/catalog_cache.dart), [`widgets.dart`](../apps/mobile/lib/widgets.dart), [`sanatorium_gallery.dart`](../apps/mobile/lib/sanatorium_gallery.dart): `CatalogCache.sync()` 2 bosqichli qilindi — avval barcha sanatoriyalarning faqat 1-muqova `thumb` (`?w=640`) suratlari 4 ta oqimda yuklanib ekranda darhol ko‘rsatiladi, ichki galereya rasmlari esa undan keyin tortiladi; `CatalogPhotos.cachedFile()` sinxron xotira keshi va `gaplessPlayback: true` skrolldagi qayta o‘qish va miltillashni yo‘qotdi.

## 2026-11-28 Web panellar va `sihhat.uz` defolt rasmlarini yangi fotorealistik suratlarga almashtirish (`assets/branding/web`, `scripts/web-assets.mjs`, `packages/ui`, `apps/superadmin-web`, `apps/partner-web`)

- **Yangi web branding assetlari (`assets/branding/web/` va `scripts/web-assets.mjs`)**:
  - `hero-retreat.jpg` (`1600×900`), `category-davolash.jpg`, `category-bolalar.jpg`, `category-reabilitatsiya.jpg`, `category-wellness.jpg`, `login-admin-retreat.jpg`, `login-partner-retreat.jpg`, `sanatorium-default-cover.jpg` (`1280×720`) optimallashtirilgan holda saqlandi va `npm run web:assets` orqali ikkala web ilovaning `public/branding/` papkalariga sinxronlandi (eski `welcome-retreat.png` / `wellness-retreat.png` web fallback yo‘llari ham fotorealistik suratlarga almashtirildi; `apps/mobile/assets` o‘zgarishsiz qoldirildi).
- **UI ulanishlari (`packages/ui/src/`)**:
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx): `CATEGORIES` (4 ta yo‘nalish kartasi), hero vitrina (`HERO_RETREAT_IMAGE`), `FALLBACK_SANATORIUMS`, `getDefaultSanatoriumPhoto()`, `safeFallbackImage()` (`sanatorium-default-cover.jpg`) va `safeLogoFallback()` (`/branding/sihhat-logo.jpg`) yangilandi.
  - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) va [`packages/ui/src/portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): `/superadmin` (`login-admin-retreat.jpg`, `1440×1200`) va `/hamkorlar` (`login-partner-retreat.jpg`, `1440×1200`) kirish sahifalaridagi surat `.login-art` chap panelining butun orqa fonini chekkagacha (`position: absolute; inset: 0; object-fit: cover`) to‘liq egallaydigan qilindi; matn va oynalar tiniq o‘qilishi uchun ko‘p bosqichli qoraytirgich qatlam (`.login-art-scrim`) hamda shisha holat bloki ulandi.
  - [`UI/Logo/`](../UI/Logo/index.html): eski logo ramzlari va T6/Y6 Aurora rang palitrasi asosida 6 ta yangi logo varianti (`01`..`06`, `.svg` + `1024×1024` `.png`), umumiy taqqoslash taxtasi (`00-barcha-logolar-taqqoslash.png`) hamda oflayn galereya (`UI/Logo/index.html`, `UI/Logo/README.md`) yaratildi.
  - [`UI/new apk/`](../UI/new%20apk/index.html): Android APK uchun **T5 Zumrad & Aqua (+Y3)** (`UI/new apk/T5/`, `00-apk-barcha-ekranlar-t5.png` + `01`..`06`) va **T6 Tungi Aurora (+Y6)** (`UI/new apk/`, `00-apk-barcha-ekranlar-t6.png` + `01`..`06`) palitralarida 18 tadan ekran holatini qamrab oluvchi yuqori aniqlikdagi PNG maketlar hamda 1-klikda `T5 ↔ T6` almashtiruvchili oflayn galereya (`UI/new apk/index.html`, `UI/new apk/README.md`) tayyorlandi (dizayn maketi; Flutter runtime hali o‘zgartirilmagan).
  - [`packages/ui/src/governance.tsx`](../packages/ui/src/governance.tsx): Sanatoriya profili muqovasi (`.profile-cover`) uchun rasmsiz/xatoli holat zaxirasi `sanatorium-default-cover.jpg` ga o‘tkazildi.
- **Tekshirilgan lokal natijalar (`2026-11-28`, lokal build + headless Chromium tekshiruvi; rasmiy production/provider qabuli emas; GitHubga push qilinmagan)**:
  - Web kod bazasida eski `welcome-retreat` / `wellness-retreat` murojaatlari: **0 ta**.
  - `npm run web:assets`, `npm run check` (`5/5` workspace), `npm run test:portal-routes` (**2/2 pass**), `npm run test:report-periods` (**3/3 pass**), `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), `npm run check:secrets` (`matches: []`) — **0 xato**.
  - Headless Chromium (`Playwright`) orqali build qilingan `/`, `/superadmin`, `/hamkorlar` sahifalarida barcha yangi suratlarning `complete=true`, `naturalWidth > 0`, **0 sahifa xatosi** va vizual joylashuvi tasdiqlandi.

## 2026-11-28 Qisqa, tasodifiy va takrorlanmas `BR-XXXXX` (5 xonali) bron ID tizimi hamda oldindan `BR-` yozilgan qidiruv (`apps/api`, `packages/ui`, `apps/superadmin-web`, `apps/partner-web`, `apps/mobile`)

- **Tasodifiy va umrbod takrorlanmas 5 xonali `BR-XXXXX` bron IDlari**:
  - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) va [`apps/api/prisma/migrations/202611280001_booking_br_reference/migration.sql`](../apps/api/prisma/migrations/202611280001_booking_br_reference/migration.sql): doimiy `BookingReference` reestr jadvali qo‘shildi va bazadagi barcha mavjud eski `SH-...` bron raqamlari noyob 5 xonali `BR-XXXXX` formatiga o‘tkaziladigan qilindi.
  - [`apps/api/src/bookings/booking-reference.util.ts`](../apps/api/src/bookings/booking-reference.util.ts), [`booking.service.ts`](../apps/api/src/bookings/booking.service.ts), [`tezcheck.service.ts`](../apps/api/src/payments/tezcheck.service.ts), [`quick-checkout/route.ts`](../apps/superadmin-web/app/api/payments/quick-checkout/route.ts), [`booking.dart`](../apps/mobile/lib/screens/booking.dart): `allocateBookingReference()` kriptografik tasodifiy (`randomInt(10_000, 100_000)`), ketma-ket bo‘lmagan 5 xonali kod tanlaydi va `INSERT INTO "BookingReference" ... ON CONFLICT DO NOTHING RETURNING` atomik so‘rovi orqali band qiladi — 1-bronda berilgan ID hatto bron bekor qilinsa ham hech qachon qayta berilmaydi (`BookingService.onModuleInit()` da idempotent migratsiya himoyasi bilan).
  - [`apps/api/src/bookings/search.ts`](../apps/api/src/bookings/search.ts), [`telegram.service.ts`](../apps/api/src/telegram/telegram.service.ts), [`views.ts`](../apps/api/src/telegram/views.ts): `BR-12345` yoki 5 xonali raqamning o‘zi (`12345`) bo‘yicha aniq qidiruv (telefon raqamidagi o‘xshash raqamlar bilan yolg‘on ustma-ust tushishsiz) va Telegram botda qisqa kod qidiruvi ulandi.
- **Web panellar (`/superadmin`, `/hamkorlar`) va `sihhat.uz`da `BR-` oldindan yozilgan qidiruv**:
  - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) va [`portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): yuqori panelda (`topbar-br-search`) oldindan `BR-` yozilgan tezkor qidiruv maydoni qo‘shildi — yoniga 5 xonali raqam yozib bosilganda mos bron tafsiloti oynasi darhol ochiladi; `Ctrl + K` oynasida ham `BR-` chipi va jonli bron qidiruvi ishlaydi.
  - [`packages/ui/src/list-filters.tsx`](../packages/ui/src/list-filters.tsx), [`booking-search.ts`](../packages/ui/src/booking-search.ts), [`operations.tsx`](../packages/ui/src/operations.tsx), [`today.tsx`](../packages/ui/src/today.tsx), [`landing.tsx`](../packages/ui/src/landing.tsx): `Bronlar`, `To‘lovlar`, `Bugungi ishlar` hamda `sihhat.uz` «Bronni tekshirish» qidiruv maydonlarida `BR-` prefiksi oldindan yozilgan ko‘rinishda chiqadi; foydalanuvchi yoniga raqamni yozib topadi (mehmon ismi va `+998...` telefon qidiruvi ham to‘liq saqlangan).
- **Tekshirilgan lokal natijalar (`2026-11-28`, lokal unit va build tekshiruvlari; rasmiy production qabuli emas; GitHubga push qilinmagan)**:
  - `npm run check` (`5/5` workspace TypeScript typecheck: **0 xato**), `apps/api/test/booking-reference.test.ts` (**4/4 pass** — 5 xonali `BR-XXXXX` format, tasodifiylik/ketma-ket emaslik, 600+ generatsiyada va bron o‘chirilgandan keyin ham takrorlanmaslik, eski `SH-...` migratsiyasi, `BR-` aniq qidiruv), `quick-lookup-audit-devices.test.ts` (**4/4 pass**), UI/yo‘l/davr unit testlari (`br-search`, `avatar`, `login-availability`, `partner-terms`, `user-terms`, `portal-routes`, `report-periods` — **11/11 pass**).
  - `npm run openapi`, `npm run build:api`, `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), `npm run check:secrets` (`540` fayl, `24` maxfiy qiymat, `matches: []`) — **0 xato**.

## 2026-11-27 Barcha web panellar va `sihhat.uz` bosh sahifasini T6 (Tungi Aurora Multi-Color) dizayniga o‘tkazish hamda yangi qulayliklar (`apps/superadmin-web`, `apps/partner-web`, `packages/ui`, `UI/new web`)

- **Web dizayn maketlari va rang palitralari ([`UI/new web/`](../UI/new%20web/README.md))**:
  - Superadmin uchun 12 ta to‘liq ekran maketi (`00`..`11`), kunduzgi ranglar (`ranglar/`), yorqin ranglar (`yorqin_ranglar/`) va oq rangsiz tungi ranglar (`tungi_ranglar/` — `T1`..`T6`) Retina PNG formatida tayyorlandi; foydalanuvchi tanlovi — **T6 (Tungi Aurora Multi-Color: Indigo + Sky + Mint)**.
- **Superadmin (`/superadmin`) va Hamkorlar (`/hamkorlar`) panellarida T6 rang tizimi**:
  - [`apps/superadmin-web/app/layout.tsx`](../apps/superadmin-web/app/layout.tsx), [`apps/partner-web/app/layout.tsx`](../apps/partner-web/app/layout.tsx), [`packages/ui/src/appearance.tsx`](../packages/ui/src/appearance.tsx), [`manifest.json`](../apps/superadmin-web/public/manifest.json): standart mavzu **T6 tungi rejim (`data-theme="dark"`, `#0a0f1f`)** qilib belgilandi (kunduzgi rejim `localStorage` orqali saqlanadi).
  - [`packages/ui/src/styles.css`](../packages/ui/src/styles.css), [`packages/ui/src/portal-enhancements.css`](../packages/ui/src/portal-enhancements.css), [`account.tsx`](../packages/ui/src/account.tsx), [`governance.tsx`](../packages/ui/src/governance.tsx), [`operations.tsx`](../packages/ui/src/operations.tsx), [`communication.tsx`](../packages/ui/src/communication.tsx): eski Neon Emerald / to‘q yashil ranglar (`#03201c`, `#00866c`, `#3ee6bf`, `#25e2a2`, `#8ff5dc` va b.) to‘liq olib tashlanib, T6 Midnight Indigo (`#0a0f1f` fon, `#0e152a` sidebar, `#141d38` kartalar, `#1c284a` ichki bloklar, `#6366f1 → #0ea5e9` asosiy tugma, `#4f46e5 → #0284c7 → #059669` featured KPI, 5 rangli bar-chart, ko‘p rangli KPI sparkline va ikonka tile’lari) hamda mos Y6 kunduzgi palitra joriy etildi; Telegram-uslubdagi chat va bildirishnoma detallaridagi oq fallback yuzalar bartaraf etildi.
- **`sihhat.uz` bosh sahifasi T6 yangilanishi va yangi qulayliklar ([`packages/ui/src/landing.css`](../packages/ui/src/landing.css), [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx))**:
  - Bosh sahifa, splash-ekran, diagonal aurora chiziqlari, AI robot SVG, to‘lqinlar, kartalar, modallar va mobil pastki dock to‘liq **T6 Tungi Aurora** va mos **Y6 kunduzgi** palitraga o‘tkazildi; ilova versiyasi yozuvlari `v0.2.10` ga yangilandi.
  - **Yangi qulayliklar**:
    1. **Sanatoriyalarni yonma-yon taqqoslash (`3` tagacha)**: har bir kartada taqqoslash tugmasi, pastki suzuvchi taqqoslash paneli (`.l-compare-dock`) va jadval modali («Eng hamyonbop» va «Top reyting» nishonlari bilan).
    2. **Byudjet filtri, aqlli saralash va jonli hisoblagich**: `≤ 300 ming`, `300 – 600 ming`, `600 ming+`, narx/reyting/alifbo saralash hamda `Topildi: N ta` indikatori.
    3. **Jonli yo‘llanma narx kalkulyatori**: tafsilot va TezCheck modallarida `3 / 7 / 10 / 12 / 14` kun tezkor tanlovlari, mehmon soni (`1–3`), avtomatik chiqish sanasi va jami summa hisob-kitobi (tanlangan kunlar va tarif to‘g‘ridan-to‘g‘ri TezCheck oynasiga o‘tadi).
    4. **Yaqinda ko‘rilganlar va 1-klik havola ulashish**: `localStorage` asosidagi tezkor qaytish qatori hamda `?sanatorium=<id>` deep-link ulashish + toast xabarnoma.
    5. **Tezkor klaviatura qidiruvi (`/` va `Ctrl+K`), 6 savolli FAQ akkordeon va yuqoriga qaytish (`↑`) tugmasi**.
- **Tekshirilgan lokal natijalar (`2026-11-27`, lokal build + Chromium tekshiruvi; rasmiy production qabuli emas; GitHubga push qilinmagan)**:
  - Eski yashil ranglar bo‘yicha `styles.css`, `portal-enhancements.css`, `landing.css`, `landing.tsx`, `manifest.json` va panel TSX fayllari skaneri: **0 moslik**.
  - TypeScript typecheck (`@sihhat/ui`, `@sihhat/superadmin-web`, `@sihhat/partner-web`): **0 xato**; `test:portal-routes` (**2/2 pass**); `test:report-periods` (**3/3 pass**); `npm run build:web` (`superadmin-web` va `partner-web` production build): **pass**; `npm run check:secrets` (`510` fayl, `24` maxfiy qiymat): **`matches: []`**.
  - Headless Chromium (`Playwright`) orqali build qilingan `/`, `/superadmin` va `/hamkorlar` jonli tekshiruvi: **0 sahifa xatosi**, barcha sahifalarda standart `dark` T6 (`rgb(10, 15, 31)` / `rgba(20, 29, 56, 0.97)`), `/` qidiruv fokusi, narx saralash, 2 sanatoriyani taqqoslash (`Eng hamyonbop` + `Top reyting`), kalkulyator (`10 kun` → `14 kun`), ulashish toasti va «Yaqinda ko‘rilganlar» qatori tasdiqlandi.

## 2026-11-27 Amallar tarixi, kirilgan qurilmalar ta’rifi va yuqori tezkor qidiruvda `#ID` orqali User/Hamkor profilini ochish (`apps/api`, `packages/api-client-ts`, `packages/ui`)

- **Amallar tarixi va Kirilgan qurilmalar ta’rifi tiklanishi**:
  - [`apps/api/src/common/request-meta.ts`](../apps/api/src/common/request-meta.ts) va [`packages/api-client-ts/src/index.ts`](../packages/api-client-ts/src/index.ts): `describeDeviceMeta()` va brauzer `X-Device-Label` + `Sec-CH-UA*` aniqlagichi qo‘shildi — har bir faol va tarixiy sessiya uchun qurilma turi (`Kompyuter` / `Smartfon` / `Planshet`), operatsion tizim (`Windows 10/11`, `macOS`, `Android <versiya> (<model>)`, `iPhone · iOS`), brauzer yoki ilova versiyasi hamda kirish kanali (`Veb boshqaruv paneli` / `Sihhat.uz mobil ilovasi`) qaytariladi.
  - [`apps/api/src/auth/auth.service.ts`](../apps/api/src/auth/auth.service.ts) va [`auth.controller.ts`](../apps/api/src/auth/auth.controller.ts): `backfillAuthEventsFromSessions()` foydalanuvchi kesimida emas, har bir `sessionId` kesimida to‘ldiradigan qilindi (foydalanuvchida bitta `AuthEvent` bo‘lsa ham boshqa yozilmagan sessiyalari tushib qolmaydi); `hydrateSessionMeta()` `/auth/me`, `/auth/sessions`, `/auth/activity` va `/auth/heartbeat` so‘rovlarida umumiy `Noma’lum qurilma` nomini real qurilma ta’rifiga hamda IP/User-Agentga yangilaydi.
  - [`apps/api/src/reports/reports.service.ts`](../apps/api/src/reports/reports.service.ts): `/superadmin/audit` va `/partner/audit` 11 talik sun’iy cheklovsiz barcha real amallarni, `sanatoriumId=null` bo‘lgan jamoa a’zolari amallarini, `actor_public_id` va `sanatorium_name` maydonlarini hamda `q` qidiruvini qo‘llaydi.
  - [`packages/ui/src/auth-history.tsx`](../packages/ui/src/auth-history.tsx), [`account.tsx`](../packages/ui/src/account.tsx), [`communication.tsx`](../packages/ui/src/communication.tsx), [`governance.tsx`](../packages/ui/src/governance.tsx): `DeviceCell` va `ActiveDevicesSection` orqali «Mening hisobim», «Amallar tarixi» (`/audit` va `/auth-events`), «Ilova foydalanuvchilari» (`CustomerManageModal`) va «Jamoa va ruxsatlar» (`StaffManageModal`) oynalarida kirilgan qurilmalar va ularning to‘liq ta’rifi ko‘rsatiladi; `communication.tsx`da mavjud bo‘lmagan `--text-muted` o‘rniga `--muted` ulandi va barcha audit turlari uchun o‘zbekcha `formatAuditDetail` kengaytirildi.
- **Yuqoridagi tezkor qidiruvda (`Ctrl + K`) `#ID` bilan User yoki Hamkor profilini ochish**:
  - [`apps/api/src/auth/staff.controller.ts`](../apps/api/src/auth/staff.controller.ts) va [`staff.service.ts`](../apps/api/src/auth/staff.service.ts): `GET /auth/quick-lookup?q=#<ID>` endpointi qo‘shildi — `#` bilan 6 xonali ID (yoki qisman prefiks) yozilganda Superadmin uchun barcha User (`CUSTOMER`) va Hamkor (`STAFF`), Hamkor panelida esa faqat o‘z sanatoriyasiga tegishli xodim va mijozlarni (faol kirilgan qurilmalari bilan birga) topadi.
  - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx), [`governance.tsx`](../packages/ui/src/governance.tsx) (`QuickAccountProfileModal`), [`portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): yuqori tezkor qidiruv barcha ekran o‘lchamlarida ko‘rinadigan qilindi; `#` bilan ID kiritilganda jonli User/Hamkor natijalari chiqadi, aniq 6 xonali `#ID` mos kelganda (yoki `Enter` / bosish orqali) mos User yoki Hamkor profili oynasi darhol ochiladi.
- **Tekshirilgan lokal natijalar (`2026-11-27`, lokal unit va build tekshiruvlari; rasmiy provider yoki production qabul natijasi emas; Render deploy alohida talab qilinadi)**:
  - `apps/api/test/quick-lookup-audit-devices.test.ts` (**4/4 pass** — `describeDeviceMeta`, Client Hints, har bir `sessionId` bo‘yicha backfill + generic qurilma nomini yangilash, `#ID` bo‘yicha User va Hamkor qidiruvi + RBAC sanatoriya izolyatsiyasi, `ReportsService.audit` `q` qidiruvi va `sanatoriumId=null` xodim amallari), mavjud backend unit testlari (`18/18 pass`), UI/yo‘l unit testlari (`6/6 pass`).
  - `npm run check` (`5/5` workspace), `npm run openapi`, `npm run build:api`, `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), `npm run check:secrets` (`511` fayl, `24` maxfiy qiymat, `matches: []`) — **0 xato**.

## 2026-11-24 Hamkor ro‘yxatdan o‘tish tekshiruvi, Amallar tarixi va Kirilgan qurilmalar tarixi tuzatishlari (`apps/api`, `packages/ui`)

- **Aniqlangan asl sabablar**:
  1. **Jonli Render backend (`https://sihhat-api.onrender.com`) versiya farqi**: Vercel (`https://www.sihhat.uz`) `d193564` frontendini chiqargan bo‘lsa-da, jonli Render API hali undan oldingi commitda (166 yo‘l; `/auth/partner-register/availability`, `/auth/partner-register`, `/auth/login-history`, `/superadmin/auth-events`, `/partner/auth-events` yo‘q — `404 Not Found`) qolgani uchun «Yangi hisob ochish»dagi `username`/`email` tekshiruvi hamda kirish-chiqish tarixi 404 qaytargan.
  2. **Superadmin `Amallar tarixi` va `Kirish va chiqish tarixi`da yashirin `ctx.tenant` filtri**: [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) Superadmin kirganda `ctx.tenant`ni birinchi sanatoriyaga o‘rnatib qo‘ygani, `Audit` sahifasida esa yuqori sanatoriya tanlovchisi ko‘rinmagani holda [`packages/ui/src/communication.tsx`](../packages/ui/src/communication.tsx) va [`packages/ui/src/auth-history.tsx`](../packages/ui/src/auth-history.tsx) har doim `sanatorium_id=ctx.tenant` yuborgan; natijada Superadmin (`sanatoriumId=null`), mobil mijozlar (`sanatoriumId=null`), platforma darajasidagi amallar va boshqa sanatoriyalar tarixi yashirinib bo‘sh ko‘ringan.
  3. **`ReportsService.audit()` haddan tashqari tor 11 talik filtr**: [`apps/api/src/reports/reports.service.ts`](../apps/api/src/reports/reports.service.ts) faqat 11 ta kam uchraydigan `allowedActions` turini chiqarib, real kirish/chiqish, profil, sanatoriya, bron, to‘lov va xodim amallarini yashirib qo‘ygan.
  4. **Yangi `AuthEvent` jadvali eski `Session` yozuvlarisiz bo‘sh boshlangani**: migratsiyadan avvalgi faol va tarixiy sessiyalar `AuthEvent`ga o‘tkazilmagani, `SESSION_EXPIRED` da `sanatoriumId` saqlanmagani hamda `UserAuthHistoryModal`da `mode="superadmin"` qattiq yozib qo‘yilgani aniqlangan.
- **Kiritilgan tuzatishlar**:
  - [`apps/api/src/auth/auth.service.ts`](../apps/api/src/auth/auth.service.ts) va [`auth.controller.ts`](../apps/api/src/auth/auth.controller.ts):
    - `backfillAuthEventsFromSessions()` (idempotent, token-refresh zanjirlarini dublikatsiz birlashtirgan holda) `onModuleInit()` hamda bo‘sh `loginHistory` / `listAuthEvents` so‘rovlarida mavjud `Session` yozuvlarini `AuthEvent`ga avtomatik to‘ldiradi.
    - `hydrateSessionMeta()` `/auth/me` va `/auth/sessions` da eski sessiyalarning yetishmayotgan `ipAddress`/`userAgent` qiymatlarini to‘ldiradi.
    - `SESSION_EXPIRED`, `auth.session_revoked`, `auth.other_sessions_revoked`, `account.profile_updated` hodisalariga faol `sanatoriumId` biriktirildi; `listAuthEvents` sanatoriya va qidiruv (`q`) filtrlarini `AND` orqali to‘qnashuvsiz ishlatadi va hamkor rejimida `userKind='STAFF'` ni qat’iy majburlaydi.
  - [`apps/api/src/auth/partner-registration.controller.ts`](../apps/api/src/auth/partner-registration.controller.ts) va [`partner-registration.service.ts`](../apps/api/src/auth/partner-registration.service.ts): `GET /auth/partner-register/availability` real mijoz IP (`resolveAuditIp`) bo‘yicha rate-limit (`240/15m`) va `User`/`PartnerRegistration` xavfsiz zaxira so‘rovi bilan mustahkamlandi.
  - [`apps/api/src/reports/reports.service.ts`](../apps/api/src/reports/reports.service.ts): 11 ta amallik sun’iy cheklov olib tashlandi; `/superadmin/audit` va `/partner/audit` barcha real audit yozuvlarini `actor_name`, `actor_login`, `actor_public_id` va `sanatorium_name` bilan qaytaradi (hamkor uchun qat’iy `sanatoriumId` izolyatsiyasi saqlangan).
  - [`packages/ui/src/communication.tsx`](../packages/ui/src/communication.tsx), [`auth-history.tsx`](../packages/ui/src/auth-history.tsx), [`governance.tsx`](../packages/ui/src/governance.tsx), [`partner-registration.tsx`](../packages/ui/src/partner-registration.tsx):
    - Superadmin **Amallar tarixi** va `AuthHistoryPanel` odatiy holatda **«Barcha sanatoriyalar va platforma»** (`sanatorium_id`siz) ni ko‘rsatadi, ichki sanatoriya va amal turi filtrlari qo‘shildi, o‘zbekcha `auditLabels` va `formatAuditDetail` kengaytirildi.
    - `UserAuthHistoryModal` `mode`ni (`superadmin` / `partner`) qo‘llaydi va hamkor direktori ham Jamoa jadvalidan o‘z xodimlarining kirish-chiqish tarixini ko‘ra oladi.
    - `PublicAvailabilityField`ga `onBlur` tekshiruvi, **«Qayta tekshirish»** tugmasi va 404/429 xatolari uchun aniq o‘zbekcha xabarlar qo‘shildi.
- **Tekshirilgan lokal natijalar (`2026-11-24`, lokal PostgreSQL `sihhat_test` va unit sinovlari; rasmiy production qabuli emas; jonli Render deploy alohida talab qilinadi)**:
  - `apps/api/test/partner-registration-auth-events.test.ts` (**4/4 pass**, shu jumladan eski `Session` backfill + IP hydration + kengaytirilgan `/superadmin/audit` va `/partner/audit` testi), `portal-features.test.ts` (**7/7 pass**), `support-assignment.test.ts` (**1/1 pass**), `B10: OpenAPI` (**1/1 pass**), mock-DB backend unit testlari (`staff-login-availability`, `avatar-presence`, `support-email`, `app-version`: **18/18 pass**), UI/yo‘l unit testlari (**6/6 pass**).
  - `npm run check` (`5/5` workspace), `npm run openapi`, `npm run build:api`, `npm run build:web`, `npm run check:secrets` — **0 xato**.

## 2026-11-24 Ilovada yordam bo‘limini markazlashtirish (Superadmin javobi va sanatoriya xodimiga biriktirish) (`apps/api`, `packages/ui`, `apps/mobile`)

- **Mobil ilovada qabul qiluvchi (Admin / Resepshn / Direktor) tanlovini olib tashlash**:
  - [`apps/mobile/lib/screens/account.dart`](../apps/mobile/lib/screens/account.dart): `NewSupportTicketScreen` dan **«Qabul qiluvchi»** (`Admin / Platforma`, `Resepshn`, `Direktor`) `ChoiceChip`lari, sanatoriya tanlash ro‘yxati hamda `/support/recipients` so‘rovi olib tashlandi. Mijoz endi faqat mavzu, xabar matni va ixtiyoriy bronni tanlab yozadi; barcha murojaatlar yagona markaziy **Superadmin**ga yuboriladi.
  - `SupportThread` sarlavhasi soddalashtirildi: odatiy holatda `Superadmin · Onlayn` / `Superadmin · Yordam xizmati`, Superadmin murojaatni aniq sanatoriya xodimiga biriktirganda esa `peer.kind == 'STAFF'` asosida biriktirilgan xodim va sanatoriya nomi (`<Sanatoriya> xodimi`) ko‘rsatiladi.
- **Backend markaziy yo‘naltirish va xodimga biriktirish (`apps/api`)**:
  - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) va [`apps/api/prisma/migrations/202611240001_support_ticket_assignment/migration.sql`](../apps/api/prisma/migrations/202611240001_support_ticket_assignment/migration.sql): `SupportTicket` jadvaliga `assignedToUserId`, `assignedByUserId`, `assignedAt` ustunlari hamda `SupportTicket_assignedToUserId_status_idx`, `SupportTicket_sanatoriumId_status_idx` indekslari qo‘shildi (`EngagementService.onModuleInit()` da idempotent DDL himoyasi bilan).
  - [`apps/api/src/engagement/engagement.controller.ts`](../apps/api/src/engagement/engagement.controller.ts) va [`apps/api/src/engagement/engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts):
    - `POST /support/tickets`: mijoz (`CUSTOMER`) yuborgan so‘rovda `sanatorium_id`, `target_user_id`, `target_role` qiymatlari (eski APKlar bilan moslik uchun sxemada ixtiyoriy qoldirilib) e’tiborga olinmaydi — murojaat doimo markaziy **Superadmin** navbatiga tushadi va faqat faol `SUPERADMIN`larga `support.opened` ogohlantirishi boradi (`booking_id` ko‘rsatilsa faqat ma’lumot sifatida bog‘lanadi).
    - `PATCH /support/tickets/:id/assign` (`@Roles('SUPERADMIN')`): Superadmin murojaatni aniq faol sanatoriya xodimiga (`assigned_to_user_id`), sanatoriyaga (`sanatorium_id`) biriktirishi yoki ikkalasini `null` qilib o‘ziga qaytarib olishi mumkin. Biriktirilganda `AuditLog` (`support.assigned` / `support.unassigned`) yoziladi, tanlangan xodimga darhol (0 ms) `IN_APP` bildirishnoma + `Outbox` (`support.assigned` — Telegram/Push/Email) yuboriladi.
    - `GET /support/tickets`, `GET /support/tickets/:id`, `POST /support/tickets/:id/messages`: xodim (`STAFF`) faqat o‘ziga biriktirilgan (yoki o‘zi ochgan / ruxsatiga mos) murojaatlarni ko‘radi va javob bera oladi; biriktirilgan xodim bo‘lsa mijoz javoblari ham aynan shu xodimga yo‘naltiriladi; javob obyektiga `assignedToUserId`, `assignedAt`, `assignedStaff` va mijoz uchun `peer` qo‘shildi.
  - [`apps/api/src/outbox/outbox.service.ts`](../apps/api/src/outbox/outbox.service.ts), [`fcm.service.ts`](../apps/api/src/outbox/fcm.service.ts), [`admin-alerts.ts`](../apps/api/src/common/admin-alerts.ts), [`telegram.service.ts`](../apps/api/src/telegram/telegram.service.ts), [`reports.service.ts`](../apps/api/src/reports/reports.service.ts), [`openapi.ts`](../apps/api/src/common/openapi.ts), [`docs/openapi.json`](../docs/openapi.json): `support.assigned` / `support.unassigned` hodisalari va `/support/tickets/{id}/assign` OpenAPI kontrakti ulandi.
- **Superadmin va Hamkorlar veb-paneli (`packages/ui`)**:
  - [`packages/ui/src/communication.tsx`](../packages/ui/src/communication.tsx): Superadmin uchun jonli chat sarlavhasida **«Xodimga biriktirish» / «Biriktirish»** tugmasi va qidiruvli modal oynasi (sanatoriya filtri, faol xodim tanlovi, izoh hamda **«Superadmin o‘zi javob beradi»** qaytarib olish bandi), biriktirilgan xodim nishoni hamda `support.assigned` / `support.unassigned` audit va bildirishnoma sarlavhalari qo‘shildi.

## 2026-11-23–24 Hamkorlar mustaqil ro‘yxatdan o‘tishi («Yangi hisob ochish») va kirish/chiqish qurilma + IP nazorati (`apps/api`, `packages/ui`)

- **Hamkorlar panelida «Yangi hisob ochish» o‘z-o‘zini ro‘yxatdan o‘tkazish oqimi**:
  - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) va [`apps/api/prisma/migrations/202611230001_partner_registration_and_auth_events/migration.sql`](../apps/api/prisma/migrations/202611230001_partner_registration_and_auth_events/migration.sql): `PartnerRegistration` jadvali hamda `AuthEvent` va `Session.ipAddress`/`userAgent` ustunlari qo‘shildi.
  - [`apps/api/src/auth/partner-registration.controller.ts`](../apps/api/src/auth/partner-registration.controller.ts) va [`partner-registration.service.ts`](../apps/api/src/auth/partner-registration.service.ts):
    - `GET /auth/partner-register/availability`: majburiy `username` va `email` bandligini `User` hamda kutilayotgan `PartnerRegistration` jadvali bilan jonli tekshirish (rate-limit va public demo cheklovi bilan).
    - `POST /auth/partner-register`: sanatoriya ma’lumotlari va hamkor hisobi (ism, username, email, telefon, parol, viloyat, manzil, tavsif, boshlang‘ich narx, xona turi, shartlarga rozilik) bilan ariza qabul qiladi, `PENDING` holatda saqlaydi va `SUPERADMIN`larga `partner.registration_submitted` (Email + Telegram + In-App) ogohlantirish yuboradi.
    - `GET /superadmin/partner-registrations`, `GET /superadmin/partner-registrations/:id`, `POST /superadmin/partner-registrations/:id/approve`, `POST /superadmin/partner-registrations/:id/reject`: Superadmin arizani tasdiqlaganda hamkor `DIRECTOR` hisobi (`User` + `Membership`) ochiladi, sanatoriya (`Sanatorium` + tasdiqlangan `SanatoriumRevision` + boshlang‘ich xona/tarif) avtomatik `ACTIVE` holatda sanatoriyalar ro‘yxati va ommaviy katalogga chiqariladi hamda ariza topshirilgan emailga tasdiq (yoki rad etish sababi) xati yuboriladi ([`apps/api/src/auth/email.ts`](../apps/api/src/auth/email.ts)).
  - [`packages/ui/src/partner-registration.tsx`](../packages/ui/src/partner-registration.tsx), [`portal.tsx`](../packages/ui/src/portal.tsx), [`portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): Hamkorlar kirish sahifasida **«Yangi hisob ochish»** tugmasi, jonli `username` va `email` tekshiruvli bosqichli ariza formasi; Superadmin panelida esa **«Hamkor arizalari»** (`/partner-registrations`) bo‘limi (ko‘rish, tasdiqlash, rad etish).
- **Barcha hisoblar kirish/chiqish qurilmasi va IP manzili tarixi (`AuthEvent`)**:
  - [`apps/api/src/common/request-meta.ts`](../apps/api/src/common/request-meta.ts), [`apps/api/src/auth/auth.controller.ts`](../apps/api/src/auth/auth.controller.ts), [`auth.service.ts`](../apps/api/src/auth/auth.service.ts), [`staff.controller.ts`](../apps/api/src/auth/staff.controller.ts), [`staff.service.ts`](../apps/api/src/auth/staff.service.ts): `X-Forwarded-For` / `X-Real-IP` / `req.ip` normalizatsiyasi va `User-Agent` qurilma aniqlagichi bilan har bir `LOGIN`, `LOGOUT`, `SESSION_REVOKED`, `SESSION_EXPIRED` hodisasi (Superadmin, Hamkor xodimi va Mobil mijoz uchun) `AuthEvent` jadvaliga va faol `Session` (`ipAddress`, `userAgent`) ga yoziladi.
  - Endpointlar: `GET /auth/login-history` (o‘z kirish/chiqish tarixi), `GET /superadmin/auth-events` (barcha foydalanuvchilar), `GET /partner/auth-events` (faqat o‘z sanatoriyasi xodimlari).
  - [`packages/ui/src/auth-history.tsx`](../packages/ui/src/auth-history.tsx), [`account.tsx`](../packages/ui/src/account.tsx), [`governance.tsx`](../packages/ui/src/governance.tsx): «Mening hisobim», Superadmin «Kirish va chiqish tarixi» (`/auth-events`), Hamkor «Jamoa kirish tarixi» hamda «Ilova foydalanuvchilari» / «Jamoa» oynalarida qurilma, kanal, IP manzil va vaqt ko‘rinishi qo‘shildi.
- **Tekshirilgan lokal natijalar (`2026-11-24`, lokal PostgreSQL `sihhat_test` va unit/widget sinovlari; rasmiy production/provider qabuli emas)**:
  - `apps/api/test/partner-registration-auth-events.test.ts`: **3/3 pass** (jonli username/email tekshiruvi, ariza -> superadmin alert -> tasdiqlash -> katalogga chiqish + email + login, rad etishda username/email bo‘shashi, Superadmin/Staff/Mobile `LOGIN`/`LOGOUT`/`SESSION_REVOKED` qurilma + IP qayd etilishi).
  - `apps/api/test/support-assignment.test.ts`: **1/1 pass** (mijoz murojaati doimo Superadminga tushishi, biriktirishdan oldin xodim izolyatsiyasi, no-superadmin `403`, Superadmin xodimga biriktirishi + darhol `support.assigned` bildirishnomasi + begona xodim izolyatsiyasi + mijoz `peer` yangilanishi + Superadminga qaytarib olish).
  - `B10: OpenAPI` (`test/domain.test.ts`): **1/1 pass**; `test/announcements-delivery.test.ts`: **3/3 pass**; `test/telegram.test.ts`: **13/13 pass**; `test/auth.test.ts`: **9/10 pass** (barcha RBAC, CSRF, cross-tenant, barcha `/superadmin/*` ruxsat chegaralari va demo izolyatsiyasi o‘tdi; `auth.test.ts:18` avvaldan mavjud MFA olib tashlangan holat testidan farq qiladi); `test/domain.test.ts`: **15/16 pass** (o‘zgartirilmagan `B4` parallel hold testi avvaldan qolgan).
  - UI/yo‘l va mock-DB backend unit testlari (`portal-routes`, `packages/ui/test/*`, `support-email`, `avatar-presence`, `app-version`): **18/18 pass**.
  - Toza baza migratsiya tekshiruvi (`npm run db:migrations:verify -w @sihhat/api`): **21/21 migratsiya**, inventar `exclusion` cheklovi va **4 ta ledger triggeri** tasdiqlandi.
  - Mobil (`apps/mobile`): `dart format` (`0` farq), `flutter analyze --no-pub` (**No issues found!**), `flutter test --no-pub test/support_test.dart` (**7/7 pass**, jumladan yangi markazlashtirilgan yordam va biriktirilgan xodim testi); to‘liq `flutter test --no-pub` da **76 pass** (5 ta avvaldan mavjud `appearance_test`, `approved_ui_test`, `demo_otp_test`, `login_gate_test` eski UI/OTP kutishlari tufayli).
  - `npm run check` (`5/5` workspace), `npm run openapi`, `npm run build:api`, `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`), `npm run check:secrets` (`471` fayl, `24` maxfiy qiymat, `matches: []`) — **0 xato**.

## 2026-11-22 Jonli chat bo‘limidan «E’lonlar va xabarlar» tabini ajratish va mobil yon menyu (`<= 760px`) tuzatishi (`packages/ui`)

- **Jonli chatdan «E’lonlar va xabarlar» ichki tabini olib tashlash**:
  - [`packages/ui/src/communication.tsx`](../packages/ui/src/communication.tsx) (`Support`), [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) va [`packages/ui/src/portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): `Support` (Jonli chat, `/support`) sahifasidagi `.tg-hub-bar` tab-almashtirgichi (`Jonli chat` / `E’lonlar va xabarlar`) va ichki `<Communications kind="messages" embedded />` bloki olib tashlandi; sarlavha **«Yordam va jonli chat»** ga moslandi va mobil `.tg-messenger` balandligi bo‘shagan joy hisobiga kengaytirildi. **«E’lonlar va xabarlar»** (`/messages`) esa yon menyudagi **Aloqa** guruhida alohida mustaqil bo‘lim sifatida saqlanib qoldi.
- **Mobil kenglikdagi veb-panel yon menyusi (`<= 760px`, `400x2678`) tuzatishi**:
  - **Muammo**: [`packages/ui/src/styles.css`](../packages/ui/src/styles.css) oxiridagi Neon Emerald Glass bo‘limida `.sidebar` ga `z-index: 30` yozilib qolgani sababli `<= 760px` mobil ekranlarda `.mobile-scrim.open` (`z-index: 35`) ochiq yon panelning ustiga chiqib qolgan va barcha menyu tugmalaridagi bosishlarni to‘sib qo‘ygan.
  - **Tuzatish**:
    - [`packages/ui/src/styles.css`](../packages/ui/src/styles.css): `.sidebar` qatlamini `top: 0; left: 0; z-index: 50` (mobil rejimda `width: min(292px, calc(100vw - 44px))`, `.sidebar:not(.open)` da `pointer-events: none; visibility: hidden`, `.sidebar.open` da `pointer-events: auto; visibility: visible`, `.nav-list` da `min-height: 0; overscroll-behavior: contain`) va `.mobile-scrim.open` ni `z-index: 40` qilib tartibga solindi (`50 > 40 > topbar 25`, modal `80` ostida).
    - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx): `<aside>` va `<main>` uchun `inert` atributi qat’iy `true | undefined` ko‘rinishiga o‘tkazildi.
- **Tekshirilgan natijalar (`2026-11-22`)**:
  - `npm run check` (`5/5` workspace), UI/yo‘l unit testlari (`9/9 pass`), `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`) va `npm run check:secrets` (`462` fayl, `matches: []`) — **0 xato**.
  - Headless Chromium (`Playwright`) orqali **`400x2678`** va **`390x844`** ekranlarda yon panel ochilishi, `sidebarZ (50) > scrimZ (40)`, `elementFromPoint` tekshiruvi (`hitInsideSidebar: true`, `closeHitInsideSidebar: true`), «Aloqa» guruhini ochish, «E’lonlar va xabarlar» bo‘limiga o‘tish (`data-section="messages"`), `×` tugmasi va tashqi qoraytirgich (scrim) orqali yopish — **100% pass**.

## 2026-11-22 Android Push Notification va Firebase Cloud Messaging (FCM) tizimi (`apps/api`, `apps/mobile`)

- **Aniqlangan asl sabablar (nima uchun ilova yopiq bo‘lganda bildirishnoma kelmagan)**:
  1. Loyihada Firebase / FCM integratsiyasi umuman mavjud emas edi (`google-services.json`, `firebase-messaging` SDK, backend `DevicePushToken` jadvali va FCM yuborish xizmati yo‘q; `PUSH_ADAPTER` faqat `local`/`http` ni qo‘llagan).
  2. Android 13+ (`targetSdk=36`) uchun `POST_NOTIFICATIONS` ruxsati hech qachon runtime’da so‘ralmagan — ulangan Samsung `SM_A165F` (Android 17 / SDK 37) qurilmasida `POST_NOTIFICATIONS: granted=false` bo‘lib, OS tizim bildirishnomalarini bloklab turgan.
  3. Zaxira fon servisi (`NotificationSyncJobService`) faqat 15 daqiqalik `JobScheduler` pollingga tayangan va faqat 30 daqiqada muddati tugaydigan `accessToken`ni saqlagan (`refreshToken` yo‘q); ustiga-ustak Flutter `Api.session` `ValueNotifier<bool>` bo‘lgani uchun yangilangan `accessToken` native qatlamga qaytib sinxronlanmagan va `401` dan keyin fon sinxronizatsiyasi jim to‘xtab qolgan.
  4. Qurilma qayta yoqilganda (`BOOT_COMPLETED`) tiklash receiveri, bildirishnoma bosilganda tegishli sahifaga yo‘naltirish (deep-link) hamda monoxrom status-bar ikonkasi + SIHHAT UZ brend rangi mavjud emas edi.
- **Backend FCM HTTP v1 va token boshqaruvi (`apps/api`)**:
  - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) va [`apps/api/prisma/migrations/202611220001_device_push_tokens/migration.sql`](../apps/api/prisma/migrations/202611220001_device_push_tokens/migration.sql): `DevicePushToken` modeli qo‘shildi (`OutboxService.onModuleInit` va `EngagementService.onModuleInit` da idempotent `CREATE TABLE IF NOT EXISTS` himoyasi bilan).
  - [`apps/api/src/outbox/fcm.service.ts`](../apps/api/src/outbox/fcm.service.ts): Firebase Service Account RS256 JWT + OAuth2 kesh bilan rasmiy **FCM HTTP v1 API** (`POST /v1/projects/{projectId}/messages:send`) mijozi; `notification` + `data` mos payload, `android.notification.channel_id = sihhat_notifications`, `icon = ic_stat_sihhat`, `color = #00866C`, `priority = HIGH` (faqat zudlik bilan yetkazilishi kerak bo‘lgan `payment.succeeded`, `booking.confirmed`, `booking.cancelled`, `refund.succeeded`, `support.replied`, `support.opened`, `WARNING` e’lon va xavfsizlik hodisalari uchun; qolganlari `NORMAL`) hamda `UNREGISTERED` / `INVALID_ARGUMENT` / `SENDER_ID_MISMATCH` xatolarini aniqlash.
  - [`apps/api/src/outbox/outbox.service.ts`](../apps/api/src/outbox/outbox.service.ts): boyitilgan `PUSH` payload, `FOR UPDATE SKIP LOCKED` qator ijarasi, bitta foydalanuvchining bir nechta qurilmasiga yuborish, yaroqsiz tokenlarni avtomatik `active=false` qilish va eksponensial qayta urinish.
  - [`apps/api/src/engagement/engagement.controller.ts`](../apps/api/src/engagement/engagement.controller.ts), [`engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts), [`apps/api/src/auth/auth.controller.ts`](../apps/api/src/auth/auth.controller.ts), [`auth.service.ts`](../apps/api/src/auth/auth.service.ts), [`apps/api/src/common/config.ts`](../apps/api/src/common/config.ts), [`openapi.ts`](../apps/api/src/common/openapi.ts): `POST /notifications/device-token` (ro‘yxatdan o‘tkazish, rotatsiyada eski tokenni o‘chirish, boshqa hisobga kirganda qayta biriktirish), `POST /notifications/device-token/unregister` va `DELETE /notifications/device-token`, `GET /notifications/push-status`, hamda `POST /auth/logout` orqali tokenni xavfsiz ajratish; `PUSH_ADAPTER=fcm` va `FIREBASE_*` konfiguratsiyasi.
- **Android Native + Flutter (`apps/mobile`, `0.2.9+12`)**:
  - [`apps/mobile/android/settings.gradle.kts`](../apps/mobile/android/settings.gradle.kts) va [`apps/mobile/android/app/build.gradle.kts`](../apps/mobile/android/app/build.gradle.kts): `com.google.firebase:firebase-messaging:26.0.2` va `google-services.json` qo‘yilganda avtomatik ulanadigan `com.google.gms.google-services:4.6.0` plagini.
  - [`SihhatFirebaseMessagingService.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/SihhatFirebaseMessagingService.kt), [`FcmManager.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/FcmManager.kt), [`NotificationHelper.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/NotificationHelper.kt), [`BootCompletedReceiver.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/BootCompletedReceiver.kt), [`NotificationSyncJobService.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/NotificationSyncJobService.kt), [`MainActivity.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/MainActivity.kt), [`AndroidManifest.xml`](../apps/mobile/android/app/src/main/AndroidManifest.xml), [`ic_stat_sihhat.xml`](../apps/mobile/android/app/src/main/res/drawable/ic_stat_sihhat.xml), [`colors.xml`](../apps/mobile/android/app/src/main/res/values/colors.xml): Android 13+ `POST_NOTIFICATIONS` runtime so‘rovi, `sihhat_notifications` (`IMPORTANCE_HIGH`) kanali, monoxrom `#FFFFFF` status-bar ikonkasi va `#00866C` brend rangi, foreground/background/yopiq/ekran-o‘chiq holatlar, `BOOT_COMPLETED` va `MY_PACKAGE_REPLACED` tiklanishi, bosilganda `BookingScreen` / `SupportThread` / `NotificationsScreen` / `app.update` deep-link yo‘naltiruvi hamda zaxira servisda `/auth/refresh` + Flutter token sinxronizatsiyasi.
  - [`apps/mobile/lib/data/push_notifications.dart`](../apps/mobile/lib/data/push_notifications.dart), [`apps/mobile/lib/data/api.dart`](../apps/mobile/lib/data/api.dart), [`apps/mobile/lib/app.dart`](../apps/mobile/lib/app.dart): `tokenRevision`, avtomatik FCM token sinxronizatsiyasi, logoutda ajratish, native aylantirilgan tokenni qabul qilish va deep-link navigatsiya.
- **Tekshirilgan natijalar (`2026-11-22`)**:
  - Backend `apps/api/test/push-notifications.test.ts` (`sihhat_test` PostgreSQL + mock OAuth2 RS256 + mock FCM HTTP v1): **3/3 pass**; `B10: OpenAPI`: **1/1 pass**; `announcements-delivery.test.ts`: **3/3 pass**; `npm run check` (`5/5`), `npm run openapi`, `npm run build:api` — **0 xato**.
  - Mobil: `gradlew.bat :app:compileDebugKotlin`: **BUILD SUCCESSFUL**; `dart format` (`0` o‘zgarish), `flutter analyze --no-pub` (**No issues found!**), `flutter test --no-pub` (`push_notifications_test.dart`, `api_test.dart`, `app_update_test.dart`, `support_test.dart`, `home_test.dart`, `booking_test.dart`): **32/32 pass**.
  - Universal imzolangan release APK (`v0.2.10+13`, FCM `google-services.json` (`sihhat-uz-64966`) bilan, `31.3 MB`, `SHA-256: 053fd6a3ad5aca910d209a205d64c3e7be54409ab5cf015bbb211456969e0f84`): `.local/releases/sihhat-uz-release.apk`, `apksigner verify` (`v1+v2+v3`) **pass**, `check-apk-secrets.py` (`66` pattern, `0` moslik), Gradle `:app:processDebugGoogleServices` **BUILD SUCCESSFUL**.
  - Real Samsung `SM_A165F` (`RF8Y1091K8D`, Android 17 / SDK 37) va jonli Render (`https://sihhat-api.onrender.com`) + Google FCM HTTP v1 tekshiruvi:
    - `adb install -r` (`v0.2.10+13`): **Success**; `POST_NOTIFICATIONS: granted=true (USER_SET)`; `sihhat_notifications` kanali (`mImportance=4`).
    - `FirebaseInitProvider: FirebaseApp initialization successful` (`sihhat-uz-64966`), real Google Play Services FCM tokeni olindi (`cy-0feU5...-r9ZPc`), va jonli Render backendga (`POST /notifications/device-token`) muvaffaqiyatli saqlandi (`SihhatPush: FCM token backendga muvaffaqiyatli saqlandi`).
    - Jonli Google OAuth2 (`https://oauth2.googleapis.com/token`: `200 OK`) va Google FCM HTTP v1 (`https://fcm.googleapis.com/v1/projects/sihhat-uz-64966/messages:send` `validate_only: true`: `200 OK`) tasdiqlandi.
    - Foreground, Home (fon), yopilgan jarayon (`am kill`, `stopped=false`), ekran o‘chiq (`KEYCODE_SLEEP` -> yangi `PID 13911` + `FirebaseApp initialization successful`) va `MY_PACKAGE_REPLACED` (`BootCompletedReceiver`) holatlari xatosiz ishladi.

## 2026-11-22 «E’lonlar va xabarlar» bo‘limining to‘liq qayta yozilishi va API yetkazilish nazorati (`apps/api`, `packages/ui`, `apps/mobile`)

- **Backend API va 0 ms yetkazilish kafolati (`apps/api/src/engagement`, `apps/api/src/common/openapi.ts`, `docs/openapi.json`)**:
  - `EngagementService.send()` va `POST /superadmin/announcements` (`broadcast`): xabar yaratilgan tranzaksiyaning o‘zida `Message`, `MessageRecipient`, `OutboxEvent` (`message.created`) bilan birga barcha qabul qiluvchilar (`CUSTOMER` ilova foydalanuvchilari va `STAFF` hamkor xodimlari) uchun `NotificationDelivery` (`channel: 'IN_APP'`, `status: 'SENT'`) darhol yaratiladi (`skipDuplicates: true`, `OutboxService.process()` bilan to‘liq idempotent). `broadcast()` endi `roles` (`DIRECTOR`, `RECEPTION`, `ACCOUNTANT`) va aniq `recipient_ids` tanlovlarini ham qo‘llaydi; `send()` da hamkorlar o‘z sanatoriyasi xodimlari bilan birga platforma `SUPERADMIN`iga ham xabar yubora oladi (begona sanatoriya izolyatsiyasi va `ACCOUNTANT` 403 cheklovi saqlangan).
  - **2-tomonlama o‘qilganlik sinxronizatsiyasi**: mobil ilova yoki veb foydalanuvchisi `POST /notifications/:id/read` yoki `POST /notifications/read-all` chaqirganda mos `MessageRecipient.readAt` ham avtomatik yangilanadi; aksincha `POST /messages/:id/receipt` bosilganda mos `IN_APP` bildirishnoma ham o‘qilgan deb belgilanadi. `GET /notifications` esa `MessageRecipient` zaxira tekshiruvi bilan birorta ham e’lon tushib qolmasligini kafolatlaydi.
  - **Yetkazilishni nazorat qilish va boshqarish endpointlari**:
    - `GET /messages?box=sent`: har bir yuborilgan e’lon uchun `targetAudience` (`ALL` / `CUSTOMERS` / `PARTNERS`), `customerStats` (`total`, `delivered`, `read`), `partnerStats` (`total`, `delivered`, `telegramSent`, `read`, `accepted`, `sanatoriums` kesimi) hamda har bir qabul qiluvchi bo‘yicha batafsil `recipients` ro‘yxati (`#publicId`, telefon/email, sanatoriya, lavozim, `inAppStatus`, `telegramStatus`, `readAt`, `acceptedAt`) qaytariladi; `box=inbox` da esa yuboruvchi (`sender`) tafsilotlari qo‘shildi.
    - `POST /messages/:id/verify-delivery`: yuborilgan e’lon Usersga va Hamkorlarga yetib borganini API orqali tekshiradi, yetishmayotgan `IN_APP` yozuvlarini tiklaydi (`repairedDeliveries`) va o‘qilganlik holatlarini sinxronlaydi (`syncedReads`).
    - `DELETE /messages/:id`: yuborilgan e’lonni o‘chirish (audit bilan).
    - `GET /support/recipients`: `publicId` va `counts` (`totalCustomers`, `totalPartners`, `totalSanatoriums`) qo‘shildi.
- **Yangi «E’lonlar va xabarlar» markazi (`packages/ui/src/communication.tsx`, `packages/ui/src/portal.tsx`, `apps/mobile/lib/screens/account.dart`)**:
  - Eski xabarlar bo‘limi o‘chirilib, noldan `AnnouncementsAndMessagesCenter` sifatida qayta yozildi va yon menyuning **Aloqa** guruhiga to‘g‘ridan-to‘g‘ri mustaqil **«E’lonlar va xabarlar»** (`/messages`) bandi qo‘shildi.
  - 4 ta jonli KPI va API yetkazilish nazorati kartasi (Jami e’lonlar, Users yetkazilishi/o‘qilishi, Hamkorlar yetkazilishi/o‘qilishi/tasdig‘i, API nazorati + **«API yetkazilishni tekshirish»** tugmasi).
  - Qulay e’lon konstruktori: auditoriya tanlovi (Butun tizim / Users: barchasi yoki ro‘yxatdan tanlanganlar / Hamkorlar: sanatoriya, lavozim yoki aniq xodimlar), 4 ta tezkor tayyor shablon, jonli **Preview** oynasi va jonli qabul qiluvchilar hisoblagichi.
  - Har bir yuborilgan e’londa **Users** va **Hamkorlar** uchun alohida yetkazilish bloki, qidiruv/filtrlar, **«Kimga bordi»** batafsil jadval modali, 1-klikda **«Tekshirish»** va **«O‘chirish»** amallari; kiruvchi xabarlarda esa **«O‘qilgan deb belgilash»**, **«Tanishdim / Qabul qildim»** va **«Barchasini o‘qilgan deb belgilash»** imkoniyatlari.
  - Mobil ilova ([`apps/mobile/lib/screens/account.dart`](../apps/mobile/lib/screens/account.dart)): `message.created` sarlavhasi qo‘shildi.
- **Tekshirilgan natijalar (`2026-11-22`)**:
  - `apps/api/test/announcements-delivery.test.ts` (real `sihhat_test` PostgreSQL bazasida): **3/3 pass** (`CUSTOMERS`, `PARTNERS` + sanatoriya/lavozim filtri, `ALL` + `verify-delivery` tiklash + `DELETE` + hamkor izolyatsiyasi).
  - `B10: OpenAPI` (`test/domain.test.ts`) va `B8/B9: recipient boundaries` — **pass**.
  - `npm run check` (`5/5` workspace typecheck), `npm run openapi`, `npm run build:api`, `npm run build:web` (`superadmin-web` va `partner-web`), UI unit testlari (`6/6 pass`) va `npm run check:secrets` (`451` fayl, `24` maxfiy qiymat, `matches: []`) — xatosiz yakunlandi.

## 2026-11-22 Superadmin va Hamkorlar web panellari uchun «Aurora Emerald Command V3» dizayni (`UI/web_panellar` va `packages/ui`)

- **16 ta yuqori aniqlikdagi PNG dizayn maketi va interaktiv studiya ([`UI/web_panellar/`](../UI/web_panellar/README.md))**:
  - `00-umumiy-dizayn-konsepsiyasi.png` dan `15-hamkorlar-hisobchi-va-mobil-tungi.png` gacha (1600×1040, 1.5x Retina DPI) barcha ekranlar headless Chromium orqali generatsiya qilindi va `[FIT OK]` gorizontal sig‘im tekshiruvidan o‘tdi.
  - [`UI/web_panellar/index.html`](../UI/web_panellar/index.html) oflayn galereyasi (Superadmin / Hamkorlar / Tungi rejim filtrlari, qidiruv va 1:1 lightbox) hamda [`UI/web_panellar/studio.html`](../UI/web_panellar/studio.html) interaktiv ko‘rish sahifasi yaratildi.
- **Amaldagi React panellariga joriy etilgan V3 komponentlar (`packages/ui/src`)**:
  - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) va [`packages/ui/src/portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): Topbarda `Ctrl + K` **Tezkor bo‘limga o‘tish (Command Palette)** oynasi, jonli tizim salomatligi kapsulasi (`API · Tezcheck · Telegram · v0.2.8` / `Onlayn bron · Shaxmatka · E-mehmon`), foydalanuvchi blokida 6-xonali `#ID` chipi (`.id-chip`) va onlayn yashil nuqta (`.avatar-online-dot`), Split Login V3 illyustratsiya himoya kartasi (`.login-art-frame` + `.login-art-overlay`) hamda breadcrumb qatorida vaqt/komissiya ma’lumoti qo‘shildi.
  - [`packages/ui/src/governance.tsx`](../packages/ui/src/governance.tsx): Dashboarddagi 4 ta Bento KPI kartasiga SVG sparkline trend grafiklari va status chiplari (`.stat-sparkline`, `.stat-trend-pill`), «Ilova foydalanuvchilari» hamda «Jamoa va ruxsatlar» jadvallarida 6-xonali `.id-chip` nishonlari qo‘shildi.
  - [`packages/ui/src/operations.tsx`](../packages/ui/src/operations.tsx): «Bronlar va Mijozlar CRM» bo‘limida 4 kartali CRM voronkasi (`.crm-funnel-grid`), «Korxona va Kasaba uyushmalari» tabida yo‘llanma kvotasi progress-bari (`.quota-progress-track`), bron tafsiloti sahifasida esa «Bron ma’lumotlari» yonida jonli **«🖨️ MEHMONNI RO‘YXATGA OLISH ANKETASI (E-MEHMON)»** preview kartasi (`.emehmon-preview-card`) joriy qilindi.

## 2026-11-21 SNG va xalqaro sanatoriya bron & CRM tajribasi asosida yangi qulay funksiyalar (1.1–1.5, 2.1, 2.4–2.6)

Foydalanuvchi tanloviga ko‘ra (`1.6`, `2.2`, `2.3` kiritilmadi) qolgan **9 ta funksiya** B2C sayt, Mobil ilova hamda Hamkorlar / Superadmin CRM panellariga oddiy va tushunarli tilda joriy qilindi:

- **1.1. Kasallik turlari («Qaysi dardga davo?») va davolash yo‘nalishlari filtri**:
  - [`packages/ui/src/sanatorium-options.ts`](../packages/ui/src/sanatorium-options.ts), [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx) va [`apps/mobile/lib/screens/catalog.dart`](../apps/mobile/lib/screens/catalog.dart): 1 tugmada bosiladigan davolash yo‘nalishlari (`✨ Barcha yo‘nalishlar`, `🫁 Nafas yo‘llari`, `🦴 Bo‘g‘im, bel va umurtqa`, `❤️ Yurak va qon bosimi`, `🧠 Asab va uyqusizlik`, `🍎 Oshqozon, jigar va ichak`, `💧 Buyrak va urologiya`) filtri hamda har bir sanatoriya kartasida mos yo‘nalish nishonlari (`detectHealthBadges`) qo‘shildi.
- **1.2. «Butun xona» yoki «1 kishilik joy (Sherikli / Koyka-o‘rin)» bron qilish rejimi**:
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx), [`packages/ui/src/operations.tsx`](../packages/ui/src/operations.tsx) va [`apps/mobile/lib/screens/booking.dart`](../apps/mobile/lib/screens/booking.dart): mijoz yoki resepsion bron qilayotganda **Joylashish turi**ni tanlay oladi: `🏠 Butun xona (oila yoki o‘zingiz uchun)`, `👨 1 kishilik joy — Erkaklar xonasidan 1 o‘rin (sherikli)`, `👩 1 kishilik joy — Ayollar xonasidan 1 o‘rin (sherikli)`.
- **1.3. Yo‘llanma (Путёвка) narxi ichiga nimalar kirishi va dastur tanlovi**:
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx) va [`apps/mobile/lib/screens/catalog.dart`](../apps/mobile/lib/screens/catalog.dart): sanatoriya tafsilotlarida **«📋 Yo‘llanma (Путёвка) narxi ichiga nimalar kiradi?»** (`✅ Yotoqxona`, `✅ 3 mahal issiq parhez ovqatlanish`, `✅ Shifokor ko‘rigi va tashxis`, `✅ Kunlik shifobaxsh muolajalar`) hamda bron oynasida **Yo‘llanma dasturi** (`🩺 To‘liq davolanish + 3 mahal ovqat` vs `🌲 Faqat dam olish va ovqat`) tanlovi qo‘shildi.
- **1.4. Mijoz uchun «Sanatoriyadagi kunlik tartib va muolaja kundaligi»**:
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx) va [`apps/mobile/lib/screens/booking.dart`](../apps/mobile/lib/screens/booking.dart): «Bronlarim» oynasida va tasdiqlangan bron ekranida sanatoriyaning kunlik tartibi (`08:00 Nonushta`, `09:00–12:30 Ertalabki muolajalar`, `13:00 Tushlik`, `14:00–16:00 Tinch soat`, `16:00–18:00 Kechki muolajalar`, `18:30 Kechki ovqat`) hamda shifokor yozib bergan shaxsiy muolaja vaqtlarini saqlab qo‘yish kundaligi (`sihhat-personal-procedure-notes`) qo‘shildi.
- **1.5. «Bo‘sh joy chiqsa xabar berish / So‘rov qoldirish» (Kutish ro‘yxati — Лист ожидания)**:
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx) va [`apps/mobile/lib/screens/catalog.dart`](../apps/mobile/lib/screens/catalog.dart): sanatoriya oynasida mijoz ism, telefon va kerakli oyni qoldirib, bo‘sh joy chiqishi bilan xabar olish so‘rovini yuboradi (`sihhat-crm-leads`).
- **2.1. Interaktiv «Bandlik kalendari (Shaxmatka)»**:
  - [`packages/ui/src/operations.tsx`](../packages/ui/src/operations.tsx): har bir xona qatorida sig‘im (`2 joy`) ko‘rsatiladi; katakcha ustiga bosilganda yuqorida tanlangan xona, sana, holat (`Bo‘sh`, `Band`, `Ta’mirda`) va mehmon ma’lumotlari bilan birga **«Bronni ochish»**, **«Qo‘lda bron qilish»** va **«Ta’mirga yopish»** tezkor amallari chiqadi.
- **2.4. CRM: «Mijoz so‘rovlari, Kutish ro‘yxati va Qayta chaqirish (6+ oy)»**:
  - [`packages/ui/src/operations.tsx`](../packages/ui/src/operations.tsx): «Bronlar va Mijozlar CRM» bo‘limida `📞 Mijoz so‘rovlari va Kutish ro‘yxati` tabi qo‘shildi — saytdan tushgan bo‘sh joy so‘rovlari, telefon orqali yozilgan mijozlar va 6 oydan oldin dam olib ketgan doimiy mijozlarni qayta taklif qilish ro‘yxati 1 tugmada boshqariladi.
- **2.5. Korxona, Kasaba uyushmalari (Профсоюз) va Turagentlar kvotasi**:
  - [`packages/ui/src/operations.tsx`](../packages/ui/src/operations.tsx): `🏢 Korxona va Kasaba uyushmalari` tabi hamda qo‘lda bron yaratishda **Yo‘llanma turi** (`👤 Shaxsiy (o‘zi to‘laydi)`, `🏛️ Kasaba uyushmasi (Профсоюз yo‘llanmasi)`, `🏢 Korxona / Tashkilot shartnomasi`) qo‘shildi.
- **2.6. Pasport / ID-karta saqlash va 1 tugmada «🖨️ Mehmon anketasi (E-mehmon chop etish)»**:
  - [`packages/ui/src/operations.tsx`](../packages/ui/src/operations.tsx): bron kartasida **«🖨️ Mehmon anketasi (E-mehmon chop etish)»** va **«🪪 Pasport / Koyka-o‘rin kiritish»** tugmalari qo‘shildi (`printEmehmonSheet` — chop etishga tayyor rasmiy anketa oynasi).

## 2026-11-21 6 xonali tasodifiy raqamli User ID (`publicId`), Superadmin «Jamoa va ruxsatlar» xodim hisobini tahrirlash va Emailni baza bilan tekshirish tuzatishi

- **6 xonali tasodifiy unikal raqamli ID (`User.publicId`, masalan `#482915`)**:
  - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma), [`apps/api/prisma/migrations/202611210001_user_public_id/migration.sql`](../apps/api/prisma/migrations/202611210001_user_public_id/migration.sql) va [`apps/api/src/auth/public-id.util.ts`](../apps/api/src/auth/public-id.util.ts): ichki `UUID` (`User.id`) saqlangan holda `User.publicId Int? @unique` qo‘shildi; `AuthService.onModuleInit()` mavjud foydalanuvchilarga 6 xonali (`100000`–`999999`) unikal raqam biriktiradi va barcha yangi foydalanuvchilar (`verifyOtp`, `bootstrap`, `findOrCreateStaffUser`, `quickCheckout`) yaratilishida `allocateUserPublicId` ishlatiladi.
  - Veb-panellar ([`packages/ui/src/account.tsx`](../packages/ui/src/account.tsx), [`packages/ui/src/governance.tsx`](../packages/ui/src/governance.tsx)) va mobil ilova ([`apps/mobile/lib/screens/account.dart`](../apps/mobile/lib/screens/account.dart), [`apps/mobile/lib/data/api.dart`](../apps/mobile/lib/data/api.dart)): «Ilova foydalanuvchilari», «Jamoa va ruxsatlar», «Mening hisobim» va mobil «Profil» sahifalarida `ID: #482915` ko‘rsatiladi hamda ID raqami bo‘yicha qidiruv (`q`) ishlaydi.
- **Superadmin «Jamoa va ruxsatlar» (`Staff`) bo‘limida xodimlar rasmi va to‘liq tahrirlash (`StaffManageModal`)**:
  - [`apps/api/src/auth/staff.controller.ts`](../apps/api/src/auth/staff.controller.ts) va [`apps/api/src/auth/staff.service.ts`](../apps/api/src/auth/staff.service.ts): `GET /partner/staff` va `GET /superadmin/staff` endi har bir xodimning `publicId`, `avatarUrl`, `email`, `phone`, `isOnline`, `activeSessionsCount` ma’lumotlarini qaytaradi. Yangi `PATCH /superadmin/staff/:id` va `POST /superadmin/staff/:id/revoke-sessions` endpointlari orqali Superadmin xodimning profil rasmi (`<= 15 MB` yuklash yoki `remove_avatar: true`), ismi, logini, emaili, telefoni, yangi paroli (`new_password`), lavozimi (`DIRECTOR`, `RECEPTION`, `ACCOUNTANT`), holati va faol sessiyalarini boshqaradi.
  - [`packages/ui/src/governance.tsx`](../packages/ui/src/governance.tsx): «Jamoa va ruxsatlar» jadvalida xodimlarning profil surati (ustiga bosganda kattalashtirib ko‘rish oynasi bilan), onlayn yashil nuqtasi, `#ID`, `@login`, telefon va email ko‘rsatiladi; har bir qatorda Superadmin uchun **«Tahrirlash»** tugmasi va `StaffManageModal` oynasi qo‘shildi.
- **Emailni baza bilan jonli tekshirish tuzatishi**:
  - [`apps/api/src/auth/staff.service.ts`](../apps/api/src/auth/staff.service.ts) va [`packages/ui/src/login-availability.tsx`](../packages/ui/src/login-availability.tsx): `loginAvailabilityQuery` `.passthrough()` ga o‘tkazildi, `exclude_user_id` UUID tekshiruvi yumshatildi, barcha xodim rollari (`RECEPTION`, `ACCOUNTANT`, `DIRECTOR`, `SUPERADMIN`) uchun email tekshiruvi ruxsat etildi hamda `fetchEmailAvailability` eski backend tugunlariga tushganda avtomatik `?login=email` zaxira so‘roviga o‘tadigan qilindi.

## 2026-11-21 Onlayn bron tuzatishlari, Universal Android APK (`v0.2.7-b10`) va iOS (PWA) qo‘llab-quvvatlashi

- **Onlayn bron (`apps/api`, `apps/superadmin-web`, `apps/partner-web`, `packages/ui`, `apps/mobile`)**:
  - **Muammo tahlili**:
    1. Jonli katalogda (`GET /catalog/sanatoriums`) `Zomin Sanatoriyasi` (`4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3`) uchun `online_booking_available: false` qaytgan, chunki Prisma sxemasida `Sanatorium.paymentReady` standarti `false` bo‘lib, sanatoriya tasdiqlanganda `true` ga o‘tkazilmagan edi. Natijada mobil ilovada tarif tanlash tugmasi bloklangan va `POST /customer/quotes` `ONLINE_BOOKING_UNAVAILABLE` qaytargan.
    2. `TezcheckService.quickCheckout` (`POST /payments/quick-checkout`) har safar `this.db.room.findFirst({ sanatoriumId, active: true })` orqali birinchi xonani tanlab, inventar qulfini olmasdan va bo‘sh xonalarni (`availableRooms`) tekshirmasdan `RoomAllocation` yaratgan. Birinchi to‘lanmagan `PAYMENT_PENDING` brondan so‘ng aynan o‘sha sanalarga ikkinchi bron urinishi PostgreSQL `room_allocation_no_overlap` (`23P01`) chekloviga urilib, `500 INTERNAL_ERROR` («Ichki xatolik yuz berdi») bergan.
  - **Yechim**:
    - [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) va [`apps/api/src/sanatoriums/sanatorium.service.ts`](../apps/api/src/sanatoriums/sanatorium.service.ts): `Sanatorium.paymentReady` standarti `true` qilindi; `SanatoriumService.onModuleInit()` ishga tushishda barcha faol va e’lon qilingan (`status: 'ACTIVE', publicRevisionId: { not: null }`) sanatoriyalarda `paymentReady: true` bo‘lishini ta’minlaydi, `moderate()` esa tasdiqlashda `paymentReady: true` o‘rnatadi.
    - [`apps/api/src/payments/tezcheck.service.ts`](../apps/api/src/payments/tezcheck.service.ts) va [`apps/api/src/payments/payment.controller.ts`](../apps/api/src/payments/payment.controller.ts): `quickCheckout` ixtiyoriy `Bearer` token orqali mobil foydalanuvchini bog‘laydi, telefon raqamini `+998XXXXXXXXX` formatiga normalizatsiya qiladi, `inventory:<sanatoriumId>` qulfi ostida muddati o‘tgan `HOLD` va `PAYMENT_PENDING` bandliklarni tozalaydi, shu mijozning avvalgi to‘lanmagan bronini bekor qiladi, `availableRooms()` orqali bo‘sh xona tanlaydi (yoki barcha xonalar band bo‘lsa yangi xona birligini avto-yaratadi) hamda `reference` (`SH-...`) qaytaradi; [`apps/api/src/main.ts`](../apps/api/src/main.ts) fon sikliga `tez.tick()`, `expireInitialHolds()`, `payments.expireProvider()` va `billing.tick()` qo‘shildi.
    - [`apps/superadmin-web/app/api/payments/quick-checkout/route.ts`](../apps/superadmin-web/app/api/payments/quick-checkout/route.ts), [`apps/partner-web/app/api/payments/quick-checkout/route.ts`](../apps/partner-web/app/api/payments/quick-checkout/route.ts) va [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx): telefon raqamini normalizatsiya qilish, `Authorization` sarlavhasini uzatish va veb bronlarni `localStorage` (`sihhat-web-bookings`) orqali «Bronlarim» qidiruvida ham ko‘rsatish qo‘shildi.
    - [`apps/mobile/lib/screens/catalog.dart`](../apps/mobile/lib/screens/catalog.dart) va [`apps/mobile/lib/screens/booking.dart`](../apps/mobile/lib/screens/booking.dart): faol sanatoriyalarda tarif tanlash ochildi, telefon normalizatsiyasi hamda `/customer/quotes` yoki `/customer/bookings/hold` `ONLINE_BOOKING_UNAVAILABLE` / `MERCHANT_NOT_READY` qaytarganda `/payments/quick-checkout` zaxira oqimiga avtomatik o‘tish qo‘shildi.
- **Barcha Android telefonlarga birdek o‘rnatiladigan Universal APK (`v0.2.7-b10`)**:
  - **Muammo tahlili**: Foydalanuvchining USB orqali ulangan Samsung `SM_A165F` (`RF8Y1091K8D`, Android 17 / SDK 37) telefonidagi `/sdcard/Download/sihhat-uz (3).apk` (`64,210,119` bayt) tekshirilganda siqilmagan `lib/armeabi-v7a/libapp.so` va `lib/x86_64/libapp.so` qismlarida CRC-32 / SHA-256 buzilishi (`INSTALL_PARSE_FAILED_NO_CERTIFICATES: SHA-256 digest of contents did not verify`), shuningdek `v1` imzosi yo‘qligi va `android:extractNativeLibs="false"` sababli 64.2 MB hajm hamda Android 15/16/17 16 KB page-alignment xavfi aniqlandi.
  - **Yechim**:
    - [`apps/mobile/android/app/build.gradle.kts`](../apps/mobile/android/app/build.gradle.kts), [`apps/mobile/android/app/src/main/AndroidManifest.xml`](../apps/mobile/android/app/src/main/AndroidManifest.xml), [`apps/mobile/pubspec.yaml`](../apps/mobile/pubspec.yaml) (`0.2.7+10`) va [`scripts/build-mobile-release.mjs`](../scripts/build-mobile-release.mjs): `abiFilters` (`armeabi-v7a`, `arm64-v8a`, `x86_64`), `useLegacyPackaging = true`, `android:extractNativeLibs="true"` hamda `apksigner sign --min-sdk-version 21 --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true` joriy qilindi.
    - Natijada imzolangan universal APK hajmi `64.2 MB` dan **`30.9 MB` (`32,390,782` bayt)** ga tushdi, `v1 + v2 + v3` imzolari va 95 ta ZIP yozuvining CRC-32 butunligi 100% tasdiqlandi (`SHA-256: 1fdda14ca8e16e1838da0c981ecbad352c167d6b9fb1efb74985a558326aa005`), va ulangan `SM_A165F` (`RF8Y1091K8D`) telefoniga `adb install -r` orqali muvaffaqiyatli o‘rnatildi (`Success`, `versionName=0.2.7`, `versionCode=10`).
- **iOS (iPhone) uchun App Store’siz o‘rnatish (PWA)**:
  - [`apps/superadmin-web/public/manifest.json`](../apps/superadmin-web/public/manifest.json), [`apps/partner-web/public/manifest.json`](../apps/partner-web/public/manifest.json), [`apps/superadmin-web/app/layout.tsx`](../apps/superadmin-web/app/layout.tsx), [`apps/partner-web/app/layout.tsx`](../apps/partner-web/app/layout.tsx) va [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx): Web App Manifest, `appleWebApp` (`capable: true`, `title: "Sihhat.uz"`) va bosh sahifada iPhone (Safari «Ulashish -> Asosiy ekranga qo‘shish») yo‘riqnomasi modali qo‘shildi.

## 2026-11-15 Ilova yangilanganda eski versiyalarga avtomatik «Eng so‘nggi versiyani yuklab oling» xabarnomasi

- **Backend versiya nazorati va avtomatik reliz xabarnomasi (`apps/api`)**:
  - [`apps/api/src/catalog/app-version.ts`](../apps/api/src/catalog/app-version.ts) (`AppVersionService`, `AppVersionController`) hamda [`apps/api/src/app.ts`](../apps/api/src/app.ts), [`apps/api/src/common/openapi.ts`](../apps/api/src/common/openapi.ts) va [`docs/openapi.json`](openapi.json): ommaviy `GET /mobile/app-version` va `GET /catalog/app-version` endpointlari (`?build=` yoki `X-App-Build` sarlavhasi bilan) GitHub Releases (`MirsaidIbrohimov/Sihhat-uz1.1/releases/latest`) teglarini (`v<semver>-b<build>`) 5 daqiqalik kesh va `ETag` (`If-None-Match`) bilan o‘qib, yangiroq `.apk` relizi mavjud bo‘lsa `"Eng so‘nggi versiyani yuklab oling"` xabari va HTTPS yuklab olish havolasini (`download_url`, `web_download_url`) qaytaradi (`MOBILE_LATEST_VERSION` / `MOBILE_LATEST_BUILD` env zaxirasi bilan).
  - `checkAndAnnounceNewRelease()` ([`apps/api/src/main.ts`](../apps/api/src/main.ts) va [`apps/api/src/worker.ts`](../apps/api/src/worker.ts) texnik xizmat siklida hamda `POST /superadmin/app-version/announce`): PostgreSQL advisory lock va `AuditLog` (`mobile.release.announced`) orqali ilk `v0.2.5-b8` bazaviy holatidan keyingi har bir yangi reliz uchun faol mijozlar hamda `MOBILE` sessiya egalariga bir martalik `app.update` bildirishnomasini `OutboxService` orqali yuboradi (shu jumladan allaqachon chiqarilgan `0.2.5+8` ilovalardagi `/notifications` oqimi uchun ham ishlaydi).
  - [`apps/api/src/engagement/engagement.controller.ts`](../apps/api/src/engagement/engagement.controller.ts) va [`apps/api/src/engagement/engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts): `X-App-Build` sarlavhasi yuborilgan yangilangan mijozlarda o‘ziga teng yoki eski `app.update` bildirishnomalarini filtrlaydi va tafsilotlar qatoriga yangi versiya/build raqamini qo‘shadi.
- **Android fon servisi va Flutter UI (`apps/mobile`)**:
  - [`apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/MainActivity.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/MainActivity.kt) va [`NotificationSyncJobService.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/NotificationSyncJobService.kt): `getAppVersion` va `syncConfig` method-channel amallari qo‘shildi; `JobScheduler` fonda (tizimga kirmagan holatda ham `KEY_BASE_URL` saqlanib) `/mobile/app-version` ni tekshiradi, har bir yangi `build_number` uchun bir marta yuqori ustuvorlikdagi Android tizim bildirishnomasini («Eng so‘nggi versiyani yuklab oling») ko‘rsatadi va bildirishnoma bosilganda tasdiqlangan HTTPS APK havolasini ochadi.
  - [`apps/mobile/lib/data/app_update.dart`](../apps/mobile/lib/data/app_update.dart), [`apps/mobile/lib/data/api.dart`](../apps/mobile/lib/data/api.dart), [`apps/mobile/lib/app.dart`](../apps/mobile/lib/app.dart), [`apps/mobile/lib/screens/account.dart`](../apps/mobile/lib/screens/account.dart) va [`apps/mobile/pubspec.yaml`](../apps/mobile/pubspec.yaml) (`0.2.6+9` lokalda tayyor): barcha API so‘rovlariga `X-App-Build`/`X-App-Version` sarlavhalari qo‘shildi; bosh ekranda kirish reklamasidan so‘ng yangi versiya dialogi (24 soatlik «Keyinroq» eslab qolish bilan) + doimiy ixcham `AppUpdateBanner`, **Profil → Ilova versiyasi** tekshiruvi va **Bildirishnomalar** sahifasida bevosita **«Eng so‘nggi versiyani yuklab olish»** tugmasi joriy etildi.
- **Tekshirilgan natijalar (`2026-11-15`)**:
  - `npx tsx --test test/app-version.test.ts` (`apps/api`): **6/6 pass** (`parseReleaseTag`, `pickApkAsset`, ETag/cache, bazaviy `b8` → `b9` bir martalik xabar va `X-App-Build` filtrlash).
  - `npm run check` (`5/5` workspace typecheck), `npm run openapi`, `npm run build:api`, `npm run build:web` (`superadmin-web` va `partner-web`), `npm run check:secrets` (`423` fayl, `24` maxfiy qiymat, `matches: []`) — xatosiz yakunlandi.
  - `apps/mobile/android/gradlew.bat :app:compileDebugKotlin --no-daemon`: `BUILD SUCCESSFUL`.
  - `apps/mobile`: `dart format --output=none --set-exit-if-changed lib test integration_test` (`49` fayl, `0` o‘zgarish), `flutter analyze --no-pub` (`No issues found!`), va `14` ta mobil test faylida (`test/app_update_test.dart`, `support_test.dart`, `home_test.dart`, `advertisements_test.dart`, `legal_test.dart`, `api_test.dart`, `booking_test.dart`, `design_test.dart`, `gallery_test.dart`, `offline_bookings_test.dart`, `offline_catalog_test.dart`, `recovery_test.dart`, `states_test.dart`, `ai_test.dart`) **63/63 pass** (`0` fail).
  - Eslatma: O‘zgarishlar lokalda saqlangan (`AGENTS.md` ko‘rsatmasiga binoan foydalanuvchi aniq so‘ramaguncha GitHubga push qilinmadi).

## 2026-11-15 Portallar, Bildirishnomalar, Jonli chat va Xavfsizlik yangilanishi

- **Hamkorlar va Superadmin veb-panellari (`packages/ui`)**:
  - Hamkorlar portalida (`!admin`) yuqoridagi sanatoriyalar filtri olib tashlandi, har bir hamkor faqat o‘z sanatoriyasi kontekstida ishlaydi.
  - Superadmin panelida «To‘lovlar» (`payments`) bo‘limiga yuqoridagi sanatoriyalar filtri qo‘shildi, «Sanatoriya» ustuni ulandi. Filtrda «Barchasi» (`""`) tanlanganda bo‘limlar aro o‘tishda tanlov saqlanib qolishi (`tenantInitRef`) ta’minlandi; sanatoriya tanlanmaganda ma’lumotlar barcha sanatoriyalar bo‘yicha ko‘rsatiladi.
  - Superadmin sahifasidagi «Yangiliklar va tavsiyalar» (`articles`) bo‘limi to‘liq olib tashlandi (navigatsiya, marshrutlar va qo‘llanmadan).
  - «E’lon va xabarlar» (`announcements`) 2 bosqichli yangi oqim asosida qayta qurildi:
    1-bosqich: Auditoriya tanlash — «Butun tizimga» (`ALL`), «Foydalanuvchilarga» (`CUSTOMERS`), «Hamkorlarga» (`PARTNERS` + ixtiyoriy sanatoriyalar tanlovi).
    2-bosqich: E’lon ma’lumotlari (sarlavha, matn, xabar yoki ogohlantirish turi).
- **Email unikal tekshiruvi (Superadmin va Hamkorlar)**:
  - Superadmin va hamkorlar profilida email kiritish/tahrirlashda hamda xodim qo‘shishda (`EmailAvailabilityInput` va backend `AuthService.profile`, `StaffService.checkLoginAvailability`) email boshqa hisobga ulanmaganligi tekshiriladi; agar mavjud bo‘lsa `EMAIL_IN_USE` (409) xatosi qaytariladi va kiritish bloklanadi.
- **Amallar tarixi (`AuditLog`)**:
  - Foydalanuvchilar o‘chirilishi (`customer.deleted`) va barcha hisoblar tozalanishi (`superadmin.all_accounts_cleared`) auditi to‘liq qayd etiladi va «Amallar tarixi» sahifasida o‘chirilgan foydalanuvchi ma’lumotlari (ism, telefon, login, email) tafsilot ustunida aks ettiriladi.
- **Bildirishnomalar tizimi (Web, Mobile va To‘lov triggeri)**:
  - Web va Mobile bildirishnomalar lentasida har bir xabar boyitilgan ma’lumotlar (`title`, `summary`, `body`, `details` jadvali — sanatoriya, bron raqami, mehmon, muddat, summa, holat) bilan ta’minlandi. Ustiga bosilganda batafsil modal (veb) yoki pastdan ochiluvchi varaq (mobile bottom sheet) orqali to‘liq ko‘rsatiladi va o‘qilgan deb belgilanadi.
  - Bron bildirishnomalari faqat to‘lov muvaffaqiyatli amalga oshirilganda (`payment.succeeded`) yoki qo‘lda tasdiqlangan bronlarda yuboriladi; to‘lanmagan `HOLD` yaratilganda foydalanuvchini chalg‘ituvchi bildirishnoma chiqarilmaydi.
  - Mobil ilovada Android tizim darajasidagi bildirishnomalar (`NotificationChannel`, `JobScheduler`, `MethodChannel("uz.sihhat/notifications")`) joriy qilindi; ilova yopiq bo‘lganda ham fonda tizim bildirishnomasi keladi.
- **Live chat (Yordam / Support)**:
  - Mobil ilovada va veb panellarda yangi murojaat ochishda qabul qiluvchini tanlash imkoniyati yaratildi: Admin / Platforma bilan birga bevosita Sanatoriya xodimiga (masalan, Resepshn, Direktor) murojaat yuborish qo‘shildi.
- **Tekshirilgan natijalar**:
  - `npm run check` (`5/5` workspace: `@sihhat/api`, `@sihhat/partner-web`, `@sihhat/superadmin-web`, `@sihhat/api-client`, `@sihhat/ui` TypeScript tekshiruvi) — **0 xato**.
  - `npm run openapi` (`docs/openapi.json`) — muvaffaqiyatli yangilandi.
  - `npm run build:api` va `npm run build:web` — muvaffaqiyatli yig‘ildi.
  - `npm run check:secrets` — `419` fayl, `24` maxfiy qiymat tekshirildi, `0` moslik (`matches: []`).
  - Mobil va CI (`apps/mobile`, `.github/workflows/android-release.yml`, `scripts/mobile-tools.mjs`): `flutter analyze --no-pub` (`No issues found`), `test/support_test.dart` (`6/6`), `gradlew.bat :app:compileDebugKotlin` (`BUILD SUCCESSFUL`), lokal `app-release.apk` (61.1 MB) imzo (`apksigner verify`) hamda `check-apk-secrets.py` (`66` pattern, `0` moslik) muvaffaqiyatli o‘tdi; GitHub Actions’da `ANDROID_HOME: ${{ env.ANDROID_SDK_ROOT }}` bo‘sh qoldiruvchi xatolik tuzatildi.

- **Yangi to‘liq normativ hujjatlar (`docs/`)**:
  - [`docs/FOYDALANUVCHI_SHARTLARI_VA_NIZOMLAR.md`](./FOYDALANUVCHI_SHARTLARI_VA_NIZOMLAR.md) (`2026-11-15`): 12 bobdan iborat mijozlar uchun yagona hujjat — Ommaviy oferta, Email OTP kirish va qo‘sh-OTP telefon almashtirish, 15 MB avatar, offline kesh vs jonli `pricingVersion`/`availableRooms`, 5 daqiqalik `HOLD` (avto-bekor va muddati o‘tgan to‘lanmagan holdlarni ro‘yxatdan yashirish), TezCheck / direct merchant (`MERCHANT_NOT_READY`, `PAYMENT_EXCEPTION`), QR-vaucher, `CHECKED_IN`/`CHECKED_OUT`/`NO_SHOW`, `FULL_BEFORE_CUTOFF` vs `NON_REFUNDABLE` / `PAYOUT_RESERVED` / 1–5 ish kunlik qaytarish, Maxfiylik siyosati, AI yordamchi nizomi (`30 so‘rov/soat` + kunlik provayder kvotasi, 12 xabar konteksti, `redactMessage`, tibbiy/moliyaviy cheklovlar), Tekshirilgan sharhlar (`CHECKED_OUT`, 1–5★, 3–3000 belgi), Support chat (`deletedForUser` Superadmin auditi), fors-major va nizolar tartibi.
  - [`docs/HAMKORLIK_NIZOMI_VA_SHARTLARI.md`](./HAMKORLIK_NIZOMI_VA_SHARTLARI.md) (`2026-11-15`): 12 bobdan iborat sanatoriyalar (Direktor, Resepsion, Hisobchi) uchun to‘liq nizom — 0% bron komissiyasi va abonent to‘lovi (`SubscriptionPlan`), bepul `HOME`/`POPUP` reklama moderatsiyasi, STIR/litsenziya/`PRIVATE` hujjatlar/4–30 surat (max 8 MB) va moderatsiya bosqichlari, `RatePlan`/narx pariteti/`pricingVersion`, overbooking taqiqi, `PHONE`/`WALK_IN`/`PARTNER_MANUAL` (`guaranteed: true`), xona ko‘chirish (`move`) va `NO_SHOW`, 20 xonali bank rekviziti/`bankRequest`/`MerchantSetup`/direct mode, `CASH`/`TERMINAL` to‘lovlarda ikki kishilik tasdiqlash (`SECOND_REVIEW_REQUIRED`, `CORRECTED`), payout shartlari (`CHECKED_OUT` + `SUCCEEDED` + TezCheck `REVIEW` yo‘qligi + `PRIVATE` bank dalili), `TRIAL`/`ACTIVE`/`PAST_DUE`/`SUSPENDED`, RBAC izolyatsiyasi (jumladan Hisobchi roli), `Asia/Tashkent (UTC+5)` va CSV himoyasi, parol/idle timeout (4 soat xodim, 2 soat superadmin)/5+ xato parol ogohlantirishi, `@sihhat_admins_bot`, `AuditLog` va `PAUSED`/`SUSPENDED`/`ARCHIVED` sanksiyalari.
  - [`README.md`](../README.md): «Joriy holat» jadvali hamda «Talablar va qarorlar» ro‘yxati yangilandi va ikkala nizom hujjatiga havola qo‘shildi.
- **Veb va Hamkorlar portali (`packages/ui`)**:
  - [`packages/ui/src/partner-terms.tsx`](../packages/ui/src/partner-terms.tsx): `PARTNER_TERMS_VERSION = "2026-11-15"` ga yangilandi, `PARTNER_TERMS_SECTIONS` **9 ta** bo‘limga kengaytirildi (`general`, `profile-accuracy`, `inventory-bookings`, `payments-merchants`, `refunds-disputes`, `billing-ads`, `staff-security`, `privacy-reviews-chat`, `telegram-sanctions-law`), tegishli `section`/`permission` yo‘llari bog‘landi hamda rolga ko‘ra o‘tish tugmalarini boshqaruvchi `canAccessSection` himoyasi qo‘shildi; [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) orqali barcha hamkor rollari (`menuLinks`, `allowed`) uchun bog‘landi.
  - [`packages/ui/src/user-terms.tsx`](../packages/ui/src/user-terms.tsx) (`USER_TERMS_VERSION = "2026-11-15"`): 4 ta tuzilgan mijoz hujjati (`oferta` — 8 bo‘lim, `maxfiylik` — 6 bo‘lim, `qaytarish` — 6 bo‘lim, `ai-qoidalar` — 5 bo‘lim), `USER_TERMS_DOCS` va `getUserPolicyDoc` yaratildi.
  - [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx): footer va bron formasida huquqiy rozilik havolalari (`Ommaviy oferta`, `Qaytarish shartlari`, `Maxfiylik siyosati`, `AI va Chat qoidalari`) hamda 4 tabli yagona «Foydalanuvchi shartlari va nizomlari» modali va kengaytirilgan «Hamkor shartlari» modali ulandi.
  - [`packages/ui/test/partner-terms.test.ts`](../packages/ui/test/partner-terms.test.ts) va [`packages/ui/test/user-terms.test.ts`](../packages/ui/test/user-terms.test.ts): tuzilgan bo‘limlar, majburiy bandlar soni hamda UI matnlarida literal backtick (`` ` ``) yo‘qligini tekshiruvchi unit testlar qo‘shildi.
- **Android mobil ilova (`apps/mobile`)**:
  - [`apps/mobile/lib/screens/legal.dart`](../apps/mobile/lib/screens/legal.dart): `LegalTermsScreen` (`4` ta `ChoiceChip` tab: `Ommaviy oferta`, `Maxfiylik siyosati`, `Qaytarish shartlari`, `AI va Chat`; tab almashganda `ValueKey(activeTab)` orqali yuqoriga tiklanuvchi ro‘yxat va aloqa rekvizitlari) hamda `legalPolicyDocs` yaratildi.
  - [`apps/mobile/lib/screens/account.dart`](../apps/mobile/lib/screens/account.dart), [`apps/mobile/lib/screens/login.dart`](../apps/mobile/lib/screens/login.dart), [`apps/mobile/lib/screens/booking.dart`](../apps/mobile/lib/screens/booking.dart): Profil (tizimga kirgan va kirmagan holatlar uchun, `ConceptAppearanceSettings` ostida joylashtirilgan), Kirish (`LoginScreen`) va Bron tasdiqlash (`BookingComposer`) ekranlaridan bevosita tegishli tabga ochiladigan «Shartlar va nizomlar» havolalari ulandi.
  - [`apps/mobile/test/legal_test.dart`](../apps/mobile/test/legal_test.dart): `3/3` widget va strukturaviy test qo‘shildi (`legalPolicyDocs`, 4 tab almashtirish, `ProfileScreen` va `LoginScreen` navigatsiyasi).
- **Tekshirilgan natijalar (`2026-11-15`)**:
  - `npm run check` (`5/5` workspace: `@sihhat/api`, `@sihhat/partner-web`, `@sihhat/superadmin-web`, `@sihhat/api-client`, `@sihhat/ui` TypeScript tekshiruvi) — **0 xato**.
  - `npx tsx --test packages/ui/test/avatar.test.ts packages/ui/test/partner-terms.test.ts packages/ui/test/user-terms.test.ts packages/ui/test/login-availability.test.ts test/portal-routes.test.ts` — **6/6 pass** (`0` fail).
  - `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`, `next build --webpack`) — muvaffaqiyatli yig‘ildi.
  - Android tekshiruvi (`apps/mobile`): `dart format --output=none --set-exit-if-changed lib test integration_test` (`47` fayl, `0` o‘zgarish) va `flutter analyze --no-pub` (`No issues found!`) muvaffaqiyatli; to‘liq `flutter test --no-pub --reporter expanded` da **70 pass, 4 fail** (qo‘shilgan `test/legal_test.dart` **3/3 pass**; qolgan 4 ta muvaffaqiyatsizlik ushbu o‘zgarishlarga bog‘liq bo‘lmagan avvaldan mavjud holatlar: `test/demo_otp_test.dart:20`, `test/login_gate_test.dart:88, 146` eski SMS/kod matni va `test/appearance_test.dart` kirgan profil sahifasida `Switch` ustida suzuvchi navigatsiya paneli).
  - `npm run check:secrets` — `418` fayl, `24` maxfiy qiymat tekshirildi, `0` moslik (`matches: []`).

## 2026-11-14 Superadmin va Hamkorlar panellari uchun `sihhat.uz` uslubidagi Neon Emerald Glass dizayn tizimi

- **Yagona veb-panel dizayn tizimi (`packages/ui`)**:
  - [`packages/ui/src/styles.css`](../packages/ui/src/styles.css): `:root` (kunduzgi `#f6faf9`–`#ebf6f2` / `#00866c` / `#083f38`) va `:root[data-theme="dark"]` (tungi `#03201c`–`#021613` / `#3ee6bf` / `#8ff5dc`) tokenlari `sihhat.uz` (`landing.css`) bilan uyg‘unlashtirildi; shisha (`glass`) qatlamlar (`backdrop-filter: blur`), yumshoq kontur va zumrad shu’la (`--glow-sm`/`md`/`lg`), table & bar-chart gradientlari, 9999px pill tugmalar/tablar/badge’lar, yon menyuning neon-gradient faol tugmalari, sticky topbar va diagonal yorug‘lik nurli split kirish (`login-art` + shisha `login-form`) bezagi qo‘shildi (`@media print` va `prefers-reduced-motion` saqlandi).
  - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx): `Login` sahifasiga `sihhat.uz` puls nuqtali portal belgisi (`login-status-pill`), `.brand-logo-tile` neon halqasi, `.brand-uz` urg‘usi hamda portalga mos 3 ta qisqa afzallik chipi (`login-highlights`) qo‘shildi; `Portal` yon menyusida `.brand-logo-tile` va `.brand-sub` jonli holat nuqtasi joriy etildi.
  - [`packages/ui/src/portal-enhancements.css`](../packages/ui/src/portal-enhancements.css): «Mening hisobim» (`.profile-hero`, `.profile-stat-card`), «Foydalanish yo‘riqnomasi» (`.guide-controls`, `.guide-card`, `.guide-chip`), to‘lov shlyuzi holati (`.gateway-status-card`, `.method-tag`) hamda zamonaviy sana filtrlari (`.modern-date-input`, `.chip-btn`) ichidagi qotirilgan to‘q ranglar CSS mavzu o‘zgaruvchilariga (`--glass`, `--surface`, `--soft`, `--ink`, `--muted`, `--green`) ko‘chirilib, kunduzgi va tungi rejimlarga to‘liq moslashtirildi.
  - [`apps/superadmin-web/next.config.ts`](../apps/superadmin-web/next.config.ts), [`apps/partner-web/next.config.ts`](../apps/partner-web/next.config.ts) va [`apps/superadmin-web/app/api/payments/quick-checkout/route.ts`](../apps/superadmin-web/app/api/payments/quick-checkout/route.ts): bulutli muhitda (`VERCEL` yoki `RENDER`) `SIHHAT_API_URL` berilmagan holatda ham asosiy backend server (`https://sihhat-api.onrender.com`) ga avtomatik ulanish zaxirasi qo‘shildi (`127.0.0.1:4000` lokal rejim uchun saqlangan).
- **Tekshirilgan natijalar (`2026-11-14`)**:
  - `npm run check` (`5/5` workspace TypeScript tekshiruvi) — 0 xato.
  - `npx tsx --test packages/ui/test/avatar.test.ts packages/ui/test/partner-terms.test.ts packages/ui/test/login-availability.test.ts test/portal-routes.test.ts` — **5/5 pass**.
  - `npm run build:web` (`@sihhat/superadmin-web` va `@sihhat/partner-web`) — muvaffaqiyatli yig‘ildi.
  - `npm run check:secrets` — `412` fayl, `24` maxfiy qiymat tekshirildi, `0` moslik (`matches: []`).
  - Playwright `test/web/panel-paths.spec.ts` (`superadmin-web` :3000 va `partner-web` :3001): **6/8 pass** (rol va panel ajratish hamda navigatsiya/reload testlari o‘tdi; eski MFA TOTP kodi bilan bog‘liq avvaldan mavjud 2 ta test muvaffaqiyatsiz).
  - Headless Chromium (`1440x900` hamda `390x844` mobil) orqali lokal `superadmin-web` va `partner-web` ning kirish, boshqaruv (`Dashboard` mock hisobot ma’lumotlari bilan), «Bronlar», «Mening hisobim» va «Foydalanish yo‘riqnomasi» sahifalari kunduzgi/tungi rejimlarda tekshirildi: barcha skrinshotlarda `scrollWidth <= innerWidth` (`overflow: false`) va JavaScript xatolar (`errors: []`) aniqlanmadi.

## 2026-11-14 Ilova foydalanuvchilari boshqaruvi, Hamkor «Parolni unutdingizmi?», Superadmin email/xavfsizlik xabarlari va Render Telegram avtomatik sozlamasi

- **Render + faol baza mosligi va fon outbox nasosi**:
  - `apps/api/prisma/schema.prisma` va `apps/api/prisma/migrations/202611140001_user_email/migration.sql` orqali `User.email` maydoni qo‘shildi; `AuthService.onModuleInit()` startup vaqtida `avatarUrl` va `email` ustunlarini idempotent tarzda tekshiradi/qo‘shadi.
  - `TelegramService.startupSync()` (`apps/api/src/telegram/telegram.service.ts`) `TELEGRAM_MODE=webhook` va `RENDER_EXTERNAL_URL` (yoki tashqi HTTPS URL) mavjud bo‘lganda `/telegram/webhook` ni avtomatik ro‘yxatdan o‘tkazadi hamda `TelegramBotState` ni yangilaydi.
  - `apps/api/src/main.ts` va `apps/api/src/common/db.ts` (`registerAfterEmitCommit`) yagona API servis rejimida (`Render` Web Service) `OutboxService.tick()` (`IN_APP`, `TELEGRAM`, `EMAIL`) va `TelegramService.flushNotifications()` ni avtomatik yurgizadi. Render Dashboard muhit o‘zgaruvchilari (`TELEGRAM_MODE=webhook`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `RESEND_API_KEY` yoki `SMTP_*`) foydalanuvchi tomonidan kiritilib qayta deploy qilinishi kerak (lokalda Render boshqaruv tokeni mavjud emas).
- **«Ilova foydalanuvchilari» (`/superadmin/customers`)**:
  - Jadvalda foydalanuvchilarning profil suratlari (`avatarUrl`) va kattalashtirib ko‘rish (lightbox) qo‘shildi.
  - «Tahrirlash» modalida (`CustomerManageModal`) rasmni ko‘rish/almashtirish, **«Rasmni o‘chirish»** (`remove_avatar: true`), `name`/`phone`/`login`/`email` tahrirlash, faol sessiyalarni tugatish (`POST /superadmin/customers/:id/revoke-sessions`), bloklash/faollashtirish va hisobni o‘chirish funksiyalari qo‘shildi.
- **Hamkorlar loginida «Parolni unutdingizmi?» va Superadmin email + Telegram ogohlantirishlari**:
  - `Login` sahifasiga (`mode === 'partner'`) «Parolni unutdingizmi?» oynasi va rate-limit bilan himoyalangan `POST /auth/partner-forgot-password` endpointi qo‘shildi (login mavjudligini oshkor qilmasdan `partner.password_reset_requested` yuboradi).
  - Superadmin **«Mening hisobim»** (`PATCH /auth/profile`) orqali shaxsiy `email` kiritishi/tahrirlashi mumkin.
  - 1 soatda 5 marta xato parol bilan kirish urinishlari (`recordFailedLoginAttempt`, `401 LOGIN_FAILED` javobini berkitmasdan) `auth.bruteforce_alert` hodisasini yaratadi; shuningdek `bank.change_requested`, `payment.exception`, `refund.requested`, `provider.sms.failed`, `system.health.issue`, `sanatorium.submitted`, `staff.invited`, `ad.requested`, `support.opened` muhim hodisalari `OutboxService` (`IN_APP`, `EMAIL` -> `EmailService.sendAdminAlert`, `TELEGRAM` -> `TelegramService`) orqali faol superadminlarga yuboriladi.
- **Tekshirilgan natijalar (`2026-11-14`)**:
  - `npm run db:migrate -w @sihhat/api` va `npm --workspace @sihhat/api exec -- tsx scripts/test-db.ts` (`sihhat` va `sihhat_test` bazalarida `202611140001_user_email` qo‘llandi) — muvaffaqiyatli.
  - `npm run check` (`5` workspace typecheck), `npm run build:api`, `npm run build:web`, `npm run check:secrets` (`412` fayl, `24` maxfiy qiymat, `matches: []`) — muvaffaqiyatli.
  - `npm run test:contract -w @sihhat/api` (`1/1` passed), UI/portal route testlari (`5/5` passed), va 7 ta tegishli API test fayli (`test/security-alerts-customers.test.ts`, `test/telegram.test.ts`, `test/telegram-availability.test.ts`, `test/staff-login-availability.test.ts`, `test/avatar-presence.test.ts`, `test/profile-media-upload.test.ts`, `test/support-email.test.ts`: `33/33` passed, `0` failed). (Eslatma: avvalgi `ec16b3e` commitida Superadmin MFA olib tashlangani sababli eski `test/auth.test.ts:18` `MFA_REQUIRED` asserti avvaldan muvaffaqiyatsiz.)

## 2026-11-14 Veb-panellarda Telegram bot holati tuzatilishi va «Hamkor shartlari»

- **Telegram bot holati (`apps/api` va `packages/ui`)**:
  - Mahalliy `.local/secrets/providers.env` dagi `TELEGRAM_MODE=disabled` qiymati `TELEGRAM_MODE=polling` va `TELEGRAM_BOT_USERNAME=sihhat_admins_bot` ga yangilandi, shu sababli `start:api` / `dev:api` oddiy ishga tushirilganda ham bot yoqilgan holatda ochiladi.
  - `apps/api/src/telegram/telegram.service.ts` (`identity()`, `heartbeat()`) va `apps/api/src/telegram-worker.ts` ishga tushishda hamda har 60 soniyali davrda `TelegramBotState.lastPollAt` ni yangilab boradi (polling hamda webhook rejimlari uchun).
  - `apps/api/src/telegram/link.service.ts` (`availability()`): `PUBLIC_DEMO_ENABLED=true` holatida demo cheklovi saqlangan holda, API jarayonida `TELEGRAM_MODE=disabled` bo‘lgan alohida API + worker muhitlarida ham oxirgi 5 daqiqa ichida faol `TelegramBotState` (`lastPollAt` / `workerHeartbeatAt` va `username`) mavjud bo‘lsa `/telegram/account` hamda `/telegram/link` ishlashi ta’minlandi (`client.enabled` holatida esa zarurat bo‘lsa `getMe` zaxira aniqlash qo‘shildi).
  - `packages/ui/src/telegram.tsx` (`TelegramSettings`): bot o‘chiq bo‘lgan muhitda (`!data.enabled`, masalan, env kiritilmagan bulutli serverda) tushunarli yo‘riqnoma va «Holatni qayta tekshirish» tugmasi qo‘shildi.
- **«Hamkor shartlari» va hamkor panellariga bog‘lash (`packages/ui`)**:
  - `packages/ui/src/partner-terms.tsx` (`PARTNER_TERMS_VERSION = "2026-11-14"`, `PARTNER_TERMS_SECTIONS`, `<PartnerTerms />`, `<PartnerTermsDialog />`) yaratildi: 6 bo‘limli qoidalar (umumiy maqom va 0% komissiya, hujjatlar/litsenziya haqqoniyligi, xonalar kvotasi va overbookingni oldini olish, to‘lov/refund/abonent intizomi, xodimlar/xavfsizlik/maxfiylik, aloqa/`@sihhat_admins_bot` va qoidabuzarlik oqibatlari), bo‘limlarga tezkor o‘tish va chop etish imkoniyati bilan.
  - Barcha hamkor rollari (**Direktor**, **Resepsion**, **Hisobchi**) uchun `packages/ui/src/portal.tsx` yon menyusida (`Sozlamalar -> Hamkor shartlari`, `.sidebar-foot` tezkor havolasi hamda partner kirish oynasi), `packages/ui/src/account.tsx` (`RoleGuide`), `packages/ui/src/governance.tsx` (`Sanatoriya profili` va `terms_accepted`), `packages/ui/src/components.tsx` (`FormDialog`), `packages/ui/src/wizard.tsx` (`Sanatoriya anketasi` `terms_accepted` bandi) hamda `packages/ui/src/landing.tsx` (footer va Hamkor modalida) «Hamkor shartlari»ga bog‘landi; kunduzgi/tungi tema stillari `packages/ui/src/styles.css` ga qo‘shildi.
- **Tekshiruvlar (`2026-11-14`)**:
  - `npm run check` (5 ta workspace): **0 ta xato**.
  - `npx --workspace @sihhat/api tsx --test test/telegram-availability.test.ts test/staff-login-availability.test.ts test/avatar-presence.test.ts test/profile-media-upload.test.ts`: **13/13 pass** (0 fail, 0 skip).
  - `npx tsx --test packages/ui/test/partner-terms.test.ts packages/ui/test/login-availability.test.ts test/portal-routes.test.ts`: **4/4 pass**.
  - Real `sihhat_test` bazasida `npx --workspace @sihhat/api tsx --test test/telegram.test.ts test/telegram-availability.test.ts` (**17/17 pass**) va `npm run test:contract -w @sihhat/api` (`B10: OpenAPI`, **1/1 pass**).
  - `npm run build:api` hamda `npm run build:web` (`@sihhat/superadmin-web`, `@sihhat/partner-web`) muvaffaqiyatli yig‘ildi. Eslatma: agar bulutli server (masalan, Render `https://sihhat-api.onrender.com`) lokal bazadan alohida ishlasa, uning env sozlamalarida ham `TELEGRAM_MODE`, `TELEGRAM_BOT_TOKEN` va `TELEGRAM_BOT_USERNAME` yoqilishi kerak.

## 2026-11-14 Xodim va direktor logini uchun Telegram uslubidagi jonli tekshiruv

- **Backend (`apps/api`)**:
  - `GET /partner/staff/login-availability` (`StaffController.loginAvailability`, `StaffService.checkLoginAvailability`): `SUPERADMIN` hamda `staff.invite` huquqiga ega xodimlar uchun kiritilgan loginni format (`^[a-z0-9._@-]{3,64}$`, `trim().toLowerCase()`) va `User` jadvali (katta-kichik harfni farqlamasdan) bo‘yicha tekshiradi (`available: true/false`, `reason`: `EMPTY | INVALID_FORMAT | TAKEN | null`).
  - `StaffService.findOrCreateStaffUser` (`invite` va `assignDirector`): `invite` orqali yangi resepsion/hisobchi qo‘shishda band login (`409 LOGIN_IN_USE`) yoki boshqa hisobdagi telefon (`409 PHONE_IN_USE`) mavjud foydalanuvchini ustidan yozib yuborishining oldi olindi. `assignDirector` faqat shu sanatoriyaning mavjud `STAFF` a’zosini («Direktor qilish» oqimi) direktor etib tayinlashga ruxsat beradi; boshqa band loginlar `409 LOGIN_IN_USE` qaytaradi. `AuthService.profile` ham band login/telefon uchun `409` (`LOGIN_IN_USE` / `PHONE_IN_USE`) qaytaradi.
  - `apps/api/src/common/openapi.ts` (`login` va `exclude_user_id` query parametrlari) va `docs/openapi.json` yangilandi.
- **Frontend (`packages/ui`)**:
  - `packages/ui/src/login-rules.ts` va `packages/ui/src/login-availability.tsx` (`LoginAvailabilityInput`), `packages/ui/src/components.tsx` (`FormDialog` va `Field.loginAvailabilityCheck`), `packages/ui/src/governance.tsx` (`Xodim taklif qilish` hamda `Direktor tayinlash` formalari) va `packages/ui/src/styles.css` (kunduzgi/tungi tema uchun status ko‘rinishlari) yangilandi.
  - Foydalanuvchi login yozishi bilan format tekshiruvi va `320ms` debounce orqali `/partner/staff/login-availability` chaqiriladi: bazada bo‘lmasa yashil tasdiq (`@login — bo‘sh, tasdiqlandi`), bazada mavjud bo‘lsa qizil ogohlantirish (`@login — bazada band, boshqa login kiriting`) ko‘rinadi; band yoki noto‘g‘ri login bilan forma yuborish bloklanadi (tez bosilganda saqlashdan oldin jonli tekshiruv bajariladi).
- **Tekshiruvlar, bot va cheklovlar (2026-11-14)**:
  - `npx --workspace @sihhat/api tsx --test test/staff-login-availability.test.ts test/avatar-presence.test.ts test/profile-media-upload.test.ts`: **9/9 pass**.
  - `npx tsx --test packages/ui/test/login-availability.test.ts`: **1/1 pass**.
  - `npm run check`, `npm run build:api`, `npm run build:web`, `npm run openapi`, `npm run check:secrets`: xatosiz yakunlandi (`403` fayl, `0` moslik).
  - Mahalliy PostgreSQL (`127.0.0.1:55432`) ishga tushirilib `npm test` (`sihhat_test`) bajarildi: **112/126 pass** (jumladan `B10: OpenAPI`, `staff-login-availability`, barcha 13 ta `Telegram`, `avatar-presence`, `profile-media-upload` o‘tdi; avvalgi kodga oid `accountant` direct API, `auth` MFA, `survey`/`history`, `B4`/`B8`, `deployment` va `public-demo` bo‘yicha 14 ta test muvaffaqiyatsiz). `npm run test:web` (Playwright) bajarilmadi.
  - Mahalliy `sihhat` bazasiga 16/16 migratsiyalar (`db:migrate`) qo‘llandi; `TELEGRAM_MODE=polling` bilan `@sihhat_admins_bot` (`start:telegram`), domen worker (`start:worker`) va API (`http://127.0.0.1:4000`) mahalliy fonda ishga tushirildi. Haqiqiy serverda ham yangi `/partner/staff/login-availability` endpointi deploy qilingan bo‘lishi kerak.

## 2026-11-14 Profil rasmi yuklash (`VALIDATION_ERROR`) tuzatishlari va v0.2.5 (build 8) APK relizi

- **Muammo tahlili (`Kiritilgan ma’lumotni tekshiring` / `VALIDATION_ERROR`, 422)**:
  - Jonli `https://sihhat-api.onrender.com` (Render) xizmati `e61f93b` (`avatarUrl`) dan oldingi commit holatida qolgani uchun `PATCH /auth/profile` so‘rovida `{ avatarUrl }` yuborilganda Zod `.strict()` validatsiyasi 422 `VALIDATION_ERROR` qaytargan. Shuningdek, sanatoriya profilida (`POST /partner/media`) `image/jpg` / bo‘sh `file.type` / HEIC / 8 MB dan katta kamera rasmlari ham Zod validatsiyadan o‘tmagan.
- **Backend tuzatishlari (`apps/api`)**:
  - [`auth.service.ts`](../apps/api/src/auth/auth.service.ts): `AuthService` `OnModuleInit` ni amalga oshirib startda xavfsiz tarzda `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT` bajaradi (migratsiyasiz startda ham ustun yo‘qligi xatosi chiqmasligi uchun); `profile()` `.passthrough()`, `avatar_url`, bo‘sh ixtiyoriy `phone`/`login`, `image/jpg`/`pjpeg`/`x-png` hamda `25_000_000` belgi chegarasini qabul qiladi.
  - [`media.service.ts`](../apps/api/src/media/media.service.ts): `POST /partner/media` `image/jpg` / `x-png`, `image/gif` (magic byte tekshiruvi bilan), `data:...;base64,` prefiksi va bo‘sh `revision_id` ni moslab qabul qiladi.
  - [`errors.ts`](../apps/api/src/common/errors.ts) va [`openapi.ts`](../apps/api/src/common/openapi.ts): o‘zbekcha maydon nomlari (`avatarUrl`, `mime`, `base64`, `imageUrl`) va OpenAPI (`docs/openapi.json`) yangilandi (`profile-media-upload.test.ts` + `avatar-presence.test.ts` **4/4**, `apk-download.test.ts` **4/4** o‘tdi; PostgreSQL `127.0.0.1:55432` lokal xizmati ishga tushirilmagani sababli DB-integratsiya testlari bajarilmadi).
- **Veb portallar va Landing (`packages/ui`)**:
  - [`components.tsx`](../packages/ui/src/components.tsx): `uploadAsset` endi sanatoriya UUID sini tekshiradi, rasm kengaytmasi/`file.type` ni aniqlaydi hamda nostandart/katta rasmlarni canvas orqali JPEG/PNG ko‘rinishiga optimallashtiradi.
  - [`account.tsx`](../packages/ui/src/account.tsx) va [`portal.tsx`](../packages/ui/src/portal.tsx): barcha rasm turlari (`accept="image/*"`), canvas fallback hamda eski backend `422 VALIDATION_ERROR` qaytargan hollarda brauzerda `localStorage` zaxirasi qo‘llandi.
  - [`landing.tsx`](../packages/ui/src/landing.tsx): `v0.2.5` ko‘rsatkichi va `/api/download/apk` havolasi yangilandi; `npm run check` (5 workspace) va `npm run build:web` (`superadmin-web` va `partner-web`) muvaffaqiyatli yakunlandi.
- **Mobil ilova va Release APK (`apps/mobile`)**:
  - [`account.dart`](../apps/mobile/lib/screens/account.dart) (`ProfileScreen._saveAvatar`): `PATCH /auth/profile` da `name` birga yuboriladi va eski serverdan `422 VALIDATION_ERROR` qaytsa validatsiyadan o‘tgan avatar lokal profilda saqlanadi (`apps/mobile/test/support_test.dart` **6/6** o‘tdi; `flutter analyze` **0 ta xato**; to‘liq `flutter test` da 67 o‘tgan, `appearance_test.dart`, `demo_otp_test.dart`, `login_gate_test.dart` dagi email-OTP / scroll bilan bog‘liq 4 ta avvaldan mavjud test o‘tmadi).
  - [`apps/mobile/pubspec.yaml`](../apps/mobile/pubspec.yaml) **`0.2.5+8`** ga ko‘tarildi va `https://sihhat-api.onrender.com` uchun imzolangan release APK (`.local/releases/sihhat-uz-release.apk`, `63,898,347` bayt, SHA-256 `84574cfb28e69c46167b08b56b56c4aefd237629319f52267852e938f2e13d85`, `check-apk-secrets.py` 66 namunada **0** ta moslik) yig‘ildi; [`ilova/SHA256SUMS.txt`](../ilova/SHA256SUMS.txt) va [`ilova/README.md`](../ilova/README.md) yangilandi.

## 2026-11-11 Sihhat.uz veb-dizayni (APK UI asosida) va yuklanish animatsiyalari

- **Yagona dizayn tizimi (`@sihhat/ui/landing`)**:
  - `packages/ui/src/landing.tsx` va `packages/ui/src/landing.css` fayllari Android APK ilovasining 2026-11 Neon Emerald Glass uslubidan (`design.dart`, `neon.dart`, `motion.dart`, `concept_ui.dart`) ilhomlanib to‘liq yangilandi.
  - `apps/superadmin-web/app/landing.tsx` va `apps/partner-web/app/landing.tsx` ikkala veb-panelda ham bitta yagona `@sihhat/ui/landing` komponentiga birlashtirildi, takroriy `landing.css` nusxalari tozalandi.
  - `scripts/web-assets.mjs` orqali `sihhat-logo.png` va `wellness-retreat.png` rasmiy illyustratsiyalari ikkala veb-ilovaning `public/branding/` papkalariga sinxronlashtirildi.
- **Tungi neon va Kunduzgi yorqin rejim (`dark` / `light`)**:
  - Tungi rejim (standart, APK uslubida): `#021a17`–`#03201c` chuqur zumrad fon, diagonal yorug‘lik nurlari (`LightStreaks`), suzuvchi neon to‘lqinlar (`NeonWaves`) va `#3ee6bf` neon urg‘ular.
  - Kunduzgi rejim: `#f6faf9`–`#e6f5f0` yalpiz fon va `#00866c` yuqori kontrastli tugmalar (foydalanuvchi tanlovi `localStorage`da saqlanadi).
- **Saytdagi yuklanish va jonli animatsiyalar**:
  - Kirishda rasmiy logo, aylanuvchi neon halqa (`NeonRing`), progress chiziq va `TypingDots` bilan **Splash yuklanish oynasi**.
  - Yuqori sahifa chegarasida so‘rovlar va scroll holatini ko‘rsatuvchi **neon progress chizig‘i**.
  - Katalog yuklanayotganda 4 ta **Glass Shimmer Skeleton** kartochka hamda modal tariflar va rasmlar uchun yuklanish shimmeri (`ShimmeryImage`).
  - `NeonHero` (sekin Ken Burns yaqinlashuvi + diagonal yorug‘lik o‘tishi), ko‘z pirpiratuvchi suzuvchi `RobotFace` AI vidjeti, `TypingDots`, QR skanerlash nuri va mobil qurilmalarda pastki suzuvchi navigatsiya paneli.
  - **Mobil pastki navigatsiya (`l-mobile-dock`) tuzatish**: scroll-spy va bo‘lim/modal holatlari bo‘yicha `Bosh sahifa`, `Katalog`, `Bronlar`, `AI yordam` va `Ilova` bandlari faol holati dinamik almashadigan qilindi; `overflow-x: clip` va kunduzgi rejim stillari qo‘shildi.
- **Yordam va xabarlar — Telegram Messenger uslubida yagona markaz (`2026-11-11`)**:
  - [`packages/ui/src/portal.tsx`](../packages/ui/src/portal.tsx) va [`communication.tsx`](../packages/ui/src/communication.tsx) da «Xabarlar» hamda «Yordam xizmati» yon menyuda bitta **`Yordam va xabarlar`** bo‘limiga birlashtirildi (`/support` va `/messages` marshrutlari mos ravishda `Jonli chat` va `E’lonlar va xabarlar` tablariga ochiladi).
  - Suhbatlar ro‘yxatiga Telegram uslubidagi **«Ochiq»** va **«Yopilgan»** jildlari qo‘shildi: murojaat yopilganda (`Yopish`) u shu zahoti `Ochiq` ro‘yxatidan chiqib, audit/tarix saqlangan holda `Yopilgan` arxiviga o‘tadi (yopilgan chatda yozish maydoni o‘rnida arxiv bildirishnomasi chiqadi).
  - [`portal-enhancements.css`](../packages/ui/src/portal-enhancements.css) yorug‘ va tungi (`[data-theme="dark"]`) rejimlar uchun Telegram Messenger dizayni (gradient avatarlar, faol nuqta, yumaloq qidiruv, sana bo‘yicha ajratgichlar, fon patterni va hover amallar) bilan yangilandi; `+ Yangi` modalining light/dark tema mosligi tuzatildi.
  - [`apps/api/src/auth/email.ts`](../apps/api/src/auth/email.ts) (`EmailService.sendSupportReplyNotification`) va [`apps/api/src/engagement/engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts) orqali admin/xodim yordam xizmati murojaatiga javob berganda yoki foydalanuvchiga yangi suhbat ochganda email manziliga «Sizga admin javob berdi» sarlavhali bildirishnoma yuboriladi (`apps/api/test/support-email.test.ts`).
  - Barcha mavjud API funksionalligi (`/api/catalog/sanatoriums`, `/api/catalog/ads`, `TezCheck` `/api/payments/quick-checkout`, `Bronlarim`, `/api/download/apk`) va `prefers-reduced-motion` qo‘llab-quvvatlashi saqlandi.
- **APK Telegram Messenger uslubidagi chat, tahrirlash va o‘chirish nazorati (`2026-11-11`)**:
  - [`apps/mobile/lib/screens/support_telegram.dart`](../apps/mobile/lib/screens/support_telegram.dart) va [`apps/mobile/lib/screens/account.dart`](../apps/mobile/lib/screens/account.dart) (`SupportScreen`, `SupportThread`):
    - Murojaatlar ro‘yxatiga **`Ochiq`** va **`Yopilgan`** arxiv jildlari, qidiruv maydoni, gradient avatarlar (`faol` nuqta / `qulf` belgisi) hamda oxirgi xabar/vaqt ko‘rinishi qo‘shildi.
    - Suhbat oynasi Telegram uslubidagi fon patterni, sana ajratgichlari (`Bugun`/`Kecha`), assimetrik chat pufakchalari, qo‘sh tasdiq belgilari, `+` biriktirish menyusi (galereya / rasm havolasi) va bosilganda kattalashuvchi rasm ko‘rinishi bilan yangilandi.
    - Mijoz o‘z xabariga bosish yoki uzoq bosish orqali Telegram amal menyusini ochib, xabarni **Tahrirlash** (`PATCH /support/tickets/:id/messages/:messageId`, `tahrirlangan` belgisi) va **O‘chirish** (`DELETE /support/tickets/:id/messages/:messageId`) imkoniyatiga ega bo‘ldi.
  - **Superadmin uchun saqlash (audit) va o‘chirish huquqi** ([`apps/api/src/engagement/engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts), [`packages/ui/src/communication.tsx`](../packages/ui/src/communication.tsx)):
    - Mijoz APKdan yoki hamkor/xodim o‘z xabarini o‘chirganda (`deletedForUser: true`), xabar foydalanuvchi va hamkor chatidan darhol yo‘qoladi, ammo **Superadmin** panelida audit dalili sifatida o‘chmasdan saqlanib turadi.
  - **Superadmin uchun saqlash (audit) va o‘chirish huquqi** ([`apps/api/src/engagement/engagement.service.ts`](../apps/api/src/engagement/engagement.service.ts), [`packages/ui/src/communication.tsx`](../packages/ui/src/communication.tsx)):
    - Mijoz APKdan yoki hamkor/xodim o‘z xabarini o‘chirganda (`deletedForUser: true`), xabar foydalanuvchi va hamkor chatidan darhol yo‘qoladi, ammo **Superadmin** panelida audit dalili sifatida o‘chmasdan saqlanib turadi.
    - **Superadmin** xohlagan paytda (jumladan mijoz o‘chirib yuborgan audit xabarlari va yopilgan suhbatlarda ham) savatcha tugmasi orqali xabarni bazadan butunlay o‘chirib tashlashi (`supportMessage.delete`) mumkin (`apps/api/test/support-email.test.ts`, `apps/mobile/test/support_test.dart`).
- **v0.2.3 (build 6) APK relizi, dinamik `sihhat.uz/api/download/apk` va GitHub Actions avtomatlashtiruvi (`2026-11-11`)**:
  - [`apps/mobile/pubspec.yaml`](../apps/mobile/pubspec.yaml) `0.2.3+6` ga ko‘tarilib, [`scripts/build-mobile-release.mjs`](../scripts/build-mobile-release.mjs) orqali `https://sihhat-api.onrender.com` uchun imzolangan release APK (`.local/releases/sihhat-uz-release.apk`, `.local/releases/sihhat-uz.apk`, `ilova/Songgi UI/yangi versiya.apk`, SHA-256 `60e70fce23e696a257168bbdf4a10e5f28e16d7ad2032b3f235aea9cf4ef99e7`, `check-apk-secrets.py` 0 ta moslik) yig‘ildi va [`ilova/SHA256SUMS.txt`](../ilova/SHA256SUMS.txt) / [`ilova/README.md`](../ilova/README.md) yangilandi (`AGENTS.md` talabiga ko‘ra `.apk` fayllari Gitga kiritilmadi).
  - [`packages/ui/src/apk-download.ts`](../packages/ui/src/apk-download.ts), [`apps/superadmin-web/app/api/download/apk/route.ts`](../apps/superadmin-web/app/api/download/apk/route.ts) va [`apps/partner-web/app/api/download/apk/route.ts`](../apps/partner-web/app/api/download/apk/route.ts) eng so‘nggi APKni `SIHHAT_APK_URL` -> GitHub Releases (`releases/latest/download/sihhat-uz.apk` / GitHub API `.apk`) -> lokal zaxira tartibida `no-store` bilan uzatadigan qilindi (`test/apk-download.test.ts`).
  - Ikkala veb-paneldagi `public/branding/app-qr.svg` QR-kodi doimiy ravishda `https://www.sihhat.uz/api/download/apk` manziliga yo‘naltirildi; [`packages/ui/src/landing.tsx`](../packages/ui/src/landing.tsx) `releases/latest` va `v0.2.3` ni ko‘rsatadi.
  - [`.github/workflows/android-release.yml`](../.github/workflows/android-release.yml) har `apps/mobile/**` pushida APKni avtomatik yig‘ish, imzolash, tekshirish va GitHub Releasesga yuklash uchun qo‘shildi (`ANDROID_KEYSTORE_BASE64`, `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_PASSWORD`, `ANDROID_KEY_ALIAS` GitHub Secrets sozlangach to‘liq avtomatik ishlaydi).
- **Profil rasmlari (15 MB gacha), jonli onlayn yashil nuqta va Hamkor chatida «Superadmin» sarlavhasi (`2026-11-11`)**:
  - **Sxema va API** ([`schema.prisma`](../apps/api/prisma/schema.prisma), [`202611110001_user_avatar`](../apps/api/prisma/migrations/202611110001_user_avatar/migration.sql), [`auth.service.ts`](../apps/api/src/auth/auth.service.ts), [`app.ts`](../apps/api/src/app.ts)):
    - `User` modeliga `avatarUrl` maydoni qo‘shildi, JSON limit `24mb` ga ko‘tarildi; `PATCH /auth/profile` barcha rollar (Direktor, Resepshn, Hisobchi, Superadmin va Mobil mijoz) uchun `PNG/JPEG/WEBP/GIF` yoki `HTTPS` rasmni **15 MB** gacha qabul qiladi (`AVATAR_TOO_LARGE` 422 tekshiruvi bilan, SVG/katta blob auditi cheklangan).
    - `POST /auth/heartbeat` va mobil sessiya faolligi (`180` soniyalik onlayn oyna) orqali ilova va veb-foydalanuvchilarning haqiqiy onlayn holati hisoblanadi (`session-idle.test.ts` veb idle qoidalari buzilmagan).
    - `EngagementService.tickets` va `ticketGet` endi `sender.avatarUrl`, `sender.isOnline`, har xabarda `userAvatarUrl` hamda hamkor/mijozlar uchun `peer` (`Superadmin` avatari va onlayn holati) ni qaytaradi (`apps/api/test/avatar-presence.test.ts`).
  - **Veb portallar va chat** ([`account.tsx`](../packages/ui/src/account.tsx), [`portal.tsx`](../packages/ui/src/portal.tsx), [`communication.tsx`](../packages/ui/src/communication.tsx)):
    - `Mening hisobim` (`MyAccount`) va yuqori panel avataridan Direktor, Resepshn, Hisobchi hamda Superadmin 15 MB gacha profil rasmi yuklashi va o‘chirishi mumkin.
    - Chat ro‘yxati, suhbat sarlavhasi va kiruvchi xabarlarda haqiqiy profil rasmlari chiqadi; yashil nuqta endi faqat foydalanuvchi/hamkor/superadmin haqiqatan **onlayn** bo‘lganda yonadi.
    - Hamkor panelida sanatoriya direktori/xodimi Superadminga murojaat qilganda suhbat sarlavhasi hamda yon ro‘yxatda endi o‘z nomi o‘rniga **`Superadmin`** (`🛡️ Superadmin`) ko‘rsatiladi.
  - **Mobil ilova (APK)** ([`MainActivity.kt`](../apps/mobile/android/app/src/main/kotlin/uz/sihhat/sihhat_mobile/MainActivity.kt), [`app.dart`](../apps/mobile/lib/app.dart), [`account.dart`](../apps/mobile/lib/screens/account.dart), [`support_telegram.dart`](../apps/mobile/lib/screens/support_telegram.dart)):
    - `ProfileScreen` da 15 MB tekshiruvi bilan galereya/URL orqali profil rasmi yuklash va o‘chirish qo‘shildi (`Api.saveProfile` `avatarUrl` keshini saqlaydi).
    - Ilova oldingi fonda ochiq turganda `/auth/heartbeat` yuboriladi (`_EntryState`), `SupportScreen` va `SupportThread` da Superadmin avatari va `Onlayn` holati ko‘rinadi (`apps/mobile/test/support_test.dart`).
    - [`apps/mobile/pubspec.yaml`](../apps/mobile/pubspec.yaml) **`0.2.4+7`** ga ko‘tarilib, `https://sihhat-api.onrender.com` uchun yangi imzolangan reliz APK (`.local/releases/sihhat-uz.apk`, `63,898,343` bayt, SHA-256 `90b175ab0767cf9ebd807c510e15f766d8d33716d43aab7c2ccfd4cfc796afa8`, `check-apk-secrets.py` 0 ta moslik) hamda `ilova/Songgi UI/yangi versiya.apk` va [`ilova/SHA256SUMS.txt`](../ilova/SHA256SUMS.txt) yangilandi (`landing.tsx` da `v0.2.4`).
    - [`packages/ui/src/apk-download.ts`](../packages/ui/src/apk-download.ts) reliz aktivlari nomlarini dinamik nomzodlar (`sihhat-uz.apk` va `sihhat-uz-release.apk`) bo‘yicha 2 bosqichli tekshiruv (hop 2 verification) orqali aniqlaydigan qilindi; GitHub'dagi `sihhat-uz-release.apk` aktiviga 404 siz avtomatik ulanish ta'minlandi (`test/apk-download.test.ts`).

## 2026-11-09 Keraksiz bo‘limlarni tozalash, Murojaat qabul qiluvchi tanlovi, Telegram uslubidagi biriktirish va Rasmiy mobil reliz

- **Keraksiz bo‘limlarni olib tashlash («Vazifalar» va «Anketalar»)**:
  - Frontend (packages/ui/src/portal.tsx): Menyu bo‘limlari (tasks, surveys), Aloqa guruhi va ularning sahifa rendering qismlari to‘liq olib tashlandi.
  - Backend (apps/api/src/engagement/engagement.controller.ts): /tasks, /tasks/:id, /superadmin/surveys, /surveys, /surveys/:id/responses yo‘nalishlari butunlay tozalandi.
  - OpenAPI (apps/api/src/common/openapi.ts): Barcha bog‘liq sxemalar, marshrutlar va ruxsat tekshiruvlari o‘chirildi.
  - Telegram bot xizmatidan ham vazifalar tugmasi va komandasi chiqarib tashlandi.
- **«Xabarlar» bo‘limi xatosini tuzatish**:
  - DataPanel komponentida URL tuzishdagi takroriy so‘rov belgisi (/messages?box=sent?page=1...) bartaraf etildi; ? mavjudligi tekshirilib parametrlar & orqali to‘g‘ri birlashtiriladigan qilindi.
  - apps/api/src/engagement/engagement.service.ts dagi recipients() funksiyasida xodimlar ro‘yxati bo‘sh bo‘lgan holatda RECIPIENT_INVALID 422 xatosi berishi to‘g‘rilandi.
- **Yordam xizmati (Chat) — «+ Yangi» qabul qiluvchi tanlovi modal oynasi**:
  - packages/ui/src/communication.tsx da «+ Yangi» yoki «Murojaat yaratish» tugmasi bosilganda qulay modal oyna ochiladi.
  - Qabul qiluvchi turi bo‘yicha alohida tablar: 📱 Ilova foydalanuvchisi (/superadmin/customers) va 🏥 Hamkor sanatoriya (/sanatoriums).
  - Tanlangan qabul qiluvchiga to‘g‘ridan-to‘g‘ri murojaat ochiladi (target_user_id orqali mobil mijozga yoki sanatorium_id orqali hamkorga).
- **Telegram uslubidagi «+» tugmasi va ko‘p formatli biriktirish**:
  - Chat kiritish maydonida oddiy rasm tugmasi o‘rniga aylanuvchi zamonaviy Telegram uslubidagi + tugmasi va uning yuqori popup menyusi (📷 Rasm, 🎬 Video, 📎 Fayl/Hujjat) o‘rnatildi.
  - Chat pufakchalarida video pleer (<video controls>), yuklab olish fayl kartochkasi va kattalashuvchi rasm qo‘llab-quvvatlanadi.
  - Mobil ilovada ham biriktirish tugmasi Icons.add_rounded ga yangilandi.
- **Mobil ilovaning rasmiy logosi, neon animatsiyasi va Reliz APK**:
  - Rasmiy Sihhat.uz logosi assets/branding/sihhat-logo.png ga joylashtirilib pubspec.yaml da ro‘yxatga olindi.
  - NeonHeartLogo rasmiy logo va neon yog‘dusi bilan yangilandi.
  - Rasmiy reliz APK yig‘ilib (.local/releases/sihhat-uz-release.apk) va ilova/Songgi UI/yangi versiya.apk ga ko‘chirildi.

## 2026-11-08 Chat tahrirlash, o‘chirish (audit saqlash), rasm biriktirish va Superadmin ko‘rinishi

- **Chat boshidagi ma’lumotlarni faqat Superadminga ko‘rsatish**:
  - `packages/ui/src/communication.tsx`da ichki texnik identifikatorlar (`Login: ...`, `ID: ...`, telefon va email havolalari) faqat `ctx.admin` (Superadmin) bo‘lgandagina ko‘rsatiladigan qilindi.
  - Hamkorlar va xodimlar uchun chat sarlavhasida faqat yuboruvchining ismi (`kimdan kelgani`), lavozim/ilova nishoni va mavzu qoldirildi; ortiqcha texnik ma’lumotlar yashirildi.
- **Chatda xabarni tahrirlash (Edit)**:
  - API: `PATCH /support/tickets/:id/messages/:messageId` endpointi qo‘shildi.
  - Xabar muallifi o‘z xabarini tahrirlashi mumkin.
  - Tahrirlangan xabarlarda vaqt yonida `(tahrirlangan)` belgisi ko‘rinadi.
- **Chatda xabarni o‘chirish va Superadmin uchun audit saqlash (Delete & Retention)**:
  - API: `DELETE /support/tickets/:id/messages/:messageId` endpointi qo‘shildi.
  - Foydalanuvchi/xodim murojaatdagi o‘z xabarini o‘chirsa, bu oddiy foydalanuvchilar va hamkorlar uchun xabarlar oqimidan to‘liq yashiriladi (`deletedForUser: true`).
  - **Superadmindan o‘chmaslik talabi**: Foydalanuvchi xabarni o‘chirgan taqdirda ham, Superadmin panelida ushbu xabar va unga biriktirilgan rasm saqlanib qoladi hamda maxsus `⚠️ [Yuboruvchi tomonidan o‘chirilgan xabar]` nishoni bilan to‘liq ko‘rsatiladi.
- **Chatga rasm yuklash va ko‘rish (Image Attachment & Preview)**:
  - Chat matn kiritish maydoniga rasm biriktirish tugmasi (`ImageIcon`) qo‘shildi.
  - Foydalanuvchi qurilmasidan PNG, JPEG, WebP rasmlarini tanlashi mumkin; yuborishdan oldin canvas orqali avtomatik ixchamlash (maksimal 1280px) va yuborishdan oldingi thumbnail ko‘rinishi joriy etildi.
  - Xabarlar pufakchasida biriktirilgan rasm chiroyli ramkada ko‘rsatiladi va uni bosganda to‘liq o‘lchamda ochiladi.
  - **Mobil ilovadan ham rasm yuborish**: Android `MainActivity.kt`da `uz.sihhat/image_picker` platforma kanali orqali galereyadan rasm tanlash, xotirada 1280px gacha avtomatik masshtablash va JPEG sifatida Base64 formatga o‘girish integratsiya qilindi. `SupportThread`da xabar kiritish maydoni yoniga neon ramkali rasm biriktirish tugmasi (`Icons.add_photo_alternate_rounded`) va biriktirilgan rasm uchun bekor qilish tugmali ko‘rish paneli qo‘shildi. `ChatBubble` ham `imageUrl` va `isEdited` parametrlarini to‘liq qo‘llab-quvvatlaydi.
- **Sxema va Migratsiya**:
  - `SupportMessage` jadvaliga `imageUrl TEXT`, `isEdited BOOLEAN`, `deletedForUser BOOLEAN` ustunlari qo‘shildi (`202611080001_support_chat_features/migration.sql`).
  - OpenAPI shartnomasi yangilandi (`docs/openapi.json`).

## 2026-11-07 Ilova foydalanuvchilari nazorati, Murojaatlar shaffofligi va Hamkor hisoblarini tozalash

- **Superadmin uchun ilova foydalanuvchilari nazorati**:
  - `GET /superadmin/customers`, `POST /superadmin/customers/:id/toggle-status`, `PATCH /superadmin/customers/:id`, `DELETE /superadmin/customers/:id` API yo‘nalishlari joriy etildi.
  - Veb panelda **«Ilova foydalanuvchilari»** bo‘limi yaratildi (`packages/ui/src/governance.tsx`).
  - Foydalanuvchilar qidiruvi (ism, login, telefon), holat filtri (Faol / Bloklangan), mijoz avatari, bronlar soni, murojaatlar soni va oxirgi faollik ma’lumotlari ko‘rsatiladi.
  - **Faqat to‘langan bronlar**: jadvaldagi «Bronlar» ustuni faqatgina to‘lovi amalga oshirilgan (`CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`) bronlarni hisoblaydi, vaqtinchalik yoki to‘lanmagan bronlar umumiy songa qo‘shilmaydi.
  - Superadmin foydalanuvchini bloklash (barcha faol seanslarini bekor qilish) yoki qayta faollashtirish, ism/telefonini tahrirlash hamda hisobni butunlay o‘chirib tashlash («O‘chirish» amali) imkoniyatiga ega.
  - *Qayd*: Render backendida `Cannot GET /superadmin/customers` xatosi Render xizmati oxirgi commit bilan yangilanmagani (deploy qilinmagani) sababli yuzaga keladi. Render dashboardidan «Manual Deploy -> Deploy latest commit» bosilishi yoki lokal API ishlatilishi lozim.
- **Yordam xizmati (Chat) murojaat yuboruvchisi shaffofligi**:
  - `GET /support/tickets` va `GET /support/tickets/:id` orqali yuboruvchi ma’lumotlari (`name`, `phone`, `login`, `email`, `kind`, `sanatoriumName`, `booking reference`) to‘liq boyitildi.
  - Chat oynasi tepasida mijozning to‘liq ismi, telefon raqami (`📞 +998...` bosiladigan havola), email (`✉️ ...`), mobil ilova nishoni (`📱 Mobil mijoz`), bog‘langan bron raqami va sanatoriya nomi aniq profilli kartada ko‘rsatiladi.
  - Chap tarafdagi murojaatlar ro‘yxatida mijozning ismi yoki telefon raqami sarlavha sifatida ko‘rinadi.
  - Kiruvchi xabarlar pufakchalari ustida yuboruvchi mijozning ismi, telefoni va emaili aniq va tiniq aks etadi.
- **Hamkor hisoblari va Superadmin tozalanishi**:
  - Bazadan barcha STAFF hamkor hisoblari va a’zoliklar to‘liq tozalandi.
  - Superadmin yagona hisob qilib belgilandi: `Mirsaid` (login: `mirsaid`).
- **Direktor hisobi va Hamkor paneli tanlovi**:
  - Hamkorlar portalida (`packages/ui/src/portal.tsx`) kirish vaqtida sanatoriya tanlovi (`tenant`) avtomatik tanlanmasdan bo‘sh qolishi sababli Direktor hisobi Resepshn sifatida ko‘rinishi va direktor bo‘limlari yashirinib qolishi tuzatildi (`effectiveTenant` va avto-tanlash joriy etildi).
  - Superadmin uchun «Xodim taklif qilish» formasida lavozimlar orasiga «Direktor» tanlovi qo‘shildi.
  - Jamoa jadvalida faol xodimlarni to‘g‘ridan-to‘g‘ri sanatoriya direktori etib tayinlash («Direktor qilish») amali qo‘shildi va API (`assignDirector`) mavjud foydalanuvchini xatosiz direktorga ko‘tarish imkoniyatiga ega bo‘ldi.
- **OpenAPI va Shartnoma tekshiruvi**:
  - `PublicUser` sxemasiga `email` maydoni kiritildi, `docs/openapi.json` qayta generatsiya qilindi va `npm run test:contract` (OpenAPI B10) 100% muvaffaqiyatli o‘tdi.

## 2026-11-06 APK motion UI — uchta HTML taklif

`UI/motion-lab/index.html`da Sokin premium, Aurora va Fresh interaktiv variantlari qo‘shildi. Birga/alohida ko‘rish, qidiruv/filtr, sevimlilar, tafsilot → sanalar → namunaviy tasdiq, hisob va kamaytiriladigan animatsiyalar mavjud. Barcha ma’lumotlar demo; Flutter va haqiqiy xizmatlar o‘zgartirilmagan. Sintaksis/lokal asset tekshiruvlari bajarildi. Brauzer vositasi `file:` protokolini bloklagani sabab vizual va interaktiv brauzer QA bajarilmadi. Ishga tushirish va cheklovlar: `UI/motion-lab/README.md`.

## 2026-11-06 Android: dizayn V2 yakunlandi (0.2.1, build 4)

- Bron tafsiloti va vaucher `BookingTicket` chiptasiga o‘tdi: rasm, joy, sanalar, perforatsiya chizig‘i, bron raqami, mehmon/xonalar, jami summa, neon ramkali QR. Tasdiqlanmagan bronlarda holat belgisi ikki marta chiqishi tuzatildi.
- Yordam chati: halqali agent avatari, holat, yangi xabarga silliq aylanish, yopilgan murojaat kartasi. AI javobini kutishda “yozmoqda” nuqtalari.
- Yuklanish: skeleton kartalar va shimmer. Xatolik: tarmoq xatosi uchun “Internet aloqasi yo‘q”, boshqa xatolar uchun alohida karta va “Qayta urinish”; forma xatolari ixcham banner bo‘lib qoladi. Bo‘sh holatlar ikonka, sarlavha va ishlaydigan tugma oladi (Bronlar → “Sanatoriya tanlash” katalogni ochadi).
- Dialoglar blur fonda scale/fade bilan ochiladi; dialog, bottom sheet va snackbar neon shisha mavzusida. Tab sarlavhasi ostida kontent yumshoq so‘nadi. `copy`, `ticket`, `circle-alert` Lucide ikonkalari qo‘shildi.
- “Animatsiyalarni kamaytirish” yoqilsa shimmer, nuqtalar va dialog scale o‘chadi.
- Tekshiruv: analyzer xatosiz; 68 testdan 64 tasi o‘tadi. Yiqilgan 4 tasi (`demo_otp`, `login_gate` ×2, `support`) HEAD’da ham yiqiladi: ular Email OTP, `/api` yo‘li va 10 soniyalik chat yangilanishiga o‘tishdan oldingi kutishlarni tekshiradi.
- Emulyatorda (`medium_phone`) haqiqiy `sihhat-api.onrender.com` bilan bosh sahifa, katalog, bronlar, profil, yordam xizmati; QR chipta, chat, skeleton, offline va dialog vaqtinchalik mock entrypoint bilan ko‘rildi (u o‘chirildi). Bu provider yoki production qabul natijasi emas.
- APK: `ilova/yangiV2.apk`, debug, Android Debug sertifikati (APK Signature v2), `uz.sihhat.sihhat_mobile` 0.2.1/4, minSdk 24. `check-apk-secrets.py` va `npm run check:secrets`: moslik 0. Release uchun `key.properties` va release kaliti hali yo‘q.

## 2026-11-06 Android: yangi neon dizayn (yangi_dizayn/yangi_UI.jpg) va animatsiyalar

- Ilova `yangi_dizayn/yangi_UI.jpg` maketiga o‘tkazildi: to‘q yashil-moviy fon, neon-yalpiz aksent (`#3EE6BF`), shishasimon kartalar, suzib turuvchi shisha pastki menyu.
- Yangi o‘rnatishda ilova tungi rejimda ochiladi. Kunduzgi rejim tugma orqali yoqiladi; avval saqlangan tanlov saqlanib qoladi.
- Qayta ishlangan ekranlar: kirish, bosh sahifa (salomlashuv, qidiruv, “Yangilik” banneri, tezkor plitkalar, “Top tanlov”, yangiliklar), katalog, sanatoriya, tariflar, bronlar, AI yordamchi, profil, bildirishnomalar va yordam xizmati.
- Animatsiyalar `apps/mobile/lib/motion.dart`da: kirishda ketma-ket paydo bo‘lish, bosilganda prujinali kichrayish, neon puls, suzish, qo‘ng‘iroq tebranishi, aylanuvchi neon halqa, bannerdagi Ken Burns va yorug‘lik o‘tishi, galereya parallaksi, sahifa o‘tishlari, bo‘limlar orasida fade-through. Telefonda “animatsiyalarni kamaytirish” yoqilsa, ular o‘chadi.
- Lucide 0.468.0 dan yangi ikonkalar qo‘shildi: bot, mail, megaphone, lightbulb, bell-ring, flame va boshqalar.
- Versiya **0.2.0 (build 3)**. Lokal debug APK: `ilova/yangi versiya.apk` (Gitga kirmaydi). U `medium_phone` emulyatorida ishga tushirib ko‘rildi.
- Tekshiruv: analyzer xatosiz. 63 ta testdan 59 tasi o‘tadi; `demo_otp`, `login_gate` (2 ta) va `support` testlari bu o‘zgarishdan oldin ham yiqilgan.
- 2-bosqich: maketdagi 12 ekran emulyator suratlari bilan bittalab solishtirildi. Natijada:
  - bosh sahifa sarlavhasi kontent bilan birga aylanadi;
  - neon yurak logotip, qo‘ng‘iroqda o‘qilmagan xabar nuqtasi;
  - to‘ldirilgan neon ikonkali plitkalar;
  - “Yangiliklar · Barchasi” va alohida sahifa; “Foydali tavsiyalar” ham alohida sahifada;
  - kartalarda va sanatoriya sahifasida sevimlilar (yurak) tugmasi — faqat qurilmada saqlanadi;
  - tariflar sahifasi “Xonalar & Tariflar”, tugma “Tanlash”;
  - “Faol · Bronlarim” sarlavhasi;
  - quloqchinli neon robot, neon to‘lqinli bildirishnomalar fonida neon qo‘ng‘iroq;
  - yordam xizmatida “Yangi murojaat” kartasi;
  - ekran pastiga yopishgan pastki menyu;
  - fonda diagonal nur chiziqlari, kartalarda yuqori qirrasi yorug‘ shisha chegara.
- Hali qayta qurilmagan va emulyatorda tekshirilmagan ekranlar: QR vaucher, bron tafsilotlari, yordam chati. Ular uchun haqiqiy bron yoki murojaat ma’lumoti kerak.
- Imzolangan release APK hali yig‘ilmagan: buning uchun `key.properties` va release kaliti kerak.

## 2026-11-05 Xabarlar, Xonalar bandligi kalendari va Yangiliklarni o‘chirish tuzatishlari

- **Yangilik va maqolalarni o‘chirish**:
  - `DELETE /superadmin/articles/:id` rasmiy OpenAPI hujjatiga va backend controlleriga ulandi.
  - Veb UI qismida (`packages/ui/src/articles.tsx`) agar backend yangilanishi davomida 404 yoki kutilmagan holat yuz bersa, avtomatik ravishda `PATCH status: 'ARCHIVED'` fallback mexanizmi ishlaydi va ro‘yxatdan bir zumda o‘chiriladi.
  - Maqolalar ro‘yxati API (`GET /superadmin/articles`) arxivlangan maqolalarni filtrlab, faqat faol qoralama va e’lonlarni chiqaradi.
- **Xonalar bandligi kalendari ("14 kunlik xona bandligi")**:
  - Bekor qilingan (`CANCELLED`), muddati o‘tgan (`EXPIRED`), no-show (`NO_SHOW`) yoki to‘lanmagan bronlar xonani band ko‘rsatib qolishi muammosi to‘liq tuzatildi.
  - `GET /partner/sanatoriums/:id/inventory` chaqirilganda, backend avtomatik ravishda muddati tugagan holdlarni deaktivatsiya qiladi va faqat to‘langan (`CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`) hamda faol ta’mir (`MAINTENANCE`) bloklarini xonaga biriktiradi.
  - Kalendar dizayni to‘liq yangilandi:
    - Haftaning kunlari o‘zbek tilida (`Dush`, `Sesh`, `Chor`, `Pay`, `Jum`, `Shan`, `Yak`) va sana ko‘rsatilishi.
    - Bugungi sana (`Bugun`) yorqin yashil hoshiya va badge bilan ajratiladi.
    - Tezkor navigatsiya tugmalari («Bugun», «← 7 kun», «7 kun →») va sana tanlagich.
    - Xona qatorlarida xona turi nomi (`Standart`, `Lyuks` va hk.) ko‘rsatiladi.
    - Kataklar zamonaviy yumaloq pill shakliga o‘tkazildi: `B` (yashil — to‘langan band), `K` (sariq — to‘lov kutilmoqda), `T` (kulrang — ta’mir), `·` (bo‘sh). Har bir katakka boy tooltip (mijoz ismi, bron raqami) qo‘shildi.
- **Xabarlar bo‘limi ("Xabarlar va e’lonlar")**:
  - Superadmin yoki xodim xabar/e’lon yuborganida xabar chiqmay qolishi muammosi bartaraf etildi.
  - Backendda `GET /messages` endi `box=sent` (yuborilganlar) va `box=inbox` (kelganlar) yo‘nalishlarini to‘liq qo‘llab-quvvatlaydi.
  - Xabarlar sahifasida ikkita qulay tab qo‘shildi: «Yuborilgan e’lonlar va xabarlar» hamda «Kiruvchi xabarlar».
  - Superadmin uchun avtomatik ravishda yuborilgan e’lonlar ro‘yxati ochiladi. Yangi xabar yuborilganda, ro‘yxat bir zumda yangilanib, eng yuqorida ko‘rsatiladi.
  - Har bir yuborilgan xabarda qabul qiluvchilar soni, qancha xodim o‘qigani va qabul qilgani haqidagi hisobot ko‘rinadi.

## 2026-11-05 Portal dizayni, Telegram chat, to‘lovlar va boshqaruv yangilanishi

- **Foydalanish yo‘riqnomasi va Mening hisobim**:
  - «Mening hisobim» bo‘limi zamonaviy Profile Hero banner, rollar va faol qurilmalar kartalari bilan yangilandi.
  - «Foydalanish yo‘riqnomasi» kengaytirildi: qidiruv, toifalar (Xavfsizlik, Bronlar, Moliya, Jamoa, Aloqa) va bosqichma-bosqich amaliy ko‘rsatmalar qo‘shildi.
- **Telegram uslubidagi Yordam xizmati (Chat)**:
  - Yordam xizmati va murojaatlar to‘liq Telegram Web dizayniga o‘tkazildi: chapda chatlar ro‘yxati, suhbatdosh avatari, kiruvchi/chiquvchi xabar pufakchalari, vaqt va o‘qilganlik belgilari, hamda to‘g‘ridan-to‘g‘ri inline javob yozish maydoni.
- **Yangiliklar bo‘limi**:
  - Yangilik yoki maqolani butunlay o‘chirish uchun «O‘chirish» tugmasi va backend API (`DELETE /superadmin/articles/:id`) qo‘shildi.
- **To‘lovlar va sana filtrlari**:
  - To‘lovlar ro‘yxatida to‘lov kutilayotgan (`CREATED`, `PENDING`) holatlar olib tashlandi, faqat muvaffaqiyatli yakunlangan to‘lovlar chiqariladi.
  - Sanani belgilash uchun zamonaviy dizayn va tezkor sana tugmalari («Bugun», «7 kun», «30 kun», «Bu oy») joriy etildi.
  - TezCheck to‘lov shlyuzi holati zamonaviy dashboard indikatorlari bilan qayta ishlandi.
- **Reklama oynasi**:
  - Reklama bo‘limidagi ortiqcha telefon maketi («Ilovadagi ko‘rinish») olib tashlandi.
- **Sanatoriyalar selektori**:
  - Yuqori qatordagi sanatoriya tanlash menyusi faqat kerakli bo‘limlarda (`bronlar`, `xonalar`, `jamoa`, `bugungi ishlar`) ko‘rinadigan qilindi.
  - «Barchasi» opsiyasi qo‘shildi. «Barchasi» tanlanganda «Jamoa» bo‘limida barcha sanatoriyalarning direktor, resepshn va hisobchilari umumiy ro‘yxatda chiqadi.

## 2026-11-05 Dashboard, Hisobot va Amallar tarixi yangilanishi

- **Dashboard va hisobotlar filtri**:
  - Dashboard statistikasida va "Bronlar holati" grafigida muddati o‘tgan (`EXPIRED`), bekor qilingan (`CANCELLED`) yoki to‘lov kutilayotgan bronlar chiqarilmaydi; faqat to‘langan (`CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`) bronlar ko‘rsatiladi.
  - Excel (`.xlsx`) va CSV hisobot eksportlarida to‘langan bronlar ro‘yxati (mijoz ismi, telefon, sanalar, summa) aniq va o‘qish oson shaklda taqdim etiladi.
- **Amallar tarixi (Audit log) filtri**:
  - Amallar tarixi sahifasidagi ortiqcha yozuvlar olib tashlandi; endi faqat parollar yangilanishi/tiklanishi (`auth.password_changed`, `staff.password_reset`) hamda resepsion qo‘shilishi va tasdiqlanishi (`staff.invited`, `staff.approved`) ko‘rsatiladi.
  - Amal nomlari o‘zbek tilida aniq ifodalandi ("Xodim paroli tiklandi", "Parol yangilandi", "Resepsion qo‘shildi", "Resepsion tasdiqlandi").

## 2026-11-03 Render backend va TezCheck integratsiyasi

- **Render Backend (`https://sihhat-api.onrender.com`)**:
  - `apps/api/src/common/config.ts` da TezCheck sozlamalari yo'qligi sababli Render bootstrap vaqtida sodir bo'lgan crash bartaraf etildi.
  - API jonli va `https://sihhat-api.onrender.com/catalog/sanatoriums` 200 OK qaytarmoqda.
- **TezCheck to'lov integratsiyasi**:
  - Vercel/Next.js API yo'li (`apps/superadmin-web/app/api/payments/quick-checkout/route.ts`) ishga tushirildi.
  - Test kassa orqali hisob yaratish va TezCheck checkout havolasini generatsiya qilish muvaffaqiyatli sinovdan o'tdi.
- **Android APK v0.1.1**:
  - Yangi versiya yig'ilib jismoniy qurilmaga o'rnatildi hamda veb-saytga joylashtirildi.

| Bosqich | Holat | Dalil |
| --- | --- | --- |
| B0 — poydevor | Lokal tekshiruv o‘tdi | NestJS, PostgreSQL 18.6, lokal bazaga 12 migratsiya; 2026-10-10 toza scratch bazada ham barcha 12 migratsiya, exclusion va 4 ledger guard tekshirildi |
| B1 — hisoblar va ruxsatlar | Lokal tekshiruv o‘tdi | MFA, OTP, tenant, bloklash, CSRF va telefon almashtirish; superadmin 2 soat, direktor/resepsion 4 soat faolsiz bo‘lsa server sessiyani rad etadi |
| B2–B8 — backend domenlari | Asosiy lokal oqimlar amalga oshirildi va tekshirildi | Anketa, moderatsiya, xona/narx/bron, Payme va Tezcheck adapterlari, ledger, refund/payout, billing va aloqa APIlari |
| B9 — katalog, hisobot va AI | Katalog/hisobot, FAQ, Gemini va AI sarfi hisoboti mavjud | Haqiqiy Gemini javobi tekshirildi; rozilik, shaxsiy ma’lumot niqobi, kunlik limit, token/model/davr bo‘yicha sarf, sozlangan narxlar bilan USD taxmini va fallback bor |
| B10 — backend qabul | Lokal qabul to‘plami o‘tdi; tashqi tekshiruv cheklovlari quyida | 2026-10-14 PostgreSQLda 111/111 test, skipped/xato 0; sihhat_testda 14 migratsiya qo'llangan; oldingi scratch, OpenAPI va backup dalillari quyida |
| F1/F2 — saytlar | APIga ulangan sahifalar va 4+ surat galereyasi | Ikkala Next.js buildi, TypeScript; yangi surat yuklash/tartiblash brauzer testi 1/1, avvalgi umumiy to‘plam 11/11 |
| Telegram — xodimlar boti | Kod, lokal worker va rasmiy API ulanishi tayyor | Egasi superadminining hisobi bog‘langan; mijoz yordam xabari va bot javobi bir suhbatga tushishi lokal backend testida tekshirildi |
| F3 — Android | Yangi UI/SMS kirish, 9 raqamli maydon/inline xato, yagona ikonkalar, reklama/admin tanlovi, offline katalog/profil/rasm va bron/QR, debug preview | 2026-10-10 Flutter analyze xatosiz; 61/61 unit/widget test. Oldingi Samsung tekshiruvida ikki force-stop va API so‘rovlari bloklangan offline bron/QR tekshirildi; Hostra HTTPS API tayyor, mavjud debug APK lokal APIga bog‘langan |
| R1 — real pilot | Gemini, Eskiz va Tezcheck rekvizitlari olindi; pilot to‘liq emas | Gemini ulandi, Eskiz standart SMSi yetib keldi; 2026-10-08 Tezcheck signed o‘qishida kassa active/accepts_payments=true. Hostra HTTPS va panel MFA kirishi tekshirildi; haqiqiy OTP, direct merchant to‘lovi/webhook, push va real sanatoriya piloti qolgan |

## 2026-10-15 internet orqali demo kirish va APK

- Android versiyasi **0.1.1+2**. Imzolangan demo build uchun
  `npm run mobile:demo` va `ilova/Sihhat-uz-demo-0.1.1.apk` yo‘li qo‘shildi;
  builddagi versiya `pubspec.yaml` va APK manifestida solishtiriladi.
  Demo kod faqat aniq build flagi va HTTPS `/demo-api` uchun ko‘rsatiladi.
  Kichik ekranda telefon maydoni ko‘rinishi saqlandi.
- Hostra release `20261015T075745Z-demo-e8e336c7aeee` faollashtirildi.
  Demo PostgreSQL **16.15** alohida private klaster/socketda va
  `sihhat_demo` bazasida ishlaydi; production database rekvizitlari demo
  jarayoniga berilmaydi. Server paketi Ubuntu ARM64 rasmiy arxividan olinib,
  imzolangan indeks va SHA-256 tekshirildi. Demo bazaga **14 migratsiya**
  qo‘llandi; faqat synthetic demo katalog yaratildi, login/parolli staff
  hisoblari yaratilmagan.
- `sihhat-demo-db` va `sihhat-demo-api` PM2da ishlaydi. Demo API loopback
  `4100`, tashqi yo‘l **`https://sihhat.uz/demo-api`**. Private `demo-media`,
  alohida AUTH/MFA kalitlari; haqiqiy SMS, merchant, AI va Telegram kalitlari
  yo‘q. Staff/admin/hamkor APIlari va cookie sessiyasi rad etiladi;
  `Cache-Control: no-store`, bir martalik challenge va urinish limiti bor.
- Ichki staging va jonli yo‘llarda **17 tekshiruv** o‘tdi. Asosiy API,
  worker va Telegram jarayonlari qayta ishga tushirilmadi. HTTPS orqali
  **16 tekshiruv**: readiness, demo katalog, kod olish, noto‘g‘ri/to‘g‘ri
  kod, faqat mijoz sessiyasi, qayta ishlatilgan kodning rad etilishi,
  logout va production APIga demo token bilan kirishning rad etilishi.
  SMS yuborilmadi, haqiqiy to‘lov sinalmadi.
- Lokal PostgreSQLda backend **113/113**, mobil analyzer xatosiz va
  **62/62** unit/widget test, barcha workspace TypeScript tekshiruvi,
  ikkala web panelning production buildi o‘tdi. Bu APKning yangi jismoniy
  qurilmadagi qabul dalili yoki rasmiy SMS/to‘lov provider qabuli emas.
- Source va yo‘riqnoma Gitga, APK esa GitHub Releasesga tarqatiladi;
  signing kalitlari, demo hisoblar, `.env`, `.local`, database/media va
  buildlar Git tarixiga kiritilmaydi. [APK yo‘riqnomasi](../ilova/README.md).
  Private dalillar: `.local/hostra/demo-build.json`, `demo-activation.json`,
  `.local/releases/demo-https-check.json`.

## 2026-10-14 alohida panel yo'llari va kirish himoyasi

- Jonli [superadmin](https://sihhat.uz/superadmin) va
  [hamkorlar](https://sihhat.uz/hamkorlar) alohida login shakllarini ochadi.
  Adminning MFA maydoni majburiy, hamkorlar shaklida u yo'q. Ikkala panel
  va `/bookings` ichki havolalari ommaviy HTTPS orqali **200**; API base
  `https://sihhat.uz/api`, readiness **200**.
- `Portal` navigatsiyasi tanlangan panel prefiksini menyu, brand havolasi,
  query, reload va orqaga yurishda saqlaydi. Lokal brauzer **8/8**, yo'l
  testlari **2/2**, workspace TypeScript tekshiruvi o'tdi. Mock sessiyali
  UI testida boshqa rol bilan sidebar ochilmaydi va panel APIlari so'ralmaydi.
- Lokal PostgreSQLda backend **111/111**, skipped/xato **0**; **14**
  migratsiya qo'llangan. Ro'yxatdan o'tgan barcha superadmin API amallari
  anonim sessiya uchun **401**, faol direktor va mijoz uchun **403** bilan
  rad etildi. Soxta rol headerlari, soxta cookie va WEB/MOBILE tokenini
  boshqa kanalga o'tkazish vakolat bermadi. Serverdagi auth va controller
  source fayllari lokal tekshirilgan **16** fayl bilan SHA-256 bo'yicha mos.
- Jonli Chromiumda haqiqiy superadmin parol/MFA bilan kirdi: `me` va
  superadmin ro'yxati **200**. MFA'siz kirish **401 / MFA_REQUIRED**, avval
  ishlatilgan kod **401 / MFA_INVALID**. Cookie hosti `sihhat.uz`, access va
  refresh Secure/HttpOnly/SameSite=Lax. CSRF yo'q/noto'g'ri yoki begona
  Origin bilan activity **403**, haqiqiy CSRF va asosiy Origin bilan **201**.
  Logout **201**, undan keyin superadmin API **401**. Bu jonli admin/anonim
  tekshiruv; direktor/mijoz haqiqiy production hisoblari yaratilmadi.
- Runtime CORSga faqat aniq `https://sihhat.uz` origini qo'shildi. Release
  `20261014T101310Z-panel-paths-d11af516e1a8` alohida papkada build qilindi,
  ichki `127.0.0.1:3101`da panel/proksi va ruxsatsiz kirish tekshirildi.
  Birinchi cluster reload readinessga yetmadi; eski release va runtimega
  avtomatik qaytish muvaffaqiyatli o'tdi. Next'ni alohida child processda
  boshlaydigan ikkala web wrapper aniq PM2 **fork** rejimiga o'tkazildi;
  port bo'shagandan keyin yangi jarayon ro'yxatdan o'tkazilib, release
  faollashtirildi va PM2 state saqlandi. Beshta xizmat online; domen va
  Telegram worker jarayonlari o'zgarishsiz qoldi.
- Private dalillar `.local/hostra/panel-runtime-before.json`,
  `panel-paths-first-activation.json`, `panel-paths-activation.json` va
  `panel-paths-live.json`da. Lokal kirish fayli yangi panel havolalarini
  ishlatadi; credentiallar public/Gitga kiritilmadi. Database/media,
  merchant, SMS va Android release bu panel o'zgarishida almashtirilmadi.
  [Ishga tushirish tartibi](HOSTRA.md).

## 2026-10-13 Hostra MFA kirish fayli

- Harfli MFA ulash kaliti bilan joriy raqamli kod chalkashmasligi uchun
  private `HOSTRA_KIRISH.html`da **6 raqamli kod** darhol ko'rsatiladi.
  Telefon sozlash kaliti alohida yopiq bo'limda; kod uchun alohida nusxalash
  tugmasi bor. `npm run hostra:access` sir saqlamaydigan templatedan shu
  private HTMLni qayta yaratadi.
- SSH orqali lokal/server kirish fayllari, bazadagi parol va shifrlangan
  MFA mosligi tasdiqlandi. Login, parol va MFA kaliti o'zgartirilmadi.
- Chrome'da kod ko'rinishi, yopiq setup, ikkala copy usuli va oltita vaqt
  qadamida backend bilan moslik **6/6**; tashqi HTTP so'rov **0**.
  Shu fayl yaratgan kod bilan haqiqiy Hostra HTTPS login **201**, `me` **200**,
  takror kod **401 / MFA_INVALID**, logout **201**. Dalillar private
  `.local/hostra/mfa-diagnostics.json` va `mfa-verification.json`da.

## 2026-10-13 Hostra deployini davom ettirish

- Amaldagi hosting **Hostra** ekani private deploy arxivi va SSH ulanish
  helperidan aniqlandi. Railway yozuvlari oldingi platforma tayyorlovidir.
- Hostra PostgreSQL account socketi va Redis socketi aniq platforma bilan
  qabul qilinadi; umumiy production loopback cheklovlari saqlanadi.
  Tasdiqlanmagan SMS uchun `SMS_ADAPTER=disabled` OTP/telefon o'zgartirishni
  database yoki providerga murojaatsiz 503 bilan yopadi. **9/9** konfiguratsiya
  tekshiruvi o'tdi; bu hosting/provider qabuli emas.
- `hostra:package` source uchun sir tekshiruvi, fayllar allowlisti,
  arxiv ro'yxati tekshiruvi va SHA-256 manifestini qo'shadi. APK,
  database/media, `.env`, `.local`, kesh va lokal buildlar yuborilmaydi.
- SSH host key bilan ulanish tasdiqlandi. Release
  `20261013T143417Z-9763a12e208f` private server papkasiga yuklandi,
  arxiv SHA-256 tekshirildi; **182 fayl**, **2 994 397 bayt**.
  Node **24.15.0**, serverdagi `npm ci`, API/ikkala web buildi, production
  preflight, **14 migratsiya**, private backup va production bootstrap o'tdi.
- Media public rootdan tashqaridagi **0700** persistent XFS papkada,
  fayllar **0600**; bu variant faqat aniq Hostra path bilan qabul qilinadi.
  Socket/media/SMS konfiguratsiya testlari **9/9** o'tdi.
- [Admin](https://sihhat-admin-mirsaid2028.wwwz.uz) va
  [hamkorlar](https://sihhat-mirsaid2028.wwwz.uz) HTTPS **200**;
  ikkala `/api/health/ready` va katalog **200**. API base: hamkorlar `/api`.
  Login/MFA **201**, Secure/HttpOnly cookie, `me` **200**, CSRF tokensiz
  logout **403**, haqiqiy CSRF bilan **201**, logoutdan keyin **401**.
- Beshta PM2 xizmat ishlaydi. Telegramning past memory limiti qayta
  registration bilan **384M / 40000 ms**ga tuzatildi; keyingi **97 soniya**da
  restart **0**, yangi error log **0**. Bot autentifikatsiyasi **200**, webhook
  yo'q. Lokal boshqariladigan Telegram worker to'xtagan.
- SMS OTP **503 / SMS_DISABLED**; SMS yoki haqiqiy pul operatsiyasi
  bajarilmadi. Android debug APK alohida lokal sozlamasini saqlaydi.
  Secret scan **445 fayl**, moslik **0**. Rekvizit/MFA va barcha dalillar
  `.local/hostra`da; public papka/Gitga kiritilmadi. GitHubga push yo'q.
  [Hostra runbook](HOSTRA.md).

## 2026-10-10 Web UI — ko‘rib chiqish namunalari

- `UI/web` papkasi: **26 ta amaldagi ekran** va **32 ta yangi dizayn PNGsi**.
  Superadmin, direktor va hisobchi; barcha asosiy bo‘limlar, login/MFA,
  Mashhur tick, reklama previewi, moliya, xabar/vazifa/yordam va hisobotlar.
  Qo‘shimcha bron tafsiloti, profil tahriri, tungi dashboard va 390 px
  login/dashboard/bron holatlari bor.
- [Galereya](../UI/web/index.html)da rol/qidiruv filtrlari, yonma-yon
  taqqoslash, 1:1 zoom, oldingi/keyingi, Esc va PNG yuklash. Interaktiv
  HTML/CSS namuna, lokal shrift/ikonka/logo/illyustratsiya va
  [UI tekshiruvi](../UI/web/REVIEW.md) shu papkada.
- Amaldagi React UI faqat shu headless brauzerda namunaviy API javoblari
  bilan suratga olindi. Live login/MFA, mijoz ma’lumoti, bank rekviziti va
  demo hisoblar ishlatilmadi; APIga o‘zgartirish yuborilmadi. Oddiy API,
  ikkala panel va telefon sozlamalari almashtirilmadi.
- Yangi maketlar **amaldagi React panellariga hali ko‘chirilmagan**.
  Artefakt/galereya tekshiruvi production yoki haqiqiy provider qabuli emas.
  `UI/web/tools/render.cjs --all`: **58/58 PNG** to‘liq dekodlandi;
  amaldagi 26 ekran va yangi 32 ekran suratga olishda JS xato,
  yo‘qolgan rasm va sahifa gorizontal overflowi **0**.
- Galereya 1440×1000 va 390×844da tekshirildi: 32/26 ekran soni, qidiruv,
  rol filtri, juft rasm, 1:1, oldingi/keyingi va Esc ishladi. Namunadagi
  Mashhur tick, profil/tahrir navigatsiyasi, bron holati filtri, forma oynasi,
  inventar tablari, ko‘rinish tugmasi va telefon menyusi ishladi.
  Private dalillar `.local/web-ui*-validation.json`da.
- `offline-check.cjs`: galereya/namuna **file:** protokolida, internet
  o‘chiq holatda ochildi; lokal shrift/rasmlar va juft taqqoslash ishladi.
  `npm run check:secrets`: **385** fayl, **21** private qiymat, moslik **0**;
  `git diff --check` o‘tdi.

## 2026-10-10 Telefon maydoni, logo, reklama va admin tanlovi

- Login maydonida `+998` doimiy prefiks, milliy raqam aynan 9 xonali;
  kam/ortiqcha raqamda SMS so‘rovi yuborilmaydi va maydon tagida xato chiqadi.
  Formatlangan `+998` raqamni paste qilish ishlaydi. Login rasmiga asl
  `SihhatLogo` qo‘yildi.
- Bosh sahifaning navigatsiyasi boshqa menyular bilan bitta Lucide ikonka
  ro‘yxatini ishlatadi. Home qidiruv, banner, shortcut, karta, yangilik va
  reklama ikonkalarida ham yangi vektor uslubi qo‘llanadi.
- HOME reklama mashhur sanatoriyalar joyini egallaydi. Reklama yo‘q,
  kutilmoqda yoki xato bo‘lsa shu joyda tanlangan sanatoriyalar turadi.
  Ikki blok bir paytda ko‘rsatilmaydi; eski avtomatik home kesh invalidatsiya
  qilindi, offline katalogda faqat admin belgilagan profillar fallback bo‘ladi.
- Superadmin **Sanatoriyalar → Mashhur** ustunidagi tick orqali tanlovni
  saqlaydi. `featuredOnHome` dastlab false; faqat faol/public revisionli
  tanlangan profillar chiqadi. Tanlov version bilan himoyalangan, auditga
  yoziladi, customer va direktor o‘zgartira olmaydi. Bosh sahifa ro‘yxati
  katalogning birinchi 100 natijasi va oldingi 6 ta karta bilan cheklanmaydi.
- `npm run mobile:check -- --format`: analyzer xatosiz, **61/61** unit/widget
  test. `npm test`: **100/100**, skipped/xato **0**. Yangi API testi tanlov,
  untick, version conflict, ruxsat, pausadagi profil va 100-natijadan keyingi
  tanlangan profillarni tekshiradi; uning vaqtinchalik profillari tozalanadi.
- `npm run check`, API va ikkala Next.js buildi o‘tdi. OpenAPI yangilandi.
  `npm run db:migrate` lokal va test bazasiga 12-migratsiyani qo‘lladi;
  `db:migrations:verify` toza scratch bazada **12/12** migratsiya, inventar
  exclusion va **4** ledger guardni tekshirdi.
- Izolyatsiyalangan `sihhat_test` bazasida yangi Playwright tekshiruvi
  **1/1** o‘tdi: saqlash xatosida tick rollback va inline xato, tickni yoqish,
  browser reload, home feedga kirish va untickdan keyin yo‘qolish. Oldingi
  barcha browser testlari bu o‘zgarishda qayta bajarilmadi. Fixture yopildi,
  odatdagi lokal API va yangi ikkala panel qayta ishga tushirildi.
- Bosh sahifaning bo‘sh holat matni va telefonda katta chiqqan search ikonka
  o‘lchami yakunlangach analyzer yana xatosiz, mavjud home widget testlari
  qayta **8/8** o‘tdi. Search glyph **24×24 dp** ekanligi va menyuga o‘tib
  bosh sahifaga qaytganda yagona ikonka ro‘yxati saqlanishi tekshirildi;
  umumiy **61/61** tekshiruvi yuqorida.
- Manba siri tekshiruvi: **304** fayl, **21** private qiymat, moslik **0**.
  APK: **57** bayt namunasi, moslik **0**. Bu lokal debug/simulator dalili;
  production yoki rasmiy provider qabuli emas. GitHubga push qilinmadi.
- Yakuniy oddiy `lib/main.dart` ARM64 debug APK: build
  `2026-10-10T05:21:25.581Z`, API `http://127.0.0.1:4000`, demo OTP UI.
  `apk/sihhat-uz-preview.apk` va `.local/releases` nusxalari bir xil,
  SHA256 `0004a6a90a33ced7eeb049db8465cd04c05a9e7c237eacd1fb48cfda95c1817c`.
  Samsung **SM-A165F**ga `adb install -r` bilan o‘rnatildi:
  `lastUpdateTime=2026-10-10 10:22:39`, MainActivity ochildi, jarayon faol,
  USB `tcp:4000` reverse tiklandi. Hisobot `.local/ui-install-20261010`da.
- Yakuniy APK telefonda tungi rejimda ham tekshirildi: Bronlar → Bosh
  sahifa va Sanatoriyalar → Bosh sahifa qaytishlarida yangi navigatsiya
  ikonkalarining bir xil uslubi saqlandi. Home qidiruv ikonkasining o‘lchami
  mos, reklama mashhur sanatoriyalar joyida ko‘rindi; ekran dalillari
  `.local/ui-install-20261010/home-night-updated.png` va
  `catalog-night-updated.png`da.

## 2026-10-10 Dastlabki Android UI — Flutterda joriy etildi

- Qamrov: Android ichki sahifalari va telefon/SMS kirish.
  [UI galereyasi](../UI/index.html) va 10 ta PNGda jami 30 ekran holati
  tayyorlandi. Uslub amaldagi yashil palitraga asoslangan.
- Katalog/filtr, tarif/galereya/kelish ma’lumoti, ikki bosqichli bron,
  to‘lov kutilishi va tasdiq/QR, bronlar/sharh, AI roziligi/suhbat,
  profil/telefon, yordam, bildirishnoma/yangilik va SMS kirish maketlari bor.
  Kunduzgi va tungi ko‘rinish namunalari kiritilgan.
- Built-in ImageGen ishlatildi; to‘liq prompt va reference ma’lumotlari
  [prompts.json](../UI/prompts.json)da. [Dizayn tavsiyalari](../UI/DESIGN_GUIDE.md)
  Flutter/Tailwind farqi va yagona outline ikonka uslubini tushuntiradi.
- Tekshiruv: 10/10 PNG to‘liq dekodlandi, har biri 1536×1024; 30 holat
  manifestga mos. Galereya linklari va JS sintaksisi, 1440×1000 desktop
  hamda 390×844 telefon brauzer ko‘rinishi, filtrlar, preview, navigatsiya,
  1:1 zoom va Esc o‘tdi; gorizontal overflow/pageerror 0.
  `npm run check:secrets`: 292 manba fayli, 21 private qiymat, moslik 0.
  `git diff --check` o‘tdi. Artefakt sinovi Android runtime sinovi emas.
- Uslub katalog/filtr, sanatoriya/tarif/surat/shartlar, sana/bron/to‘lov/QR,
  bronlar/sharh, AI, profil/telefon, yordam, bildirishnoma/yangilik va
  telefon/SMS sahifalariga Flutter widgetlari bilan joriy etildi.
  `concept_ui.dart` umumiy mavzu/sahifa/karta/pastki amal/OTP komponentlarini
  beradi. Manrope/DM Sans shriftlari va Lucide vektor ikonkalar lokal
  assetlardan olinadi; litsenziyalari `apps/mobile/assets/licenses`da.
  Bosh sahifaning avvalgi ko‘rinishi saqlangan.
- Mobil tekshiruv: `npm run mobile:check -- --format` — 39 Dart fayli
  formatlangan, Flutter analyzer xatosiz va **59/59** unit/widget test
  o‘tdi. Yangi sinovlar narx oralig‘i va barcha sharoitlarni to‘liq offline
  katalogda sahifalashdan oldin qo‘llash, OTP paste/raqam filtri va keyingi
  chiqish sanasini talab qiladigan kalendarni tekshiradi. Kichik ekran/
  katta matn, kunduzgi/tungi rejim, sessiya va offline bron/QR regressiyalari
  ham o‘tdi.
- Joriy `npm run check:secrets`: **303** manba fayli, **21** private qiymat,
  moslik **0**. Bu lokal UI dalillari; provider/production qabuli emas.
  Fayllar lokal saqlanadi, GitHubga push bajarilmadi.
- `npm run mobile:preview` oddiy `lib/main.dart`dan Android **ARM64 debug**
  APK yig‘di: API `http://127.0.0.1:4000`, demo OTP UI yoqilgan. APKda
  **57** maxfiy qiymat bayt namunasi tekshirildi, moslik **0**.
  `apk/sihhat-uz-preview.apk` va `.local/releases/sihhat-uz-preview.apk`
  SHA256: `a466dbdff9eeb8abbb622cbe11c8ea4fe8931ebbccd90ec66f21912768c2cd20`.
  Nusxalar bir xil; APK va private dalillar Gitdan chiqarilgan.
- Lokal PostgreSQL tiklanishi yakunlandi, API `/health/ready` **200**.
  Samsung **SM-A165F**ga `adb install -r` orqali ma’lumotlarini saqlab
  o‘rnatildi. Qurilmada `lastUpdateTime=2026-10-10 09:41:14`,
  `uz.sihhat.sihhat_mobile/.MainActivity` ochilishi **Status: ok**,
  jarayon faol va USB `tcp:4000` reverse sozlangan.
  Build/o‘rnatish hisoboti va ekran dalillari `.local/ui-install-20261010`da.
- Qurilmada sessiya saqlanib, qayta SMSsiz bosh sahifa va yangi katalog
  ochildi. Kunduzgi va tungi katalog, rasmlar, shrift/ikonkalar va
  navigatsiya ekran orqali tekshirildi. Kunduzgi root sahifalarida yashil
  fon ustidagi status/navigation belgilari qorayib ketishi tuzatildi;
  yakuniy APKda oq belgilar tasdiqlandi. Tuzatishdan keyin analyzer
  xatosiz, mavjud `appearance_test.dart` + `design_test.dart` **7/7**.
  Telefonning avvalgi tungi rejimi qaytarildi. Yakuniy ekran dalillari
  `home-day-final.png`, `catalog-day-final.png`, `catalog-night-final.png`.

## 2026-10-08 Kutubxonalar va lokal APK papkasi

- [README](../README.md#kerakli-dasturlar-va-kutubxonalar)ga Node/npm,
  PostgreSQL, PowerShell, Flutter/Dart, Android SDK/JDK, tekshiruv vositalari,
  API/web/Flutter kutubxonalari va ularni o‘rnatish buyruqlari yozildi.
  Birinchi startup tartibi ikkala web buildi va `local:start`ni ham qamraydi.
- Joriy oddiy `lib/main.dart` buildning nusxasi
  `apk/sihhat-uz-preview.apk`ga joylandi: **116 600 681 bayt**, Android ARM64
  debug, API `http://127.0.0.1:4000`, lokal demo OTP oynasi. Telefon uchun
  ishlayotgan lokal API va USB reverse talab qilinadi; bu production release emas.
- Nusxa SHA256si build hisobotidagi asl faylga mos:
  `4bd86139a3b9dd4d4c718d9ff843d334de711b7d3e75d0c3db3ccf7e2f9ffef3`.
  Aynan shu nusxa uchun **57** credential bayt namunasi tekshirildi,
  maxfiy ma’lumot mosligi **0**. `npm run check:secrets`: **278** manba
  fayli, **21** private qiymat, moslik **0**.
- `/apk/` `.gitignore` va `.railwayignore`ga kiritildi; `git check-ignore`
  APK chiqarilganini tasdiqladi, `git ls-files -- apk` bo‘sh.
  `git diff --check` va `npm run railway:check` o‘tdi.
  GitHubga push va yangi Railway deployment bajarilmadi.

## 2026-10-08 Railwayga tayyorlash va lokal ishga tushirish

- `.railway/railway.ts`: API, domen worker, Telegram, superadmin va
  hamkorlar paneli; PostgreSQL, Redis, private S3 bucket va MFA volume.
  Root npm workspaces va Node 24.15.0; panellar Railway `PORT`ini oladi,
  IPv4/IPv6 interfeysi, API pre-deployda konfiguratsiya + migratsiya.
  Bitta Telegram replika, overlap 0 va draining 30 soniya. Source upload
  alohida; GitHubga avtomatik push yo‘q. [.railwayignore](../.railwayignore)
  sirlar, keshlar, signing va buildlarni chiqaradi.
- Production konfiguratsiyasi noto‘g‘ri HTTPS originlar, localhost
  PostgreSQL/Redis/S3, tasdiqlanmagan OTP, bo‘sh kassa va tanlangan HTTP
  adapterining yetishmagan URL/tokenini rad etadi. `TRUST_PROXY=private`
  bilan login/OTP limitlari private proksi ortidagi mijoz IPsiga tegishli;
  soxta oldingi public hop olinmaydi. Oddiy lokal standart `none`.
- `npm test`: alohida `sihhat_test`da **99/99**, xato/skipped **0**.
  Shu jumladan production sozlamalari va proksi orqali ikki mijoz IPsi.
  API/ikkala Next.js buildi, barcha workspace TypeScript tekshiruvlari va
  `npm run railway:check` o‘tdi. Oldingi, ishlatilmagan `codex` npm paketi
  olib tashlandi; `npm audit` va runtime auditida **0** zaiflik.
- Toza `sihhat_migration_check_1791473019003_aeef8fd5` lokal bazada
  **11 migratsiya**, xona exclusion va **4 ledger guard** o‘tdi. Oddiy
  `sihhat` ma’lumotlari saqlangan; uning migratsiyalari pending **0**.
- `local:start` beshta xizmatni fon rejimida ochdi. API live/ready,
  katalog, ikkala panel va ularning `/api/health/ready`si **200**.
  Superadmin MFA, Azimshifo direktor va resepshin loginlari **201**,
  uch cookie forward, hisob/katalog **200**, activity **201**;
  yo‘q CSRF va begona origin **403**, logout **201**, revoked sessiya **401**.
  Private dalil `.local/runtime/railway-startup-check.json`da.
- Alohida **3100/3101** `PORT` va `::` sinovida ikki panelning IPv4,
  IPv6, `/api` proksisi va katalogi **200**; noto‘g‘ri port rad etildi.
  Vaqtinchalik jarayonlar yopildi. Bu Railway tarmog‘i bo‘yicha **lokal
  taqlid**, jonli Railway emas. Dalil `.local/runtime/railway-web-smoke.json`da.
- Flutter format o‘zgarishi **0**, analyzer xatosi **0**, **56/56** test.
  Joriy `lib/main.dart` debug APK Samsung SM-A165Fga o‘rnatilib ochildi,
  API `http://127.0.0.1:4000`, USB reverse. APKda **57** maxfiy qiymat
  bayt namunasi, moslik **0**; fayl `.local/releases`da, Gitga kirmaydi.
- Rasmiy Telegram getMe/getWebhookInfo o‘tdi: polling, webhook yo‘q,
  pending **0**. Rasmiy Tezcheck signed o‘qishida kassa **active**,
  **accepts_payments=true**, usullar va balans endpointi ishlaydi,
  tranzaksiya namunasi **0**. Haqiqiy SMS yoki pul to‘lovi yuborilmadi.
- Lokal preflight production uchun tayyor emasligini ko‘rsatadi:
  development/SMS local, DB worker, fayl storage, lokal URLlar;
  Eskiz OTP approved flagi **false**. Haqiqiy Railway environment,
  HTTPS domenlar, shared sirlar, Redis/S3, rasmiy OTP va har sanatoriyaning
  direct merchant checkout/webhook/push/bank qabuli qolgan.
  O‘rnatish tartibi [RAILWAY.md](RAILWAY.md)da. To‘liq Playwright va real
  merchant/payment return qabul sinovi bu ishda qayta bajarilmadi.

## 2026-10-08 Hisobchini tasdiqlashdagi 403

- Lokal API `CORS_ORIGINS` faqat `localhost:3000/3001`ni qamragani uchun
  `127.0.0.1:3000` orqali yuborilgan tasdiqlash `CSRF_INVALID`/403 va
  «Sahifani yangilab qayta urinib ko‘ring» xabari bilan rad etildi.
  Aynan foydalanuvchining kutilayotgan hisobchisida xato qayta tasdiqlandi.
- `.env.example` va private lokal `.env`ga ikkala panelning
  `127.0.0.1` variantlari qo‘shildi; API qayta ochildi. Superadminning
  sayt `/api` proksisi orqali tasdig‘i **201** qaytardi: hisobchi
  `PENDING_APPROVAL`, versiya **1**dan `ACTIVE`, versiya **2**ga o‘tdi.
  Hisob/parol va rol vakolatlari mavjud tartib bo‘yicha saqlanadi.
- Shu oqimda noto‘g‘ri token, yo‘q token va sozlanmagan `3002` porti
  **403** bilan rad etildi. `localhost:3000`dagi haqiqiy token bilan
  faoliyat so‘rovi **201**. CSRF tekshiruvi o‘chirilmagan.
- `npm test`: alohida `sihhat_test` bazasida **88/88**, xato/skipped **0**.
  Hisobchi tasdig‘i, birinchi parol, qat’iy hisobot vakolatlari, tenant
  chegarasi, eksport va bloklash bo‘yicha **6** ssenariy ham o‘tdi.
  Providerlar test adapterlari; bu production yoki merchant qabuli emas.
- Private dalillar `.local/accountant-origin-before.json` va
  `.local/accountant-origin-after.json`da. Lokal `.env` va hisobga oid
  fayllar Gitga kiritilmaydi. Foydalanish tartibi [RUNBOOK.md](RUNBOOK.md)da.

## 2026-10-07 To‘liq lokal qayta ishga tushirish

- PostgreSQL oldingi uzilgan ishidan tiklanib, ulanishlarni qabul qildi.
  `db:local` endi `pg_isready` bilan tayyorlikni 10 daqiqagacha kutadi;
  bazalarni tekshirish shu bosqichdan keyin boshlanadi. Kutish muddati
  tugasa tiklanayotgan server ishlashda qoladi. 11-migratsiya
  `202610070011_accountant_role` lokal `sihhat` bazasiga qo‘llandi.
- API buildi va ikkala Next.js panel buildi o‘tdi. `local:start` API,
  domen worker, Telegram worker, superadmin va hamkorlar panelini fon
  rejimida ochdi; beshta xizmatning barchasi `running`.
- API `/health/live`, `/health/ready`, public katalog va ikkala panel
  **HTTP 200** qaytardi. Saytlarning `/api` proksisi orqali superadmin
  MFA, Azimshifo direktor va resepshin loginlari **201**, joriy hisob/rol
  va sanatoriyalarni o‘qish **200**, logout **201**; bekor qilingan
  sessiyani qayta ishlatish **401**. Maxfiy qiymatlar chiqarilmadi.
- Rasmiy Telegram `getMe`/`getWebhookInfo` tekshiruvi o‘tdi:
  `@sihhat_admins_bot`, polling, webhook yo‘q, pending update **0**.
  Yakuniy tekshiruvda so‘nggi polling **9 soniya**, domen worker heartbeat
  **0 soniya** oldingi edi. Egasi superadmini botga bog‘langan va bloklanmagan.
  Bu ulanish/faollik dalili; xodimning chatdagi barcha amallari qabul sinovi
  alohida tekshiriladi.
- Joriy oddiy `lib/main.dart` **debug** APK Samsung SM-A165Fga o‘rnatilib
  ochildi. API `http://127.0.0.1:4000`, USB reverse va demo OTP UI tayyor.
  APKda **57** maxfiy qiymat bayt namunasi, moslik **0**.
  APK/private kirish fayllari Gitdan chiqarilgan; xizmatlar kompyuter
  va USB ulanishiga bog‘liq. O‘zgarishlar lokal saqlandi.
- Dalillar: `.local/runtime/startup-check-20261007.json` va
  `.local/releases/android-preview.json`. Bu lokal ishga tushirish
  tekshiruvi; real merchant to‘lovi yoki production deployment dalili emas.

## 2026-10-07 Offline bron va Azimshifo panel oqimi

- Bron ro‘yxati, barcha sahifalar, ochilmagan tafsilotlar va tasdiqlangan
  QR xavfsiz telefonda saqlanadi. Hisob/host chegarasi, logoutdan keyingi
  kechikkan javob, uzilgan sync va to‘lovsiz bronning 5 daqiqalik muddati
  qayta tekshirildi. Flutter analyzer xatosiz, **56/56** test; backend
  alohida `sihhat_test` bazasida **82/82**, xato/skipped **0**.
- Samsung SM-A165Fda ikki Android force-stopdan so‘ng yangi jarayonlarda
  sessiya va ikki xonali bron tiklandi. Yakuniy bosqichda barcha API
  so‘rovlari rad etilib, saqlangan bron/QR, katalog va to‘rtta profil rasmi
  ochildi. Wi-Fi/mobil internet o‘chirilmagan; bu haqiqiy qurilmadagi
  boshqariladigan offline transport sinovi. To‘lov lokal simulator,
  rasmiy provider yoki production qabuli emas. Telefonning avvalgi hisobi
  va sozlamalari private nusxadan qayta tiklandi. Dalil:
  `.local/android-recovery.json`.
- Qurilmada katalog rasmlari yangilanganda `setState` callbacki `Future`
  qaytarishi topildi va tuzatildi. Shu holatga widget regressiya testi
  qo‘shildi. Qurilma testi bosh sahifaning eski matni o‘rniga joriy
  `HomeScreen`ni kutadi.
- Lokal `sihhat` bazasida yetishmagan o‘ninchi sessiya migratsiyasi
  qo‘llandi; superadmin loginidagi `P2022`/HTTP 500 bartaraf etildi.
  API buildi va ikkala Next.js panel buildi o‘tdi.
- **Azimshifo** faqat lokal sinov ma’lumotlari bilan panel orqali yaratildi.
  Superadmin direktor tayinladi; direktor profil, 4 surat, private sinov
  hujjati, faol xona va tarif qo‘shib yubordi, resepshin taklif qildi.
  Superadmin resepshin va profilni tasdiqladi. Uchala rolning loginlari,
  xodimlarning birinchi kirishda parol almashtirishi va logoutlari o‘tdi.
  Qoralama/yuborilgan profil katalogda yo‘q, tasdiqlangan profil public
  katalog hamda direktor/resepshin panellarida bor; xususiy rekvizit va
  hujjatlar public javobga chiqmaydi. Bu lokal brauzer oqimi; oldingi
  to‘liq Playwright to‘plami ushbu sanada qayta bajarilmadi.
  Dalil: `.local/azimshifo-panel-check.json`,
  `.local/screenshots/azimshifo/`. Kirish ma’lumotlari faqat `.local`da,
  manba kodiga yoki Gitga kiritilmaydi.
- Oddiy `lib/main.dart` debug preview Samsungga qayta o‘rnatildi;
  API `http://127.0.0.1:4000`, USB reverse, lokal demo OTP flagi.
  SHA-256 `4bd86139a3b9dd4d4c718d9ff843d334de711b7d3e75d0c3db3ccf7e2f9ffef3`.
  APKda yangi hisoblarni ham qamrab olgan **57 maxfiy qiymat bayt namunasi**,
  moslik **0**; `npm run check:secrets`da **21 maxfiy qiymat**, moslik **0**.
  APK va private kirish/nusxa fayllari Gitdan chiqarilgan. Lokal sinov
  to‘lov rejimi tugagach asl `PAYMENT_MODE=tezcheck` qayta tiklandi va API
  shu sozlama bilan ochildi. O‘zgarishlar lokal saqlandi, GitHubga yuborilmadi.

## 2026-10-06 Internetsiz bronlar, 5 daqiqa, bot yordami va galereya

- Mijoz bronlari barcha sahifalari va ochilmagan tafsilotlari bilan xavfsiz
  xotirada saqlanadi. Hisob/API hosti tekshiriladi; offline restartda
  ro‘yxat, xona/mehmon, narx/sana va tasdiqlangan QR ochiladi. Logout va
  hisob almashtirish nusxani tozalaydi; kechikkan javob uni qayta yaratmaydi.
- To‘lovsiz HOLD/PAYMENT_PENDING bronlar yaratilganidan 5 daqiqada,
  CANCELLED/EXPIRED esa darhol mijoz tarixidan olinadi. Shu qoida offline
  nusxaga ham tegishli. Server holdi 5 daqiqagacha; to‘langan/refund qilingan,
  providerda pul olingan yozuvlar va xodim/moliya tarixi saqlanadi.
- Nashr qilingan faol profil abonent bo‘lmasa ham katalogda ko‘rinadi.
  Onlayn quote/bron abonent va to‘lov tayyorligini alohida talab qiladi.
  Lokal **Mirsaid** profili katalogda qayta ko‘rindi; uning ma’lumotlari
  almashtirilmadi. Qoralama/arxivlar ommaviy katalogga kirmaydi.
- Mijoz yordam xabari superadmin botiga matn va bevosita javob tugmasi
  bilan boradi. Botdagi tasdiqlangan javob ayni mijoz suhbatiga saqlanadi.
  Superadmin tanlagan sanatoriya umumiy murojaatlarni yashirmaydi. Android
  suhbatni 5 soniyada va resume paytida yangilaydi; vaqtinchalik xatoda
  ekrandagi suhbat qoladi. Backend testidagi Telegram tashqi transporti fake.
- Panel 4+ suratni bir tanlashda yuklaydi, jami 30 tagacha; bitta galereyada
  chap/o‘ng, sanog‘i, tartiblash va olib tashlash bor. Androidda surish ham
  ishlaydi. Chimyon va Zomin rasmiy saytlaridan 4 tadan surat standart media
  va moderatsiya oqimi bilan lokal profilga nashr qilindi; takroriy import
  qayta yuklamadi. [Surat manbalari](SANATORIUM_PHOTOS.md).
- `npm test`: **82/82**, xato/skipped **0**, alohida `sihhat_test` bazasida.
  `npm run mobile:check -- --format`: format o‘zgarishi **0**, analyzer
  xatosi **0**, **55/55**. TypeScript, API build va yangilangan OpenAPI o‘tdi.
  Sinovlar 101 bron/all-pages, offline tafsilot/QR, hisob/host/logout,
  5 daqiqa chegarasi, to‘rt surat, abonentsiz profil va bot javobini qamradi.
- Ikkala Next.js buildi o‘tdi. Alohida `sihhat_test` browser fixtureda
  anketa/rasmlar ssenariysi **1/1**: bir tanlashda 4 rasm, chap/o‘ng,
  tartibni serverga saqlash va olib tashlash. Dalillar
  `.local/screenshots/anketa-files.png` va `.local/web-test-redacted.log`da.
  Fixture haqiqiy providerlarni o‘chiradi; odatiy lokal bazani o‘zgartirmaydi.
  Bu safar butun brauzer to‘plami qayta bajarilmadi.

## 2026-10-06 Android: internetsiz katalog, profil va tariflar (oldingi tekshiruv)

- Katalog APKga qattiq yozilmagan: barcha server sahifalari yuklanadi va
  API hosti bo‘yicha saqlanadi. Oldin ochilmagan profillar, xona turlari,
  tariflar va public rasmlar ham oldindan olinadi. Rasmlar ilovaning
  doimiy fayl papkasida; katalogning yetti kunlik cheklovi olib tashlandi.
- Ochilish/resume, Android internet qaytishi va faol holatda har daqiqa
  yangilaydi. Bir vaqtda bitta sync, profil/rasm so‘rovlari ham birlashtiriladi.
  Barcha sahifalar olinmasa eski ro‘yxat saqlanadi. Muvaffaqiyatli sync yangi
  e’lonlarni qo‘shadi va chiqarilganlarini o‘chiradi; qidirish/filtr offline.
- Profil ismi va telefoni login, `/auth/me`, ism va telefon tahriridan keyin
  saqlanadi. Saqlangan hisob tarmoqni kutmasdan ochiladi, sessiya background
  tekshiriladi. Logout shaxsiy profil/AI roziligini tozalaydi; logoutdan
  keyin kelgan eski profil javobi shaxsiy nusxani qayta yaratmaydi.
  Ism tahriri dialogining controller hayoti yopilish animatsiyasiga moslandi.
- Sanatoriya profilida tariflar xona turi bo‘yicha guruhlanadi va tanlangan
  tarif bron shakliga o‘tadi. Xona turi tarif ro‘yxatini filtrlaydi. Sana/xona
  tanlash offline, **To‘lovga o‘tish** server quoteini oladi. Bolalar va
  qo‘shimcha xona sozlamalari yig‘ilgan; to‘lovda takroriy narx olib tashlandi,
  mehmon/xona tafsilotlari **Bron ma’lumotlari**ga yig‘ildi. Hold yangi quote
  va serverning amaldagi policy IDlarini talab qiladi.
- Chatdagi Gemini yozuvi va doimiy checkbox olib tashlandi; tashqi AI
  roziligi birinchi xabardan oldin alohida dialogda olinadi. Voz kechilganda
  hech qanday AI so‘rovi yuborilmaydi.
- `npm run mobile:check -- --format`: analyzer xatosi **0**, unit/widget
  **47/47**. Sinovlar 101 ta e’lon va barcha sahifalar, ochilmagan tariflar,
  restart/uzilish/yangilanish, API hosti va rasm fayllari, offline profil
  tahriri, logoutdan keyingi javob, xona turi/tarif/quote va AI roziligini qamradi.
  Test providerlari fake; rasmiy SMS/to‘lov qabuli yoki production deployment
  sifatida belgilanmaydi. Backend/web to‘plamlari bu o‘zgarishda qayta bajarilmadi.
- Yangi debug APK Samsung SM-A165Fga USB orqali o‘rnatildi. Lokal API
  ulanishini uzib, ilovani qayta ochganda saqlangan bosh sahifa va katalog
  telefonda ochildi. Qurilmaning mobil interneti o‘chirilmagan: bu API
  mavjud bo‘lmagan holat tekshiruvi. Qurilmadagi tarif/profil/to‘lov oqimi
  bu safar to‘liq qayta tekshirilmadi; ularning offline dalili yuqoridagi
  unit/widget sinovlaridir. Tekshiruvdan keyin lokal API aloqasi tiklandi.
  APK API manzili `http://127.0.0.1:4000`, build turi debug;
  SHA-256 `95df26d4d928c45364a0fbcbd845ee4309f4f7d8aa5bf221c9eeefe65745707c`.
  APKda 45 ta maxfiy qiymat bayt namunasi tekshirildi, moslik topilmadi;
  manba tekshiruvi ham o‘tdi. APK va qurilma dalillari `.local`da, Gitga kirmaydi.
- Foydalanish va qo‘lda tekshirish: [RUNBOOK.md](RUNBOOK.md),
  [Android README](../apps/mobile/README.md). Ilova yopiq bo‘lsa sync keyingi
  ochilishda; dastlabki telefon/SMS kirishi va katalog yuklash aloqa talab qiladi.

## 2026-10-06 GitHubga tayyorlangan o‘zgarishlar

- Android bosh sahifasi berilgan namunaga moslashtirildi; katalog, bron,
  AI va yordamga ulangan tezkor kartalar, kichik ekran/katta shrift mosligi,
  ikki bosqichli bron va takroriy yordam xabarini cheklash qo‘shildi.
  Bu oldingi tekshiruvda ikki soatdan eski to‘lovsiz bron yashirilgan edi;
  joriy qoida yuqoridagi **5 daqiqa**. Moliyaviy
  va xodim yozuvlari saqlanadi.
- HOME/POPUP reklama joylari, rasm, havola, chegirma va muddat tekshiriladi.
  Reklama admin tasdiqlagach bepul chiqadi. Bo‘sh yoki xato ro‘yxatda
  Android reklama blokiga joy ajratmaydi; ro‘yxat davriy yangilanadi.
- Panellarda sana/soat Toshkent vaqtiga moslashtirildi; anketa savollari,
  saqlangan javoblar va admin natijalari ko‘rinadi. Xodim/vazifa oluvchilari
  sanatoriya bo‘yicha filtrlanadi; xonalar va tariflar shakllari yangilandi.
- Superadminning 2 soat, direktor/resepsionning 4 soat faolsiz sessiyasi
  serverda rad etiladi. Background tekshiruv va token yangilanishi bu
  muddatni uzaytirmaydi. O‘ninchi migratsiya `Session.lastActivityAt`ni qo‘shadi.
  Bootstrap MFA ma’lumoti konsolga chiqarilmaydi, private faylga yoziladi.
- To‘qqizinchi migratsiya sanatoriyaning merchant ulanish metadata sini
  qo‘shadi. Bank/STIR, tenant va versiya tekshiriladi. Shaklni saqlash
  haqiqiy to‘lovni yoqmaydi; direct checkout hali `MERCHANT_NOT_READY`
  bilan to‘xtaydi. Tafsilotlar [MERCHANT_CONNECTIONS.md](MERCHANT_CONNECTIONS.md)da.
- Foydalanish tartibi [RUNBOOK.md](RUNBOOK.md), UI qamrovi va cheklovlar
  [UI_REVIEW.md](UI_REVIEW.md)da. Maxfiy fayllar, lokal hisoblar, baza/media
  zaxiralari, SDK/keshlar va build/APKlar Gitga kiritilmaydi.

GitHubga yuborish oldidan 2026-10-06 qayta tekshiruv:

| Tekshiruv | Natija |
| --- | --- |
| `npm run build:api` | Prisma Client va API TypeScript buildi o‘tdi |
| `npm run build:web` | Superadmin va hamkorlar Next.js buildlari o‘tdi |
| `npm run check` | API, ikkala web, API client va UI TypeScript tekshiruvi o‘tdi |
| `npm test` | Alohida `sihhat_test` bazasida **79/79**, xato/skipped **0** |
| `npm run mobile:check` | Formatda o‘zgarish **0**, analyzer xatosi **0**, **38/38** test |
| `npm run db:migrations:verify -w @sihhat/api` | Toza lokal bazada **10 migratsiya**, xona exclusion cheklovi va **4 ledger guard** tekshirildi |
| `npm run openapi` | `docs/openapi.json` joriy endpoint va sxemalarga mos qayta yaratildi |
| `npm run check:secrets` | Gitga yuboriladigan fayllarda maxfiy qiymat mosligi **0** |

Lokal PostgreSQL qayta ishga tushirilgandan keyin backend va migratsiya
tekshiruvlari bajarildi. Brauzerning avvalgi **11/11** dalili saqlanadi;
Playwright to‘plami va haqiqiy qurilma sinovi bu sanada qayta bajarilmadi.
Bu lokal tekshiruvlar; haqiqiy provider qabul sinovi yoki production
deploymenti bajarilgani deb hisoblanmaydi.

## 2026-10-05 Barcha lokal xizmatlarni ishga tushirish

- `local:start`, `local:status` va `local:stop` Telegram workerini ham
  boshqaradi. Rejim backend konfiguratsiyasidan o‘qiladi; disabled bot
  ochilmaydi. Yoqilgan bot uchun autentifikatsiya va rejim tekshiruvidan
  keyingi tayyorlik yozuvi kutiladi. Mavjud PID/yaratilish vaqti/workspace
  tekshiruvi botga ham qo‘llanadi; maxfiy qiymatlar chiqarilmaydi.
- Lokal PostgreSQL, compiled API, domen worker, Telegram worker va ikkala
  web panel ishga tushirildi. API readiness, superadmin va hamkorlar
  sahifalari **HTTP 200** qaytardi; `local:status` beshta xizmatni `running`
  ko‘rsatdi. Takroriy `local:start`dan keyin barcha beshta PID va jarayon
  yaratilish vaqti o‘zgarmadi.
- Ishlayotgan saytlarning `/api` proksisi orqali superadmin, direktor va
  resepshn kirishi **HTTP 201**, sessiya/tegishli faol rol tekshiruvi va
  sanatoriya yoki bron ma’lumotini o‘qish **HTTP 200** bilan o‘tdi.
  Har hisobdan chiqishdan keyin o‘sha sessiya **HTTP 401** qaytardi.
  Bu HTTP tekshiruvi; oldingi brauzer to‘plami bu sanada qayta bajarilmadi.
- `telegram:check` rasmiy Telegram API orqali **connected=true**, bot
  **@sihhat_admins_bot**, **webhook_configured=false**, oxirgi tekshiruvda
  **pending_updates=0** qaytardi. Polling worker tayyor va ishlashda qoldi.
  Xodimning Telegramdan Start → saytda bog‘lashni tasdiqlash oqimi ushbu
  ishga tushirish tekshiruviga kirmaydi.
- 2026-10-04 yig‘ilgan `.local/releases/sihhat-uz-preview.apk` USBdagi
  Samsung SM-A165Fga `install -r` bilan **Success** qayta o‘rnatildi;
  Android launch **Status: ok**, ilova PIDi va `tcp:4000` USB reverse
  tekshirildi. Qurilma ekranida ilovaning autentifikatsiyalangan bosh
  sahifasi ko‘rindi. Build/API o‘zgarmadi: debug,
  `http://127.0.0.1:4000`, lokal demo OTP. APK ichidagi **45 maxfiy qiymat
  bayt namunasi**, moslik **0**.
- Dalillar `.local/runtime/startup-verification.json`,
  `startup-idempotency.json` va `mobile-running.png`da; loglar ham shu
  lokal papkada. APK, hisoblar, sirlar va qurilma dalillari Gitga kirmaydi.
  Bu lokal ishga tushirish; HTTPS production deploymenti, haqiqiy
  merchant to‘lovi yoki rasmiy provider qabul sinovi bajarilmadi.

## 2026-10-04 AI suhbat, bron tilagi va Tezcheck diagnostikasi

- Salomlashuv va minnatdorchilik lokal javob oladi. Yordamchi hudud,
  kunlik so‘mdagi byudjet, safar va sharoitlarni bittadan so‘raydi; salom
  bilan birga yozilgan talablar ham saqlanadi. Lotin/kirill salomi va
  `500 ming`, `1,5 mln`, `10-oktabr`, `7 kun` kabi shakllar taniladi.
- API `history`da oxirgi 12 ta user/assistant xabarini qabul qiladi;
  har biri ko‘pi bilan 1000 belgi. Tanlov faqat user xabarlaridan olinadi.
  Android xato javoblarini tarixga yubormaydi. Tarix ekranning xotirasida;
  Gemini rozilik bilan ajratilgan tanlovlar va joriy savolni oladi.
  Shaxsiy raqam/email niqobi, tibbiy chegara va qat’iy katalog IDlari saqlandi.
- Katalog variantlari tanlangan hudud, mavjud sharoitlar va boshlang‘ich
  tarif bo‘yicha filtrlanadi. Yakuniy narx va bo‘sh joy bron hisobida olinadi.
  Salom, qo‘shimcha savol va rahmat javoblari provider sarfiga yozilmaydi.
- Androidda `CONFIRMED` bron uchun **Yaxshi dam oling! Safaringiz yoqimli
  va xotirjam o‘tsin** kartasi qo‘shildi. HOLD/PAYMENT_PENDINGdan tasdiqqa
  o‘tish, takroriy refresh va PAYMENT_EXCEPTIONga o‘tish widgetda tekshirildi.
- `npm test`: haqiqiy lokal PostgreSQLning `sihhat_test` bazasida **62/62 pass**.
  `npm run mobile:check -- --format`: analyzer xatosiz, **30/30 unit/widget pass**.
  `npm run check`, `npm run build:api` va `npm run openapi` o‘tdi.
  Brauzerning 11/11 dalili shu kundagi anketa tuzatish runiga tegishli.
- Tezcheck webhookning uchta majburiy sarlavhasi, jumladan imzo, OpenAPIda
  aniq berildi. So‘nggi `npm run test:contract -w @sihhat/api` **1/1 pass**;
  qayta ochilgan compiled API `/openapi.json`i manba eksporti bilan mos.
  `npm run check:secrets` manbada maxfiy qiymat topmadi.
- AI suhbat va bron tilagi qo‘shilgan oddiy `lib/main.dart` arm64 debug APK
  USBdagi Samsung SM-A165Fga o‘rnatildi. API `http://127.0.0.1:4000`,
  lokal demo OTP flagi yoqilgan. **45 maxfiy qiymat bayt namunasi**, moslik **0**.
  SHA-256: `7a9a28ce43f80ffbdbe337701b8756123beffd26af92df49c2d11e1892d21b3c`.
  Artefakt `.local/releases/sihhat-uz-preview.apk`da; Gitga kiritilmaydi.
  Bu lokal debug sinovi, rasmiy provider yoki production qabuli emas.
- `npm run tezcheck:check` 2026-10-04 19:26 (Toshkent)da haqiqiy read APIga
  muvaffaqiyatli ulandi: autentifikatsiya va imzo to‘g‘ri, bitta tanlangan
  UZS kassa, `state=draft`, `accepts_payments=false`; Click, Payme va
  Uzcard/Humo ro‘yxatda, tranzaksiya namunasi 0, balans endpointi ishladi.
  Konfiguratsiya `PAYMENT_MODE=tezcheck`; API/kassa rekvizitlari bor,
  webhook siri sozlanmagan. Hisob/to‘lov yaratilmadi va kassa holati
  o‘zgartirilmadi. Faollashtirish va ommaviy HTTPS webhook alohida qoladi;
  polling webhookdan mustaqil ishlaydi. Tafsilot [TEZCHECK.md](TEZCHECK.md)da.

## 2026-10-04 Anketa, jamoa va Android bosh sahifa tuzatishlari

- `Apk xatolari`dagi oltita screenshot ko‘rib chiqildi. Bank holati uchun
  tekshiruvchi platforma superadmini ekani yozildi; STIR jadvalga qo‘shildi,
  kutilayotgan rekvizit uchun alohida tasdiqlash oynasi bor. Direktor bank
  tasdig‘ini bera olmaydi. Haqiqiy sanatoriya rekviziti avtomatik tasdiqlanmadi.
- Anketada 24 ta sharoit va 16 ta xizmat belgilash ro‘yxatiga aylantirildi.
  Rasmiy Chinobod, Humson Buloq va Uzbekistan Travel manbalari runbookda.
  Tanlovlar bo‘sh boshlanadi; oldin yozilgan maxsus qiymatlar ko‘rinadi.
  Belgilar xizmatning tarifga kirishini anglatmaydi.
- Qoralama tugallanmagan matnlarni saqlaydi; alohida PATCH sharoit, xizmat
  va ovqatlanish qiymatlarini yo‘qotmaydi. Koordinatani tozalash mumkin.
  Tekshiruvga yuborish baribir to‘liq profil, rasm/hujjat, faol xona, tarif
  va xizmat shartlarini talab qiladi; xatolar maydon nomi bilan o‘zbekcha.
- Anketa progressi haqiqiy validatsiyaga asoslanadi. Oxirgi saqlash oxirgi
  tahrirning serverga yozilishini kutib, rasmlar va hujjatlarga o‘tadi;
  xatoda shu sahifa va qiymatlar qoladi. Boshqa tahrir bilan version konflikti
  bo‘lsa, oxirgi server versiyasini ochish tugmasi mavjud.
- Ruxsatlar alohida switchlar bilan boshqariladi; mavjud admin taqiqi,
  direktor vakolat chegarasi va server tekshiruvi saqlandi. Xodimlar filtri
  `sanatorium_id`ni serverga yuboradi, sahifa va umumiy son shu sanatoriya
  bo‘yicha hisoblanadi. OpenAPI yangilandi.
- Android sarlavhasi **Sihhat uz**. Katta banner, takroriy statistikalar va
  bron bo‘yicha qo‘llanma olib tashlandi. Solishtirish tanlovi talab bo‘lganda
  ochiladi, bitta sahifalik pagination ko‘rsatilmaydi. Bitta reklama,
  dastlabki ikki yangilik; qolgan yangilik va tavsiyalar yig‘iladigan bo‘limda.
- `npm test`: PostgreSQLdagi **60/60 pass**. Yangi testlar filtr/pagination
  va tenant chegarasi, to‘liq missing-field ro‘yxati, chala qoralama va
  mavjud qiymatlar saqlanishi, qo‘lda bank tasdig‘ini qamradi.
- `npm run mobile:check -- --format`: format va analyzer xatosiz,
  **28/28 unit/widget pass**. Qidiruv, filtr, login/tiklanish, kichik ekran
  va katta shrift, solishtirish rejimi hamda yig‘iladigan tavsiyalar tekshirildi.
- Yakuniy `npm run check` o‘tdi. Mavjud API va ikkala web buildi bilan
  Playwright brauzer to‘plami **11/11 pass** (3,3 daqiqa): sanatoriya filtri,
  ruxsatlarni o‘chirish/qayta berish, yetishmagan maydonlar, bankning qo‘lda
  tasdig‘i, checkboxlar, saqlash xatosida qiymatlarni saqlash va parallel
  tahrirdan keyin oxirgi qiymatni yozib rasmlarga o‘tish tekshirildi.
  Bron/kalendar, e’lonlar, Tezcheck holati va Telegramdagi avvalgi ssenariylar
  ham o‘tdi. To‘plamda lokal API va ayrim simulyatsiya qilingan xato/bot
  javoblari ishlatiladi; bu rasmiy provider yoki production qabuli emas.
  Hisobot `.local/playwright-report/index.html`, niqoblangan log
  `.local/web-test-redacted.log`da; ular Gitga kiritilmaydi.
- Oddiy `lib/main.dart` arm64 debug APK USBdagi Samsung SM-A165Fga qayta
  o‘rnatildi. API `http://127.0.0.1:4000`, lokal demo OTP flagi yoqilgan.
  **45 maxfiy qiymat bayt namunasi**, moslik **0**. SHA-256:
  `7fa4174fe20e2b922b910bec0837c2831279e93e89cd62d0fad902424e51783b`.
  Artefakt `.local/releases/sihhat-uz-preview.apk`da; APK va dalillar Gitga
  kiritilmaydi. Bu lokal debug natijasi, production/provider qabuli emas.

## 2026-10-04 Kompyuter va telefon uchun ishga tushirish

- API, domen worker, superadmin va direktor saytlarining buildlari bilan
  lokal xizmatlar fon rejimida ochildi. `npm run local:start`, `local:status`
  va `local:stop` qo‘shildi; to‘xtatish → qayta ochish → tayyorlik holati
  tekshirildi. Yakunda to‘rtta xizmat ishlayotgan holatda qoldirildi.
- Developmentdagi loyiha bazasida alohida egasi superadmin hisobi yaratildi.
  Tasodifiy parol va MFA faqat `.local` kirish fayllarida; mavjud demo hisoblar
  saqlandi. Provision buyrug‘i qayta bajarilganda kirish JSONining SHA-256
  o‘zgarmadi. Account yaratish faqat `127.0.0.1:55432/sihhat`da ruxsat etilgan.
- Lokal brauzerda API readiness, offline HTMLdagi MFA kodining backend TOTP
  bilan mosligi, yangi superadmin va mavjud direktorning login, serverdan
  ma’lumot olinadigan sahifa navigatsiyasi va logout oqimlari o‘tdi.
  Bu alohida lokal handoff sinovi; oldingi 9/9 umumiy web runining qayta
  bajarilishi yoki production qabul natijasi emas.
- `npm run build:api`, `npm run build:web`, `npm run check` o‘tdi.
  `npm run check:secrets` o‘tdi, manba kodida maxfiy qiymat mosligi yo‘q.
  `db:migrate` sakkizta migratsiyani ko‘rdi, qo‘llanmagan migratsiya yo‘q.
  Backend 56/56 va mobile 27/27 sonlari yuqoridagi avvalgi runlarga tegishli;
  ushbu ishga tushirishda ularning to‘liq to‘plami qayta bajarilmadi.
- Oddiy `lib/main.dart` debug APK qayta yig‘ilib, USBdagi Samsung SM-A165Fga
  o‘rnatildi. API manzili `http://127.0.0.1:4000`, demo OTP paneli yoqilgan;
  USB reverse qayta sozlandi va Android package mavjudligi tekshirildi.
  APKda provider, backend, signing hamda lokal hisoblarni qamrab olgan
  **45 ta maxfiy qiymat bayt namunasi** tekshirildi; moslik yo‘q.
- Natijalar `.local/local-handoff-check.json`, `.local/local-lifecycle-check.json`
  va `.local/releases/android-preview.json`da; kirish fayllari va APK Gitdan
  chiqarilgani tekshirildi. Manba/artefakt skanerlari endi yangi egasi va
  demo hisoblarning parol/MFA qiymatlarini ham tekshiradi.
- Muhit shu kompyuter va USB telefon uchun. Haqiqiy OTP, faol Tezcheck
  kassasi va ommaviy HTTPS deploymentidagi avvalgi cheklovlar saqlanadi.

## 2026-10-04 Login orqali kirish va lokal demo SMS

- Sessiya bo‘lmaganda ilova to‘g‘ridan-to‘g‘ri telefon/SMS loginiga kiradi.
  Asosiy navigatsiya va katalog SMS tasdiqlanguncha yaratilmaydi.
  Saqlangan sessiya kirishda tekshiriladi va kerak bo‘lsa refresh qilinadi;
  bekor qilingan sessiya login oynasiga qaytaradi. Logout yoki sessiya
  bekor qilinishi ochiq ichki route stackini ham yopadi.
- Backend `DEMO_OTP_ENABLED=false` bilan boshlanadi. Opt-in faqat
  development/test va `SMS_ADAPTER=local`da; boshqa adapter yoki productionda
  konfiguratsiya rad etiladi. Demo so‘rovi tasodifiy 6 raqamli kodni
  `demo_code` maydonida beradi. Oddiy OTP hash/challenge, TTL, cooldown,
  urinish limiti va bir martalik ishlatish amal qiladi; hisob faqat to‘g‘ri
  tasdiqdan so‘ng yaratiladi. Haqiqiy SMS yuborilmaydi.
- Flutter demo kodni debug va opt-in flag bilan ko‘rsatadi. **Demo koddan
  foydalanish** maydonni to‘ldiradi, **Tasdiqlash** oddiy API tekshiruvini
  bajaradi. `mobile:preview` flagni qo‘shadi; release panelni ko‘rsatmaydi.
  Lokal API flag bilan qayta ochildi. `.env.example` defaulti `false`;
  haqiqiy lokal sozlama, hisoblar va OTP fayllari Gitga kiritilmaydi.
- `npm run build:api` va `npm test` o‘tdi: PostgreSQLda **56/56 pass**.
  Demo kodning opt-in ishlashi, xato/eskirgan/qayta ishlatilgan kodni rad etish,
  hisobni tasdiqdan keyin yaratish va production/real adapter cheklovi tekshirildi.
  `npm run mobile:check`: format va analyzer xatosiz, **27/27 pass**.
  Yangi 3 test birinchi login, xato/to‘g‘ri kod, logout/back/ichki sahifalarni
  yopish, saqlangan sessiya va oddiy buildda demo panelini yashirishni qamradi.
  Katalog/theme/recovery va mavjud booking integratsiya ssenariylari login
  boshlanishiga moslashtirildi; bron/to‘lov qurilma sinovi qayta bajarilmadi.
- Oddiy `lib/main.dart` arm64 debug APK Samsung SM-A165Fga o‘rnatildi.
  Qurilmada avval telefon logini, keyin autentifikatsiyalangan bosh sahifa
  kuzatildi. APK yig‘ilgandan keyingi lokal ilova bazasida **1 OTP so‘rovi,
  1 tasdiq, 1 yangi mijoz va 1 MOBILE sessiya** qayd etildi. Telefon faol
  ishlatilgani uchun avtomatik login/OS restart ssenariysi yakunlangan deb
  belgilanmadi; sessiya/refresh/logout unit-widget testlarda tekshirildi.
  Dalil `.local/branding/login-gate/server-review.json` va
  `.local/branding/login-gate/installed.png`da; raqam/kod/token logga yozilmadi.
- `npm run check:secrets` o‘tdi; APKdagi **24 maxfiy qiymat bayt namunasi**
  bilan moslik **0**. SHA-256:
  `1898749754dd5aa7f14207cf22113cc77aaf7dbeddd25144bee6484bbbe4f6ac`.
  APK `.local/releases/sihhat-uz-preview.apk`da, API lokal
  `http://127.0.0.1:4000`; USB reverse talab qilinadi. Bu demo SMS va debug
  tekshiruvi. APK, hisoblar, `.env`, OTP va qurilma dalillari Gitga
  kiritilmaydi; o‘zgarishlar lokal commitda saqlanadi, **GitHubga yuborilmaydi**.

## 2026-10-04 Ochilish logosi va ikki rejimli tugma

- `Apk xatolari`dagi screenshot Android ochilish logosi va uning pastki
  yozuvi dumaloq chegarada kesilganini ko‘rsatdi. Android 12+ uchun
  alohida `sihhat_splash.png` tayyorlandi: 288dp shaffof maydonda 128dp
  to‘liq logo. Kunduzgi/tungi native launch temalarida shu asset ishlatiladi.
  Besh ekran zichligidagi haqiqiy PNGlarda dumaloq chegaradan tashqariga
  chiqadigan ko‘rinadigan piksel **0**; dalil
  `.local/branding/splash-fix/geometry.json`da.
- Faqat **kunduzgi va tungi** rejim qoldi. Bosh sahifa/loginidagi
  oy/quyosh tugmasi va profildagi tugma har bosilganda rejimni almashtiradi.
  Boshlang‘ich rejim kunduzgi; eski `system` yoki buzilgan qiymat ham
  kunduzgiga o‘tadi. Secure storage tanlovni qayta ochishda va logoutda saqlaydi.
- `npm run mobile:check -- --format`: analyzer xatosiz, **24/24 pass**.
  To‘rtta appearance testi yangilandi: takroriy bitta bosishda almashish,
  telefon brightnessidan mustaqil ishlash, profil/login va kichik ekran,
  tanlovning tiklanishi hamda xotira xatosidan tiklanish tekshirildi.
- `npm run mobile:preview -- RF8Y1091K8D` o‘tdi, Samsung SM-A165F
  (Android 16)ga yangilangan oddiy `lib/main.dart` APK o‘rnatildi.
  Native ochilish ekranida butun logo va yozuv ko‘rindi:
  `.local/branding/splash-fix/startup-1.png`. Haqiqiy tugma bir bosishda
  tungi → kunduzgi → tungi rejimni almashtirdi (`day.png`, `night.png`).
  OS force-stopdan keyin yangi jarayon **14769 → 15181**da tungi tanlov
  tiklandi; `.local/branding/splash-fix/device-review.json` va
  `night-after-restart.png` dalillari saqlangan.
- Source secrets tekshiruvi o‘tdi; APKdagi **24 maxfiy qiymat bayt namunasi**
  bilan moslik **0**. Yangi preview SHA-256:
  `a953ea0ba90d3fbccdecb6812b1caa569766f2e3cc7eabb5a4b14cbaff98ed8a`.
  APK `.local/releases/sihhat-uz-preview.apk`da; debug API
  `http://127.0.0.1:4000`, lokal server va USB reverse bilan ishlaydi.
  README va runbook yangilandi. Foydalanuvchi ko‘rsatmasiga binoan
  o‘zgarishlar lokal commitda saqlanadi, **GitHubga yuborilmaydi**.

## 2026-10-04 Logo va tungi rejim — dastlabki versiya

- Foydalanuvchi bergan asl logo `assets/branding/sihhat-logo.jpg`da.
  `npm run brand:assets` tasvirning to‘liq ko‘rinishini saqlab, Flutter,
  ikkala web public asset/favikon va Android launcher/splash o‘lchamlarini
  tayyorlaydi. Superadmin hamda direktor/resepsion saytlarida login va
  menyuda shu logo ishlatiladi; mobil loginning gorizontal chiqib ketishi
  tuzatildi.
- Android bosh sahifa/loginidagi **Ko‘rinish rejimi** va profil sozlamasi:
  kunduzgi, tungi va telefon sozlamasiga mos. Tanlov secure storageda
  saqlanadi, logoutda o‘chmaydi. Kartalar, matnlar, filtr, login, bron,
  payment, support va AI umumiy palette bilan moslashadi; QR oq fonda.
- `npm run check` va ikkala Next.js buildi o‘tdi. Haqiqiy lokal API bilan
  brauzerda **3 rol** — superadmin, direktor, resepsion — login, menyu
  logosi, favikon va **360px** kirish sahifasi tekshirildi. Screenshotlar
  va dalil `.local/branding/web-review.json`da. Bu avvalgi **9/9** umumiy
  brauzer runining o‘rniga qayd qilinmagan; backend **54/54** dalili ham
  3-oktabrga tegishli va bu bosqichda qayta ishga tushirilmagan.
- Flutter analyzer xatosiz, **24/24 unit/widget pass**. Yangi 4 test:
  tanlovni qayta yaratishda/logoutdan keyin tiklash va ochiq profilni
  saqlash; telefon brightnessini kuzatish va explicit kunduzgi override;
  kichik ekran/katta matn hamda yangi login routeida rejim almashishi;
  buzilgan qiymat, o‘qish/yozish xatosidan tiklanish.
- Yangi arm64 **debug preview** Samsung SM-A165Fga ma’lumotlar saqlangan
  holda o‘rnatildi. Build skripti force-stop va qayta ochishni bajardi;
  haqiqiy ekranda logo va tungi ko‘rinish ochildi. Screenshot
  `.local/branding/android-initial.png`, build dalili
  `.local/releases/android-preview.json`da. Telefon boshqa ilovaga
  o‘tgani uchun shu buildda rejimlarni qo‘lda almashtirish va undan keyingi
  OS force-stop persistence testi yakunlangan deb belgilanmagan; tanlov
  persistencei unit/widget testlarda tekshirildi.
- APKda **24 maxfiy qiymat bayt namunasi**, moslik **0**; source secrets
  tekshiruvida ham moslik topilmadi. Preview SHA-256:
  `4781043e858d98336ec443b8ae2995dc3ce5d55186630cdbe667c05ab79bfe1d`.
  APK `.local/releases/sihhat-uz-preview.apk`da, API
  `http://127.0.0.1:4000`; lokal server va USB reverse talab qilinadi.
  Yangi signed HTTPS release yoki haqiqiy merchant sinovi bajarilmadi.
- Foydalanuvchining ushbu topshirig‘iga ko‘ra o‘zgarishlar **GitHubga
  yuborilmadi**. APK, screenshot va `.local` dalillari manba commitiga
  kiritilmaydi.

## 2026-10-01 tekshiruv dalillari

| Tekshiruv | Natija |
| --- | --- |
| `npm run build:api` | O‘tdi |
| `npm run check` — barcha npm workspacelar | O‘tdi |
| `npm test` — haqiqiy PostgreSQL, faqat `sihhat_test` | 26/26 pass, 0 fail |
| `npm run openapi` | 131 operation, 27 named schema; `docs/openapi.json` yangilandi |
| `npm run test:contract -w @sihhat/api` — oxirgi OpenAPI parametr tuzatishi | 1/1 pass; URL parametrlarining mavjudligi va header deduplikatsiyasi |
| `npm run db:migrations:verify -w @sihhat/api` | Toza scratch DBda 5 migratsiya, exclusion va 4 ledger guard |
| `npm run backup:verify` | Alohida restore DBda 51 jadval, schema va satr sonlari mos |
| `npm run build:web` | Superadmin va partner buildlari o‘tdi |
| `npm run test:web` | 5/5 pass; `.local/playwright-report/index.html` |
| `flutter analyze --no-pub` | Muammo topilmadi |
| `flutter test --no-pub` | 10/10 pass |
| Android qurilma integration testi | 1/1 pass: OTP → ikki xonali quote/hold → secure storage tiklash → lokal payment → `CONFIRMED` |
| Yangilangan server smoke | `/health/ready` — HTTP 200; saqlangan va ishlayotgan OpenAPI to‘liq mos |
| Oddiy Android build va o‘rnatish | `lib/main.dart` debug APK buildi o‘tdi; Samsungga qayta o‘rnatish — Success |

1-oktabrdagi Android tiklash sinovi qurilmada API va ilova widget daraxtini qayta yaratadi, token/pending bronni haqiqiy secure storagedan oladi. O‘sha sinov OS force-stopni qamramagan; 2-oktabrdagi OS sinovi quyida. Telefonni to‘liq qayta yuklash hali tekshirilmagan. SMS va to‘lov local adapter/simulator orqali tekshirildi; rasmiy SMS va Payme sandbox sinovi emas.

Oddiy APK: [app-debug.apk](../apps/mobile/build/app/outputs/flutter-apk/app-debug.apk). API manzili `http://127.0.0.1:4000`; USB orqali `adb reverse tcp:4000 tcp:4000` va lokal API talab qilinadi. Bu signed release emas. Test bridge to‘xtatildi. Superadmin `http://localhost:3000`, partner `http://localhost:3001`, API va database worker lokal ko‘rib chiqish uchun ishga tushirildi.

Migration dalili: `sihhat_migration_check_1790874575939_ff5a5a96`. DB backup: `.local/backups/sihhat-2026-10-01T17-04-25-508Z.dump`; bu arxiv media fayllarini qamramaydi. Ishga tushirish, migration, worker, zaxira va provider setup buyruqlari [README](../README.md) va [runbook](RUNBOOK.md)da.

## 2026-10-02 Android tekshiruv dalillari

| Tekshiruv | Natija |
| --- | --- |
| Flutter analyzer | Muammo topilmadi |
| Android unit/widget testlar | 13/13 pass; cold startda eskirgan tokenni yangilash, pending/tasdiqlangan bronni tiklash va bekor qilingan sessiyani tozalash qo‘shildi |
| `npm run mobile:test:recovery -- RF8Y1091K8D` | O‘tdi; Samsung SM-A165F, Android 16; uch bosqich bitta APKning uch alohida Android jarayonida |
| Birinchi OS force-stop | PID `17948` to‘xtadi; yangi PID `18343`; sessiya va ikki xonali `PAYMENT_PENDING` bron haqiqiy secure storagedan tiklandi |
| Android payment return | `sihhat://payment-return?status=success` Android orqali ochildi; server `PENDING` holatini tasdiqlangan deb ko‘rsatmadi |
| Lokal provider tasdig‘i | `CONFIRMED` / `SUCCEEDED`; pending marker tozalandi |
| Ikkinchi OS force-stop | PID `18343` to‘xtadi; yangi PID `18598`; sessiya tiklandi, tasdiqlangan bron ro‘yxatdan ochildi |
| Oddiy debug APK | `lib/main.dart`, qurilmaning arm64 ABIiga mos build; qayta o‘rnatildi va ochildi; test bridge to‘xtatildi |
| `npm run mobile:release -- https://api.sihhat.invalid` | O‘tdi; `0.1.0+1`, 55 533 960 bayt, RSA 3072 pilot kaliti bilan imzolandi |
| Release imzo va manifest | `apksigner verify` o‘tdi, APK Signature Scheme v2; debug va ochiq HTTP o‘chirilgan |
| Imzolash kalitini takroriy tayyorlash | Mavjud kalit/konfiguratsiya o‘zgartirilmadi |
| HTTP manzil bilan release skripti | Kutilganidek rad etildi |

OS dalili: [android-recovery.json](../.local/android-recovery.json).
Release APK: [sihhat-uz-release.apk](../.local/releases/sihhat-uz-release.apk).
Imzo/manifest dalili: [android-release.json](../.local/releases/android-release.json)
va [apksigner-verify.txt](../.local/releases/apksigner-verify.txt).

APK SHA-256: `6aa07846167a8b23cc17cf95be74a6b29c6af911903e79018f35010a057f2f84`.
Sertifikat SHA-256: `1ab7f1679b96328284fce2154378b56fb1b8fcd7736991d6f7578de282f57998`.

Release APK haqiqiy HTTPS API manzili berilmagani uchun vaqtinchalik
`https://api.sihhat.invalid` bilan yig‘ildi; bu namuna serverga ulanmaydi.
Haqiqiy manzil berilganda ayni signing kaliti bilan qayta build qilish kerak.
Qurilma sinovi lokal HTTP APIga ulangan debug APKda bajarildi; release APKning
haqiqiy HTTPS server, SMS va Payme bilan oqimi hali tekshirilmagan. Telefonni
to‘liq qayta yuklash sinovi ham qolgan. Kalit/parollar `.local/android-signing`
va `apps/mobile/android/key.properties`da saqlanadi, hisobotga yozilmaydi.

Releasega o‘tishda Flutter plagin registrantining eski `integration_test`
yozuvi Java kompilyatsiyasini buzishi tuzatildi: build skriptlari native
plagin ro‘yxatini yangilaydi, generated Java qo‘lda tahrirlanmaydi. Kalit,
SDK/kesh, imzo va qayta sinash buyruqlari [mobile README](../apps/mobile/README.md)da.

## Ushbu bosqichda tuzatilganlar

- Qo‘lda bron faqat tariflar yuklanib, faol tarif mavjud bo‘lganda ochiladi. Yuklash xatosida qayta urinish, faol tarif yo‘qligida tushunarli izoh bor.
- Web bron testi sekin inventar javobini tekshiradi; takroriy ishga tushirishda eski demo bronlarni o‘chirmasdan bo‘sh sana oralig‘ini tanlaydi.
- Androidda ekran yopilgandan keyingi quote/checkout javoblari `setState` xatosi keltirmaydi; narx hisoblanayotganda bolalar yoshini o‘zgartirish yopildi.
- Session refresh yangi tokenlar bilan foydalanuvchi profilini qaytaradi. WEB/MOBILE javoblari va eski refresh tokenni qayta ishlatish rad etilishi sinovdan o‘tdi.
- OpenAPI auth, query va URL parameterlari, bron/to‘lov/sessiya javoblari, CSV/media turlari va OpenAPI 3.0 chegaralari implementatsiya bilan moslashtirildi. Source eksporti va compiled server metadata farqlari bartaraf qilindi; takroriy headerlar olib tashlandi. Ayrim ikkinchi darajali response sxemalari hali generic object.

## 2026-10-02 Gemini, Eskiz va bosh sahifa

- `npm test`: 32/32 pass; `npm run check`, API va ikkala web buildi o‘tdi.
- `npm run mobile:check -- --format`: analyzer muammosiz, 17/17 test. Public bosh sahifa sekin login tekshiruvini kutmaydi; oflayn kesh, host chegarasi, hudud filtri va yangilikni o‘qish tekshirildi.
- Yangi Playwright testi: 1/1 pass. Superadmin maqolani qoralama → e’lon → arxivga o‘tkazganda public feed va maqola API mos yangilanadi. Avvalgi 5 test dalillari yuqorida.
- Gemini native adapteri haqiqiy so‘rovda `connected`, `fallback=false`, 1 katalog kartasi va 2 FAQ qaytardi. Kalit HTTPS headerda; mijozning roziligi, raqam/email niqobi, faqat public katalog, qat’iy JSON, limit va token sarfi bor. Model moliyaviy amalni bajarmaydi. Narxlar backend hisobidan olinadi.
- Eskiz SMS API login/paroli kabinetning SMS shlyuzidan olinib, maxfiy faylga saqlandi. Autentifikatsiya HTTP 200. Standart test SMSi HTTP 200 `waiting` bilan qabul qilindi va foydalanuvchi yetib kelganini tasdiqladi.
- Eskiz kabineti test rejimida; API hisob holati `active`, `contract_account=false`, OTP shablonlari bo‘sh. Haqiqiy kirish matni bilan sinov HTTP 400, API orqali matn ro‘yxati so‘rovi `User not found` qaytardi. Kabinet shakli orqali urinish ham saqlangan/tasdiqlangan matn sifatida tekshirilmadi. OTP tayyor deb belgilanmagan: `ESKIZ_OTP_APPROVED=false`, development SMS adapteri lokal.
- `npm run mobile:preview -- RF8Y1091K8D`: yangi oddiy debug APK yig‘ildi, Samsungga ma’lumotlar saqlangan holda o‘rnatildi; ilova jarayoni ochildi. API `http://127.0.0.1:4000`, USB reverse talab qilinadi.
- APK ichida 15 maxfiy qiymatning qidiruv namunasi tekshirildi, moslik topilmadi. Preview SHA-256: `c7e74377bae53ec0e2ec843120bf0a3d368b88c2cdd7f161ae3098b035eb9d4d`.

Preview: [sihhat-uz-preview.apk](../.local/releases/sihhat-uz-preview.apk).
Build dalili: [android-preview.json](../.local/releases/android-preview.json).
SMS yetib kelish dalili: [eskiz-standard-sms-test.json](../.local/eskiz-standard-sms-test.json).
Maxfiy provider fayli Windowsda faqat foydalanuvchi va SYSTEM uchun ochilgan; Git/buildga kiritilmaydi.

Kanonik kod repozitoriyasi: https://github.com/MirsaidIbrohimov/Sihhat-uz1.1.
Bugungi foydalanuvchi ko‘rsatmasi: funksional ishni yakunlash, README va kodlarni shu repozitoriyaga joylash; keyingi kod o‘zgarishlari ham shu yerga yuboriladi.

## 2026-10-03 Telegram bot tekshiruvlari

- `npm test`: **44/44 pass**, 0 fail; shundan 12 tasi Telegram oqimlari.
  CSRF, link egasi tasdig‘i, bir martalik token, expiry/revoked session,
  pending staff va guruh chatini rad etish, boshqa sanatoriya chegarasi,
  darhol bekor qilingan ruxsatlar, menyular va callback uzunligi tekshirildi.
  Qidiruv/cancel/sozlamalar, task va support wizard, check-in/out versiyasi,
  webhook secret, encrypted inbox/dedup, retry/opt-out va scheduling bor.
- `npm run check`, API va ikkala Next.js buildi o‘tdi.
- Playwright umumiy runida 7 ssenariy o‘tdi; yangi ulash testining aniq
  matn locatorida xato tuzatilib, alohida run **1/1 pass** bo‘ldi. Jami 8
  ssenariy: 6 mavjud real lokal API oqimi va 2 yangi Telegram UI testi.
  Telegram claim holati brauzerda mock; haqiqiy Telegramga testdan xabar
  yuborilmagan. Saytda ism/IDni tekshirish, checkboxsiz tasdiqlay olmaslik,
  uzishni tasdiqlash, admin/resepsion uchun server xatosidan qayta urinish bor.
- `db:migrations:verify`: toza
  `sihhat_migration_check_1791042965652_61cc32ac` bazasida **7 migratsiya**,
  inventory exclusion va **4 ledger guard** saqlandi.
- `npm run openapi` orqali `/telegram/account`, `/telegram/link`,
  `/telegram/link/:id/confirm`, `/telegram/disconnect` va secret header bilan
  `/telegram/webhook` shartnomalari eksport qilindi.
- Rasmiy `getMe` va `getWebhookInfo`: `@sihhat_admins_bot` ulandi,
  mavjud webhook yo‘q. `telegram:configure` o‘zbekcha commands, tavsif va
  commands menu sozladi. Lokal polling worker ishga tushdi; API readiness
  HTTP 200. Xodimning Telegramdan hisobni ulashi va production/HTTPS
  webhook qabul sinovi bajarilgan deb belgilanmagan.
- Token va webhook secret faqat ignored `.local/secrets/providers.env`da;
  ACL loyiha egasi va SYSTEM uchun. `check:secrets` bot token formatini ham
  tekshiradi; maxfiy qiymatlarni chiqarmaydi. Gitga yuboriladigan manbalar
  tekshiruvda maxfiy qiymatsiz chiqdi. Android kodi/APK bu bosqichda
  o‘zgartirilmadi va qayta build qilinmadi.

Telegram uchun doimiy server, telefon orqali kabinetga kiradigan haqiqiy
HTTPS URLlar va foydalanuvchining saytdagi shaxs tasdig‘i kerak. Kompyuter
o‘chsa lokal worker ham to‘xtaydi. Polling bir replika bilan ishlaydi.
Telegram senddan keyingi crashda xabar takrorlanishi mumkin; ichki bron
versiyasi va task/support idempotency yozuvlari takroriy amalni cheklaydi.
Tugmalar va ishga tushirish [Telegram yo‘riqnomasi](TELEGRAM_BOT.md)da.

## 2026-10-03 Tezcheck, AI sarfi va yangi Android UI

- Berilgan Tezcheck kaliti bilan `/me`, `/cash-desks`, `/payment-methods`,
  `/transactions`, `/balance` va `/stats` **HTTP 200**. Bitta UZS kassa:
  `state=draft`, `accepts_payments=false`; Click, Payme va Uzcard/Humo
  usullari ko‘rindi, tranzaksiya ro‘yxati bo‘sh. Haqiqiy to‘lov, refund yoki
  bank o‘tkazmasi bajarilmadi. Dalil `.local/tezcheck-connectivity.json`da;
  qayta tekshirish `npm run tezcheck:check` bilan.
- `PAYMENT_MODE=tezcheck` lokal serverda yoqildi. Checkout, provider
  idempotency, shifrlangan havola, DB lease/polling va xom tana webhook
  imzosi amalga oshirildi. Faol bo‘lmagan kassa va tarmoq xatosi bronning
  boshlang‘ich rezervini to‘lovga aylantirmaydi. Noma’lum natija inventarni
  bo‘shatmaydi; faqat provider tasdiqlagan cancellation rezervni yopadi.
  Test-provider ledger yaratmaydi. Refund/dispute/chargeback yoki summa/fee
  nomuvofiqligi `REVIEW` va payout yaratish/tasdiqlash blokiga olib keladi.
  Tezcheck hujjatida refund endpointi yo‘q; avtomatik refund bajarilmaydi.
- `npm test`: **54/54 pass**, 0 fail. 9 ta Tezcheck ssenariyi:
  draft/tarmoq xatosi, yo‘qolgan javob/idempotency, kech haqiqiy to‘lov,
  test-provider, noto‘g‘ri summa, webhook imzosi/rotation/dedup,
  ishonchsiz URL, net bank reestri/refund bloklari va invoice ruxsatlari.
  Yangi AI sarfi testi admin ruxsati, Tashkent davri, bo‘sh narxlar,
  o‘lchanmagan tokenlar va failed so‘rov xarajatini tekshirdi.
- AI sarfi admin paneli va `GET /superadmin/ai/usage`da model/natija/davr
  bo‘yicha ko‘rinadi. Narxlar bo‘sh bo‘lsa USD xarajati `null`; sozlangan
  joriy narxlar bilan taxmin hisoblanadi. Bu provider invoicei yoki ledger
  xarajati emas. Hisobotda chat matni va mijoz identifikatorlari yo‘q.
- Toza `sihhat_migration_check_1791050921110_e58a1c7e` bazasida
  **8 migratsiya**, inventory exclusion va **4 ledger guard** tekshirildi.
- `npm run build:api`, `npm run check` va ikkala Next.js buildi o‘tdi.
  `npm run openapi`: **145 operation, 35 named schema**; yangi webhook,
  payment refresh, Tezcheck overview va AI usage shartnomalari eksport qilindi.
  Checkout javobidagi nullable `expires_at` lokal/Payme javoblarida ham bor;
  ayrim boshqa ikkinchi darajali javoblar hali generic object.
- Brauzerning oxirgi umumiy runi **9/9 pass**. Admin panelidagi haqiqiy
  AI usage/Tezcheck read API, direktor bron/check-in/out, resepsion ruxsati,
  maqola feedi va Telegram ulash tekshirildi. Tezcheck tarmoq xatosidan qayta
  urinish/draft holati hamda Telegram claim javoblari brauzerda mock;
  test merchant to‘lovi yoki haqiqiy Telegram xabari yuborilmadi.
  Admin loginlari har safar yangi TOTP vaqt qadamini ishlatadi; replay himoyasi
  saqlangan. Hisobot `.local/playwright-report/index.html`da.
- Flutter analyzer muammosiz, **20/20 unit/widget pass**. Kichik ekran
  (320 px, katta matn), filtr klaviaturasi/invalid narxi va uzun sanatoriya
  sahifasidagi doim ko‘rinadigan bron tugmasi ham tekshirildi.
- Original Flutter wellness dizayni: forest/mint ranglar, katta kartalar,
  qidiruvga olib boradigan bosh blok, bounded filtr, narxli action dock va
  5 bo‘limli navigatsiya. Dekorativ tog‘ rasmi CustomPainter; haqiqiy
  sanatoriya fotosi sifatida ishlatilmaydi. UI manbalari mobile READMEda.
- `npm run mobile:preview -- RF8Y1091K8D`: yangilangan arm64 debug APK
  Samsung SM-A165Fga ma’lumotlar saqlangan holda o‘rnatildi. Force-stop
  `28840 → 29873` yangi jarayonida bosh sahifa va API katalogi ochildi;
  screenshot `.local/mobile-design/home.png`, dalil `device-check.json`da.
  Bu yangi buildda haqiqiy provider to‘lovi, payment return yoki telefonni
  to‘liq qayta yuklash sinovi bajarildi degani emas.
- APKda **24 maxfiy qiymat bayt namunasi**, moslik **0**.
  Preview SHA-256:
  `4091509eb26ebee315c5bbb5d4d20f2f2d86561ed26630f0ca3b5ca77cd2979f`.
  APK: [sihhat-uz-preview.apk](../.local/releases/sihhat-uz-preview.apk).
  Debug API `http://127.0.0.1:4000`; USB reverse va lokal API talab qiladi.
  8 GB xotirali Windows uchun Gradle heap 2 GB, workers 2 qilib sozlandi;
  oldingi vaqt chegarasi xatosidan keyingi build muvaffaqiyatli o‘tdi.

Tezcheck kassasini faollashtirish, haqiqiy HTTPS endpoint va provider bergan
webhook siri qolgan. Kalit serverdagi ignored, ACL bilan cheklangan faylda;
APK, brauzer, source yoki Gitga berilmagan. Integratsiya shartnomasi va
qo‘lda solishtirish tartibi [Tezcheck yo‘riqnomasi](TEZCHECK.md)da.

## Muhit

- Node.js 24.15.0, npm 11.12.1 mavjud.
- PostgreSQL 18, Android SDK va JDK mavjud; `sihhat`, `sihhat_test` va alohida restore/evidence bazalari ishlatildi.
- Docker PATHda yo‘q; lokal muhit PostgreSQL + fayl storage + DB worker orqali ishlaydi. Docker Compose Redis/S3 varianti hali ishga tushirilmagan.
- Flutter 3.47.5 / Dart 3.13.4 `.local/tools/flutter`da. Windowsdagi native hook uchun mavjud bo‘shliqsiz SDK yo‘li mobile yo‘riqnomasida ko‘rsatilgan.
- Mavjud uchta reja hujjati saqlangan; ishlatilmagan root `codex` npm paketi
  2026-10-08 olib tashlandi, Railway SDK lockfilega qo‘shildi.

## Ochiq tashqi shartlar

Gemini, Eskiz va Tezcheck hisoblari berildi, yuqoridagi ulanishlar tekshirildi. 2026-10-13 Hostra HTTPS deployi, PostgreSQL/Redis va private persistent media ishga tushirildi; login/MFA va ommaviy API tekshirildi. 2026-10-08 Tezcheck kassasi active/accepts_payments=true; haqiqiy direct merchant checkout va webhook siri/qabuli kerak. Eskiz OTP matnini tasdiqlatish va haqiqiy kod yuborish sinovi qolgan; SMS OTP yopiq. Real sanatoriya, bank rekvizitlari, push, mustaqil zaxira/tiklash mashqi va Androidning HTTPS signed release sinovi kerak; Payme bevosita adapteri tanlansa rasmiy merchant rekvizitlari ham talab qilinadi. Haqiqiy pul amallari bajarilmagan. Tariflar va refund/payout qoidalari pilot uchun tasdiqlanishi kerak.

## Qolgan ishlar

1. Har sanatoriyaning direct merchant ulanishi va haqiqiy to‘lov/HTTPS webhookni tekshirish; Eskiz OTPni tasdiqlatish va Hostra zaxira/tiklash tartibini tekshirish. Android release APKni `https://sihhat-mirsaid2028.wwwz.uz/api` bilan qayta yig‘ish, provider payment return va telefonni to‘liq qayta yuklashdan tiklanishni tekshirish.
2. Eskiz hisobini test rejimidan chiqarish va OTP matnini tasdiqlatish; shundan keyin haqiqiy kirish kodi sinovi. OTPdan tashqari SMS bildirishnoma adapteri ham qolgan.
3. Ayrim ikkinchi darajali OpenAPI javoblarini aniqlashtirish; Redis/S3, tanlangan to‘lov provayderi va push muhitlarini stagingda tekshirish. AI token/model/davr va sozlangan narxli USD hisoboti amalga oshirildi; haqiqiy provider invoiceini solishtirish pilotda qolgan.
4. Real sanatoriya bilan inventar, bank payout/refund va backup/media tiklash pilotini bajarish.
