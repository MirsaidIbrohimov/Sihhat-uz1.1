"use client";

import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  Heart,
  History,
  Home,
  Info,
  Loader2,
  LogOut,
  MapPin,
  MessageSquare,
  Moon,
  Newspaper,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Scale,
  Search,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Trash2,
  User,
  X,
} from "lucide-react";
import "./customer-web-app.css";
import {
  CustomerApiError,
  type CustomerAuthState,
  type CustomerUser,
  customerApi,
  formatCustomerPublicId,
  formatMinorUzs,
  logoutCustomerSession,
  normalizeUzbekPhoneInput,
  saveCustomerSession,
  validateAndSyncCustomerProfile,
} from "./customer-api";
import { QrCodeSvg } from "./qr-svg";
import {
  USER_TERMS_DOCS,
  USER_TERMS_VERSION,
  getUserPolicyDoc,
  type UserPolicyKey,
} from "./user-terms";
import type { RatePlanItem, SanatoriumCardData } from "./landing";

export type CustomerTab = "home" | "sanatoriums" | "bookings" | "ai" | "profile";

export interface PendingBookingIntent {
  item: SanatoriumCardData;
  ratePlan?: RatePlanItem;
  nights?: number;
}

const HEALTH_PROFILES = [
  { id: "Barchasi", label: "✨ Barcha yo‘nalishlar", keywords: [] as string[] },
  {
    id: "nafas",
    label: "🫁 Nafas yo‘llari va allergiya",
    keywords: ["nafas", "bronx", "astma", "o'pka", "o‘pka", "allerg", "tuz", "ingalyats", "zomin", "tog'", "tog‘"],
  },
  {
    id: "tayanch",
    label: "🦴 Bo‘g‘im, bel va umurtqa",
    keywords: ["bo'g'im", "bo‘g‘im", "bel", "umurtqa", "tayanch", "harakat", "massaj", "balchiq", "loy", "fizio"],
  },
  {
    id: "yurak",
    label: "❤️ Yurak va qon bosimi",
    keywords: ["yurak", "qon", "kardio", "ekg", "bosim", "tomir"],
  },
  {
    id: "asab",
    label: "🧠 Asab va uyqusizlik",
    keywords: ["asab", "nevro", "stress", "uyqu", "tinch", "dam", "basseyn", "vanna"],
  },
  {
    id: "oshqozon",
    label: "🍎 Oshqozon, jigar va ichak",
    keywords: ["oshqozon", "jigar", "ichak", "gastro", "parhez", "mineral", "o't", "o‘t"],
  },
  {
    id: "buyrak",
    label: "💧 Buyrak va urologiya",
    keywords: ["buyrak", "urolog", "ginekolog", "siydik", "mineral", "vanna"],
  },
];

const PRICE_RANGES = [
  { id: "all", label: "Barcha narxlar" },
  { id: "budget", label: "≤ 300 ming" },
  { id: "mid", label: "300 – 600 ming" },
  { id: "premium", label: "600 ming+" },
] as const;

const QUICK_NIGHTS = [3, 7, 10, 12, 14] as const;

const DEFAULT_DAILY_SCHEDULE = [
  { time: "08:00 – 09:00", title: "Nonushta va shifobaxsh mineral suv ichish" },
  { time: "09:00 – 12:30", title: "Shifokor ko‘rigi va ertalabki muolajalar (vanna, massaj, fizioterapiya)" },
  { time: "13:00 – 14:00", title: "Tushlik (3 mahal parhez va milliy taomlar)" },
  { time: "14:00 – 16:00", title: "Tinch dam olish va toza havoda sayr" },
  { time: "16:00 – 18:00", title: "Kechki muolajalar, tuz xonasi va fitobar" },
  { time: "18:30 – 19:30", title: "Kechki ovqat va madaniy hordiq" },
];

function parseAmountUzs(value: string | number | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function formatUzs(amount: number): string {
  return `${Math.round(amount).toLocaleString("ru-RU")} so‘m`;
}

function getDefaultPhoto(item?: Partial<SanatoriumCardData>): string {
  const text = `${item?.category || ""} ${item?.directions || ""} ${item?.name || ""}`.toLowerCase();
  if (text.includes("bola")) return "/branding/category-bolalar.jpg";
  if (text.includes("reabilitat")) return "/branding/category-reabilitatsiya.jpg";
  if (text.includes("wellness") || text.includes("dam olish") || text.includes("spa")) {
    return "/branding/category-wellness.jpg";
  }
  return "/branding/sanatorium-default-cover.jpg";
}

function resolveCover(item: Partial<SanatoriumCardData>, width = 640): string {
  if (item.photos && item.photos.length > 0) return item.photos[0];
  if (item.photo_ids && item.photo_ids.length > 0) {
    return `/api/media/${item.photo_ids[0]}?w=${width}`;
  }
  return getDefaultPhoto(item);
}

function detectBadges(item: SanatoriumCardData): string[] {
  const haystack = [
    item.name,
    item.region,
    item.description,
    item.directions,
    ...(item.services || []),
    ...(item.amenities || []),
  ]
    .join(" ")
    .toLowerCase();
  const badges: string[] = [];
  for (const prof of HEALTH_PROFILES) {
    if (prof.id === "Barchasi") continue;
    if (prof.keywords.some((kw) => haystack.includes(kw))) {
      badges.push(prof.label);
    }
  }
  return badges.length > 0
    ? badges.slice(0, 3)
    : ["✨ Umumiy sog‘lomlashtirish", "🩺 Shifokor nazorati"];
}

function bookingStatusMeta(status?: string) {
  switch (status) {
    case "CONFIRMED":
      return { label: "Tasdiqlangan", cls: "confirmed" as const };
    case "CHECKED_IN":
      return { label: "Joylashgan (Check-in)", cls: "confirmed" as const };
    case "CHECKED_OUT":
      return { label: "Yakunlangan", cls: "confirmed" as const };
    case "HOLD":
      return { label: "Bron saqlanmoqda (To‘lov kutilmoqda)", cls: "pending" as const };
    case "PAYMENT_PENDING":
      return { label: "To‘lov tekshirilmoqda", cls: "pending" as const };
    case "CANCELLED":
      return { label: "Bekor qilingan", cls: "cancelled" as const };
    case "EXPIRED":
      return { label: "Muddati tugagan", cls: "cancelled" as const };
    default:
      return { label: status || "Jarayonda", cls: "pending" as const };
  }
}

function notificationTitle(topic?: string): string {
  const map: Record<string, string> = {
    "booking.created": "Bron yaratildi",
    "booking.hold_created": "Bron band qilindi",
    "payment.succeeded": "Bron to‘lovi tasdiqlandi",
    "booking.checked_in": "Sanatoriyaga joylashdingiz",
    "booking.checked_out": "Dam olish yakunlandi",
    "booking.cancelled": "Bron bekor qilindi",
    "refund.approved": "Pul qaytarish so‘rovi tasdiqlandi",
    "refund.rejected": "Pul qaytarish so‘rovi rad etildi",
    "support.replied": "Yordam xizmatidan yangi javob",
    "announcement.broadcast": "Platforma e’loni",
    "message.sent": "Yangi xabar",
  };
  return (topic && map[topic]) || "Bildirishnoma";
}

function RobotAvatarSvg({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cwRobotGrad" x1="15" y1="15" x2="105" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="52%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>
      <path d="M20 58 C20 26, 100 26, 100 58" stroke="url(#cwRobotGrad)" strokeWidth="7" strokeLinecap="round" />
      <rect x="10" y="48" width="16" height="32" rx="7" fill="url(#cwRobotGrad)" />
      <rect x="94" y="48" width="16" height="32" rx="7" fill="url(#cwRobotGrad)" />
      <rect x="24" y="34" width="72" height="62" rx="20" fill="url(#cwRobotGrad)" />
      <rect x="33" y="46" width="54" height="38" rx="13" fill="#0a0f1f" />
      <rect className="l-robot-eye" x="44" y="55" width="8" height="12" rx="4" fill="#38bdf8" />
      <rect className="l-robot-eye" x="68" y="55" width="8" height="12" rx="4" fill="#38bdf8" />
      <path d="M52 73 Q60 79 68 73" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function addDaysIso(isoDate: string, days: number): string {
  const base = Date.parse(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(base)) {
    return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  }
  return new Date(base + days * 86400000).toISOString().slice(0, 10);
}

export function CustomerWebApp({
  session,
  theme,
  onToggleTheme,
  sanatoriums,
  isCatalogLoading,
  onReloadCatalog,
  initialAds = [],
  initialBookingTarget,
  onClearInitialBookingTarget,
  onLogout,
}: {
  session: CustomerAuthState;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  sanatoriums: SanatoriumCardData[];
  isCatalogLoading: boolean;
  onReloadCatalog: () => void;
  initialAds?: any[];
  initialBookingTarget?: PendingBookingIntent | null;
  onClearInitialBookingTarget?: () => void;
  onLogout: () => void;
}) {
  const [user, setUser] = useState<CustomerUser>(session.user);
  const [tab, setTab] = useState<CustomerTab>("home");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Home feed (featured & articles) + ads
  const [homeData, setHomeData] = useState<{ featured: any[]; articles: any[] }>({
    featured: [],
    articles: [],
  });
  const [activeArticle, setActiveArticle] = useState<any | null>(null);
  const [articleLoading, setArticleLoading] = useState(false);

  // Favorites synced with /customer/favorites
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());

  // Catalog filters
  const [homeSearchInput, setHomeSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const [selectedRegion, setSelectedRegion] = useState("Barchasi");
  const [selectedHealth, setSelectedHealth] = useState("Barchasi");
  const [priceRange, setPriceRange] = useState<"all" | "budget" | "mid" | "premium">("all");
  const [sortBy, setSortBy] = useState<"recommended" | "price_asc" | "price_desc" | "rating_desc">("recommended");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Sanatorium details & Booking composer state
  const [detailSanatorium, setDetailSanatorium] = useState<SanatoriumCardData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailGalleryIdx, setDetailGalleryIdx] = useState(0);
  const [detailCalcNights, setDetailCalcNights] = useState(7);
  const [detailCalcGuests, setDetailCalcGuests] = useState(1);
  const [detailCalcRateId, setDetailCalcRateId] = useState("");

  const [composerTarget, setComposerTarget] = useState<{
    sanatorium: SanatoriumCardData;
    initialRateId?: string;
    initialNights?: number;
  } | null>(null);

  // Bookings tab state
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsFilter, setBookingsFilter] = useState<"all" | "active">("all");
  const [bookingBrSearch, setBookingBrSearch] = useState("");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [selectedBookingInitialCheckout, setSelectedBookingInitialCheckout] = useState<any | null>(null);

  // Notifications & Support & Legal modals
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportInitialRef, setSupportInitialRef] = useState<string | null>(null);
  const [loginHistoryOpen, setLoginHistoryOpen] = useState(false);
  const [legalDocKey, setLegalDocKey] = useState<UserPolicyKey | null>(null);
  const [downloadGuideOpen, setDownloadGuideOpen] = useState(false);

  // AI Chat tab state
  const [aiConsent, setAiConsent] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem("sihhat-customer-ai-consent") === "true";
    } catch {
      return false;
    }
  });
  const [aiConsentPromptPending, setAiConsentPromptPending] = useState<string | null>(null);
  const [aiInput, setAiInput] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessages, setAiMessages] = useState<
    Array<{
      role: "user" | "assistant";
      text: string;
      cards?: any[];
      faq?: any[];
      error?: boolean;
    }>
  >([]);
  const aiScrollRef = useRef<HTMLDivElement>(null);

  // Sync user when parent session updates
  useEffect(() => {
    setUser(session.user);
  }, [session.user]);

  // Validate profile, heartbeat every 45s (matches apps/mobile/lib/app.dart)
  useEffect(() => {
    let active = true;
    validateAndSyncCustomerProfile().then((fresh) => {
      if (active && fresh) setUser(fresh);
    });
    const timer = window.setInterval(() => {
      customerApi("/auth/heartbeat", "POST", {}).catch(() => {});
    }, 45_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Load home feed, favorites, notifications & bookings
  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const res = await customerApi<any>("/customer/bookings?page=1&limit=30");
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setBookings(list);
    } catch {
      // Keep existing list on transient offline error
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await customerApi<any>("/notifications");
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setNotifications(list);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await customerApi<any>("/customer/favorites");
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setFavoriteIds(new Set(list.map((item: any) => String(item.id))));
    } catch {
      // Fallback to local
    }
  }, []);

  useEffect(() => {
    fetch("/api/catalog/home")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d === "object") {
          setHomeData({
            featured: Array.isArray(d.featured) ? d.featured : [],
            articles: Array.isArray(d.articles) ? d.articles : [],
          });
        }
      })
      .catch(() => {});
    loadBookings();
    loadNotifications();
    loadFavorites();
  }, [loadBookings, loadNotifications, loadFavorites]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.readAt).length,
    [notifications],
  );

  const activeBookings = useMemo(
    () =>
      bookings.filter((b) =>
        ["HOLD", "PAYMENT_PENDING", "CONFIRMED", "CHECKED_IN"].includes(b.status),
      ),
    [bookings],
  );

  // Open full sanatorium details + live rate_plans/room_types
  const openSanatoriumDetails = useCallback(async (item: SanatoriumCardData) => {
    setDetailGalleryIdx(0);
    setDetailCalcNights(7);
    setDetailCalcGuests(1);
    setDetailCalcRateId(item.rate_plans?.[0]?.id || "");
    setDetailSanatorium(item);

    if (item.id && !item.id.includes("ref")) {
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/catalog/sanatoriums/${item.id}`);
        if (res.ok) {
          const full = await res.json();
          if (Array.isArray(full.rate_plans) && full.rate_plans.length > 0) {
            setDetailCalcRateId((prev) => prev || full.rate_plans[0].id);
          }
          setDetailSanatorium((curr) =>
            curr && curr.id === item.id
              ? {
                  ...curr,
                  room_types: full.room_types ?? curr.room_types,
                  rate_plans: full.rate_plans ?? curr.rate_plans,
                  photo_ids:
                    full.photo_ids && full.photo_ids.length > 0
                      ? full.photo_ids
                      : curr.photo_ids,
                  description: full.description || curr.description,
                  directions: full.directions || curr.directions,
                  map_url: full.map_url || curr.map_url,
                  meals: full.meals || curr.meals,
                }
              : curr,
          );
        }
      } catch {
        // Keep base card data
      } finally {
        setDetailLoading(false);
      }
    }
  }, []);

  // Open Booking Composer (fetches full rate_plans/room_types first if missing)
  const openBookingComposer = useCallback(
    async (
      item: SanatoriumCardData,
      ratePlan?: RatePlanItem,
      nights?: number,
    ) => {
      setDetailSanatorium(null);
      let enriched = item;
      if (
        (!item.rate_plans || item.rate_plans.length === 0 || !item.room_types || item.room_types.length === 0) &&
        item.id
      ) {
        try {
          const res = await fetch(`/api/catalog/sanatoriums/${item.id}`);
          if (res.ok) {
            const full = await res.json();
            enriched = {
              ...item,
              room_types: full.room_types ?? item.room_types ?? [],
              rate_plans: full.rate_plans ?? item.rate_plans ?? [],
              photo_ids: full.photo_ids ?? item.photo_ids,
            };
          }
        } catch {
          // Proceed with existing item
        }
      }
      setComposerTarget({
        sanatorium: enriched,
        initialRateId: ratePlan?.id || enriched.rate_plans?.[0]?.id,
        initialNights: nights || 3,
      });
    },
    [],
  );

  // Auto-open pending booking intent after fresh OTP login!
  useEffect(() => {
    if (!initialBookingTarget) return;
    const { item, ratePlan, nights } = initialBookingTarget;
    onClearInitialBookingTarget?.();
    setTab("sanatoriums");
    openBookingComposer(item, ratePlan, nights);
  }, [initialBookingTarget, onClearInitialBookingTarget, openBookingComposer]);

  const toggleFavorite = useCallback(
    async (id: string) => {
      const willSave = !favoriteIds.has(id);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (willSave) next.add(id);
        else next.delete(id);
        return next;
      });
      try {
        await customerApi(`/customer/favorites/${id}`, "POST", { saved: willSave });
        showToast(willSave ? "Sevimlilarga saqlandi ♥" : "Sevimlilardan olib tashlandi");
      } catch {
        // Keep optimistic UI
      }
    },
    [favoriteIds, showToast],
  );

  const toggleCompare = useCallback(
    (item: SanatoriumCardData) => {
      setCompareIds((prev) => {
        if (prev.includes(item.id)) return prev.filter((x) => x !== item.id);
        if (prev.length >= 3) {
          showToast("Taqqoslash uchun ko‘pi bilan 3 ta sanatoriya tanlanadi");
          return prev;
        }
        showToast(`«${item.name}» taqqoslashga qo‘shildi`);
        return [...prev, item.id];
      });
    },
    [showToast],
  );

  const availableRegions = useMemo(() => {
    const set = new Set<string>(["Barchasi"]);
    for (const s of sanatoriums) {
      const reg = (s.region || "").split(",")[0].trim();
      if (reg) set.add(reg);
    }
    return [...set].slice(0, 8);
  }, [sanatoriums]);

  const filteredSanatoriums = useMemo(() => {
    const q = deferredSearch.toLowerCase().trim();
    const list = sanatoriums.filter((item) => {
      if (onlyFavorites && !favoriteIds.has(item.id)) return false;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.directions.toLowerCase().includes(q) ||
        item.services.some((s) => s.toLowerCase().includes(q));
      const matchRegion =
        selectedRegion === "Barchasi" ||
        item.region.toLowerCase().includes(selectedRegion.toLowerCase());
      const prof = HEALTH_PROFILES.find((p) => p.id === selectedHealth);
      const hay = [
        item.name,
        item.region,
        item.description,
        item.directions,
        ...(item.services || []),
      ]
        .join(" ")
        .toLowerCase();
      const matchHealth =
        !prof || prof.id === "Barchasi" || prof.keywords.some((kw) => hay.includes(kw));
      const p = parseAmountUzs(item.from_amount);
      const matchPrice =
        priceRange === "all" ||
        (priceRange === "budget" && p <= 300000) ||
        (priceRange === "mid" && p > 300000 && p <= 600000) ||
        (priceRange === "premium" && p > 600000);
      return matchQuery && matchRegion && matchHealth && matchPrice;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => parseAmountUzs(a.from_amount) - parseAmountUzs(b.from_amount));
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => parseAmountUzs(b.from_amount) - parseAmountUzs(a.from_amount));
    }
    if (sortBy === "rating_desc") {
      return [...list].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    }
    return list;
  }, [
    sanatoriums,
    deferredSearch,
    onlyFavorites,
    favoriteIds,
    selectedRegion,
    selectedHealth,
    priceRange,
    sortBy,
  ]);

  const featuredSanatoriums = useMemo(() => {
    if (homeData.featured.length > 0) {
      const ids = new Set(homeData.featured.map((f: any) => f.id));
      const matched = sanatoriums.filter((s) => ids.has(s.id));
      if (matched.length > 0) return matched;
    }
    return sanatoriums.slice(0, 4);
  }, [homeData.featured, sanatoriums]);

  const homeAds = useMemo(
    () => (initialAds || []).filter((a: any) => a.placement === "HOME"),
    [initialAds],
  );

  const comparedList = useMemo(
    () =>
      compareIds
        .map((id) => sanatoriums.find((s) => s.id === id))
        .filter((s): s is SanatoriumCardData => Boolean(s)),
    [compareIds, sanatoriums],
  );

  // AI Chat send handler (connected to real POST /api/ai/messages)
  const executeAiSend = useCallback(
    async (promptText: string, consentGranted: boolean) => {
      const trimmed = promptText.trim();
      if (!trimmed || aiBusy) return;
      const historyPayload = aiMessages
        .filter((m) => !m.error)
        .slice(-12)
        .map((m) => ({
          role: m.role,
          message: m.text.slice(0, 1000),
        }));

      setAiMessages((prev) => [...prev, { role: "user", text: trimmed }]);
      setAiInput("");
      setAiBusy(true);
      window.setTimeout(() => {
        aiScrollRef.current?.scrollTo({
          top: aiScrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 40);

      try {
        const res = await customerApi<any>("/ai/messages", "POST", {
          message: trimmed,
          history: historyPayload,
          share_with_provider: consentGranted,
        });
        setAiMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text:
              res?.message ||
              "Sizning so‘rovingiz bo‘yicha tasdiqlangan sanatoriyalarni saraladim.",
            cards: Array.isArray(res?.cards) ? res.cards : [],
            faq: Array.isArray(res?.faq) ? res.faq : [],
          },
        ]);
      } catch (err: any) {
        setAiMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: err?.message || "AI xizmatiga vaqtincha ulanib bo‘lmadi.",
            error: true,
          },
        ]);
      } finally {
        setAiBusy(false);
        window.setTimeout(() => {
          aiScrollRef.current?.scrollTo({
            top: aiScrollRef.current.scrollHeight,
            behavior: "smooth",
          });
        }, 60);
      }
    },
    [aiBusy, aiMessages],
  );

  const handleSendAi = useCallback(
    (customText?: string) => {
      const text = (customText ?? aiInput).trim();
      if (!text || aiBusy) return;
      if (!aiConsent) {
        setAiConsentPromptPending(text);
        return;
      }
      executeAiSend(text, true);
    },
    [aiInput, aiBusy, aiConsent, executeAiSend],
  );

  const openArticle = useCallback(async (articleSummary: any) => {
    setActiveArticle(articleSummary);
    if (!articleSummary?.id) return;
    setArticleLoading(true);
    try {
      const res = await fetch(`/api/catalog/news/${articleSummary.id}`);
      if (res.ok) {
        const full = await res.json();
        setActiveArticle(full);
      }
    } catch {
      // Keep summary
    } finally {
      setArticleLoading(false);
    }
  }, []);

  const handleLogoutClick = useCallback(async () => {
    await logoutCustomerSession();
    onLogout();
  }, [onLogout]);

  const publicIdStr = formatCustomerPublicId(user);
  const displayName =
    user.name && user.name !== "Mijoz"
      ? user.name
      : user.email
        ? user.email.split("@")[0]
        : "Foydalanuvchi";

  const navItems: Array<{
    id: CustomerTab;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
    badge?: number;
  }> = [
    { id: "home", label: "Bosh sahifa", icon: Home },
    { id: "sanatoriums", label: "Sanatoriyalar", icon: Building2 },
    {
      id: "bookings",
      label: "Bronlar",
      icon: Calendar,
      badge: activeBookings.length > 0 ? activeBookings.length : undefined,
    },
    { id: "ai", label: "AI chat", icon: MessageSquare },
    { id: "profile", label: "Profil", icon: User },
  ];

  return (
    <div className="landing-page cw-shell" data-landing-theme={theme}>
      {/* Ambient Aurora Backdrop */}
      <div className="l-backdrop-fx" aria-hidden="true">
        <div className="l-glow-orb l-glow-orb-tr" />
        <div className="l-glow-orb l-glow-orb-bl" />
      </div>

      {/* ========================================================
          TOP APP BAR (Desktop 5-tab pill bar + Notifications + Profile)
          ======================================================== */}
      <header className="cw-topbar">
        <div className="cw-topbar-inner">
          <div
            className="l-brand"
            onClick={() => {
              setSelectedBookingId(null);
              setTab("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            style={{ cursor: "pointer" }}
          >
            <div className="l-brand-logo-tile">
              <img
                src="/branding/sihhat-logo.png"
                alt="Sihhat.uz"
                onError={(e) => {
                  e.currentTarget.src = "/branding/sihhat-logo.jpg";
                }}
              />
            </div>
            <div className="l-brand-text">
              <span className="l-brand-name">
                Sihhat<span>.uz</span>
              </span>
              <span className="l-brand-tagline">Shaxsiy kabinet</span>
            </div>
          </div>

          <nav className="cw-tabs-desktop" aria-label="Asosiy bo‘limlar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`cw-tab-btn ${isActive ? "active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    if (item.id === "bookings") loadBookings();
                    setSelectedBookingId(null);
                    setTab(item.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                  {item.badge ? <span className="cw-tab-badge">{item.badge}</span> : null}
                </button>
              );
            })}
          </nav>

          <div className="cw-actions">
            <button
              type="button"
              className="cw-icon-btn"
              title="Bildirishnomalar"
              aria-label="Bildirishnomalar"
              onClick={() => {
                loadNotifications();
                setNotificationsOpen(true);
              }}
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="cw-unread-dot" />}
            </button>

            <button
              type="button"
              className="cw-icon-btn"
              onClick={onToggleTheme}
              title={theme === "dark" ? "Kunduzgi rejimga o‘tish" : "Tungi rejimga o‘tish"}
              aria-label="Mavzuni almashtirish"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              className="cw-user-pill"
              onClick={() => {
                setSelectedBookingId(null);
                setTab("profile");
              }}
              title="Profilga o‘tish"
            >
              <span className="cw-user-avatar-sm">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={displayName} />
                ) : (
                  displayName.slice(0, 1).toUpperCase()
                )}
              </span>
              <span className="cw-user-pill-text" style={{ textAlign: "left", lineHeight: 1.15 }}>
                <strong style={{ display: "block", fontSize: "0.8rem" }}>{displayName}</strong>
                <span style={{ fontSize: "0.7rem", color: "var(--l-sky)", fontWeight: 700 }}>
                  #{publicIdStr}
                </span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================
          MAIN CONTENT AREA (5 TABS)
          ======================================================== */}
      <main className="cw-main l-content-layer">
        {/* ------------------------------------------------------
            TAB 1: BOSH SAHIFA (Mobile App Home Experience)
            ------------------------------------------------------ */}
        {tab === "home" && (
          <div className="l-reveal">
            {/* Greeting + Search Bar */}
            <div className="cw-greeting-bar">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.82rem", color: "var(--l-muted)", fontWeight: 700 }}>
                    👋 Assalomu alaykum,
                  </span>
                  <button
                    type="button"
                    className="cw-id-chip"
                    onClick={() => {
                      navigator.clipboard?.writeText(publicIdStr).catch(() => {});
                      showToast(`ID nusxalandi: #${publicIdStr}`);
                    }}
                    title="ID raqamni nusxalash"
                  >
                    <span>ID: #{publicIdStr}</span>
                    <Copy size={12} />
                  </button>
                </div>
                <h1 style={{ margin: "4px 0 2px", fontSize: "clamp(1.35rem, 2.5vw, 1.8rem)" }}>
                  {displayName}
                </h1>
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--l-muted)" }}>
                  Sizning sog‘lig‘ingiz biz uchun muhim — o‘zingizga mos sanatoriyani tanlang va onlayn bron qiling.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchQuery(homeSearchInput);
                  setTab("sanatoriums");
                }}
                style={{
                  display: "flex",
                  gap: 8,
                  flex: "1 1 320px",
                  maxWidth: 460,
                }}
              >
                <input
                  type="text"
                  className="l-input"
                  style={{ borderRadius: 999 }}
                  value={homeSearchInput}
                  onChange={(e) => setHomeSearchInput(e.target.value)}
                  placeholder="Sanatoriya, shahar yoki dard bo‘yicha qidiring…"
                />
                <button type="submit" className="l-btn-neon" style={{ flexShrink: 0 }}>
                  <Search size={16} />
                  <span>Qidirish</span>
                </button>
              </form>
            </div>

            {/* Active Booking Quick Banner */}
            {activeBookings.length > 0 && (
              <div
                className="cw-active-booking-strip"
                onClick={() => {
                  setSelectedBookingId(activeBookings[0].id);
                  setTab("bookings");
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div className="l-glyph-tile solid">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "0.98rem" }}>
                        {activeBookings[0].sanatorium_name || "Faol broningiz"}
                      </strong>
                      <span className={`cw-status-pill ${bookingStatusMeta(activeBookings[0].status).cls}`}>
                        {bookingStatusMeta(activeBookings[0].status).label}
                      </span>
                    </div>
                    <span style={{ fontSize: "0.82rem", color: "var(--l-muted)" }}>
                      {activeBookings[0].reference} ·{" "}
                      {String(activeBookings[0].checkIn || "").slice(0, 10)} —{" "}
                      {String(activeBookings[0].checkOut || "").slice(0, 10)}
                    </span>
                  </div>
                </div>
                <span className="l-btn-neon" style={{ padding: "0.55rem 1.1rem", fontSize: "0.84rem" }}>
                  <span>Bronni ochish</span>
                  <ArrowRight size={15} />
                </span>
              </div>
            )}

            {/* T6 Aurora Showcase Hero Card (Mobile NeonHero) */}
            <div
              className="l-neon-hero-card"
              style={{ height: 270, marginBottom: "1.25rem" }}
            >
              <img
                src="/branding/hero-retreat.jpg"
                alt="Sihhat.uz Sanatoriyalar"
                className="l-neon-hero-img"
                onError={(e) => {
                  e.currentTarget.src = "/branding/sanatorium-default-cover.jpg";
                }}
              />
              <div className="l-neon-hero-scrim" />
              <div className="l-neon-hero-overlay">
                <span className="l-yangilik-tag">
                  <Sparkles size={13} />
                  <span>0% komissiya · Rasmiy narxlar</span>
                </span>
                <div className="l-hero-card-copy">
                  <h2 style={{ margin: "0 0 6px", fontSize: "clamp(1.3rem, 2.4vw, 1.75rem)", color: "#fff" }}>
                    Tog‘ havosi va <span>shifobaxsh maskanlar</span>
                  </h2>
                  <p style={{ margin: "0 0 12px", maxWidth: 540 }}>
                    Bo‘sh xonalarni tanlang, TezCheck orqali xavfsiz to‘lang va QR-kodli elektron vaucher bilan navbatsiz joylashing.
                  </p>
                  <button
                    type="button"
                    className="l-btn-neon"
                    onClick={() => setTab("sanatoriums")}
                  >
                    <span>Sanatoriyalarni ko‘rish</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Mobile Home Shortcuts */}
            <div className="l-shortcuts-grid" style={{ marginBottom: "1.35rem" }}>
              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => setTab("sanatoriums")}
              >
                <div className="l-glyph-tile">
                  <Search size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">Sanatoriya qidirish</div>
                  <div className="l-shortcut-sub">Katalog va narxlar</div>
                </div>
              </button>

              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => {
                  setSelectedHealth("nafas");
                  setTab("sanatoriums");
                }}
              >
                <div className="l-glyph-tile">
                  <SlidersHorizontal size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">Dardga ko‘ra tanlash</div>
                  <div className="l-shortcut-sub">Yo‘nalish va hududlar</div>
                </div>
              </button>

              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => setTab("ai")}
              >
                <div className="l-glyph-tile">
                  <Sparkles size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">AI chat maslahat</div>
                  <div className="l-shortcut-sub">Aqlli tavsiyalar</div>
                </div>
              </button>

              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => {
                  loadBookings();
                  setTab("bookings");
                }}
              >
                <div className="l-glyph-tile">
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">Bronlarim</div>
                  <div className="l-shortcut-sub">Chipta va QR-vaucher</div>
                </div>
              </button>
            </div>

            {/* Home Advertisements if live */}
            {homeAds.length > 0 && (
              <div style={{ marginBottom: "1.4rem", display: "flex", flexDirection: "column", gap: 10 }}>
                {homeAds.map((ad: any) => (
                  <div
                    key={ad.id}
                    className="l-home-ad-card"
                    onClick={() => {
                      fetch(`/api/catalog/ads/${ad.id}/events`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ kind: "CLICK" }),
                      }).catch(() => {});
                      const targetId =
                        ad.target?.sanatorium_id || ad.target_sanatorium_id || ad.sanatorium_id;
                      const found = sanatoriums.find((s) => s.id === targetId);
                      if (found) openSanatoriumDetails(found);
                      else setTab("sanatoriums");
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: "0.7rem",
                          background: "var(--l-neon)",
                          color: "var(--l-on-primary)",
                          padding: "2px 9px",
                          borderRadius: 99,
                          fontWeight: 800,
                        }}
                      >
                        MAXSUS TAKLIF
                      </span>
                      <h4 style={{ margin: "6px 0 2px", fontSize: "1.02rem" }}>{ad.title}</h4>
                      {ad.text && (
                        <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--l-muted)" }}>
                          {ad.text}
                        </p>
                      )}
                    </div>
                    <span className="l-btn-neon">
                      <span>Ko‘rish</span>
                      <ArrowRight size={15} />
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Mashhur sanatoriyalar */}
            <div className="l-section-head" style={{ marginTop: "0.5rem" }}>
              <div>
                <div className="l-section-title-wrap">
                  <Building2 size={20} style={{ color: "var(--l-neon)" }} />
                  <h2 className="l-section-title" style={{ fontSize: "1.3rem" }}>
                    Mashhur sanatoriyalar
                  </h2>
                </div>
                <p className="l-section-sub">
                  Bevosita onlayn bron qilish mumkin bo‘lgan shifobaxsh maskanlar
                </p>
              </div>
              <button
                type="button"
                className="l-see-all-btn"
                onClick={() => setTab("sanatoriums")}
              >
                <span>Barchasi ({sanatoriums.length})</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="l-sanatoriums-grid" style={{ marginBottom: "1.6rem" }}>
              {featuredSanatoriums.slice(0, 4).map((item) => {
                const isFav = favoriteIds.has(item.id);
                return (
                  <article key={item.id} className="l-sanatorium-card">
                    <div
                      className="l-card-media"
                      onClick={() => openSanatoriumDetails(item)}
                    >
                      <img
                        src={resolveCover(item)}
                        alt={item.name}
                        className="l-card-img"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = getDefaultPhoto(item);
                        }}
                      />
                      {item.tag && <span className="l-card-tag">{item.tag}</span>}
                      <div className="l-card-media-right">
                        <span className="l-rating-badge">
                          <Star size={12} fill="#fbbf24" color="#fbbf24" />
                          <span>{Number(item.rating || 4.8).toFixed(1)}</span>
                        </span>
                        <button
                          type="button"
                          className={`l-fav-btn ${isFav ? "is-fav" : ""}`}
                          aria-label="Sevimlilarga qo‘shish"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(item.id);
                          }}
                        >
                          <Heart size={15} fill={isFav ? "currentColor" : "none"} />
                        </button>
                      </div>
                    </div>
                    <div className="l-card-body">
                      <h3
                        className="l-card-title"
                        onClick={() => openSanatoriumDetails(item)}
                      >
                        {item.name}
                      </h3>
                      <div className="l-card-location">
                        <MapPin size={13} style={{ color: "var(--l-sky)", flexShrink: 0 }} />
                        <span>{item.region}</span>
                      </div>
                      <div className="l-card-tags">
                        {detectBadges(item)
                          .slice(0, 2)
                          .map((b, i) => (
                            <span key={i} className="l-amenity-tag health">
                              {b}
                            </span>
                          ))}
                      </div>
                      <div className="l-card-footer">
                        <div>
                          <span className="l-price-num">{item.from_amount} so‘m</span>
                          <span className="l-price-sub">/ kunlik</span>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className="l-btn-ghost"
                            style={{ padding: "6px 11px", fontSize: "0.78rem" }}
                            onClick={() => openSanatoriumDetails(item)}
                          >
                            Batafsil
                          </button>
                          <button
                            type="button"
                            className="l-btn-neon"
                            style={{ padding: "6px 13px", fontSize: "0.78rem" }}
                            onClick={() => openBookingComposer(item)}
                          >
                            Bron qilish
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Tezkor xizmatlar + Yangiliklar */}
            <div className="l-shortcuts-grid" style={{ marginBottom: "1.4rem" }}>
              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => {
                  setSupportInitialRef(null);
                  setSupportOpen(true);
                }}
              >
                <div className="l-glyph-tile">
                  <Headphones size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">Yordam xizmati</div>
                  <div className="l-shortcut-sub">Operator bilan jonli chat</div>
                </div>
              </button>

              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => {
                  setOnlyFavorites(true);
                  setTab("sanatoriums");
                }}
              >
                <div className="l-glyph-tile">
                  <Heart size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">Sevimlilar ({favoriteIds.size})</div>
                  <div className="l-shortcut-sub">Saqlangan maskanlar</div>
                </div>
              </button>

              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => {
                  loadNotifications();
                  setNotificationsOpen(true);
                }}
              >
                <div className="l-glyph-tile">
                  <Bell size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">Bildirishnomalar</div>
                  <div className="l-shortcut-sub">
                    {unreadCount > 0 ? `${unreadCount} ta yangi xabar` : "Barcha xabarlar"}
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="l-shortcut-tile"
                onClick={() => setDownloadGuideOpen(true)}
              >
                <div className="l-glyph-tile">
                  <Smartphone size={20} />
                </div>
                <div>
                  <div className="l-shortcut-title">Mobil ilova</div>
                  <div className="l-shortcut-sub">Android APK va iOS PWA</div>
                </div>
              </button>
            </div>

            {homeData.articles.length > 0 && (
              <div style={{ marginTop: "1rem" }}>
                <div className="l-section-title-wrap" style={{ marginBottom: "0.85rem" }}>
                  <Newspaper size={19} style={{ color: "var(--l-sky)" }} />
                  <h3 style={{ margin: 0, fontSize: "1.18rem" }}>Yangiliklar va foydali maqolalar</h3>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                    gap: 12,
                  }}
                >
                  {homeData.articles.slice(0, 3).map((art: any) => (
                    <div
                      key={art.id}
                      onClick={() => openArticle(art)}
                      style={{
                        padding: "1rem 1.15rem",
                        borderRadius: 18,
                        background: "var(--l-surface)",
                        border: "1px solid var(--l-border)",
                        cursor: "pointer",
                      }}
                    >
                      <span style={{ fontSize: "0.73rem", color: "var(--l-sky)", fontWeight: 700 }}>
                        {art.category || "Salomatlik"}
                      </span>
                      <h4 style={{ margin: "4px 0 6px", fontSize: "0.98rem" }}>{art.title}</h4>
                      {art.summary && (
                        <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--l-muted)" }}>
                          {art.summary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------
            TAB 2: SANATORIYALAR (Full Catalog, Filters, Compare & Booking)
            ------------------------------------------------------ */}
        {tab === "sanatoriums" && (
          <div className="l-reveal">
            <div className="l-section-head">
              <div>
                <div className="l-section-title-wrap">
                  <Building2 size={21} style={{ color: "var(--l-neon)" }} />
                  <h1 className="l-section-title" style={{ margin: 0 }}>
                    Sanatoriyalar katalogi
                  </h1>
                </div>
                <p className="l-section-sub">
                  Mos maskanni tanlang va to‘g‘ridan-to‘g‘ri onlayn bron qiling
                </p>
              </div>
              <button
                type="button"
                className="l-filter-pill"
                onClick={onReloadCatalog}
                disabled={isCatalogLoading}
              >
                <RefreshCw size={14} className={isCatalogLoading ? "l-spin" : ""} />
                <span>{isCatalogLoading ? "Yuklanmoqda..." : "Yangilash"}</span>
              </button>
            </div>

            {/* Search Input */}
            <div style={{ display: "flex", gap: 10, marginBottom: "0.9rem", flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 280px", position: "relative" }}>
                <input
                  type="text"
                  className="l-input"
                  style={{ borderRadius: 999, paddingLeft: "1.1rem" }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Sanatoriya nomi, viloyat yoki muolaja turini yozing…"
                />
              </div>
              {(searchQuery ||
                selectedRegion !== "Barchasi" ||
                selectedHealth !== "Barchasi" ||
                priceRange !== "all" ||
                onlyFavorites) && (
                <button
                  type="button"
                  className="l-filter-pill"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedRegion("Barchasi");
                    setSelectedHealth("Barchasi");
                    setPriceRange("all");
                    setOnlyFavorites(false);
                  }}
                >
                  <X size={14} />
                  <span>Filtrlarni tozalash</span>
                </button>
              )}
            </div>

            {/* Health Profiles */}
            <div
              style={{
                marginBottom: "0.85rem",
                padding: "0.75rem 1rem",
                borderRadius: 18,
                background: "var(--l-surface)",
                border: "1px solid var(--l-border)",
              }}
            >
              <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--l-neon)", marginBottom: 6 }}>
                🩺 Qaysi dardga davo izlayapsiz?
              </div>
              <div className="l-filter-pills" style={{ flexWrap: "wrap" }}>
                {HEALTH_PROFILES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`l-filter-pill ${selectedHealth === p.id ? "active" : ""}`}
                    onClick={() => setSelectedHealth(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Regions + Favorites */}
            <div className="l-filter-bar">
              <div className="l-filter-pills">
                {availableRegions.map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    className={`l-filter-pill ${selectedRegion === reg ? "active" : ""}`}
                    onClick={() => setSelectedRegion(reg)}
                  >
                    {reg}
                  </button>
                ))}
                <button
                  type="button"
                  className={`l-filter-pill ${onlyFavorites ? "active" : ""}`}
                  onClick={() => setOnlyFavorites((v) => !v)}
                >
                  <Heart size={13} fill={onlyFavorites ? "currentColor" : "none"} />
                  <span>Sevimlilar ({favoriteIds.size})</span>
                </button>
              </div>
            </div>

            {/* Price & Sort */}
            <div className="l-filter-controls-row">
              <div className="l-filter-pills" style={{ alignItems: "center" }}>
                {PRICE_RANGES.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    className={`l-chip-pill ${priceRange === pr.id ? "active" : ""}`}
                    onClick={() => setPriceRange(pr.id)}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="l-count-pill">Topildi: {filteredSanatoriums.length} ta</span>
                <label className="l-sort-select-wrap">
                  <span>Saralash:</span>
                  <select
                    className="l-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                  >
                    <option value="recommended">✨ Tavsiya etilgan</option>
                    <option value="price_asc">💰 Avval arzonlari</option>
                    <option value="price_desc">💎 Avval qimmatlari</option>
                    <option value="rating_desc">⭐ Yuqori reyting</option>
                  </select>
                </label>
              </div>
            </div>

            {filteredSanatoriums.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "3rem 1.25rem",
                  borderRadius: 24,
                  background: "var(--l-surface)",
                  border: "1px solid var(--l-border)",
                }}
              >
                <Info size={40} style={{ color: "var(--l-neon)", marginBottom: 8 }} />
                <h3 style={{ margin: "0 0 6px" }}>Mos sanatoriya topilmadi</h3>
                <p style={{ color: "var(--l-muted)", marginBottom: "1.2rem", fontSize: "0.9rem" }}>
                  Qidiruv so‘zini yoki filtrlarni o‘zgartirib ko‘ring.
                </p>
                <button
                  type="button"
                  className="l-btn-neon"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedRegion("Barchasi");
                    setSelectedHealth("Barchasi");
                    setPriceRange("all");
                    setOnlyFavorites(false);
                  }}
                >
                  Barcha sanatoriyalarni ko‘rsatish
                </button>
              </div>
            ) : (
              <div className="l-sanatoriums-grid">
                {filteredSanatoriums.map((item) => {
                  const isFav = favoriteIds.has(item.id);
                  const isCmp = compareIds.includes(item.id);
                  return (
                    <article
                      key={item.id}
                      className={`l-sanatorium-card ${isCmp ? "is-compared" : ""}`}
                    >
                      <div
                        className="l-card-media"
                        onClick={() => openSanatoriumDetails(item)}
                      >
                        <img
                          src={resolveCover(item)}
                          alt={item.name}
                          className="l-card-img"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = getDefaultPhoto(item);
                          }}
                        />
                        {item.tag && <span className="l-card-tag">{item.tag}</span>}
                        <div className="l-card-media-right">
                          <span className="l-rating-badge">
                            <Star size={12} fill="#fbbf24" color="#fbbf24" />
                            <span>{Number(item.rating || 4.8).toFixed(1)}</span>
                          </span>
                          <button
                            type="button"
                            className={`l-compare-btn ${isCmp ? "is-active" : ""}`}
                            title="Taqqoslash"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCompare(item);
                            }}
                          >
                            <Scale size={14} />
                          </button>
                          <button
                            type="button"
                            className={`l-fav-btn ${isFav ? "is-fav" : ""}`}
                            title="Sevimli"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(item.id);
                            }}
                          >
                            <Heart size={15} fill={isFav ? "currentColor" : "none"} />
                          </button>
                        </div>
                      </div>
                      <div className="l-card-body">
                        <h3
                          className="l-card-title"
                          onClick={() => openSanatoriumDetails(item)}
                        >
                          {item.name}
                        </h3>
                        <div className="l-card-location">
                          <MapPin size={13} style={{ color: "var(--l-sky)", flexShrink: 0 }} />
                          <span>{item.region}</span>
                        </div>
                        <div className="l-card-tags">
                          {detectBadges(item)
                            .slice(0, 2)
                            .map((b, i) => (
                              <span key={i} className="l-amenity-tag health">
                                {b}
                              </span>
                            ))}
                        </div>
                        <div className="l-card-footer">
                          <div>
                            <span className="l-price-num">{item.from_amount} so‘m</span>
                            <span className="l-price-sub">/ kunlik narx</span>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="l-btn-ghost"
                              style={{ padding: "6px 11px", fontSize: "0.78rem" }}
                              onClick={() => openSanatoriumDetails(item)}
                            >
                              Batafsil
                            </button>
                            <button
                              type="button"
                              className="l-btn-neon"
                              style={{ padding: "6px 13px", fontSize: "0.78rem" }}
                              onClick={() => openBookingComposer(item)}
                            >
                              Bron qilish
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------
            TAB 3: BRONLAR (Bookings List + Perforated Ticket + Payment + QR)
            ------------------------------------------------------ */}
        {tab === "bookings" && (
          <div className="cw-narrow l-reveal">
            {selectedBookingId ? (
              <CustomerBookingDetailView
                bookingId={selectedBookingId}
                initialCheckout={selectedBookingInitialCheckout}
                sanatoriums={sanatoriums}
                onBack={() => {
                  setSelectedBookingId(null);
                  setSelectedBookingInitialCheckout(null);
                  loadBookings();
                }}
                onOpenSupport={(refCode) => {
                  setSupportInitialRef(refCode || null);
                  setSupportOpen(true);
                }}
                showToast={showToast}
              />
            ) : (
              <>
                <div className="l-section-head">
                  <div>
                    <div className="l-section-title-wrap">
                      <Calendar size={21} style={{ color: "var(--l-neon)" }} />
                      <h1 className="l-section-title" style={{ margin: 0 }}>
                        Mening bronlarim
                      </h1>
                    </div>
                    <p className="l-section-sub">
                      Barcha bronlar, onlayn to‘lov holati va QR-kodli elektron vaucherlar
                    </p>
                  </div>
                  <button
                    type="button"
                    className="l-filter-pill"
                    onClick={loadBookings}
                    disabled={bookingsLoading}
                  >
                    <RefreshCw size={14} className={bookingsLoading ? "l-spin" : ""} />
                    <span>Yangilash</span>
                  </button>
                </div>

                {/* Filter + BR- Search */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "1.1rem",
                  }}
                >
                  <div className="l-filter-pills">
                    <button
                      type="button"
                      className={`l-filter-pill ${bookingsFilter === "all" ? "active" : ""}`}
                      onClick={() => setBookingsFilter("all")}
                    >
                      Barchasi ({bookings.length})
                    </button>
                    <button
                      type="button"
                      className={`l-filter-pill ${bookingsFilter === "active" ? "active" : ""}`}
                      onClick={() => setBookingsFilter("active")}
                    >
                      Faol ({activeBookings.length})
                    </button>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "stretch",
                      borderRadius: 12,
                      border: "1px solid var(--l-border)",
                      background: "var(--l-surface)",
                      overflow: "hidden",
                      minWidth: 230,
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        padding: "0 10px",
                        background: "var(--l-accent-soft)",
                        color: "var(--l-neon)",
                        fontWeight: 800,
                        fontSize: "0.82rem",
                        borderRight: "1px solid var(--l-border)",
                      }}
                    >
                      BR-
                    </span>
                    <input
                      type="text"
                      className="l-input"
                      style={{ border: 0, borderRadius: 0, padding: "7px 10px", fontSize: "0.84rem" }}
                      value={bookingBrSearch}
                      onChange={(e) =>
                        setBookingBrSearch(
                          e.target.value.replace(/^\s*#?\s*br\s*-\s*(?=\d)/i, ""),
                        )
                      }
                      placeholder="Kod yoki sanatoriya nomi…"
                    />
                  </div>
                </div>

                {bookingsLoading && bookings.length === 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div className="l-shimmer-box" style={{ height: 150, borderRadius: 20 }} />
                    <div className="l-shimmer-box" style={{ height: 150, borderRadius: 20 }} />
                  </div>
                ) : (() => {
                    const q = bookingBrSearch.trim().toLowerCase();
                    const visible = (bookingsFilter === "active" ? activeBookings : bookings).filter(
                      (b) => {
                        if (!q) return true;
                        const ref = String(b.reference || "").toLowerCase();
                        const sName = String(b.sanatorium_name || "").toLowerCase();
                        return ref.includes(q) || sName.includes(q);
                      },
                    );
                    if (visible.length === 0) {
                      return (
                        <div
                          style={{
                            textAlign: "center",
                            padding: "3.2rem 1.5rem",
                            borderRadius: 24,
                            background: "var(--l-surface)",
                            border: "1px solid var(--l-border)",
                          }}
                        >
                          <Calendar
                            size={44}
                            style={{ color: "var(--l-neon)", marginBottom: 10 }}
                          />
                          <h3 style={{ margin: "0 0 6px" }}>
                            {bookings.length === 0
                              ? "Hozircha bronlaringiz yo‘q"
                              : "Qidiruv bo‘yicha bron topilmadi"}
                          </h3>
                          <p style={{ color: "var(--l-muted)", marginBottom: "1.3rem", fontSize: "0.9rem" }}>
                            Dam olishni rejalashtiring — rasmiy kassa narxlarida xona band qiling.
                          </p>
                          <button
                            type="button"
                            className="l-btn-neon"
                            onClick={() => setTab("sanatoriums")}
                          >
                            <span>Sanatoriya tanlash</span>
                            <ArrowRight size={16} />
                          </button>
                        </div>
                      );
                    }
                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        {visible.map((b) => {
                          const san = sanatoriums.find((s) => s.id === b.sanatoriumId);
                          const cover = san ? resolveCover(san) : getDefaultPhoto({ name: b.sanatorium_name });
                          const st = bookingStatusMeta(b.status);
                          return (
                            <div
                              key={b.id}
                              onClick={() => {
                                setSelectedBookingInitialCheckout(null);
                                setSelectedBookingId(b.id);
                              }}
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "1rem",
                                padding: "1rem",
                                borderRadius: 22,
                                background: "var(--l-surface)",
                                border: "1px solid var(--l-border)",
                                cursor: "pointer",
                                alignItems: "center",
                                transition: "border-color 0.2s ease, transform 0.15s ease",
                              }}
                            >
                              <img
                                src={cover}
                                alt={b.sanatorium_name || "Sanatoriya"}
                                onError={(e) => {
                                  e.currentTarget.src = "/branding/sanatorium-default-cover.jpg";
                                }}
                                style={{
                                  width: 112,
                                  height: 92,
                                  objectFit: "cover",
                                  borderRadius: 14,
                                  flexShrink: 0,
                                  border: "1px solid var(--l-border)",
                                }}
                              />
                              <div style={{ flex: "1 1 220px" }}>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    flexWrap: "wrap",
                                    marginBottom: 4,
                                  }}
                                >
                                  <span className={`cw-status-pill ${st.cls}`}>{st.label}</span>
                                  <span
                                    style={{
                                      fontSize: "0.78rem",
                                      fontWeight: 800,
                                      color: "var(--l-sky)",
                                    }}
                                  >
                                    {b.reference}
                                  </span>
                                </div>
                                <h3 style={{ margin: "2px 0 4px", fontSize: "1.08rem" }}>
                                  {b.sanatorium_name || san?.name || "Sanatoriya"}
                                </h3>
                                <div style={{ fontSize: "0.83rem", color: "var(--l-muted)" }}>
                                  📅 {String(b.checkIn || "").slice(0, 10)} —{" "}
                                  {String(b.checkOut || "").slice(0, 10)}
                                </div>
                              </div>
                              <div style={{ textAlign: "right", marginLeft: "auto" }}>
                                <div
                                  className="font-display"
                                  style={{
                                    fontSize: "1.08rem",
                                    fontWeight: 800,
                                    color: "var(--l-neon)",
                                  }}
                                >
                                  {formatMinorUzs(b.amount)}
                                </div>
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    fontSize: "0.78rem",
                                    color: "var(--l-muted)",
                                    marginTop: 4,
                                  }}
                                >
                                  <span>Batafsil va QR</span>
                                  <ChevronRight size={15} />
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
              </>
            )}
          </div>
        )}

        {/* ------------------------------------------------------
            TAB 4: AI CHAT (Real /api/ai/messages + Recommended Cards)
            ------------------------------------------------------ */}
        {tab === "ai" && (
          <div className="cw-narrow l-reveal">
            <div className="cw-ai-panel">
              <div className="cw-ai-header">
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div className="l-neon-ring" style={{ width: 48, height: 48 }}>
                    <div className="l-neon-ring-inner" style={{ width: 40, height: 40 }}>
                      <RobotAvatarSvg size={36} />
                    </div>
                  </div>
                  <div>
                    <h1 style={{ margin: 0, fontSize: "1.1rem" }}>Sihhat AI Maslahatchi</h1>
                    <span style={{ fontSize: "0.78rem", color: "var(--l-muted)" }}>
                      Tasdiqlangan katalog asosida individual tavsiyalar
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className={`l-chip-pill ${aiConsent ? "active" : ""}`}
                  onClick={() => {
                    const next = !aiConsent;
                    setAiConsent(next);
                    try {
                      localStorage.setItem("sihhat-customer-ai-consent", String(next));
                    } catch {}
                  }}
                  title="Tashqi AI tahliliga ruxsat (telefon va email yashiriladi)"
                >
                  <ShieldCheck size={13} />
                  <span>{aiConsent ? "AI tahlil yoqilgan" : "AI ruxsat berish"}</span>
                </button>
              </div>

              <div ref={aiScrollRef} className="cw-ai-messages">
                {aiMessages.length === 0 ? (
                  <div style={{ margin: "auto", textAlign: "center", maxWidth: 460, padding: "1rem" }}>
                    <div style={{ display: "inline-flex", marginBottom: 14 }}>
                      <RobotAvatarSvg size={88} />
                    </div>
                    <h2 style={{ margin: "0 0 8px", fontSize: "1.4rem" }}>
                      Sizga mos dam olishni topamiz
                    </h2>
                    <p style={{ margin: "0 0 16px", color: "var(--l-muted)", fontSize: "0.9rem" }}>
                      Hudud, sog‘liq yo‘nalishi, sanalar yoki byudjetingizni yozing — AI maslahatchi mos sanatoriyalarni tanlab beradi.
                    </p>
                    <div
                      style={{
                        padding: "10px 14px",
                        borderRadius: 14,
                        background: "var(--l-accent-soft)",
                        border: "1px solid var(--l-border)",
                        fontSize: "0.8rem",
                        color: "var(--l-muted)",
                        marginBottom: 18,
                      }}
                    >
                      🩺 Eslatma: AI tavsiyalari ma’lumot xarakteriga ega. Yakuniy tibbiy muolajalar sanatoriya shifokori ko‘rigidan so‘ng belgilanadi.
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                      {[
                        "Tog‘da dam olish (Zomin)",
                        "Bel va bo‘g‘im og‘rig‘iga qayerga borish kerak?",
                        "Nafas yo‘llari uchun sanatoriya",
                        "Oilaviy dam olish (500 minggacha)",
                      ].map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          className="l-chip-pill"
                          onClick={() => handleSendAi(sug)}
                        >
                          ✨ {sug}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  aiMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      style={{
                        alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                        maxWidth: "88%",
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          padding: "12px 16px",
                          borderRadius: msg.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                          background:
                            msg.role === "user"
                              ? "var(--l-btn-grad)"
                              : msg.error
                                ? "rgba(239, 68, 68, 0.14)"
                                : "var(--l-accent-soft)",
                          color: msg.role === "user" ? "#ffffff" : "var(--l-ink)",
                          border:
                            msg.role === "user" ? "none" : "1px solid var(--l-border)",
                          fontSize: "0.9rem",
                          lineHeight: 1.55,
                        }}
                      >
                        {msg.text}
                      </div>

                      {msg.cards && msg.cards.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {msg.cards.map((c: any) => {
                            const matched = sanatoriums.find((s) => s.id === c.id);
                            return (
                              <div
                                key={c.id}
                                style={{
                                  padding: "10px 12px",
                                  borderRadius: 16,
                                  background: "var(--l-surface-strong)",
                                  border: "1px solid var(--l-border-bright)",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: 10,
                                  flexWrap: "wrap",
                                }}
                              >
                                <div>
                                  <strong style={{ display: "block", fontSize: "0.92rem" }}>
                                    {c.name || matched?.name}
                                  </strong>
                                  <span style={{ fontSize: "0.78rem", color: "var(--l-muted)" }}>
                                    {c.region || matched?.region}
                                    {matched?.from_amount
                                      ? ` · ${matched.from_amount} so‘m/kun`
                                      : ""}
                                  </span>
                                </div>
                                {matched && (
                                  <div style={{ display: "flex", gap: 6 }}>
                                    <button
                                      type="button"
                                      className="l-btn-ghost"
                                      style={{ padding: "5px 10px", fontSize: "0.76rem" }}
                                      onClick={() => openSanatoriumDetails(matched)}
                                    >
                                      Batafsil
                                    </button>
                                    <button
                                      type="button"
                                      className="l-btn-neon"
                                      style={{ padding: "5px 11px", fontSize: "0.76rem" }}
                                      onClick={() => openBookingComposer(matched)}
                                    >
                                      Bron qilish
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {aiBusy && (
                  <div
                    style={{
                      alignSelf: "flex-start",
                      padding: "10px 14px",
                      borderRadius: 16,
                      background: "var(--l-accent-soft)",
                      border: "1px solid var(--l-border)",
                      fontSize: "0.84rem",
                      color: "var(--l-muted)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Loader2 size={15} className="l-spin" />
                    <span>AI javob tayyorlamoqda…</span>
                  </div>
                )}
              </div>

              <form
                className="cw-ai-composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendAi();
                }}
              >
                <input
                  type="text"
                  className="l-input"
                  style={{ borderRadius: 999 }}
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  disabled={aiBusy}
                  placeholder="Savolingizni yozing (masalan: Zomin sanatoriyasida nimalar bor?)…"
                />
                <button
                  type="submit"
                  disabled={aiBusy || !aiInput.trim()}
                  className="l-btn-neon"
                  style={{ width: 44, height: 44, padding: 0, borderRadius: "50%", flexShrink: 0 }}
                  aria-label="Yuborish"
                >
                  <Send size={17} />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------
            TAB 5: PROFIL (User Profile, Avatar, #ID, Support, Notifications, Settings)
            ------------------------------------------------------ */}
        {tab === "profile" && (
          <CustomerProfileTab
            user={user}
            publicIdStr={publicIdStr}
            theme={theme}
            onToggleTheme={onToggleTheme}
            unreadCount={unreadCount}
            onUserUpdated={(updated) => {
              setUser(updated);
              saveCustomerSession({ ...session, user: updated });
            }}
            onOpenNotifications={() => {
              loadNotifications();
              setNotificationsOpen(true);
            }}
            onOpenSupport={() => {
              setSupportInitialRef(null);
              setSupportOpen(true);
            }}
            onOpenLoginHistory={() => setLoginHistoryOpen(true)}
            onOpenLegal={(key) => setLegalDocKey(key)}
            onOpenDownloadGuide={() => setDownloadGuideOpen(true)}
            onLogout={handleLogoutClick}
            showToast={showToast}
          />
        )}
      </main>

      {/* ========================================================
          MOBILE FLOATING 5-TAB BOTTOM NAVIGATION (Matches Android/iOS App)
          ======================================================== */}
      <nav className="cw-bottom-nav" aria-label="Mobil bo‘limlar navigatsiyasi">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`cw-bottom-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                if (item.id === "bookings") loadBookings();
                setSelectedBookingId(null);
                setTab(item.id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ========================================================
          FLOATING COMPARE BAR & MODAL
          ======================================================== */}
      {comparedList.length > 0 && !compareOpen && (
        <div className="l-compare-dock" role="region" aria-label="Sanatoriyalarni taqqoslash">
          <div className="l-compare-items-mini">
            {comparedList.map((s) => (
              <span key={s.id} className="l-compare-pill">
                <img
                  src={resolveCover(s)}
                  alt={s.name}
                  onError={(e) => {
                    e.currentTarget.src = getDefaultPhoto(s);
                  }}
                />
                <span>{s.name}</span>
                <button
                  type="button"
                  onClick={() => setCompareIds((prev) => prev.filter((id) => id !== s.id))}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
          <button
            type="button"
            className="l-btn-neon"
            style={{ padding: "0.48rem 1rem", fontSize: "0.8rem" }}
            onClick={() => setCompareOpen(true)}
          >
            <Scale size={14} />
            <span>Solishtirish ({comparedList.length}/3)</span>
          </button>
        </div>
      )}

      {compareOpen && comparedList.length > 0 && (
        <div className="l-modal-backdrop" onClick={() => setCompareOpen(false)}>
          <div
            className="l-modal-card"
            style={{ maxWidth: 920 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3 className="l-modal-title">Sanatoriyalarni taqqoslash ({comparedList.length} ta)</h3>
              <button type="button" className="l-modal-close" onClick={() => setCompareOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body" style={{ overflowX: "auto" }}>
              <table className="l-compare-table">
                <thead>
                  <tr>
                    <th>Mezon</th>
                    {comparedList.map((s) => (
                      <th key={s.id}>{s.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>Kunlik narx</th>
                    {comparedList.map((s) => (
                      <td key={s.id}>
                        <strong style={{ color: "var(--l-sky)" }}>{s.from_amount} so‘m</strong>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>Hudud</th>
                    {comparedList.map((s) => (
                      <td key={s.id}>{s.region}</td>
                    ))}
                  </tr>
                  <tr>
                    <th>Yo‘nalishlar</th>
                    {comparedList.map((s) => (
                      <td key={s.id}>{detectBadges(s).join(" · ")}</td>
                    ))}
                  </tr>
                  <tr>
                    <th>Ovqatlanish</th>
                    {comparedList.map((s) => (
                      <td key={s.id}>{s.meals}</td>
                    ))}
                  </tr>
                  <tr>
                    <th>Amal</th>
                    {comparedList.map((s) => (
                      <td key={s.id}>
                        <button
                          type="button"
                          className="l-btn-neon"
                          style={{ padding: "6px 12px", fontSize: "0.78rem" }}
                          onClick={() => {
                            setCompareOpen(false);
                            openBookingComposer(s);
                          }}
                        >
                          Bron qilish
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          SANATORIUM DETAILS MODAL (With Authenticated "Bron qilish")
          ======================================================== */}
      {detailSanatorium && (
        <div className="l-modal-backdrop" onClick={() => setDetailSanatorium(null)}>
          <div
            className="l-modal-card"
            style={{ maxWidth: 760 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <div>
                <h3 className="l-modal-title">{detailSanatorium.name}</h3>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "0.84rem",
                    color: "var(--l-muted)",
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <MapPin size={14} style={{ color: "var(--l-neon)" }} />
                  <span>
                    {detailSanatorium.region}
                    {detailSanatorium.address ? ` · ${detailSanatorium.address}` : ""}
                  </span>
                </p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="l-modal-close"
                  title="Ulashish"
                  onClick={() => {
                    const url = `${window.location.origin}/?sanatorium=${encodeURIComponent(detailSanatorium.id)}`;
                    navigator.clipboard?.writeText(url).catch(() => {});
                    showToast("Sanatoriya havolasi nusxalandi ✓");
                  }}
                >
                  <Share2 size={17} />
                </button>
                <button
                  type="button"
                  className="l-modal-close"
                  onClick={() => setDetailSanatorium(null)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="l-modal-body">
              {(() => {
                const photos =
                  detailSanatorium.photos && detailSanatorium.photos.length > 0
                    ? detailSanatorium.photos
                    : detailSanatorium.photo_ids && detailSanatorium.photo_ids.length > 0
                      ? detailSanatorium.photo_ids.map((id) => `/api/media/${id}?w=1280`)
                      : [getDefaultPhoto(detailSanatorium)];
                return (
                  <div
                    style={{
                      position: "relative",
                      height: 280,
                      borderRadius: 18,
                      overflow: "hidden",
                      marginBottom: "1.2rem",
                      border: "1px solid var(--l-border)",
                    }}
                  >
                    <img
                      src={photos[detailGalleryIdx % photos.length]}
                      alt={detailSanatorium.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      onError={(e) => {
                        e.currentTarget.src = getDefaultPhoto(detailSanatorium);
                      }}
                    />
                    {photos.length > 1 && (
                      <div
                        style={{
                          position: "absolute",
                          bottom: 10,
                          right: 12,
                          display: "flex",
                          gap: 6,
                        }}
                      >
                        {photos.slice(0, 6).map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setDetailGalleryIdx(idx)}
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: "50%",
                              border: "1px solid rgba(255,255,255,0.4)",
                              background:
                                idx === detailGalleryIdx % photos.length
                                  ? "var(--l-primary)"
                                  : "rgba(10,15,31,0.78)",
                              color: "#fff",
                              fontSize: "0.72rem",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <p style={{ marginTop: 0, color: "var(--l-muted)", fontSize: "0.9rem" }}>
                {detailSanatorium.description}
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                {detectBadges(detailSanatorium).map((b, i) => (
                  <span key={i} className="l-amenity-tag health">
                    {b}
                  </span>
                ))}
              </div>

              {/* Calculator */}
              {(() => {
                const chosenRp =
                  detailSanatorium.rate_plans?.find((r) => r.id === detailCalcRateId) ||
                  detailSanatorium.rate_plans?.[0];
                const daily = chosenRp
                  ? Math.round(Number(chosenRp.baseAmount) / 100)
                  : parseAmountUzs(detailSanatorium.from_amount);
                const est = daily * detailCalcNights * detailCalcGuests;
                return (
                  <div className="l-calc-box">
                    <div className="l-calc-head">
                      <div>
                        <strong style={{ display: "block", fontSize: "0.94rem" }}>
                          🧮 Yo‘llanma narx kalkulyatori (0% komissiya)
                        </strong>
                        <span style={{ fontSize: "0.78rem", color: "var(--l-muted)" }}>
                          {detailCalcNights} tun × {detailCalcGuests} kishi × {formatUzs(daily)}
                        </span>
                      </div>
                      <div className="l-calc-total">{formatUzs(est)}</div>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between" }}>
                      <div className="l-filter-pills">
                        {QUICK_NIGHTS.map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={`l-chip-pill ${detailCalcNights === n ? "active" : ""}`}
                            onClick={() => setDetailCalcNights(n)}
                          >
                            {n} kun
                          </button>
                        ))}
                      </div>
                      <div className="l-filter-pills">
                        {[1, 2, 3].map((g) => (
                          <button
                            key={g}
                            type="button"
                            className={`l-chip-pill ${detailCalcGuests === g ? "active" : ""}`}
                            onClick={() => setDetailCalcGuests(g)}
                          >
                            {g} kishi
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Rate plans */}
              <div style={{ marginTop: "1.15rem" }}>
                <h4 style={{ margin: "0 0 10px" }}>Tariflar va xonalar</h4>
                {detailLoading ? (
                  <div className="l-shimmer-box" style={{ height: 68, borderRadius: 14 }} />
                ) : detailSanatorium.rate_plans && detailSanatorium.rate_plans.length > 0 ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                      gap: 10,
                    }}
                  >
                    {detailSanatorium.rate_plans.map((rp) => (
                      <div
                        key={rp.id}
                        onClick={() => setDetailCalcRateId(rp.id)}
                        style={{
                          padding: "12px 14px",
                          borderRadius: 14,
                          background:
                            detailCalcRateId === rp.id
                              ? "var(--l-accent-soft-2)"
                              : "var(--l-accent-soft)",
                          border:
                            detailCalcRateId === rp.id
                              ? "1.5px solid var(--l-border-bright)"
                              : "1px solid var(--l-border)",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          cursor: "pointer",
                        }}
                      >
                        <div>
                          <strong style={{ display: "block", color: "var(--l-neon)", fontSize: "0.92rem" }}>
                            {rp.name}
                          </strong>
                          <span style={{ fontSize: "0.86rem", fontWeight: 800 }}>
                            {(Number(rp.baseAmount) / 100).toLocaleString("ru-RU")} so‘m / tun
                          </span>
                        </div>
                        <button
                          type="button"
                          className="l-btn-neon"
                          style={{ padding: "6px 13px", fontSize: "0.78rem" }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openBookingComposer(detailSanatorium, rp, detailCalcNights);
                          }}
                        >
                          Tanlash
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {detailSanatorium.map_url && (
                <div style={{ marginTop: "1rem" }}>
                  <a
                    href={detailSanatorium.map_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      color: "var(--l-neon)",
                      fontWeight: 700,
                      fontSize: "0.86rem",
                      textDecoration: "none",
                    }}
                  >
                    <MapPin size={15} />
                    <span>Google Maps’da xaritada ko‘rish</span>
                    <ExternalLink size={13} />
                  </a>
                </div>
              )}
            </div>

            <div className="l-modal-footer">
              <button
                type="button"
                className="l-btn-neon"
                style={{ padding: "0.75rem 1.5rem" }}
                onClick={() => {
                  const rp = detailSanatorium.rate_plans?.find((r) => r.id === detailCalcRateId);
                  openBookingComposer(detailSanatorium, rp, detailCalcNights);
                }}
              >
                <Calendar size={17} />
                <span>Bron qilishga o‘tish ({detailCalcNights} kun)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          AUTHENTICATED BOOKING COMPOSER MODAL
          ======================================================== */}
      {composerTarget && (
        <CustomerBookingComposerModal
          user={user}
          sanatorium={composerTarget.sanatorium}
          initialRateId={composerTarget.initialRateId}
          initialNights={composerTarget.initialNights}
          onClose={() => setComposerTarget(null)}
          onOpenLegal={(key) => setLegalDocKey(key)}
          onBooked={(bookingId, initialCheckout) => {
            setComposerTarget(null);
            loadBookings();
            setSelectedBookingInitialCheckout(initialCheckout ?? null);
            setSelectedBookingId(bookingId);
            setTab("bookings");
            showToast("Bron muvaffaqiyatli yaratildi! Endi to‘lovni tasdiqlang.");
          }}
        />
      )}

      {/* ========================================================
          AI CONSENT MODAL (First-time AI send, matches Mobile AiScreen)
          ======================================================== */}
      {aiConsentPromptPending !== null && (
        <div className="l-modal-backdrop" onClick={() => setAiConsentPromptPending(null)}>
          <div
            className="l-modal-card"
            style={{ maxWidth: 440 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3 className="l-modal-title">AI maslahatchi roziligi</h3>
              <button
                type="button"
                className="l-modal-close"
                onClick={() => setAiConsentPromptPending(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body">
              <p style={{ margin: "0 0 12px", fontSize: "0.9rem", color: "var(--l-muted)", lineHeight: 1.55 }}>
                Aniq tavsiyalar olish uchun savolingiz va tanlovlaringiz Sihhat.uz ulangan AI xizmatida qayta ishlanadi. Shaxsiy telefon raqam va email manzillar avtomatik yashiriladi.
              </p>
            </div>
            <div className="l-modal-footer">
              <button
                type="button"
                className="l-btn-ghost"
                onClick={() => setAiConsentPromptPending(null)}
              >
                Keyinroq
              </button>
              <button
                type="button"
                className="l-btn-neon"
                onClick={() => {
                  const pending = aiConsentPromptPending;
                  setAiConsentPromptPending(null);
                  setAiConsent(true);
                  try {
                    localStorage.setItem("sihhat-customer-ai-consent", "true");
                  } catch {}
                  if (pending) executeAiSend(pending, true);
                }}
              >
                Davom etish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          NOTIFICATIONS MODAL
          ======================================================== */}
      {notificationsOpen && (
        <div className="l-modal-backdrop" onClick={() => setNotificationsOpen(false)}>
          <div
            className="l-modal-card"
            style={{ maxWidth: 560 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3 className="l-modal-title">Bildirishnomalar</h3>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="l-chip-pill"
                    onClick={async () => {
                      await customerApi("/notifications/read-all", "POST", {}).catch(() => {});
                      loadNotifications();
                    }}
                  >
                    Barchasini o‘qilgan qilish
                  </button>
                )}
                <button
                  type="button"
                  className="l-modal-close"
                  onClick={() => setNotificationsOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="l-modal-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {notifications.length === 0 ? (
                <p style={{ textAlign: "center", color: "var(--l-muted)", padding: "2rem 0" }}>
                  Hozircha bildirishnomalar yo‘q.
                </p>
              ) : (
                notifications.map((n: any) => {
                  const payload = n.payload && typeof n.payload === "object" ? n.payload : {};
                  const title = payload.title || notificationTitle(n.topic);
                  const body = payload.body || payload.text || payload.message || "";
                  return (
                    <div
                      key={n.id}
                      onClick={async () => {
                        if (!n.readAt) {
                          await customerApi(`/notifications/${n.id}/read`, "POST", {}).catch(() => {});
                          loadNotifications();
                        }
                        if (payload.booking_id) {
                          setNotificationsOpen(false);
                          setSelectedBookingId(String(payload.booking_id));
                          setTab("bookings");
                        } else if (payload.ticket_id) {
                          setNotificationsOpen(false);
                          setSupportOpen(true);
                        }
                      }}
                      style={{
                        padding: "12px 14px",
                        borderRadius: 16,
                        background: n.readAt ? "var(--l-soft)" : "var(--l-accent-soft)",
                        border: n.readAt
                          ? "1px solid var(--l-border)"
                          : "1px solid var(--l-border-bright)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <strong style={{ fontSize: "0.9rem" }}>{title}</strong>
                        <span style={{ fontSize: "0.74rem", color: "var(--l-muted)" }}>
                          {String(n.createdAt || "").slice(0, 16).replace("T", " ")}
                        </span>
                      </div>
                      {body && (
                        <p style={{ margin: "4px 0 0", fontSize: "0.83rem", color: "var(--l-muted)" }}>
                          {body}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          SUPPORT LIVE CHAT MODAL (/support/tickets)
          ======================================================== */}
      {supportOpen && (
        <CustomerSupportModal
          initialBookingRef={supportInitialRef}
          onClose={() => setSupportOpen(false)}
          showToast={showToast}
        />
      )}

      {/* ========================================================
          LOGIN HISTORY MODAL (/auth/login-history)
          ======================================================== */}
      {loginHistoryOpen && (
        <CustomerLoginHistoryModal onClose={() => setLoginHistoryOpen(false)} />
      )}

      {/* ========================================================
          ARTICLE READER MODAL
          ======================================================== */}
      {activeArticle && (
        <div className="l-modal-backdrop" onClick={() => setActiveArticle(null)}>
          <div
            className="l-modal-card"
            style={{ maxWidth: 680 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3 className="l-modal-title">{activeArticle.title}</h3>
              <button
                type="button"
                className="l-modal-close"
                onClick={() => setActiveArticle(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body">
              {articleLoading && (
                <div className="l-shimmer-box" style={{ height: 80, borderRadius: 14, marginBottom: 12 }} />
              )}
              {activeArticle.summary && (
                <p style={{ fontWeight: 700, color: "var(--l-sky)", marginTop: 0 }}>
                  {activeArticle.summary}
                </p>
              )}
              <div style={{ whiteSpace: "pre-line", fontSize: "0.92rem", lineHeight: 1.65 }}>
                {activeArticle.body || activeArticle.content || activeArticle.summary || ""}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          LEGAL POLICY MODAL
          ======================================================== */}
      {legalDocKey &&
        (() => {
          const doc = getUserPolicyDoc(legalDocKey);
          return (
            <div className="l-modal-backdrop" onClick={() => setLegalDocKey(null)}>
              <div
                className="l-modal-card"
                style={{ maxWidth: 740 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="l-modal-header">
                  <div>
                    <h3 className="l-modal-title">{doc.title}</h3>
                    <span style={{ fontSize: "0.78rem", color: "var(--l-muted)" }}>
                      Tahrir: {USER_TERMS_VERSION}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="l-modal-close"
                    onClick={() => setLegalDocKey(null)}
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="l-modal-body">
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
                    {USER_TERMS_DOCS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className={d.id === legalDocKey ? "l-btn-neon" : "l-btn-ghost"}
                        style={{ padding: "0.42rem 0.85rem", fontSize: "0.8rem" }}
                        onClick={() => setLegalDocKey(d.id)}
                      >
                        {d.shortLabel}
                      </button>
                    ))}
                  </div>
                  {doc.sections.map((sec) => (
                    <section
                      key={sec.id}
                      style={{
                        marginBottom: 14,
                        paddingBottom: 12,
                        borderBottom: "1px solid var(--l-border)",
                      }}
                    >
                      <h4 style={{ margin: "0 0 6px" }}>
                        {sec.number}. {sec.title}
                      </h4>
                      <p style={{ margin: "0 0 6px", color: "var(--l-muted)", fontSize: "0.88rem" }}>
                        {sec.summary}
                      </p>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.86rem" }}>
                        {sec.items.map((it) => (
                          <li key={it} style={{ marginBottom: 4 }}>
                            {it}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

      {/* ========================================================
          MOBILE APP INSTALL MODAL
          ======================================================== */}
      {downloadGuideOpen && (
        <div className="l-modal-backdrop" onClick={() => setDownloadGuideOpen(false)}>
          <div
            className="l-modal-card"
            style={{ maxWidth: 500 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3 className="l-modal-title">Sihhat.uz mobil ilovasi</h3>
              <button
                type="button"
                className="l-modal-close"
                onClick={() => setDownloadGuideOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: "var(--l-accent-soft)",
                  border: "1px solid var(--l-border-bright)",
                }}
              >
                <h4 style={{ margin: "0 0 6px", color: "var(--l-neon)" }}>
                  🤖 Android (.APK · v0.2.10)
                </h4>
                <p style={{ margin: "0 0 12px", fontSize: "0.85rem", color: "var(--l-muted)" }}>
                  Xuddi shu email hisobingiz orqali Android ilovaga ham kirib, internetsiz QR-vaucher va Push-xabarnomalardan foydalanishingiz mumkin.
                </p>
                <a
                  href="/api/download/apk"
                  download="sihhat-uz.apk"
                  className="l-btn-neon"
                  style={{ width: "100%" }}
                >
                  <Download size={16} />
                  <span>Android APK yuklab olish</span>
                </a>
              </div>
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: "var(--l-soft)",
                  border: "1px solid var(--l-border)",
                }}
              >
                <h4 style={{ margin: "0 0 6px" }}>🍎 iPhone / iPad (iOS PWA)</h4>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--l-muted)" }}>
                  Safari brauzerida <strong>Ulashish (Share)</strong> →{" "}
                  <strong>«Asosiy ekranga qo‘shish» (Add to Home Screen)</strong> tugmasini bosing.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="l-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#34d399" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   SUB-COMPONENT 1: AUTHENTICATED BOOKING COMPOSER MODAL
   Mirrors BookingComposer in apps/mobile/lib/screens/booking.dart
   ============================================================================ */
function CustomerBookingComposerModal({
  user,
  sanatorium,
  initialRateId,
  initialNights = 3,
  onClose,
  onOpenLegal,
  onBooked,
}: {
  user: CustomerUser;
  sanatorium: SanatoriumCardData;
  initialRateId?: string;
  initialNights?: number;
  onClose: () => void;
  onOpenLegal: (key: UserPolicyKey) => void;
  onBooked: (bookingId: string, initialCheckout?: any) => void;
}) {
  const tomorrow = useMemo(
    () => new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    [],
  );
  const [checkIn, setCheckIn] = useState(tomorrow);
  const [nights, setNights] = useState(Math.min(30, Math.max(1, initialNights)));
  const checkOut = useMemo(() => addDaysIso(checkIn, nights), [checkIn, nights]);

  const rates = sanatorium.rate_plans || [];
  const roomTypes = sanatorium.room_types || [];

  const [selectedRateId, setSelectedRateId] = useState<string>(
    initialRateId || rates[0]?.id || "",
  );
  const [adults, setAdults] = useState(1);
  const [childrenAges, setChildrenAges] = useState<number[]>([]);
  const [placementMode, setPlacementMode] = useState<
    "WHOLE_ROOM" | "BED_MALE" | "BED_FEMALE"
  >("WHOLE_ROOM");
  const [guestName, setGuestName] = useState(() =>
    user.name && user.name !== "Mijoz" ? user.name : "",
  );
  const [guestPhone, setGuestPhone] = useState(() => user.phone || "+998");

  const [quote, setQuote] = useState<any | null>(null);
  const [accepted, setAccepted] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Reset server quote whenever parameters change
  const resetQuote = () => {
    setQuote(null);
    setError("");
  };

  const buildFallbackLocalQuote = useCallback(() => {
    const chosenRate: any =
      rates.find((r) => r.id === selectedRateId) || rates[0] || null;
    const baseMinor = chosenRate
      ? BigInt(String(chosenRate.baseAmount || "0"))
      : BigInt(parseAmountUzs(sanatorium.from_amount) * 100);
    const mode = String(chosenRate?.mode || "ROOM");
    const perNight = mode === "PERSON" ? baseMinor * BigInt(adults) : baseMinor;
    const totalMinor = perNight * BigInt(Math.max(1, nights));
    const rt = roomTypes.find((t: any) => t.id === chosenRate?.roomTypeId);
    const pol = chosenRate?.policy;
    return {
      id: "quick-checkout-quote",
      is_quick_checkout: true,
      amount: totalMinor.toString(),
      data: {
        nights,
        items: [
          {
            room_type_id: chosenRate?.roomTypeId || roomTypes[0]?.id || "",
            rate_plan_id: chosenRate?.id || "",
            room_type_name: rt?.name || chosenRate?.name || "Standart xona",
            rate_name: chosenRate?.name || "Asosiy tarif",
            adults,
            children_ages: childrenAges,
            amount: totalMinor.toString(),
          },
        ],
        policies: [
          {
            id: pol?.id || "default-policy",
            name: pol?.name || "24 soat oldin bepul bekor qilish",
          },
        ],
        total_amount: totalMinor.toString(),
      },
    };
  }, [rates, selectedRateId, sanatorium.from_amount, adults, nights, roomTypes, childrenAges]);

  const requestQuote = async () => {
    setBusy(true);
    setError("");
    try {
      const chosenRate: any =
        rates.find((r) => r.id === selectedRateId) || rates[0];
      const roomTypeId =
        chosenRate?.roomTypeId || roomTypes[0]?.id;
      if (!chosenRate?.id || !roomTypeId) {
        setQuote(buildFallbackLocalQuote());
        return;
      }
      try {
        const res = await customerApi<any>("/customer/quotes", "POST", {
          sanatorium_id: sanatorium.id,
          check_in: checkIn,
          check_out: checkOut,
          items: [
            {
              room_type_id: roomTypeId,
              rate_plan_id: chosenRate.id,
              adults,
              children_ages: childrenAges,
            },
          ],
        });
        setQuote(res);
      } catch (err) {
        if (
          err instanceof CustomerApiError &&
          err.code === "ONLINE_BOOKING_UNAVAILABLE"
        ) {
          setQuote(buildFallbackLocalQuote());
        } else {
          throw err;
        }
      }
    } catch (err: any) {
      setError(err?.message || "Narxni hisoblashda xatolik yuz berdi.");
    } finally {
      setBusy(false);
    }
  };

  const confirmAndHold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanName = guestName.trim();
    const cleanPhone = normalizeUzbekPhoneInput(guestPhone);
    if (cleanName.length < 2 || !/^\+998\d{9}$/.test(cleanPhone)) {
      setError("Mehmon ism-familiyasi va +998 bilan 9 xonali telefon raqamni to‘liq kiriting.");
      return;
    }
    if (!accepted) {
      setError("Davom etish uchun ommaviy oferta va qaytarish shartlarini qabul qiling.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      let currentQuote = quote;
      if (!currentQuote) {
        const chosenRate: any =
          rates.find((r) => r.id === selectedRateId) || rates[0];
        const roomTypeId = chosenRate?.roomTypeId || roomTypes[0]?.id;
        if (chosenRate?.id && roomTypeId) {
          try {
            currentQuote = await customerApi<any>("/customer/quotes", "POST", {
              sanatorium_id: sanatorium.id,
              check_in: checkIn,
              check_out: checkOut,
              items: [
                {
                  room_type_id: roomTypeId,
                  rate_plan_id: chosenRate.id,
                  adults,
                  children_ages: childrenAges,
                },
              ],
            });
            setQuote(currentQuote);
          } catch (err) {
            if (
              err instanceof CustomerApiError &&
              err.code === "ONLINE_BOOKING_UNAVAILABLE"
            ) {
              currentQuote = buildFallbackLocalQuote();
              setQuote(currentQuote);
            } else {
              throw err;
            }
          }
        } else {
          currentQuote = buildFallbackLocalQuote();
          setQuote(currentQuote);
        }
      }

      // Gently sync guest name to profile if profile still had placeholder
      if (!user.name || user.name === "Mijoz" || user.name === user.email?.split("@")[0]) {
        customerApi("/auth/profile", "PATCH", { name: cleanName }).catch(() => {});
      }

      const holdViaQuickCheckout = async () => {
        const quick = await customerApi<any>("/payments/quick-checkout", "POST", {
          sanatorium_id: sanatorium.id,
          rate_plan_id: selectedRateId || undefined,
          guest_name: cleanName,
          guest_phone: cleanPhone,
          check_in: checkIn,
          check_out: checkOut,
          nights,
        });
        const bId = String(quick.booking_id || quick.order_id);
        onBooked(bId, {
          order_id: quick.order_id,
          amount: String(quick.amount ?? currentQuote.amount),
          mode: "tezcheck",
          checkout_url: quick.checkout_url,
          reference: quick.reference,
        });
      };

      if (currentQuote.is_quick_checkout) {
        await holdViaQuickCheckout();
        return;
      }

      try {
        const policies = Array.isArray(currentQuote.data?.policies)
          ? currentQuote.data.policies.map((p: any) => p.id)
          : [];
        const held = await customerApi<any>("/customer/bookings/hold", "POST", {
          quote_id: currentQuote.id,
          accepted_policy_versions: policies,
          guest: { name: cleanName, phone: cleanPhone },
        });
        onBooked(String(held.id));
      } catch (err) {
        if (
          err instanceof CustomerApiError &&
          err.code === "ONLINE_BOOKING_UNAVAILABLE"
        ) {
          await holdViaQuickCheckout();
        } else {
          throw err;
        }
      }
    } catch (err: any) {
      setError(err?.message || "Bron yaratishda xatolik yuz berdi.");
    } finally {
      setBusy(false);
    }
  };

  const activeRate: any = rates.find((r) => r.id === selectedRateId) || rates[0];
  const estimatedMinor = quote?.amount
    ? BigInt(String(quote.amount))
    : activeRate
      ? BigInt(String(activeRate.baseAmount || "0")) *
        BigInt(String(activeRate.mode || "ROOM") === "PERSON" ? adults : 1) *
        BigInt(nights)
      : BigInt(parseAmountUzs(sanatorium.from_amount) * 100 * nights);

  return (
    <div className="l-modal-backdrop" onClick={() => !busy && onClose()}>
      <div
        className="l-modal-card"
        style={{ maxWidth: 580 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="l-modal-header">
          <div>
            <h3 className="l-modal-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={21} style={{ color: "var(--l-neon)" }} />
              <span>Xonani onlayn bron qilish</span>
            </h3>
            <p style={{ margin: "3px 0 0", fontSize: "0.83rem", color: "var(--l-muted)" }}>
              {sanatorium.name} · {sanatorium.region}
            </p>
          </div>
          <button type="button" className="l-modal-close" onClick={() => !busy && onClose()}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={confirmAndHold} className="l-modal-body" style={{ display: "flex", flexDirection: "column", gap: "0.95rem" }}>
          {/* Rate Plan Selector */}
          {rates.length > 0 && (
            <div>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                Tarif va xona turi
              </label>
              <select
                className="l-input"
                value={selectedRateId}
                onChange={(e) => {
                  setSelectedRateId(e.target.value);
                  resetQuote();
                }}
              >
                {rates.map((rp: any) => (
                  <option key={rp.id} value={rp.id}>
                    {rp.name} — {(Number(rp.baseAmount) / 100).toLocaleString("ru-RU")} so‘m / tun
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Placement Mode */}
          <div>
            <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
              Joylashish turi
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 8 }}>
              {[
                { id: "WHOLE_ROOM" as const, title: "🏠 Butun xona", sub: "Oila yoki yakka" },
                { id: "BED_MALE" as const, title: "👨 1 kishilik joy", sub: "Erkaklar xonasidan" },
                { id: "BED_FEMALE" as const, title: "👩 1 kishilik joy", sub: "Ayollar xonasidan" },
              ].map((opt) => {
                const isSel = placementMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlacementMode(opt.id)}
                    style={{
                      textAlign: "left",
                      padding: "9px 11px",
                      borderRadius: 12,
                      cursor: "pointer",
                      background: isSel ? "var(--l-accent-soft-2)" : "var(--l-soft)",
                      border: isSel ? "1.5px solid var(--l-border-bright)" : "1px solid var(--l-border)",
                      color: "var(--l-ink)",
                    }}
                  >
                    <strong style={{ display: "block", fontSize: "0.82rem", color: isSel ? "var(--l-neon)" : "var(--l-ink)" }}>
                      {opt.title}
                    </strong>
                    <span style={{ fontSize: "0.73rem", color: "var(--l-muted)" }}>{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dates & Nights */}
          <div className="l-form-grid-dates">
            <div>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                Kelish sanasi *
              </label>
              <input
                type="date"
                required
                min={tomorrow}
                className="l-input"
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  resetQuote();
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                Tunlar soni ({checkOut} gacha)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                className="l-input"
                value={nights}
                onChange={(e) => {
                  setNights(Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 1)));
                  resetQuote();
                }}
              />
            </div>
          </div>

          <div className="l-filter-pills">
            {QUICK_NIGHTS.map((n) => (
              <button
                key={n}
                type="button"
                className={`l-chip-pill ${nights === n ? "active" : ""}`}
                onClick={() => {
                  setNights(n);
                  resetQuote();
                }}
              >
                {n} kun
              </button>
            ))}
          </div>

          {/* Guests: Adults + Children */}
          <div className="l-form-grid-2">
            <div>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                Kattalar soni
              </label>
              <select
                className="l-input"
                value={adults}
                onChange={(e) => {
                  setAdults(Number(e.target.value) || 1);
                  resetQuote();
                }}
              >
                {[1, 2, 3, 4].map((a) => (
                  <option key={a} value={a}>
                    {a} katta mehmon
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                Bolalar ({childrenAges.length} ta)
              </label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="l-filter-pill"
                  onClick={() => {
                    if (childrenAges.length < 4) {
                      setChildrenAges((prev) => [...prev, 7]);
                      resetQuote();
                    }
                  }}
                >
                  <Plus size={13} />
                  <span>Bola qo‘shish</span>
                </button>
                {childrenAges.length > 0 && (
                  <button
                    type="button"
                    className="l-filter-pill"
                    onClick={() => {
                      setChildrenAges((prev) => prev.slice(0, -1));
                      resetQuote();
                    }}
                  >
                    Olib tashlash
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Guest Name & Phone */}
          <div className="l-form-grid-2">
            <div>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                Mehmon ism-familiyasi *
              </label>
              <input
                type="text"
                required
                className="l-input"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Ism va familiyangiz"
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                Telefon raqam *
              </label>
              <input
                type="tel"
                required
                className="l-input"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+998901234567"
              />
            </div>
          </div>

          {/* Live Price & Availability Box */}
          <div
            style={{
              padding: "0.9rem 1.05rem",
              borderRadius: 16,
              background: "var(--l-accent-soft)",
              border: "1px solid var(--l-border-bright)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div>
              <span style={{ display: "block", fontSize: "0.78rem", color: "var(--l-muted)" }}>
                {checkIn} → {checkOut} ({nights} tun · {adults} kishi)
              </span>
              <strong className="font-display" style={{ fontSize: "1.18rem", color: "var(--l-sky)" }}>
                Jami: {formatMinorUzs(estimatedMinor)}
              </strong>
              {quote && (
                <span style={{ display: "block", fontSize: "0.75rem", color: "var(--l-mint)", fontWeight: 700 }}>
                  ✓ Bo‘sh xona va narx tekshirildi
                </span>
              )}
            </div>
            {!quote && (
              <button
                type="button"
                className="l-btn-ghost"
                disabled={busy}
                style={{ padding: "0.5rem 0.95rem", fontSize: "0.8rem" }}
                onClick={requestQuote}
              >
                Bo‘sh joyni tekshirish
              </button>
            )}
          </div>

          {/* Terms Acceptance */}
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 9,
              fontSize: "0.82rem",
              color: "var(--l-muted)",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              style={{ marginTop: 3 }}
            />
            <span>
              Men{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("oferta")}
                style={{
                  background: "none",
                  border: 0,
                  padding: 0,
                  color: "var(--l-neon)",
                  textDecoration: "underline",
                  cursor: "pointer",
                  font: "inherit",
                }}
              >
                Ommaviy oferta
              </button>{" "}
              va{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("qaytarish")}
                style={{
                  background: "none",
                  border: 0,
                  padding: 0,
                  color: "var(--l-neon)",
                  textDecoration: "underline",
                  cursor: "pointer",
                  font: "inherit",
                }}
              >
                Qaytarish shartlari
              </button>{" "}
              bilan tanishdim va roziman.
            </span>
          </label>

          {error && (
            <div
              role="alert"
              style={{
                padding: "0.75rem 1rem",
                borderRadius: 12,
                background: "rgba(239, 68, 68, 0.14)",
                border: "1px solid rgba(239, 68, 68, 0.45)",
                color: "#fca5a5",
                fontSize: "0.85rem",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="l-btn-neon"
            style={{ padding: "0.88rem 1.4rem", fontSize: "0.96rem" }}
          >
            {busy ? (
              <>
                <Loader2 size={18} className="l-spin" />
                <span>Bron rasmiylashtirilmoqda…</span>
              </>
            ) : (
              <>
                <CreditCard size={18} />
                <span>Bron yaratish va to‘lovga o‘tish</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
   SUB-COMPONENT 2: BOOKING DETAIL, PAYMENT, PERFORATED TICKET & QR VOUCHER
   Mirrors BookingScreen + BookingTicket in apps/mobile/lib/screens/booking.dart
   ============================================================================ */
function CustomerBookingDetailView({
  bookingId,
  initialCheckout,
  sanatoriums,
  onBack,
  onOpenSupport,
  showToast,
}: {
  bookingId: string;
  initialCheckout?: any | null;
  sanatoriums: SanatoriumCardData[];
  onBack: () => void;
  onOpenSupport: (refCode?: string) => void;
  showToast: (msg: string) => void;
}) {
  const [booking, setBooking] = useState<any | null>(null);
  const [checkout, setCheckout] = useState<any | null>(initialCheckout ?? null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number | null>(null);

  // Refund & Review dialogs
  const [refundReason, setRefundReason] = useState("");
  const [refundOpen, setRefundOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // Personal daily procedure notes
  const [notes, setNotes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("sihhat-personal-procedure-notes");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [newNote, setNewNote] = useState("");

  const refreshBooking = useCallback(async () => {
    try {
      if (checkout?.mode === "tezcheck" && checkout?.order_id) {
        await customerApi(`/payments/${checkout.order_id}/refresh`, "POST", {}).catch(() => {});
      }
      const data = await customerApi<any>(`/customer/bookings/${bookingId}`);
      setBooking(data);
      setError("");
    } catch (err: any) {
      setError(err?.message || "Bron ma’lumotlarini yuklab bo‘lmadi.");
    } finally {
      setLoading(false);
    }
  }, [bookingId, checkout?.mode, checkout?.order_id]);

  useEffect(() => {
    refreshBooking();
  }, [refreshBooking]);

  // Poll every 8s while HOLD or PAYMENT_PENDING, and update countdown every 1s
  useEffect(() => {
    if (!booking) return;
    const isPending = ["HOLD", "PAYMENT_PENDING"].includes(booking.status);
    let ticks = 0;
    const timer = window.setInterval(() => {
      ticks += 1;
      if (booking.status === "HOLD" && booking.holdExpiresAt) {
        const diff = Math.max(
          0,
          Math.floor((Date.parse(booking.holdExpiresAt) - Date.now()) / 1000),
        );
        setHoldSecondsLeft(diff);
      } else {
        setHoldSecondsLeft(null);
      }
      if (isPending && ticks % 8 === 0) {
        refreshBooking();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [booking, refreshBooking]);

  const startPayment = async () => {
    if (busy || !booking) return;
    setBusy(true);
    setError("");
    try {
      let res: any;
      try {
        res = await customerApi<any>(`/customer/bookings/${bookingId}/checkout`, "POST", {});
      } catch (err) {
        if (
          err instanceof CustomerApiError &&
          (err.code === "MERCHANT_NOT_READY" || err.code === "ONLINE_BOOKING_UNAVAILABLE")
        ) {
          const checkInStr = String(booking.checkIn || "").slice(0, 10);
          const checkOutStr = String(booking.checkOut || "").slice(0, 10);
          const nightsNum = Math.max(
            1,
            Math.round((Date.parse(checkOutStr) - Date.parse(checkInStr)) / 86400000) || 1,
          );
          const firstItem = Array.isArray(booking.items) ? booking.items[0] : null;
          const quick = await customerApi<any>("/payments/quick-checkout", "POST", {
            sanatorium_id: booking.sanatoriumId,
            ...(firstItem?.ratePlanId ? { rate_plan_id: firstItem.ratePlanId } : {}),
            guest_name: String(booking.guest?.name || booking.guest?.full_name || "Mehmon"),
            guest_phone: String(booking.guest?.phone || "+998901234567"),
            check_in: checkInStr,
            check_out: checkOutStr,
            nights: nightsNum,
          });
          res = {
            order_id: quick.order_id,
            amount: String(quick.amount ?? booking.amount),
            mode: "tezcheck",
            checkout_url: quick.checkout_url,
          };
        } else {
          throw err;
        }
      }
      setCheckout(res);
      if (res?.checkout_url && res.mode !== "local") {
        window.open(res.checkout_url, "_blank", "noopener,noreferrer");
      }
      await refreshBooking();
    } catch (err: any) {
      setError(err?.message || "To‘lov oynasini ochishda xatolik yuz berdi.");
    } finally {
      setBusy(false);
    }
  };

  const confirmLocalPayment = async () => {
    if (!checkout?.order_id || busy) return;
    setBusy(true);
    setError("");
    try {
      await customerApi(`/payments/${checkout.order_id}/local-confirm`, "POST", {});
      await refreshBooking();
      showToast("To‘lov tasdiqlandi! QR-vaucheringiz tayyor.");
    } catch (err: any) {
      setError(err?.message || "To‘lovni tasdiqlab bo‘lmadi.");
    } finally {
      setBusy(false);
    }
  };

  const cancelBooking = async () => {
    if (busy || !booking) return;
    setBusy(true);
    setError("");
    try {
      await customerApi(`/customer/bookings/${bookingId}/cancel`, "POST", {
        reason: "Foydalanuvchi sayt orqali to‘lovni bekor qildi",
      });
      showToast("Bron bekor qilindi");
      onBack();
    } catch (err: any) {
      setError(err?.message || "Bronni bekor qilib bo‘lmadi.");
    } finally {
      setBusy(false);
    }
  };

  const copyVoucher = () => {
    if (!booking) return;
    const text =
      `🌿 SIHHAT.UZ — ELEKTRON VAUCHER\n` +
      `━━━━━━━━━━━━━━━━━━━━━\n` +
      `📋 Bron kodi: ${booking.reference}\n` +
      `🏨 Sanatoriya: ${booking.sanatorium_name || "Sanatoriya"}\n` +
      `👤 Mehmon: ${booking.guest?.name || ""}\n` +
      `📅 Muddat: ${String(booking.checkIn || "").slice(0, 10)} — ${String(booking.checkOut || "").slice(0, 10)}\n` +
      `💰 Summa: ${formatMinorUzs(booking.amount)}\n` +
      `✅ Holati: ${bookingStatusMeta(booking.status).label}\n` +
      `━━━━━━━━━━━━━━━━━━━━━\n` +
      `Sanatoriya qabulxonasida ushbu vaucher yoki QR-kodni ko‘rsating.`;
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast("Vaucher ma’lumotlari nusxalandi ✓");
  };

  if (loading && !booking) {
    return <div className="l-shimmer-box" style={{ height: 340, borderRadius: 24 }} />;
  }

  if (!booking) {
    return (
      <div
        style={{
          padding: "2rem",
          borderRadius: 22,
          background: "var(--l-surface)",
          border: "1px solid var(--l-border)",
          textAlign: "center",
        }}
      >
        <p style={{ color: "var(--l-muted)" }}>{error || "Bron topilmadi."}</p>
        <button type="button" className="l-btn-ghost" onClick={onBack}>
          ← Bronlar ro‘yxatiga qaytish
        </button>
      </div>
    );
  }

  const san = sanatoriums.find((s) => s.id === booking.sanatoriumId);
  const cover = san ? resolveCover(san) : getDefaultPhoto({ name: booking.sanatorium_name });
  const st = bookingStatusMeta(booking.status);
  const isPending = ["HOLD", "PAYMENT_PENDING"].includes(booking.status);
  const isConfirmed = ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"].includes(booking.status);

  return (
    <div>
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: "1rem",
        }}
      >
        <button type="button" className="l-btn-ghost" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Bronlarimga qaytish</span>
        </button>
        <button type="button" className="l-filter-pill" onClick={refreshBooking}>
          <RefreshCw size={14} />
          <span>Holatni yangilash</span>
        </button>
      </div>

      {/* Hold Timer Warning */}
      {booking.status === "HOLD" && holdSecondsLeft !== null && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 16,
            background: "rgba(251, 191, 36, 0.14)",
            border: "1px solid rgba(251, 191, 36, 0.4)",
            color: "var(--l-gold)",
            fontSize: "0.88rem",
            fontWeight: 700,
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Clock size={18} />
          <span>
            Xona band qilindi:{" "}
            {String(Math.floor(holdSecondsLeft / 60)).padStart(2, "0")}:
            {String(holdSecondsLeft % 60).padStart(2, "0")} ichida to‘lovni yakunlang.
          </span>
        </div>
      )}

      {isConfirmed && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 16,
            background: "var(--l-mint-soft)",
            border: "1px solid rgba(52, 211, 153, 0.4)",
            color: "var(--l-mint)",
            fontSize: "0.9rem",
            fontWeight: 700,
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <CheckCircle2 size={19} />
          <span>Broningiz rasman tasdiqlangan! Sanatoriyaga borganda quyidagi QR-kodli chiptani ko‘rsating.</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            background: "rgba(239, 68, 68, 0.14)",
            border: "1px solid rgba(239, 68, 68, 0.45)",
            color: "#fca5a5",
            fontSize: "0.86rem",
            marginBottom: "1rem",
          }}
        >
          {error}
        </div>
      )}

      {/* Perforated Glass Ticket */}
      <div className="cw-ticket" style={{ marginBottom: "1.15rem" }}>
        <div className="cw-ticket-top">
          <div className="cw-ticket-thumb">
            <img
              src={cover}
              alt={booking.sanatorium_name || "Sanatoriya"}
              onError={(e) => {
                e.currentTarget.src = "/branding/sanatorium-default-cover.jpg";
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className={`cw-status-pill ${st.cls}`}>{st.label}</span>
              <span style={{ fontSize: "0.78rem", color: "var(--l-muted)" }}>
                {san?.region || ""}
              </span>
            </div>
            <h2 style={{ margin: "6px 0 4px", fontSize: "1.22rem" }}>
              {booking.sanatorium_name || san?.name || "Sanatoriya"}
            </h2>
            <div style={{ fontSize: "0.85rem", color: "var(--l-muted)" }}>
              📅 {String(booking.checkIn || "").slice(0, 10)} —{" "}
              {String(booking.checkOut || "").slice(0, 10)}
            </div>
          </div>
        </div>

        <div className="cw-ticket-perf" aria-hidden="true">
          <div className="cw-ticket-perf-line" />
        </div>

        <div className="cw-ticket-bottom">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
            <div>
              <span style={{ fontSize: "0.76rem", color: "var(--l-muted)", display: "block" }}>
                Bron raqami
              </span>
              <strong
                className="font-display"
                style={{ fontSize: "1.45rem", color: "var(--l-sky)", letterSpacing: "0.02em" }}
              >
                {booking.reference}
              </strong>
              <div style={{ fontSize: "0.85rem", color: "var(--l-muted)", marginTop: 6 }}>
                👤 Mehmon: <strong style={{ color: "var(--l-ink)" }}>{booking.guest?.name || "—"}</strong>{" "}
                {booking.guest?.phone ? `(${booking.guest.phone})` : ""}
              </div>
              {Array.isArray(booking.items) &&
                booking.items.map((it: any, idx: number) => (
                  <div key={idx} style={{ fontSize: "0.82rem", color: "var(--l-muted)", marginTop: 3 }}>
                    🛏️ {it.adults} katta
                    {Array.isArray(it.childrenAges) && it.childrenAges.length > 0
                      ? ` · ${it.childrenAges.length} bola`
                      : ""}{" "}
                    · {formatMinorUzs(it.amount)}
                  </div>
                ))}
            </div>

            <div
              style={{
                padding: "10px 16px",
                borderRadius: 16,
                background: "var(--l-soft)",
                border: "1px solid var(--l-border-bright)",
                textAlign: "right",
              }}
            >
              <span style={{ fontSize: "0.75rem", color: "var(--l-muted)", display: "block" }}>
                Jami to‘lov
              </span>
              <strong className="font-display" style={{ fontSize: "1.3rem" }}>
                {formatMinorUzs(booking.amount)}
              </strong>
            </div>
          </div>

          {/* Scannable QR Voucher for Confirmed Bookings */}
          {isConfirmed && (
            <div
              style={{
                marginTop: "1.35rem",
                paddingTop: "1.2rem",
                borderTop: "1px solid var(--l-border)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
              }}
            >
              <div
                style={{
                  padding: 12,
                  borderRadius: 20,
                  background: "#ffffff",
                  border: "2px solid var(--l-sky)",
                  boxShadow: "0 0 26px rgba(56, 189, 248, 0.25)",
                }}
              >
                <QrCodeSvg value={`sihhat://booking/${booking.id}`} size={172} />
              </div>
              <span style={{ fontSize: "0.78rem", color: "var(--l-muted)", textAlign: "center" }}>
                Sanatoriya resepshnida ushbu QR-kodni yoki <strong>{booking.reference}</strong> raqamini ko‘rsating
              </span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                <button type="button" className="l-btn-neon" onClick={copyVoucher}>
                  <Copy size={15} />
                  <span>Vaucherni nusxalash</span>
                </button>
                <button
                  type="button"
                  className="l-btn-ghost"
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                  <span>Chop etish</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment Action Box when Pending */}
      {isPending && (
        <div
          style={{
            padding: "1.25rem",
            borderRadius: 22,
            background: "var(--l-surface)",
            border: "1px solid var(--l-border-bright)",
            marginBottom: "1.15rem",
          }}
        >
          <h3 style={{ margin: "0 0 8px", fontSize: "1.05rem", display: "flex", alignItems: "center", gap: 8 }}>
            <CreditCard size={19} style={{ color: "var(--l-neon)" }} />
            <span>Onlayn to‘lov (Click, Payme, Uzcard, Humo)</span>
          </h3>
          <p style={{ margin: "0 0 14px", fontSize: "0.85rem", color: "var(--l-muted)" }}>
            Plastik karta ma’lumotlari Sihhat.uz da saqlanmaydi. To‘lov himoyalangan sahifada amalga oshiriladi va tasdiqlanishi bilan elektron QR-vaucheringiz ochiladi.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {checkout?.mode === "local" && checkout?.order_id ? (
              <button
                type="button"
                className="l-btn-neon"
                disabled={busy}
                onClick={confirmLocalPayment}
              >
                {busy ? <Loader2 size={16} className="l-spin" /> : <Check size={16} />}
                <span>To‘lovni tasdiqlash (Lokal sinov)</span>
              </button>
            ) : checkout?.checkout_url ? (
              <>
                <a
                  href={checkout.checkout_url}
                  target="_blank"
                  rel="noreferrer"
                  className="l-btn-neon"
                >
                  <span>To‘lov sahifasini ochish</span>
                  <ExternalLink size={16} />
                </a>
                <button
                  type="button"
                  className="l-btn-ghost"
                  disabled={busy}
                  onClick={refreshBooking}
                >
                  <RefreshCw size={15} />
                  <span>To‘lov holatini tekshirish</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="l-btn-neon"
                disabled={busy}
                onClick={startPayment}
              >
                {busy ? <Loader2 size={16} className="l-spin" /> : <CreditCard size={16} />}
                <span>To‘lovga o‘tish</span>
              </button>
            )}

            <button
              type="button"
              className="l-btn-ghost"
              disabled={busy}
              onClick={cancelBooking}
              style={{ color: "#fca5a5" }}
            >
              Bronni bekor qilish
            </button>
          </div>
        </div>
      )}

      {/* Daily Schedule & Personal Notes for Confirmed Bookings */}
      {isConfirmed && (
        <div
          style={{
            padding: "1.2rem",
            borderRadius: 22,
            background: "var(--l-surface)",
            border: "1px solid var(--l-border)",
            marginBottom: "1.15rem",
          }}
        >
          <strong style={{ display: "block", fontSize: "0.95rem", color: "var(--l-neon)", marginBottom: 10 }}>
            📋 Sanatoriyadagi kunlik tartib va muolaja kundaligi
          </strong>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "0.83rem", marginBottom: 12 }}>
            {DEFAULT_DAILY_SCHEDULE.map((row, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  gap: 10,
                  padding: "6px 10px",
                  borderRadius: 10,
                  background: "var(--l-soft)",
                }}
              >
                <strong style={{ color: "var(--l-sky)", flexShrink: 0 }}>{row.time}</strong>
                <span>{row.title}</span>
              </div>
            ))}
            {notes.map((n, idx) => (
              <div
                key={`n-${idx}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "6px 10px",
                  borderRadius: 10,
                  background: "var(--l-accent-soft)",
                }}
              >
                <span>🩺 {n}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = notes.filter((_, i) => i !== idx);
                    setNotes(next);
                    try {
                      localStorage.setItem("sihhat-personal-procedure-notes", JSON.stringify(next));
                    } catch {}
                  }}
                  style={{ background: "none", border: 0, color: "#fca5a5", cursor: "pointer", fontSize: "0.76rem" }}
                >
                  O‘chirish
                </button>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              className="l-input"
              style={{ padding: "8px 12px", fontSize: "0.83rem" }}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Shaxsiy muolaja eslatmasini qo‘shing (masalan: 10:30 Massaj)…"
            />
            <button
              type="button"
              className="l-filter-pill"
              onClick={() => {
                if (!newNote.trim()) return;
                const next = [...notes, newNote.trim()];
                setNotes(next);
                setNewNote("");
                try {
                  localStorage.setItem("sihhat-personal-procedure-notes", JSON.stringify(next));
                } catch {}
              }}
            >
              + Qo‘shish
            </button>
          </div>
        </div>
      )}

      {/* Support, Refund & Review Actions */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button
          type="button"
          className="l-btn-ghost"
          onClick={() => onOpenSupport(booking.reference)}
        >
          <Headphones size={16} />
          <span>Yordam xizmatiga yozish</span>
        </button>

        {booking.payment?.status === "SUCCEEDED" && !booking.refund && (
          <button
            type="button"
            className="l-btn-ghost"
            onClick={() => setRefundOpen(true)}
          >
            Pulni qaytarish so‘rovi
          </button>
        )}

        {booking.status === "CHECKED_OUT" && (
          <button
            type="button"
            className="l-btn-neon"
            onClick={() => setReviewOpen(true)}
          >
            <Star size={16} />
            <span>Sharh qoldirish</span>
          </button>
        )}
      </div>

      {/* Refund Modal */}
      {refundOpen && (
        <div className="l-modal-backdrop" onClick={() => setRefundOpen(false)}>
          <div className="l-modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="l-modal-header">
              <h3 className="l-modal-title">Pulni qaytarish so‘rovi</h3>
              <button type="button" className="l-modal-close" onClick={() => setRefundOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 700 }}>Sababni kiriting *</label>
              <textarea
                rows={3}
                className="l-input"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Safar rejasi o‘zgardi…"
              />
            </div>
            <div className="l-modal-footer">
              <button
                type="button"
                className="l-btn-neon"
                disabled={busy || refundReason.trim().length < 3}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await customerApi(`/customer/bookings/${bookingId}/refund-request`, "POST", {
                      reason: refundReason.trim(),
                    });
                    setRefundOpen(false);
                    await refreshBooking();
                    showToast("Qaytarish so‘rovi yuborildi");
                  } catch (err: any) {
                    setError(err?.message || "Qaytarish so‘rovida xatolik");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                So‘rov yuborish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewOpen && (
        <div className="l-modal-backdrop" onClick={() => setReviewOpen(false)}>
          <div className="l-modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="l-modal-header">
              <h3 className="l-modal-title">Dam olishingiz qanday o‘tdi?</h3>
              <button type="button" className="l-modal-close" onClick={() => setReviewOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    style={{ background: "none", border: 0, cursor: "pointer" }}
                  >
                    <Star
                      size={30}
                      fill={n <= reviewRating ? "#fbbf24" : "none"}
                      color="#fbbf24"
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                className="l-input"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Taassurotlaringiz bilan bo‘lishing…"
              />
            </div>
            <div className="l-modal-footer">
              <button
                type="button"
                className="l-btn-neon"
                disabled={busy || reviewText.trim().length < 3}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await customerApi("/reviews", "POST", {
                      booking_id: bookingId,
                      rating: reviewRating,
                      text: reviewText.trim(),
                    });
                    setReviewOpen(false);
                    showToast("Sharhingiz muvaffaqiyatli yuborildi!");
                  } catch (err: any) {
                    setError(err?.message || "Sharh yuborishda xatolik");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Sharhni yuborish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   SUB-COMPONENT 3: CUSTOMER PROFILE TAB
   Mirrors ProfileScreen in apps/mobile/lib/screens/account.dart
   ============================================================================ */
function CustomerProfileTab({
  user,
  publicIdStr,
  theme,
  onToggleTheme,
  unreadCount,
  onUserUpdated,
  onOpenNotifications,
  onOpenSupport,
  onOpenLoginHistory,
  onOpenLegal,
  onOpenDownloadGuide,
  onLogout,
  showToast,
}: {
  user: CustomerUser;
  publicIdStr: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  unreadCount: number;
  onUserUpdated: (u: CustomerUser) => void;
  onOpenNotifications: () => void;
  onOpenSupport: () => void;
  onOpenLoginHistory: () => void;
  onOpenLegal: (key: UserPolicyKey) => void;
  onOpenDownloadGuide: () => void;
  onLogout: () => void;
  showToast: (msg: string) => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(user.name || "");
  const [editPhone, setEditPhone] = useState(user.phone || "");
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setEditError("");
    try {
      const cleanName = editName.trim();
      if (cleanName.length < 2) {
        throw new Error("Ism kamida 2 ta harfdan iborat bo‘lishi kerak.");
      }
      const payload: Record<string, any> = { name: cleanName };
      const rawPhone = editPhone.trim();
      if (rawPhone && rawPhone !== "+998") {
        const normPhone = normalizeUzbekPhoneInput(rawPhone);
        if (!/^\+998\d{9}$/.test(normPhone)) {
          throw new Error("Telefon raqamni +998901234567 shaklida kiriting.");
        }
        payload.phone = normPhone;
      }
      const res = await customerApi<any>("/auth/profile", "PATCH", payload);
      onUserUpdated({
        ...user,
        name: res.name || cleanName,
        phone: res.phone ?? user.phone,
        email: res.email ?? user.email,
        avatarUrl: res.avatarUrl ?? user.avatarUrl,
      });
      setEditOpen(false);
      showToast("Profil ma’lumotlari saqlandi ✓");
    } catch (err: any) {
      setEditError(err?.message || "Saqlashda xatolik yuz berdi.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      showToast("Rasm hajmi 8 MB dan oshmasligi kerak");
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Rasmni o‘qib bo‘lmadi"));
        reader.readAsDataURL(file);
      });
      const res = await customerApi<any>("/auth/profile", "PATCH", {
        avatarUrl: dataUrl,
        ...(user.name ? { name: user.name } : {}),
      });
      onUserUpdated({
        ...user,
        avatarUrl: res.avatarUrl ?? dataUrl,
      });
      showToast("Profil rasmi yangilandi ✓");
    } catch (err: any) {
      showToast(err?.message || "Profil rasmini saqlab bo‘lmadi");
    }
  };

  const emailDisplay =
    user.email || (user.login?.includes("@") ? user.login : "Tasdiqlangan foydalanuvchi");

  return (
    <div className="cw-narrow l-reveal">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleAvatarFile}
      />

      <div className="cw-profile-hero">
        <div
          className="cw-avatar-ring"
          onClick={() => fileInputRef.current?.click()}
          title="Profil rasmini yangilash"
        >
          <div className="cw-avatar-inner">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} />
            ) : (
              (user.name || "F").slice(0, 1).toUpperCase()
            )}
          </div>
          <span className="cw-avatar-cam">
            <Camera size={15} />
          </span>
        </div>

        <h1 style={{ margin: "14px 0 4px", fontSize: "1.45rem" }}>
          {user.name || "Foydalanuvchi"}
        </h1>
        <p style={{ margin: "0 0 10px", fontSize: "0.88rem", color: "var(--l-muted)" }}>
          {emailDisplay}
          {user.phone ? ` · ${user.phone}` : ""}
        </p>

        <button
          type="button"
          className="cw-id-chip"
          onClick={() => {
            navigator.clipboard?.writeText(publicIdStr).catch(() => {});
            showToast(`ID nusxalandi: #${publicIdStr}`);
          }}
        >
          <span>ID: #{publicIdStr}</span>
          <Copy size={13} />
        </button>
      </div>

      {/* Account Management Menu */}
      <div className="cw-menu-card">
        <button
          type="button"
          className="cw-menu-row"
          onClick={() => {
            setEditName(user.name || "");
            setEditPhone(user.phone || "+998");
            setEditError("");
            setEditOpen(true);
          }}
        >
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              <Pencil size={17} />
            </span>
            <span>Ism-familiya va telefonni tahrirlash</span>
          </span>
          <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
        </button>

        <button
          type="button"
          className="cw-menu-row"
          onClick={() => fileInputRef.current?.click()}
        >
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              <Camera size={17} />
            </span>
            <span>Profil rasmini o‘zgartirish</span>
          </span>
          <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
        </button>

        <button type="button" className="cw-menu-row" onClick={onOpenNotifications}>
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              <Bell size={17} />
            </span>
            <span>
              Bildirishnomalar{" "}
              {unreadCount > 0 ? `(${unreadCount} ta yangi)` : ""}
            </span>
          </span>
          <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
        </button>

        <button type="button" className="cw-menu-row" onClick={onOpenSupport}>
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              <Headphones size={17} />
            </span>
            <span>Yordam xizmati (Jonli chat)</span>
          </span>
          <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
        </button>

        <button type="button" className="cw-menu-row" onClick={onOpenLoginHistory}>
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              <History size={17} />
            </span>
            <span>Kirish va qurilmalar tarixi</span>
          </span>
          <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
        </button>
      </div>

      {/* Appearance & Legal */}
      <div className="cw-menu-card">
        <button type="button" className="cw-menu-row" onClick={onToggleTheme}>
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              {theme === "dark" ? <Moon size={17} /> : <Sun size={17} />}
            </span>
            <span>
              Ko‘rinish rejimi:{" "}
              <strong style={{ color: "var(--l-sky)" }}>
                {theme === "dark" ? "Tungi Aurora (T6)" : "Kunduzgi yorqin (Y6)"}
              </strong>
            </span>
          </span>
          <span style={{ fontSize: "0.78rem", color: "var(--l-neon)", fontWeight: 700 }}>
            Almashtirish
          </span>
        </button>

        <button
          type="button"
          className="cw-menu-row"
          onClick={() => onOpenLegal("oferta")}
        >
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              <FileText size={17} />
            </span>
            <span>Foydalanuvchi shartlari va nizomlar</span>
          </span>
          <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
        </button>

        <button type="button" className="cw-menu-row" onClick={onOpenDownloadGuide}>
          <span className="cw-menu-row-left">
            <span className="cw-menu-icon">
              <Smartphone size={17} />
            </span>
            <span>Mobil ilovani o‘rnatish (Android APK / iOS)</span>
          </span>
          <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
        </button>
      </div>

      {/* Logout Button */}
      <button
        type="button"
        onClick={onLogout}
        className="l-btn-ghost"
        style={{
          width: "100%",
          padding: "0.9rem",
          justifyContent: "center",
          color: "#fca5a5",
          borderColor: "rgba(239, 68, 68, 0.38)",
        }}
      >
        <LogOut size={17} />
        <span>Hisobdan chiqish</span>
      </button>

      {/* Edit Name & Phone Modal */}
      {editOpen && (
        <div className="l-modal-backdrop" onClick={() => !saving && setEditOpen(false)}>
          <div
            className="l-modal-card"
            style={{ maxWidth: 440 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3 className="l-modal-title">Profilni tahrirlash</h3>
              <button
                type="button"
                className="l-modal-close"
                onClick={() => !saving && setEditOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={handleSaveProfile}
              className="l-modal-body"
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div>
                <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                  Ism va familiya *
                </label>
                <input
                  type="text"
                  required
                  className="l-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                  Telefon raqam (+998...)
                </label>
                <input
                  type="tel"
                  className="l-input"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+998901234567"
                />
              </div>
              {editError && (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: "rgba(239, 68, 68, 0.14)",
                    color: "#fca5a5",
                    fontSize: "0.83rem",
                  }}
                >
                  {editError}
                </div>
              )}
              <button type="submit" disabled={saving} className="l-btn-neon">
                {saving ? "Saqlanmoqda…" : "Saqlash"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   SUB-COMPONENT 4: CENTRALIZED SUPPORT LIVE CHAT MODAL
   Mirrors SupportScreen + SupportThread in apps/mobile/lib/screens/account.dart
   ============================================================================ */
function CustomerSupportModal({
  initialBookingRef,
  onClose,
  showToast,
}: {
  initialBookingRef?: string | null;
  onClose: () => void;
  showToast: (msg: string) => void;
}) {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [thread, setThread] = useState<any | null>(null);

  const [creating, setCreating] = useState(Boolean(initialBookingRef));
  const [newTitle, setNewTitle] = useState(
    initialBookingRef ? `Bron ${initialBookingRef} bo‘yicha savol` : "",
  );
  const [newText, setNewText] = useState("");
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await customerApi<any>("/support/tickets");
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setTickets(list);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (id: string) => {
    try {
      const res = await customerApi<any>(`/support/tickets/${id}`);
      setThread(res);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (!activeTicketId) return;
    loadThread(activeTicketId);
    const timer = window.setInterval(() => loadThread(activeTicketId), 5000);
    return () => window.clearInterval(timer);
  }, [activeTicketId, loadThread]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newText.trim() || sending) return;
    setSending(true);
    try {
      const created = await customerApi<any>("/support/tickets", "POST", {
        title: newTitle.trim(),
        text: newText.trim(),
      });
      setCreating(false);
      setNewTitle("");
      setNewText("");
      await loadTickets();
      if (created?.id) setActiveTicketId(String(created.id));
      showToast("Murojaatingiz yuborildi ✓");
    } catch (err: any) {
      showToast(err?.message || "Murojaat yuborishda xatolik");
    } finally {
      setSending(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicketId || !replyText.trim() || sending) return;
    setSending(true);
    try {
      await customerApi(`/support/tickets/${activeTicketId}/messages`, "POST", {
        text: replyText.trim(),
      });
      setReplyText("");
      await loadThread(activeTicketId);
    } catch (err: any) {
      showToast(err?.message || "Xabar yuborib bo‘lmadi");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="l-modal-backdrop" onClick={onClose}>
      <div
        className="l-modal-card"
        style={{ maxWidth: 580, minHeight: 460 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="l-modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {(activeTicketId || creating) && (
              <button
                type="button"
                className="l-modal-close"
                onClick={() => {
                  setActiveTicketId(null);
                  setThread(null);
                  setCreating(false);
                }}
              >
                <ArrowLeft size={17} />
              </button>
            )}
            <h3 className="l-modal-title">
              {activeTicketId
                ? thread?.title || "Yordam chati"
                : creating
                  ? "Yangi murojaat"
                  : "Yordam xizmati (Jonli chat)"}
            </h3>
          </div>
          <button type="button" className="l-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="l-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {creating ? (
            <form onSubmit={handleCreateTicket} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                  Murojaat mavzusi *
                </label>
                <input
                  type="text"
                  required
                  className="l-input"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Masalan: Bron yoki to‘lov bo‘yicha savol"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 6 }}>
                  Xabar matni *
                </label>
                <textarea
                  rows={4}
                  required
                  className="l-input"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Savolingizni batafsil yozing…"
                />
              </div>
              <button type="submit" disabled={sending} className="l-btn-neon">
                {sending ? "Yuborilmoqda…" : "Yuborish"}
              </button>
            </form>
          ) : activeTicketId ? (
            <>
              <div
                style={{
                  flex: 1,
                  maxHeight: 340,
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  padding: "4px 2px",
                }}
              >
                {Array.isArray(thread?.messages) && thread.messages.length > 0 ? (
                  thread.messages.map((m: any) => {
                    const own =
                      typeof m.isMe === "boolean"
                        ? m.isMe
                        : m.userId === thread?.userId;
                    return (
                      <div
                        key={m.id}
                        style={{
                          alignSelf: own ? "flex-end" : "flex-start",
                          maxWidth: "84%",
                          padding: "10px 14px",
                          borderRadius: own ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                          background: own ? "var(--l-btn-grad)" : "var(--l-accent-soft)",
                          color: own ? "#ffffff" : "var(--l-ink)",
                          fontSize: "0.88rem",
                        }}
                      >
                        {!own && (
                          <strong style={{ display: "block", fontSize: "0.74rem", color: "var(--l-sky)", marginBottom: 2 }}>
                            Yordam xizmati
                          </strong>
                        )}
                        <div>{m.text}</div>
                      </div>
                    );
                  })
                ) : (
                  <p style={{ color: "var(--l-muted)", textAlign: "center" }}>Xabarlar yuklanmoqda…</p>
                )}
              </div>

              {thread?.status !== "CLOSED" && (
                <form onSubmit={handleSendReply} style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <input
                    type="text"
                    className="l-input"
                    style={{ borderRadius: 999 }}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Xabar yozing…"
                  />
                  <button type="submit" disabled={sending || !replyText.trim()} className="l-btn-neon">
                    <Send size={16} />
                  </button>
                </form>
              )}
            </>
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.85rem", color: "var(--l-muted)" }}>
                  Operator va sanatoriya mutaxassislari bilan to‘g‘ridan-to‘g‘ri muloqot
                </span>
                <button type="button" className="l-btn-neon" onClick={() => setCreating(true)}>
                  <Plus size={15} />
                  <span>Yangi murojaat</span>
                </button>
              </div>
              {loading ? (
                <div className="l-shimmer-box" style={{ height: 90, borderRadius: 14 }} />
              ) : tickets.length === 0 ? (
                <p style={{ textAlign: "center", color: "var(--l-muted)", padding: "2rem 0" }}>
                  Hozircha murojaatlar yo‘q. Savolingiz bo‘lsa «Yangi murojaat» tugmasini bosing.
                </p>
              ) : (
                tickets.map((t: any) => (
                  <div
                    key={t.id}
                    onClick={() => setActiveTicketId(String(t.id))}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 16,
                      background: "var(--l-soft)",
                      border: "1px solid var(--l-border)",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <strong style={{ display: "block", fontSize: "0.92rem" }}>{t.title}</strong>
                      <span style={{ fontSize: "0.76rem", color: "var(--l-muted)" }}>
                        Holat: {t.status === "CLOSED" ? "Yopilgan" : "Ochiq"}
                      </span>
                    </div>
                    <ChevronRight size={17} style={{ color: "var(--l-muted)" }} />
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SUB-COMPONENT 5: LOGIN HISTORY MODAL
   ============================================================================ */
function CustomerLoginHistoryModal({ onClose }: { onClose: () => void }) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerApi<any>("/auth/login-history?page=1&limit=15")
      .then((res) => {
        setEvents(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="l-modal-backdrop" onClick={onClose}>
      <div
        className="l-modal-card"
        style={{ maxWidth: 540 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="l-modal-header">
          <h3 className="l-modal-title">Kirish va qurilmalar tarixi</h3>
          <button type="button" className="l-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="l-modal-body" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {loading ? (
            <div className="l-shimmer-box" style={{ height: 100, borderRadius: 14 }} />
          ) : events.length === 0 ? (
            <p style={{ color: "var(--l-muted)", textAlign: "center" }}>Ma’lumot topilmadi.</p>
          ) : (
            events.map((ev: any) => (
              <div
                key={ev.id}
                style={{
                  padding: "10px 14px",
                  borderRadius: 14,
                  background: "var(--l-soft)",
                  border: "1px solid var(--l-border)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong style={{ display: "block", fontSize: "0.88rem" }}>
                    {ev.deviceLabel || "Qurilma"}
                  </strong>
                  <span style={{ fontSize: "0.76rem", color: "var(--l-muted)" }}>
                    {ev.eventType === "LOGOUT" ? "Chiqish" : "Kirish"} · IP: {ev.ipAddress || "—"}
                  </span>
                </div>
                <span style={{ fontSize: "0.76rem", color: "var(--l-sky)", fontWeight: 700 }}>
                  {String(ev.createdAt || "").slice(0, 16).replace("T", " ")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
