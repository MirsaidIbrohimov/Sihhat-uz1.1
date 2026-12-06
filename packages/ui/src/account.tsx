"use client";
import { useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck,
  Camera,
  Check,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  Globe,
  KeyRound,
  Laptop,
  Mail,
  Megaphone,
  MessageSquare,
  Monitor,
  Newspaper,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { api } from "@sihhat/api-client";
import { prepareAvatarDataUrl, validateAvatarFile } from "./avatar";
import { AuthHistoryPanel, DeviceCell } from "./auth-history";
import {
  Act,
  Card,
  dateTime,
  ErrorBox,
  label,
  Loading,
  PageHeading,
  Table,
  usePortal,
  useRemote,
} from "./components";

export function getAvatarFallback(userId?: string | null): string | null {
  if (!userId || typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(`sihhat_avatar_fallback:${userId}`);
  } catch {
    return null;
  }
}

export function formatUserPublicId(user?: {
  id?: string | null;
  publicId?: number | string | null;
  public_id?: number | string | null;
} | null): string {
  const raw = user?.publicId ?? user?.public_id;
  if (typeof raw === "number" && raw >= 100000 && raw <= 999999) {
    return String(raw);
  }
  if (typeof raw === "string" && /^\d{5,8}$/.test(raw.trim())) {
    return raw.trim();
  }
  const id = user?.id;
  if (!id) return "100000";
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return String(100000 + ((h >>> 0) % 900000));
}

export function MyAccount({ changePassword }: { changePassword: () => void }) {
  const ctx = usePortal(),
    sessions = useRemote("/auth/sessions", ctx.epoch);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [localAvatar, setLocalAvatar] = useState<string | null>(() =>
    getAvatarFallback(ctx.actor.id),
  );
  const displayAvatarUrl =
    ctx.actor.avatarUrl ?? localAvatar ?? getAvatarFallback(ctx.actor.id);
  const role = ctx.admin
    ? "SUPERADMIN"
    : (ctx.actor.memberships.find(
        (m) => m.sanatoriumId === ctx.tenant && m.status === "ACTIVE",
      )?.role ?? ctx.actor.memberships.find((m) => m.status === "ACTIVE")?.role ?? "STAFF");

  const handleAvatarSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const validationError = validateAvatarFile(file);
    if (validationError) {
      setAvatarError(validationError);
      ctx.notice(validationError);
      return;
    }
    setAvatarBusy(true);
    setAvatarError("");
    try {
      const avatarUrl = await prepareAvatarDataUrl(file);
      const fallbackKey = ctx.actor?.id
        ? `sihhat_avatar_fallback:${ctx.actor.id}`
        : "";
      try {
        await api("/auth/profile", "PATCH", {
          avatarUrl,
          ...(ctx.actor?.name ? { name: ctx.actor.name } : {}),
        });
        if (fallbackKey && typeof window !== "undefined") {
          window.localStorage.removeItem(fallbackKey);
        }
        setLocalAvatar(null);
        ctx.reloadActor?.();
        ctx.refresh();
        ctx.notice("Profil rasmi yangilandi");
      } catch (err) {
        const apiErr = err as { status?: number; code?: string };
        if (
          apiErr?.status === 422 &&
          apiErr?.code === "VALIDATION_ERROR" &&
          fallbackKey &&
          typeof window !== "undefined"
        ) {
          window.localStorage.setItem(fallbackKey, avatarUrl);
          setLocalAvatar(avatarUrl);
          ctx.reloadActor?.();
          ctx.refresh();
          ctx.notice(
            "Profil rasmi bu qurilmada saqlandi (server yangilanishi kutilmoqda)",
          );
          return;
        }
        throw err;
      }
    } catch (err: any) {
      const msg = err?.message || "Profil rasmini yuklashda xatolik";
      setAvatarError(msg);
      ctx.notice(msg);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleAvatarRemove = async () => {
    setAvatarBusy(true);
    setAvatarError("");
    try {
      const fallbackKey = ctx.actor?.id
        ? `sihhat_avatar_fallback:${ctx.actor.id}`
        : "";
      if (fallbackKey && typeof window !== "undefined") {
        window.localStorage.removeItem(fallbackKey);
      }
      setLocalAvatar(null);
      try {
        await api("/auth/profile", "PATCH", {
          avatarUrl: null,
          ...(ctx.actor?.name ? { name: ctx.actor.name } : {}),
        });
      } catch (err) {
        const apiErr = err as { status?: number; code?: string };
        if (!(apiErr?.status === 422 && apiErr?.code === "VALIDATION_ERROR")) {
          throw err;
        }
      }
      ctx.reloadActor?.();
      ctx.refresh();
      ctx.notice("Profil rasmi o‘chirildi");
    } catch (err: any) {
      const msg = err?.message || "Profil rasmini o‘chirishda xatolik";
      setAvatarError(msg);
      ctx.notice(msg);
    } finally {
      setAvatarBusy(false);
    }
  };

  const close = (id?: string) =>
    ctx.form({
      title: id
        ? "Boshqa qurilmadagi kirishni yopish"
        : "Boshqa qurilmalardan chiqish",
      fields: [],
      description:
        "Ushbu qurilmadagi kirish saqlanadi. Yopilgan qurilmada qayta kirish talab qilinadi.",
      submit: () =>
        api(
          id ? `/auth/sessions/${id}/revoke` : "/auth/sessions/revoke-others",
          "POST",
          {},
        ),
      done: ctx.refresh,
    });

  const editEmail = () =>
    ctx.form({
      title: ctx.actor.email ? "Email manzilni tahrirlash" : "Email manzil qo‘shish",
      description: ctx.admin
        ? "Parolni unutgan hamkorlar, 1 soatda 5 marta xato parol urinishlari va boshqa muhim xavfsizlik/platforma xabarlari ushbu emailga hamda Telegram botga yuboriladi."
        : "Shaxsiy aloqa va bildirishnomalar uchun elektron pochta manzilingizni kiriting.",
      fields: [
        {
          key: "email",
          label: "Elektron pochta (Email)",
          type: "email",
          required: false,
          maxLength: 120,
          value: ctx.actor.email ?? "",
          emailAvailabilityCheck: true,
          emailCheckExcludeUserId: ctx.actor.id,
          hint: "Faqat boshqa hisobga ulanmagan email manzil kiritilishi mumkin. O‘chirish uchun bo‘sh qoldirib saqlang.",
        },
      ],
      submit: (values) =>
        api("/auth/profile", "PATCH", {
          email: typeof values.email === "string" && values.email.trim() ? values.email.trim().toLowerCase() : null,
        }),
      done: () => {
        ctx.reloadActor?.();
        ctx.refresh();
      },
    });

  const tenantName =
    ctx.tenants.find((s) => s.id === ctx.tenant)?.name ??
    (ctx.admin ? "Barcha sanatoriyalar (Markaziy platforma)" : "Biriktirilgan sanatoriya");

  return (
    <>
      <PageHeading
        title="Mening hisobim"
        subtitle="Shaxsiy profilingiz, profil rasmi, xavfsizlik sozlamalari va faol qurilmalar."
      />

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleAvatarSelected}
      />

      {/* Modern Profile Hero Card */}
      <div className="profile-hero">
        <div className="profile-hero-left">
          <div style={{ position: "relative", flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarBusy}
              title="Profil rasmini yuklash (maks. 15 MB)"
              className="profile-hero-avatar"
              style={{
                padding: 0,
                cursor: avatarBusy ? "wait" : "pointer",
                overflow: "hidden",
              }}
            >
              {displayAvatarUrl ? (
                <img
                  src={displayAvatarUrl}
                  alt={ctx.actor.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                ctx.actor.name.slice(0, 2).toUpperCase()
              )}
            </button>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarBusy}
              aria-label="Profil rasmini yuklash"
              title="Rasm yuklash (maks. 15 MB)"
              style={{
                position: "absolute",
                right: "-2px",
                bottom: "-2px",
                width: "26px",
                height: "26px",
                borderRadius: "50%",
                border: "2px solid var(--surface)",
                background: "linear-gradient(135deg, #6366f1 0%, #0ea5e9 100%)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(0,0,0,0.35)",
              }}
            >
              <Camera size={13} />
            </button>
          </div>
          <div>
            <h2 className="profile-hero-name">{ctx.actor.name}</h2>
            <div className="profile-pills">
              <span className="role-pill">{label[role] ?? role}</span>
              <span className="login-pill">ID: #{formatUserPublicId(ctx.actor)}</span>
              <span className="login-pill">@{ctx.actor.login ?? "user"}</span>
              <span className="status-pill online">
                <span className="status-dot" /> Onlayn
              </span>
            </div>
            <div style={{ fontSize: "12px", color: "var(--muted)", marginTop: "6px" }}>
              Profil rasmi chatda ko‘rinadi · PNG, JPEG, WEBP, GIF (maks. 15 MB)
            </div>
            {avatarError && (
              <div style={{ fontSize: "12px", color: "var(--error-ink)", marginTop: "4px", fontWeight: 600 }}>
                {avatarError}
              </div>
            )}
          </div>
        </div>
        <div className="toolbar" style={{ marginTop: 0, flexWrap: "wrap" }}>
          <button
            type="button"
            className="button secondary"
            disabled={avatarBusy}
            style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            onClick={() => avatarInputRef.current?.click()}
          >
            <Camera size={15} />{" "}
            {avatarBusy
              ? "Yuklanmoqda..."
              : displayAvatarUrl
                ? "Rasmni o‘zgartirish"
                : "Rasm yuklash"}
          </button>
          {displayAvatarUrl && (
            <button
              type="button"
              className="button secondary"
              disabled={avatarBusy}
              style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "var(--error-ink)" }}
              onClick={handleAvatarRemove}
            >
              <Trash2 size={14} /> Rasmni o‘chirish
            </button>
          )}
          <button
            className="button secondary"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            onClick={() =>
              ctx.form({
                title: "Ismni o‘zgartirish",
                fields: [
                  {
                    key: "name",
                    label: "Ism",
                    required: true,
                    minLength: 2,
                    maxLength: 120,
                    value: ctx.actor.name,
                  },
                ],
                submit: (values) => {
                  const cleaned: Record<string, unknown> = {};
                  for (const [k, val] of Object.entries(values)) {
                    if (val !== "" && val !== undefined) cleaned[k] = val;
                  }
                  return api("/auth/profile", "PATCH", cleaned);
                },
                done: () => {
                  ctx.reloadActor?.();
                  ctx.refresh();
                },
              })
            }
          >
            <Edit3 size={15} /> Ismni o‘zgartirish
          </button>
          <button
            className="button secondary"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            onClick={editEmail}
          >
            <Mail size={15} /> {ctx.actor.email ? "Emailni tahrirlash" : "Email qo‘shish"}
          </button>
          <button
            className="button primary"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            onClick={changePassword}
          >
            <KeyRound size={15} /> Parolni almashtirish
          </button>
        </div>
      </div>

      {ctx.admin && !ctx.actor.email && (
        <div className="account-email-banner" role="status">
          <div>
            <strong>Bildirishnomalar uchun email qo‘shilmagan</strong>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Parolni tiklash so‘rovlari, 1 soatda 5+ xato parol urinishlari va tizimdagi muhim hodisalarni pochtangizga olish uchun email kiriting.
            </p>
          </div>
          <button type="button" className="button primary" onClick={editEmail}>
            <Mail size={15} /> Email qo‘shish
          </button>
        </div>
      )}

      {/* Profile Details Grid */}
      <div className="profile-stats-grid">
        <div className="profile-stat-card">
          <span className="profile-stat-label">Foydalanuvchi ID raqami</span>
          <div className="profile-stat-value">#{formatUserPublicId(ctx.actor)}</div>
        </div>
        <div className="profile-stat-card">
          <span className="profile-stat-label">To‘liq ism</span>
          <div className="profile-stat-value">{ctx.actor.name}</div>
        </div>
        <div className="profile-stat-card">
          <span className="profile-stat-label">Tizim logini</span>
          <div className="profile-stat-value">{ctx.actor.login ?? "—"}</div>
        </div>
        <div className="profile-stat-card">
          <span className="profile-stat-label">Elektron pochta (Xabarlar)</span>
          <div className="profile-stat-value">{ctx.actor.email ?? "Kiritilmagan"}</div>
        </div>
        <div className="profile-stat-card">
          <span className="profile-stat-label">Telefon raqam</span>
          <div className="profile-stat-value">{ctx.actor.phone ?? "—"}</div>
        </div>
        <div className="profile-stat-card">
          <span className="profile-stat-label">Tizim doirasi / Sanatoriya</span>
          <div className="profile-stat-value">{tenantName}</div>
        </div>
      </div>

      {/* Active Sessions Card */}
      <Card
        title="Faol kirishlar va sessiyalar"
        aside={
          <button
            className="button secondary"
            disabled={!sessions.data?.data.some((row: any) => !row.current)}
            onClick={() => close()}
          >
            Boshqa qurilmalardan chiqish
          </button>
        }
      >
        {sessions.loading ? (
          <Loading />
        ) : sessions.error ? (
          <ErrorBox message={sessions.error} retry={sessions.reload} />
        ) : (
          <Table
            rows={sessions.data?.data ?? []}
            columns={[
              {
                label: "Qurilma va ta’rifi",
                render: (row) => (
                  <DeviceCell
                    deviceLabel={row.deviceLabel}
                    channel={row.channel}
                    userAgent={row.userAgent}
                    deviceType={row.deviceType}
                    deviceTypeLabel={row.deviceTypeLabel}
                    browser={row.browser}
                    os={row.os}
                    channelLabel={row.channelLabel}
                    deviceSummary={row.deviceSummary}
                    current={Boolean(row.current)}
                    isOnline={Boolean(row.isOnline)}
                  />
                ),
              },
              {
                label: "IP manzil",
                render: (row) => (
                  <span className="ip-chip">
                    <Globe size={12} />
                    {row.ipAddress || "unknown"}
                  </span>
                ),
              },
              {
                label: "Kirish boshlangan",
                render: (row) => dateTime(row.createdAt),
              },
              {
                label: "Oxirgi faollik",
                render: (row) => dateTime(row.lastActivityAt),
              },
            ]}
            actions={(row) =>
              row.current ? (
                <span className="muted" style={{ fontSize: "13px" }}>Ushbu brauzer</span>
              ) : (
                <Act danger onClick={() => close(row.id)}>Kirishni yopish</Act>
              )
            }
          />
        )}
      </Card>

      <div style={{ marginTop: 20 }}>
        <AuthHistoryPanel
          mode="self"
          showUserColumn={false}
          title="Kirish va chiqish tarixi (Qurilma va IP manzil)"
        />
      </div>
    </>
  );
}

export function RoleGuide() {
  const ctx = usePortal();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const role = ctx.admin
    ? "SUPERADMIN"
    : (ctx.actor.memberships.find(
        (m) => m.sanatoriumId === ctx.tenant && m.status === "ACTIVE",
      )?.role ?? ctx.actor.memberships.find((m) => m.status === "ACTIVE")?.role ?? "STAFF");

  const allGuides = [
    {
      category: "security",
      categoryLabel: "Xavfsizlik",
      title: "Hisob va shaxsiy xavfsizlik",
      icon: <ShieldCheck size={22} />,
      text: "Shaxsiy parolni yangilash, profildagi ma’lumotlarni to‘g‘rilash va boshqa qurilmalardagi faol kirishlarni nazorat qilish.",
      steps: [
        "«Mening hisobim» bo‘limida parolingizni muntazam ravishda almashtirib turing.",
        "Notanish yoki eski qurilmalardan kirishlarni «Kirishni yopish» tugmasi bilan to‘xtating.",
        "Parolni unutgan holda direktor yoki superadminga murojaat qiling.",
      ],
      section: "account",
    },
    ...(!ctx.admin
      ? [
          {
            category: "security",
            categoryLabel: "Xavfsizlik",
            title: "Hamkor shartlari va platforma qoidalari",
            icon: <ShieldCheck size={22} />,
            text: "Sanatoriya profili, xona kvotasi, to‘g‘ridan-to‘g‘ri to‘lovlar, refund intizomi va xodimlar mas’uliyati bo‘yicha rasmiy qoidalar.",
            steps: [
              "Litsenziya, suratlar va tariflar haqiqiy holatga mos bo‘lishini nazorat qiling.",
              "Overbooking oldini olish uchun tashqi bronlarni darhol «Qo‘lda bron»ga kiriting.",
              "Direktor, resepsion va hisobchi uchun xavfsizlik hamda maxfiylik tartibiga amal qiling.",
            ],
            section: "partner-terms",
          },
        ]
      : []),
    ...(ctx.allowed("bookings.read")
      ? [
          {
            category: "bookings",
            categoryLabel: "Bronlash",
            title: "Bronlarni boshqarish va qidiruv",
            icon: <BookOpen size={22} />,
            text: "Mehmonlarning barcha bronlarini topish, to‘lov va kelish holatlarini tekshirish hamda qo‘lda bron yaratish.",
            steps: [
              "Bron raqami, mehmon ismi yoki telefon raqami orqali tezkor qidiruvdan foydalaning.",
              "Tasdiqlangan, kelgan, ketgan yoki bekor qilingan bronlar filtri mavjud.",
              "Telefon orqali murojaat qilgan mijozlar uchun «Qo‘lda bron» tugmasini bosing.",
            ],
            section: "bookings",
          },
          {
            category: "bookings",
            categoryLabel: "Bronlash",
            title: "Bugungi ishlar va navbatchilik",
            icon: <CalendarCheck size={22} />,
            text: "Bugun keladigan (check-in) va ketadigan (check-out) mehmonlarni qabul qilish hamda xonalarni topshirish.",
            steps: [
              "Keladigan mehmonning shaxsini tasdiqlovchi hujjati va bron raqamini tekshiring.",
              "Xonaga joylashtirilgach «Joylashtirish» (Check-in) amalini bosing.",
              "Mehmon safari tugagach «Ketishni qayd etish» (Check-out) amalini yakunlang.",
            ],
            section: "today",
          },
        ]
      : []),
    ...(ctx.allowed("inventory.manage") || ctx.allowed("bookings.read")
      ? [
          {
            category: "bookings",
            categoryLabel: "Bronlash",
            title: "Xonalar fondi va tariflar",
            icon: <Building2 size={22} />,
            text: "Xona turlari, raqamlar, yotoq o‘rinlari sig‘imi va mavsumiy narx tariflarini sozlash.",
            steps: [
              "Xona turlari (Standart, Lyuks, Kottej) va mehmon sig‘imini belgilang.",
              "Har bir xonaga raqam yoki maxsus kod biriktiring.",
              "Faol tariflar bo‘yicha kunlik narx va bekor qilish qoidalarini belgilang.",
            ],
            section: "inventory",
          },
        ]
      : []),
    ...(ctx.allowed("reports.operational.read") || ctx.allowed("reports.financial.read")
      ? [
          {
            category: "finance",
            categoryLabel: "Moliya",
            title: "Moliyaviy hisobotlar va eksport",
            icon: <FileSpreadsheet size={22} />,
            text: "Faqat to‘langan bronlar tushumi, xona-tun bandligi va buxgalteriya uchun Excel/CSV hisobotlar.",
            steps: [
              "Kerakli hisobot davrini (kun, oy yoki sana oralig‘i) tanlang.",
              "Statistika va grafiklarda faqat haqiqiy to‘langan bronlar aks etadi.",
              "Batafsil ro‘yxatni olish uchun «Excel yuklab olish» tugmasidan foydalaning.",
            ],
            section: "dashboard",
          },
        ]
      : []),
    ...(ctx.allowed("payments.read")
      ? [
          {
            category: "finance",
            categoryLabel: "Moliya",
            title: "Onlayn to‘lovlar va TezCheck",
            icon: <CreditCard size={22} />,
            text: "Payme, Click, Uzcard va Humo orqali amalga oshirilgan to‘lovlar monitoringi hamda kassa holati.",
            steps: [
              "Ro‘yxatda faqat muvaffaqiyatli yakunlangan to‘lovlar ko‘rsatiladi.",
              "TezCheck integratsiyasi orqali kassa va API ulanishini yangilab turing.",
              "Tezkor sana tugmalari (Bugun, 7 kun, 30 kun, Bu oy) yordamida saralang.",
            ],
            section: "payments",
          },
        ]
      : []),
    ...(ctx.allowed("staff.invite") || ctx.allowed("staff.reset")
      ? [
          {
            category: "staff",
            categoryLabel: "Jamoa",
            title: "Jamoa va xodimlar boshqaruvi",
            icon: <Users size={22} />,
            text: "Yangi resepshn yoki hisobchini taklif qilish, huquqlarni belgilash va parolni tiklash.",
            steps: [
              "«Xodim taklif qilish» tugmasi orqali resepshn yoki hisobchini ro‘yxatdan o‘tkazing.",
              "Yangi xodimga bir martalik login va vaqtinchalik parolni taqdim eting.",
              "Parolini unutgan xodimlar uchun «Parolni tiklash» amalini bajaring.",
            ],
            section: "staff",
          },
        ]
      : []),
    ...(ctx.admin
      ? [
          {
            category: "staff",
            categoryLabel: "Jamoa",
            title: "Parol tiklash arizalari",
            icon: <KeyRound size={22} />,
            text: "Hamkorlar kirish sahifasida «Parolni unutdingizmi?» tugmasini bosganda yuborilgan arizalarni ko‘rib chiqish va yangi parol o‘rnatish.",
            steps: [
              "«Kutilmoqda» tabida yangi kelgan so‘rovlarni, login va aloqa telefonini tekshiring.",
              "«Parolni tiklash» orqali yangi parol (yoki avtomatik kuchli parol) o‘rnating va eski sessiyalarni yoping.",
              "Shubhali yoki noto‘g‘ri so‘rovlarni izoh bilan «Rad etish» orqali yoping.",
            ],
            section: "password-resets",
          },
        ]
      : []),
    {
      category: "communication",
      categoryLabel: "Aloqa",
      title: "Yordam xizmati va murojaatlar",
      icon: <MessageSquare size={22} />,
      text: "Mijozlar va sanatoriyalar bilan Telegram uslubidagi qulay chatda suhbatlashish va muammolarni hal qilish.",
      steps: [
        "Murojaatlar ro‘yxatidan kerakli suhbatni tanlang va xabarlar tarixini ko‘ring.",
        "Quyi maydonga to‘g‘ridan-to‘g‘ri javob yozib yuboring (har 10 soniyada yangilanadi).",
        "Masala hal qilingach, murojaatni «Yopish» tugmasi orqali yakunlang.",
      ],
      section: "support",
    },
    ...(ctx.admin
      ? [
          {
            category: "communication",
            categoryLabel: "Aloqa",
            title: "Reklama va bannerlar",
            icon: <Megaphone size={22} />,
            text: "Mobil ilovada ko‘rsatiladigan reklama bannerlari va e’lonlar kampaniyasini yaratish.",
            steps: [
              "Reklama uchun rasm, havola va yo‘naltiriladigan sanatoriyani tanlang.",
              "Bosh sahifadagi joylashuv turi va faol muddatini belgilang.",
              "Reklama muddati tugaganda uni arxivga oling yoki to‘xtating.",
            ],
            section: "ads",
          },
        ]
      : []),
  ];

  const categories = [
    { id: "all", label: "Barchasi" },
    { id: "security", label: "Xavfsizlik" },
    { id: "bookings", label: "Bronlash" },
    { id: "finance", label: "Moliya" },
    { id: "staff", label: "Jamoa" },
    { id: "communication", label: "Aloqa" },
  ];

  const filteredGuides = allGuides.filter((g) => {
    const matchesCategory = activeCategory === "all" || g.category === activeCategory;
    const matchesSearch =
      !search.trim() ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.text.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <>
      <PageHeading
        title="Foydalanish yo‘riqnomasi"
        subtitle={`${label[role] ?? role} roli uchun batafsil qo‘llanmalar va tezkor ko‘rsatmalar.`}
      />

      {/* Guide Controls: Search & Category Chips */}
      <div className="guide-controls">
        <input
          type="text"
          className="guide-search"
          placeholder="Yo‘riqnomalardan qidirish (masalan: bron, xodim, to‘lov, hisobot)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="guide-category-chips">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`guide-chip ${activeCategory === cat.id ? "active" : ""}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Guide Cards Grid */}
      <div className="guide-grid">
        {!filteredGuides.length && (
          <div style={{ gridColumn: "1 / -1", padding: "40px 20px", textAlign: "center", color: "var(--muted)" }}>
            Qidiruv bo‘yicha yo‘riqnoma topilmadi. Boshqa so‘z bilan izlab ko‘ring.
          </div>
        )}
        {filteredGuides.map((guide) => (
          <div className="guide-card" key={guide.title}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div className="guide-card-icon">{guide.icon}</div>
                <span className="role-pill" style={{ textTransform: "none" }}>
                  {guide.categoryLabel}
                </span>
              </div>
              <h3 className="guide-card-title">{guide.title}</h3>
              <p className="guide-card-text">{guide.text}</p>
              <ul className="guide-step-list">
                {guide.steps.map((step, idx) => (
                  <li className="guide-step-item" key={idx}>
                    <Check size={14} />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              className="button secondary"
              style={{
                width: "100%",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                marginTop: "10px",
              }}
              onClick={() => ctx.go(guide.section)}
            >
              Bo‘limga o‘tish <ArrowRight size={14} />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
