export type NotificationRuleCategoryId =
  | 'bookings'
  | 'finance'
  | 'partners'
  | 'communication'
  | 'security';

export type NotificationRuleChannel = 'IN_APP' | 'PUSH' | 'TELEGRAM' | 'EMAIL';

export type NotificationRuleSeverity = 'critical' | 'important' | 'standard';

export interface NotificationChannelSupport {
  inApp: boolean;
  push: boolean;
  telegram: boolean;
  email: boolean;
}

export interface NotificationRuleCategoryMeta {
  id: NotificationRuleCategoryId;
  label: string;
  description: string;
}

export interface NotificationRuleDefinition {
  topic: string;
  category: NotificationRuleCategoryId;
  title: string;
  trigger: string;
  audience: string;
  severity: NotificationRuleSeverity;
  supportedChannels: NotificationChannelSupport;
}

export const NOTIFICATION_RULE_CATEGORIES: readonly NotificationRuleCategoryMeta[] = [
  {
    id: 'bookings',
    label: 'Bronlar va mehmonlar',
    description: 'Yangi bron yaratish, tasdiqlash, joylashish, chiqish va bekor qilish hodisalari.',
  },
  {
    id: 'finance',
    label: 'To‘lovlar va moliya',
    description: 'Onlayn to‘lov, xatoliklar, pul qaytarish (refund), bank rekviziti va obuna eslatmalari.',
  },
  {
    id: 'partners',
    label: 'Hamkorlar va moderatsiya',
    description: 'Yangi sanatoriya arizalari, anketa tekshiruvi, xodim takliflari va reklama so‘rovlari.',
  },
  {
    id: 'communication',
    label: 'Aloqa va yordam xizmati',
    description: 'Yordam murojaatlari, chat javoblari, e’lonlar, vazifalar va so‘rovnomalar.',
  },
  {
    id: 'security',
    label: 'Xavfsizlik va tizim',
    description: 'Xato parol ogohlantirishlari, parol tiklash, SMS/server monitoringi, Telegram hisobot va ilova yangilanishi.',
  },
] as const;

export const NOTIFICATION_RULE_CATALOG: readonly NotificationRuleDefinition[] = [
  // 1. Bronlar va mehmonlar
  {
    topic: 'booking.created',
    category: 'bookings',
    title: 'Yangi bron yaratildi',
    trigger: 'Qo‘lda yoki onlayn yangi kafolatlangan bron yaratilganda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'booking.confirmed',
    category: 'bookings',
    title: 'Bron tasdiqlandi',
    trigger: 'Bron holati rasman tasdiqlangan (CONFIRMED) bosqichga o‘tganda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'booking.checked_in',
    category: 'bookings',
    title: 'Mehmon joylashdi (Check-in)',
    trigger: 'Resepshn mehmonning sanatoriyaga kelib joylashganini qayd etganda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'booking.checked_out',
    category: 'bookings',
    title: 'Yashash yakunlandi (Check-out)',
    trigger: 'Mehmonning sanatoriyadan chiqib ketishi qayd etilganda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'booking.cancelled',
    category: 'bookings',
    title: 'Bron bekor qilindi',
    trigger: 'Bron mijoz, hamkor yoki tizim tomonidan bekor qilinganda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'booking.no_show',
    category: 'bookings',
    title: 'Mehmon kelmadi (No-show)',
    trigger: 'Belgilangan kunda mehmon kelmagan deb qayd etilganda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },

  // 2. To‘lovlar va moliya
  {
    topic: 'payment.succeeded',
    category: 'finance',
    title: 'To‘lov muvaffaqiyatli tasdiqlandi',
    trigger: 'Onlayn to‘lov (TezCheck / Payme) muvaffaqiyatli yakunlanib bron to‘langanda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'payment.exception',
    category: 'finance',
    title: 'To‘lovda favqulodda holat (xatolik)',
    trigger: 'To‘lov qabul qilingan, lekin bron yoki xona bandligida tafovut chiqqanda darhol ogohlantiradi.',
    audience: 'Superadmin · Sanatoriya xodimlari',
    severity: 'critical',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'refund.requested',
    category: 'finance',
    title: 'Pul qaytarish (refund) so‘rovi',
    trigger: 'Mijoz yoki sanatoriya to‘lov mablag‘ini qaytarish bo‘yicha yangi so‘rov yuborganda.',
    audience: 'Superadmin · Sanatoriya xodimlari',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'refund.succeeded',
    category: 'finance',
    title: 'Pul mablag‘i qaytarildi',
    trigger: 'Provayder pul qaytarish (refund) amaliyotini muvaffaqiyatli yakunlaganda yuboriladi.',
    audience: 'Mijoz · Sanatoriya xodimlari · Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'bank.change_requested',
    category: 'finance',
    title: 'Bank rekvizitini o‘zgartirish so‘rovi',
    trigger: 'Sanatoriya yangi bank hisob raqami va rekvizitlarini tasdiqlash uchun yuborganda.',
    audience: 'Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'subscription.status_changed',
    category: 'finance',
    title: 'Abonent (obuna) holati o‘zgardi',
    trigger: 'Sanatoriya obunasi faollashganda, imtiyozli muddatga o‘tganda yoki to‘xtatilganda.',
    audience: 'Sanatoriya direktorlari va xodimlari',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'subscription.expiring',
    category: 'finance',
    title: 'Obuna muddati tugash eslatmasi',
    trigger: 'Obuna tugashiga 3, 1 yoki 0 kun qolganda har kuni avtomatik eslatma yuboriladi.',
    audience: 'Sanatoriya direktorlari',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },

  // 3. Hamkorlar va moderatsiya
  {
    topic: 'partner.registration_submitted',
    category: 'partners',
    title: 'Yangi sanatoriya hamkor arizasi',
    trigger: 'Hamkorlar paneli orqali yangi sanatoriya ro‘yxatdan o‘tish arizasini yuborganda.',
    audience: 'Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'partner.registration_approved',
    category: 'partners',
    title: 'Hamkor arizasi tasdiqlandi',
    trigger: 'Superadmin yangi hamkor arizasini tasdiqlaganda hisob ma’lumotlari bilan xush kelibsiz xabari.',
    audience: 'Yangi hamkor direktori',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: false, email: true },
  },
  {
    topic: 'partner.registration_rejected',
    category: 'partners',
    title: 'Hamkor arizasi rad etildi',
    trigger: 'Superadmin hamkor arizasini rad etganda ariza egasiga sababi ko‘rsatilgan email yuboriladi.',
    audience: 'Ariza yuborgan hamkor',
    severity: 'standard',
    supportedChannels: { inApp: false, push: false, telegram: false, email: true },
  },
  {
    topic: 'sanatorium.submitted',
    category: 'partners',
    title: 'Sanatoriya anketasi tekshiruvga yuborildi',
    trigger: 'Hamkor sanatoriya profilini moderatsiyaga va katalogga chiqarish uchun yuborganda.',
    audience: 'Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'sanatorium.moderated',
    category: 'partners',
    title: 'Sanatoriya anketasi ko‘rib chiqildi',
    trigger: 'Superadmin sanatoriya anketasini tasdiqlaganda yoki tuzatishga qaytarganda.',
    audience: 'Sanatoriya xodimlari',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'staff.invited',
    category: 'partners',
    title: 'Yangi xodim tasdiqlash so‘rovi',
    trigger: 'Sanatoriya direktori yangi xodim taklif qilib Superadmin tasdig‘iga yuborganda.',
    audience: 'Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'ad.requested',
    category: 'partners',
    title: 'Yangi reklama arizasi',
    trigger: 'Hamkor ilova yoki saytda reklama kampaniyasi joylashtirish so‘rovini yuborganda.',
    audience: 'Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },

  // 4. Aloqa va yordam xizmati
  {
    topic: 'support.opened',
    category: 'communication',
    title: 'Yordam xizmatida yangi murojaat',
    trigger: 'Mijoz yoki hamkor «Yordam xizmati» bo‘limida yangi murojaat ochganda.',
    audience: 'Superadmin · Tegishli sanatoriya',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'support.replied',
    category: 'communication',
    title: 'Yordam murojaatiga yangi javob',
    trigger: 'Yordam suhbatida yangi javob yozilganda (mijozga email bildirishnomasi bilan birga).',
    audience: 'Mijoz · Hamkor xodimlari · Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'support.assigned',
    category: 'communication',
    title: 'Yordam murojaati xodimga biriktirildi',
    trigger: 'Superadmin mijoz murojaatini sanatoriya xodimiga biriktirganda yuboriladi.',
    audience: 'Biriktirilgan sanatoriya xodimi',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'message.created',
    category: 'communication',
    title: 'E’lonlar va ommaviy xabarlar',
    trigger: 'Superadmin yoki direktor tomonidan e’lon yoki rasmiy xabar yuborilganda.',
    audience: 'Tanlangan mijozlar va hamkorlar',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'task.assigned',
    category: 'communication',
    title: 'Yangi vazifa biriktirildi',
    trigger: 'Direktor yoki Superadmin xodimga yangi topshiriq (vazifa) berganda.',
    audience: 'Tayinlangan xodim',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: true, email: false },
  },
  {
    topic: 'survey.created',
    category: 'communication',
    title: 'Yangi so‘rovnoma yuborildi',
    trigger: 'Superadmin hamkor sanatoriyalarga yangi so‘rovnoma (anketa) yuborganda.',
    audience: 'Tanlangan hamkorlar',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: false, email: false },
  },

  // 5. Xavfsizlik va tizim
  {
    topic: 'auth.bruteforce_alert',
    category: 'security',
    title: 'Ko‘p martalik xato parol urinishi',
    trigger: '1 soat ichida bitta hisobga 5 marta xato parol bilan kirishga urinilganda ogohlantiradi.',
    audience: 'Superadmin',
    severity: 'critical',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'partner.password_reset_requested',
    category: 'security',
    title: 'Hamkor parolni tiklash so‘rovi',
    trigger: 'Hamkorlar kirish oynasida «Parolni unutdingizmi?» orqali yordam so‘ralganda.',
    audience: 'Superadmin',
    severity: 'important',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'provider.sms.failed',
    category: 'security',
    title: 'SMS provayder xatoligi',
    trigger: 'Eskiz yoki tashqi SMS provayder tasdiqlash kodini yubora olmaganda ogohlantiradi.',
    audience: 'Superadmin',
    severity: 'critical',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'system.health.issue',
    category: 'security',
    title: 'Server / Worker holati ogohlantirishi',
    trigger: 'Monitoring API, worker yoki outbox navbatida uzilish yoki kechikish aniqlaganda.',
    audience: 'Superadmin',
    severity: 'critical',
    supportedChannels: { inApp: true, push: true, telegram: true, email: true },
  },
  {
    topic: 'telegram.daily',
    category: 'security',
    title: 'Telegram kunlik hisobot (Digest)',
    trigger: 'Har kuni ertalab Telegram botga ulangan xodim va Superadminga kunlik qisqa hisobot.',
    audience: 'Telegramga ulangan xodimlar · Superadmin',
    severity: 'standard',
    supportedChannels: { inApp: false, push: false, telegram: true, email: false },
  },
  {
    topic: 'telegram.linked',
    category: 'security',
    title: 'Telegram bot ulandi',
    trigger: 'Xodim yoki Superadmin hisobini Telegram botga bog‘laganda tasdiq xabari.',
    audience: 'Bog‘langan foydalanuvchi',
    severity: 'standard',
    supportedChannels: { inApp: true, push: false, telegram: true, email: false },
  },
  {
    topic: 'app.update',
    category: 'security',
    title: 'Ilovaning yangi versiyasi e’loni',
    trigger: 'Android mobil ilovasining yangi versiyasi chiqqanda foydalanuvchilarga xabar yuboriladi.',
    audience: 'Mobil ilova foydalanuvchilari',
    severity: 'standard',
    supportedChannels: { inApp: true, push: true, telegram: false, email: false },
  },
] as const;

export const NOTIFICATION_RULE_MAP = new Map<string, NotificationRuleDefinition>(
  NOTIFICATION_RULE_CATALOG.map((item) => [item.topic, item]),
);

export const NOTIFICATION_RULE_TOPICS = NOTIFICATION_RULE_CATALOG.map((item) => item.topic);
