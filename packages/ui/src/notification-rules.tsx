"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellOff,
  BookOpen,
  Building2,
  Check,
  CreditCard,
  Info,
  Mail,
  MessageSquare,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Users,
} from "lucide-react";
import { api } from "@sihhat/api-client";
import {
  Empty,
  ErrorBox,
  Loading,
  PageHeading,
  StatValue,
  dateTime,
  usePortal,
} from "./components";

type CategoryId =
  | "bookings"
  | "finance"
  | "partners"
  | "communication"
  | "security";

type Severity = "critical" | "important" | "standard";

type ChannelKey =
  | "in_app_enabled"
  | "push_enabled"
  | "telegram_enabled"
  | "email_enabled";

type NotificationRuleItem = {
  topic: string;
  category: CategoryId;
  title: string;
  trigger: string;
  audience: string;
  severity: Severity;
  supported_channels: {
    in_app: boolean;
    push: boolean;
    telegram: boolean;
    email: boolean;
  };
  enabled: boolean;
  in_app_enabled: boolean;
  push_enabled: boolean;
  telegram_enabled: boolean;
  email_enabled: boolean;
  customized: boolean;
  updated_at: string | null;
  updated_by: string | null;
  updated_by_name: string | null;
};

type CategoryInfo = {
  id: CategoryId;
  label: string;
  description: string;
  total: number;
  enabled_count: number;
  disabled_count: number;
};

type NotificationRulesResponse = {
  categories: CategoryInfo[];
  summary: {
    total: number;
    enabled_count: number;
    disabled_count: number;
    customized_count: number;
    channels: {
      in_app: { enabled: number; supported: number };
      push: { enabled: number; supported: number };
      telegram: { enabled: number; supported: number };
      email: { enabled: number; supported: number };
    };
  };
  rules: NotificationRuleItem[];
  note: string;
};

const categoryIcons: Record<CategoryId, typeof BookOpen> = {
  bookings: BookOpen,
  finance: CreditCard,
  partners: Building2,
  communication: MessageSquare,
  security: ShieldAlert,
};

const severityMeta: Record<
  Severity,
  { label: string; className: string }
> = {
  critical: { label: "Xavfsizlik / Favqulodda", className: "nr-sev-critical" },
  important: { label: "Muhim", className: "nr-sev-important" },
  standard: { label: "Standart", className: "nr-sev-standard" },
};

const channelDefs: Array<{
  supportKey: keyof NotificationRuleItem["supported_channels"];
  field: ChannelKey;
  label: string;
  shortLabel: string;
  icon: typeof Bell;
}> = [
  {
    supportKey: "in_app",
    field: "in_app_enabled",
    label: "Panel / Ilova ichida",
    shortLabel: "Ilova/Panel",
    icon: Bell,
  },
  {
    supportKey: "push",
    field: "push_enabled",
    label: "Mobil Push (FCM)",
    shortLabel: "Push",
    icon: Smartphone,
  },
  {
    supportKey: "telegram",
    field: "telegram_enabled",
    label: "Telegram bot",
    shortLabel: "Telegram",
    icon: Send,
  },
  {
    supportKey: "email",
    field: "email_enabled",
    label: "Elektron pochta",
    shortLabel: "Email",
    icon: Mail,
  },
];

export function NotificationRules() {
  const ctx = usePortal();
  const [data, setData] = useState<NotificationRulesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | CategoryId>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "enabled" | "disabled" | "customized">("all");
  const [search, setSearch] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<NotificationRulesResponse>("/superadmin/notification-rules");
      setData(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, ctx.epoch]);

  const handleToggleRule = async (
    rule: NotificationRuleItem,
    patch: Partial<{
      enabled: boolean;
      in_app_enabled: boolean;
      push_enabled: boolean;
      telegram_enabled: boolean;
      email_enabled: boolean;
    }>,
    toastLabel: string,
  ) => {
    setBusyKey(rule.topic);
    try {
      const next = await api<NotificationRulesResponse>(
        "/superadmin/notification-rules",
        "PATCH",
        { topic: rule.topic, ...patch },
      );
      setData(next);
      ctx.notice(toastLabel);
    } catch (err) {
      ctx.notice((err as Error).message);
    } finally {
      setBusyKey(null);
    }
  };

  const handleCategoryBulk = async (
    category: CategoryInfo,
    enabled: boolean,
  ) => {
    setBusyKey(`cat:${category.id}`);
    try {
      const next = await api<NotificationRulesResponse>(
        "/superadmin/notification-rules/bulk",
        "POST",
        { category: category.id, enabled },
      );
      setData(next);
      ctx.notice(
        enabled
          ? `«${category.label}» bo‘limidagi barcha xabarlar yoqildi`
          : `«${category.label}» bo‘limidagi barcha xabarlar o‘chirildi`,
      );
    } catch (err) {
      ctx.notice((err as Error).message);
    } finally {
      setBusyKey(null);
    }
  };

  const handleResetAll = async () => {
    setBusyKey("reset:all");
    try {
      const next = await api<NotificationRulesResponse>(
        "/superadmin/notification-rules/reset",
        "POST",
        {},
      );
      setData(next);
      setConfirmReset(false);
      ctx.notice("Barcha bildirishnoma holatlari standart (yoqilgan) holatga qaytarildi");
    } catch (err) {
      ctx.notice((err as Error).message);
    } finally {
      setBusyKey(null);
    }
  };

  const filteredRules = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.rules.filter((rule) => {
      if (selectedCategory !== "all" && rule.category !== selectedCategory) return false;
      if (statusFilter === "enabled" && !rule.enabled) return false;
      if (statusFilter === "disabled" && rule.enabled) return false;
      if (statusFilter === "customized" && !rule.customized) return false;
      if (!q) return true;
      return (
        rule.title.toLowerCase().includes(q) ||
        rule.trigger.toLowerCase().includes(q) ||
        rule.audience.toLowerCase().includes(q) ||
        rule.topic.toLowerCase().includes(q)
      );
    });
  }, [data, selectedCategory, statusFilter, search]);

  const groupedCategories = useMemo(() => {
    if (!data) return [];
    return data.categories
      .map((cat) => ({
        category: cat,
        rules: filteredRules.filter((r) => r.category === cat.id),
      }))
      .filter((group) => group.rules.length > 0);
  }, [data, filteredRules]);

  return (
    <>
      <PageHeading
        title="Xabarlar nazorati"
        subtitle="Tizimda qanday holatlarda va qaysi kanallar orqali xabar (bildirishnoma) borishini yoqib-o‘chirib boshqaring."
      >
        <div className="toolbar">
          <button
            type="button"
            className="button secondary"
            disabled={loading || Boolean(busyKey)}
            onClick={() => void load()}
          >
            <RefreshCw size={16} />
            Yangilash
          </button>
          {data && data.summary.customized_count > 0 && (
            <button
              type="button"
              className="button secondary"
              disabled={Boolean(busyKey)}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={16} />
              Standart holatga qaytarish
            </button>
          )}
        </div>
      </PageHeading>

      {error && <ErrorBox message={error} retry={() => void load()} />}
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <div className="nr-shell">
            {confirmReset && (
              <div className="nr-confirm-banner" role="alert">
                <div>
                  <strong>Barcha holatlarni standart holatga qaytarasizmi?</strong>
                  <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                    Hozir o‘chirilgan yoki kanali cheklangan {data.summary.customized_count} ta holat qayta to‘liq yoqiladi.
                  </p>
                </div>
                <div className="toolbar">
                  <button
                    type="button"
                    className="button primary"
                    disabled={busyKey === "reset:all"}
                    onClick={() => void handleResetAll()}
                  >
                    Ha, barchasini yoqish
                  </button>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={busyKey === "reset:all"}
                    onClick={() => setConfirmReset(false)}
                  >
                    Bekor qilish
                  </button>
                </div>
              </div>
            )}

            <div className="stats">
              <div className="stat-card">
                <div className="stat-icon">
                  <SlidersHorizontal size={17} />
                </div>
                <div className="stat-label">Jami holatlar</div>
                <div className="stat-mid-row">
                  <StatValue value={data.summary.total} />
                </div>
                <div className="stat-foot-row">
                  <span className="stat-trend-pill">{data.categories.length} ta guruh</span>
                  <div className="stat-detail">Nazorat qilinadigan hodisalar</div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <Bell size={17} />
                </div>
                <div className="stat-label">Yoqilgan (Faol)</div>
                <div className="stat-mid-row">
                  <StatValue value={data.summary.enabled_count} />
                </div>
                <div className="stat-foot-row">
                  <span className="stat-trend-pill">Faol oqim</span>
                  <div className="stat-detail">Xabar yuborilayotgan holatlar</div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <BellOff size={17} />
                </div>
                <div className="stat-label">O‘chirilgan</div>
                <div className="stat-mid-row">
                  <StatValue value={data.summary.disabled_count} />
                </div>
                <div className="stat-foot-row">
                  <span className="stat-trend-pill">
                    {data.summary.customized_count} ta o‘zgartirilgan
                  </span>
                  <div className="stat-detail">To‘xtatilgan xabar holatlari</div>
                </div>
              </div>

              <div className="stat-card featured-stat">
                <div className="stat-icon">
                  <Power size={17} />
                </div>
                <div className="stat-label">Faol kanallar</div>
                <div className="nr-channel-summary-grid">
                  <span>
                    Ilova: <strong>{data.summary.channels.in_app.enabled}/{data.summary.channels.in_app.supported}</strong>
                  </span>
                  <span>
                    Push: <strong>{data.summary.channels.push.enabled}/{data.summary.channels.push.supported}</strong>
                  </span>
                  <span>
                    Telegram: <strong>{data.summary.channels.telegram.enabled}/{data.summary.channels.telegram.supported}</strong>
                  </span>
                  <span>
                    Email: <strong>{data.summary.channels.email.enabled}/{data.summary.channels.email.supported}</strong>
                  </span>
                </div>
                <div className="stat-foot-row">
                  <div className="stat-detail">Real vaqtda barcha servislarga ta’sir qiladi</div>
                </div>
              </div>
            </div>

            <div className="nr-note-bar">
              <Info size={16} aria-hidden="true" />
              <span>{data.note}</span>
            </div>

            <div className="card nr-controls-card">
              <div className="nr-category-tabs" role="tablist" aria-label="Xabar bo‘limlari">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === "all"}
                  className={`nr-tab ${selectedCategory === "all" ? "active" : ""}`}
                  onClick={() => setSelectedCategory("all")}
                >
                  <span>Barchasi</span>
                  <span className="nr-tab-count">{data.summary.total}</span>
                </button>
                {data.categories.map((cat) => {
                  const Icon = categoryIcons[cat.id];
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      role="tab"
                      aria-selected={active}
                      className={`nr-tab ${active ? "active" : ""}`}
                      onClick={() => setSelectedCategory(cat.id)}
                    >
                      <Icon size={15} aria-hidden="true" />
                      <span>{cat.label}</span>
                      <span className="nr-tab-count">
                        {cat.enabled_count}/{cat.total}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="nr-filter-bar">
                <div className="nr-search-box">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Holat nomi, qachon borishi, qabul qiluvchi yoki kod (masalan: bron, refund, email)..."
                    aria-label="Xabar holatlarini qidirish"
                  />
                </div>
                <div className="nr-status-pills" role="group" aria-label="Holat filtri">
                  {(
                    [
                      { id: "all", label: "Barchasi" },
                      { id: "enabled", label: `Faol (${data.summary.enabled_count})` },
                      { id: "disabled", label: `O‘chirilgan (${data.summary.disabled_count})` },
                      { id: "customized", label: `O‘zgartirilgan (${data.summary.customized_count})` },
                    ] as const
                  ).map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`nr-pill ${statusFilter === item.id ? "active" : ""}`}
                      onClick={() => setStatusFilter(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {groupedCategories.length === 0 ? (
              <div className="card" style={{ padding: 28 }}>
                <Empty text="Tanlangan filtr yoki qidiruv bo‘yicha xabar holati topilmadi" />
              </div>
            ) : (
              groupedCategories.map(({ category, rules }) => {
                const Icon = categoryIcons[category.id];
                const catBusy = busyKey === `cat:${category.id}`;
                return (
                  <section
                    className="card nr-group-card"
                    key={category.id}
                    aria-label={category.label}
                  >
                    <header className="nr-group-head">
                      <div className="nr-group-title-wrap">
                        <div className="nr-group-icon" aria-hidden="true">
                          <Icon size={18} />
                        </div>
                        <div>
                          <div className="nr-group-title-row">
                            <h2>{category.label}</h2>
                            <span className="nr-group-counter">
                              {category.enabled_count} / {category.total} faol
                            </span>
                          </div>
                          <p className="muted nr-group-desc">{category.description}</p>
                        </div>
                      </div>
                      <div className="nr-group-actions">
                        <button
                          type="button"
                          className="button soft"
                          disabled={catBusy || category.enabled_count === category.total}
                          onClick={() => void handleCategoryBulk(category, true)}
                        >
                          Barchasini yoqish
                        </button>
                        <button
                          type="button"
                          className="button soft"
                          disabled={catBusy || category.enabled_count === 0}
                          onClick={() => void handleCategoryBulk(category, false)}
                        >
                          Barchasini o‘chirish
                        </button>
                      </div>
                    </header>

                    <div className="nr-rule-list">
                      {rules.map((rule) => {
                        const rowBusy = busyKey === rule.topic || catBusy;
                        const sev = severityMeta[rule.severity];
                        return (
                          <article
                            key={rule.topic}
                            className={`nr-rule-row ${rule.enabled ? "is-enabled" : "is-disabled"}`}
                            data-topic={rule.topic}
                          >
                            <div className="nr-rule-main">
                              <div className="nr-rule-title-line">
                                <h3>{rule.title}</h3>
                                <span className={`nr-sev-badge ${sev.className}`}>
                                  {sev.label}
                                </span>
                                <span
                                  className={`badge ${rule.enabled ? "green" : "gray"}`}
                                  style={{ fontSize: 11, padding: "2px 8px" }}
                                >
                                  {rule.enabled ? "Yoqilgan" : "O‘chirilgan"}
                                </span>
                              </div>
                              <p className="nr-rule-trigger">{rule.trigger}</p>
                              <div className="nr-rule-meta">
                                <span className="nr-meta-chip">
                                  <Users size={12} aria-hidden="true" />
                                  {rule.audience}
                                </span>
                                <code className="nr-topic-code">{rule.topic}</code>
                                {rule.updated_at && (
                                  <span className="nr-updated-meta">
                                    Yangilangan: {dateTime(rule.updated_at)}
                                    {rule.updated_by_name ? ` · ${rule.updated_by_name}` : ""}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="nr-rule-controls">
                              <div
                                className="nr-channels-wrap"
                                aria-label={`${rule.title} kanallari`}
                              >
                                {channelDefs.map((ch) => {
                                  if (!rule.supported_channels[ch.supportKey]) return null;
                                  const ChIcon = ch.icon;
                                  const active = rule.enabled && rule[ch.field];
                                  return (
                                    <button
                                      type="button"
                                      key={ch.field}
                                      className={`nr-channel-chip ${active ? "on" : "off"}`}
                                      disabled={rowBusy || !rule.enabled}
                                      aria-pressed={active}
                                      title={
                                        !rule.enabled
                                          ? "Avval ushbu holatni yoqing"
                                          : `${ch.label}: ${active ? "yoqilgan (o‘chirish uchun bosing)" : "o‘chirilgan (yoqish uchun bosing)"}`
                                      }
                                      onClick={() =>
                                        void handleToggleRule(
                                          rule,
                                          { [ch.field]: !rule[ch.field] },
                                          `«${rule.title}» — ${ch.shortLabel} ${!rule[ch.field] ? "yoqildi" : "o‘chirildi"}`,
                                        )
                                      }
                                    >
                                      <ChIcon size={13} aria-hidden="true" />
                                      <span>{ch.shortLabel}</span>
                                      {active && <Check size={12} aria-hidden="true" />}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="nr-master-wrap">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={rule.enabled}
                                  aria-label={`${rule.title} xabarini ${rule.enabled ? "o‘chirish" : "yoqish"}`}
                                  className={`nr-switch ${rule.enabled ? "on" : "off"}`}
                                  disabled={rowBusy}
                                  onClick={() =>
                                    void handleToggleRule(
                                      rule,
                                      { enabled: !rule.enabled },
                                      `«${rule.title}» holati ${!rule.enabled ? "yoqildi" : "o‘chirildi"}`,
                                    )
                                  }
                                >
                                  <span className="nr-switch-thumb" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        )
      )}
    </>
  );
}
