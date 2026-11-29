"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Activity,
  ArrowRight,
  ArrowUp,
  Baby,
  Bed,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Headphones,
  Heart,
  HelpCircle,
  Info,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Moon,
  Phone,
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
  User,
  X,
  Zap,
} from "lucide-react";
import "./landing.css";
import {
  type CustomerAuthState,
  loadCustomerSession,
  requestCustomerEmailOtp,
  subscribeCustomerSession,
  verifyCustomerEmailOtp,
} from "./customer-api";
import {
  CustomerWebApp,
  type PendingBookingIntent,
} from "./customer-web-app";
import {
  PARTNER_TERMS_SECTIONS,
  PARTNER_TERMS_VERSION,
} from "./partner-terms";
import {
  USER_TERMS_DOCS,
  USER_TERMS_VERSION,
  getUserPolicyDoc,
  type UserPolicyKey,
} from "./user-terms";

export type RatePlanItem = {
  id: string;
  name: string;
  baseAmount: string;
  roomTypeId?: string;
  mode?: string;
  minNights?: number;
  maxNights?: number;
  policyId?: string;
  policy?: {
    id?: string;
    name: string;
    kind?: string;
    cutoffHours?: number;
  };
};

export interface SanatoriumCardData {
  id: string;
  name: string;
  region: string;
  address: string;
  meals: string;
  description: string;
  directions: string;
  services: string[];
  amenities: string[];
  photo_ids?: string[];
  photos?: string[];
  from_amount: string;
  price_label: string;
  category?: string;
  map_url?: string;
  check_in_time?: string;
  check_out_time?: string;
  required_documents?: string;
  medical_requirements?: string;
  child_rules?: string;
  rating?: number;
  tag?: string;
  room_types?: Array<{
    id: string;
    name: string;
    maxGuests: number;
  }>;
  rate_plans?: Array<RatePlanItem>;
}

const FALLBACK_SANATORIUMS: SanatoriumCardData[] = [
  {
    id: "4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3",
    name: "Zomin Sog'lomlik Maskani",
    region: "Jizzax viloyati, Zomin tumani",
    address: "Zomin milliy tabiat bog'i, Duoba qishlog'i",
    category: "Davolash maskanlari",
    tag: "🏔️ 2000m Tog' havosi",
    meals: "3 mahal parhez va milliy taomlar",
    description:
      "Dengiz sathidan 2000 metr balandlikda, toza tog' va ignabargli archazorlar bag'rida joylashgan eng yirik iqlimiy kurort. Toza tog' havosi va zamonaviy fizioterapiya majmuasi.",
    directions:
      "Nafas a'zolari (bronxial astma, surunkali bronxit), asab tizimi, tayanch-harakat a'zolari va umumiy immunitetni tiklash.",
    services: [
      "Fizioterapiya",
      "Massaj",
      "Tuzli g'or (Speleoterapiya)",
      "Ingalyatsiya",
      "Balchiq bilan davolash",
    ],
    amenities: [
      "Wi-Fi",
      "Yopiq basseyn",
      "Sauna & Jakuzi",
      "Tennis korti",
      "Avtoturargoh",
      "Lift",
    ],
    from_amount: "5 000",
    price_label: "Hamyonbop 'Arzon' tarifi (5 000 so'm) va to'liq davolash bilan",
    map_url:
      "https://www.google.com/maps/place/Zomin+sanatoriysi/@39.6342404,68.4998058,434m/data=!3m1!1e3",
    check_in_time: "08:00",
    check_out_time: "20:00",
    required_documents: "Pasport, sanatoriya-kurort kartasi (mavjud bo'lsa)",
    child_rules: "Barcha yoshdagi bolalar qabul qilinadi",
    rating: 4.9,
    photos: [
      "/branding/sanatorium-default-cover.jpg",
      "/branding/category-davolash.jpg",
      "/branding/category-reabilitatsiya.jpg",
      "/branding/category-wellness.jpg",
    ],
    room_types: [
      { id: "e8a1562b-87b2-4d2a-89aa-56a8f1011111", name: "Arzon (Ekonom)", maxGuests: 2 },
      { id: "e8a1562b-87b2-4d2a-89aa-56a8f1022222", name: "Standart (2 kishilik)", maxGuests: 2 },
      { id: "e8a1562b-87b2-4d2a-89aa-56a8f1033333", name: "Lyuks (2 xonali)", maxGuests: 3 },
    ],
    rate_plans: [
      {
        id: "c5123d44-98e1-4567-bf12-aa1111111111",
        name: "Arzon",
        baseAmount: "500000",
        policy: { name: "24 soat oldin bepul bekor qilish" },
      },
      {
        id: "c5123d44-98e1-4567-bf12-aa2222222222",
        name: "Standart to'liq davolash bilan",
        baseAmount: "45000000",
        policy: { name: "24 soat oldin bepul bekor qilish" },
      },
    ],
  },
];

const HERO_RETREAT_IMAGE = "/branding/hero-retreat.jpg";
const DEFAULT_SANATORIUM_COVER = "/branding/sanatorium-default-cover.jpg";

const CATEGORIES = [
  {
    id: "davolash",
    title: "Davolash maskanlari",
    icon: Bed,
    image: "/branding/category-davolash.jpg",
  },
  {
    id: "bolalar",
    title: "Bolalar salomatligi",
    icon: Baby,
    image: "/branding/category-bolalar.jpg",
  },
  {
    id: "reabilitatsiya",
    title: "Reabilitatsiya",
    icon: Activity,
    image: "/branding/category-reabilitatsiya.jpg",
  },
  {
    id: "wellness",
    title: "Dam olish va wellness",
    icon: Sparkles,
    image: "/branding/category-wellness.jpg",
  },
];

const AI_QUICK_CHIPS = [
  { label: "🏔️ Zomin · Tog' havosi", query: "Zomin" },
  { label: "💧 Mineral suvlar", query: "mineral" },
  { label: "🦴 Bel va bo'g'im", query: "bel" },
  { label: "🌬️ Nafas yo'llari", query: "nafas" },
];

const HEALTH_PROFILES = [
  {
    id: "Barchasi",
    label: "✨ Barcha yo‘nalishlar",
    keywords: [],
  },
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

function detectHealthBadges(item: SanatoriumCardData): string[] {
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

const DEFAULT_DAILY_SCHEDULE = [
  { time: "08:00 – 09:00", title: "Nonushta va shifobaxsh mineral suv ichish" },
  { time: "09:00 – 12:30", title: "Shifokor ko‘rigi va ertalabki muolajalar (vanna, massaj, fizioterapiya)" },
  { time: "13:00 – 14:00", title: "Tushlik (3 mahal parhez va milliy taomlar)" },
  { time: "14:00 – 16:00", title: "Tinch dam olish va toza havoda sayr" },
  { time: "16:00 – 18:00", title: "Kechki muolajalar, tuz xonasi va fitobar (giyohli choy)" },
  { time: "18:30 – 19:30", title: "Kechki ovqat va madaniy hordiq" },
];

const PRICE_RANGES = [
  { id: "all", label: "Barcha narxlar" },
  { id: "budget", label: "≤ 300 ming" },
  { id: "mid", label: "300 – 600 ming" },
  { id: "premium", label: "600 ming+" },
] as const;

const QUICK_NIGHT_PRESETS = [3, 7, 10, 12, 14] as const;

const LANDING_FAQ_ITEMS = [
  {
    q: "Sihhat.uz orqali bron qilishda ustama yoki komissiya olinadimi?",
    a: "Yo‘q! Barcha narxlar 100% sanatoriyaning rasmiy kassa tariflariga teng. Bron qilish uchun foydalanuvchidan ham, sanatoriyadan ham 0% komissiya olinadi.",
  },
  {
    q: "Sanatoriyaga borganda qanday hujjatlar kerak bo‘ladi?",
    a: "Asosan shaxsni tasdiqlovchi pasport (yoki ID-karta) va telefon ekranidagi QR-kodli elektron vaucher kifoya. Mavjud bo‘lsa sanatoriya-kurort kartasi yoki tibbiy tahlil natijalarini olib kelish tavsiya etiladi.",
  },
  {
    q: "«1 kishilik joy (sherikli xona)» qanday ishlaydi?",
    a: "Yolg‘iz borayotgan mehmonlar butun 2 kishilik xona pulini to‘lamasdan, erkaklar yoki ayollar xonasidan faqat 1 kishilik o‘rin (koyka-o‘rin) bron qilishi mumkin. Tizim jinsga qarab alohida xonalarga joylashtiradi.",
  },
  {
    q: "Rejam o‘zgarsa bronni bekor qilish va pulni qaytarish mumkinmi?",
    a: "Ha, har bir tarifda bekor qilish shartlari ochiq yozilgan. Belgilangan muddatdan oldin bekor qilinganda to‘lov rasmiy tartibda kartangizga qaytariladi.",
  },
  {
    q: "TezCheck orqali onlayn to‘lov xavfsizmi?",
    a: "To‘lov to‘g‘ridan-to‘g‘ri sertifikatlangan TezCheck sahifasi orqali Click, Payme, Uzcard yoki Humo bilan amalga oshiriladi. Sihhat.uz karta raqami yoki SMS kodlaringizni saqlamaydi.",
  },
  {
    q: "Mobil ilova Android va iPhone’da ishlaydimi?",
    a: "Ha! Android telefonlar uchun rasmiy universal .APK (v0.2.10), iPhone va iPad foydalanuvchilari uchun esa App Store’siz Safari orqali o‘rnatiladigan to‘liq ekranli PWA rejimi mavjud.",
  },
];

function parseAmountUzs(value: string | number | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function formatUzs(amount: number): string {
  return `${Math.round(amount).toLocaleString("ru-RU")} so‘m`;
}

const APK_RELEASE_URL =
  "https://github.com/MirsaidIbrohimov/Sihhat-uz1.1/releases/latest";

function safeFallbackImage(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = "1";
  img.src = DEFAULT_SANATORIUM_COVER;
}

function safeLogoFallback(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = "1";
  img.src = "/branding/sihhat-logo.jpg";
}

function getDefaultSanatoriumPhoto(item?: SanatoriumCardData): string {
  const text = `${item?.category || ""} ${item?.directions || ""} ${item?.name || ""}`.toLowerCase();
  if (text.includes("bola")) return "/branding/category-bolalar.jpg";
  if (text.includes("reabilitat")) return "/branding/category-reabilitatsiya.jpg";
  if (text.includes("wellness") || text.includes("dam olish") || text.includes("spa")) {
    return "/branding/category-wellness.jpg";
  }
  return DEFAULT_SANATORIUM_COVER;
}

/** Lazy-loaded photo with APK shimmer backdrop until decoded */
function ShimmeryImage({
  src,
  alt,
  className,
  style,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {!loaded && (
        <div
          className="l-shimmer-box"
          style={{ position: "absolute", inset: 0 }}
          aria-hidden="true"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        className={className}
        style={{
          ...style,
          opacity: loaded ? 1 : 0,
          transition: "opacity 0.25s ease",
        }}
        onLoad={() => setLoaded(true)}
        onError={(e) => {
          safeFallbackImage(e);
          setLoaded(true);
        }}
      />
    </div>
  );
}

function resolvePrimaryPhoto(item: SanatoriumCardData, width = 640): string {
  if (item.photos && item.photos.length > 0) return item.photos[0];
  if (item.photo_ids && item.photo_ids.length > 0) {
    return `/api/media/${item.photo_ids[0]}?w=${width}`;
  }
  return getDefaultSanatoriumPhoto(item);
}

/** T6 Aurora blinking robot SVG */
function RobotFaceSvg({ size = 46 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sihhatRobotGrad" x1="15" y1="15" x2="105" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="52%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>
      {/* Headphone arc & ear cups */}
      <path
        d="M20 58 C20 26, 100 26, 100 58"
        stroke="url(#sihhatRobotGrad)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <rect x="10" y="48" width="16" height="32" rx="7" fill="url(#sihhatRobotGrad)" />
      <rect x="94" y="48" width="16" height="32" rx="7" fill="url(#sihhatRobotGrad)" />
      {/* Robot head */}
      <rect x="24" y="34" width="72" height="62" rx="20" fill="url(#sihhatRobotGrad)" />
      {/* Dark midnight visor */}
      <rect x="33" y="46" width="54" height="38" rx="13" fill="#0a0f1f" />
      {/* Blinking eyes */}
      <rect className="l-robot-eye" x="44" y="55" width="8" height="12" rx="4" fill="#38bdf8" />
      <rect className="l-robot-eye" x="68" y="55" width="8" height="12" rx="4" fill="#38bdf8" />
      {/* Smile */}
      <path
        d="M52 73 Q60 79 68 73"
        stroke="#34d399"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Flowing T6 Aurora wave ribbons */
function NeonWavesSvg() {
  return (
    <svg
      className="l-waves-svg"
      viewBox="0 0 1200 420"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        className="l-wave-path"
        d="M-60 130 Q 240 40, 560 130 T 1260 120"
        fill="none"
        stroke="#818cf8"
        strokeWidth="2.5"
        strokeOpacity="0.58"
      />
      <path
        className="l-wave-path-2"
        d="M-60 175 Q 300 265, 640 165 T 1260 190"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.8"
        strokeOpacity="0.42"
      />
      <path
        className="l-wave-path"
        d="M-60 320 Q 340 230, 680 325 T 1260 300"
        fill="none"
        stroke="#34d399"
        strokeWidth="2.8"
        strokeOpacity="0.48"
      />
    </svg>
  );
}

/** Subtle diagonal T6 Aurora light streaks */
function LightStreaksSvg() {
  return (
    <svg
      className="l-light-streaks"
      viewBox="0 0 1440 900"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sihhatStreak" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
          <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="620" y1="-20" x2="1500" y2="210" stroke="url(#sihhatStreak)" strokeWidth="2" />
      <line x1="940" y1="-10" x2="1490" y2="120" stroke="url(#sihhatStreak)" strokeWidth="1.4" />
      <line x1="-60" y1="620" x2="540" y2="920" stroke="url(#sihhatStreak)" strokeWidth="1.6" />
    </svg>
  );
}

function TypingDots() {
  return (
    <span className="l-typing-dots" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

/** APK Shimmer glass skeleton card grid while catalog is loading */
function SanatoriumSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="l-sanatoriums-grid" aria-busy="true" aria-label="Sanatoriyalar yuklanmoqda">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="l-skeleton-card">
          <div className="l-shimmer-box l-skeleton-media" />
          <div className="l-shimmer-box l-skeleton-bar" style={{ width: "68%" }} />
          <div className="l-shimmer-box l-skeleton-bar" style={{ width: "44%", height: 12 }} />
          <div className="l-skeleton-pills">
            <div className="l-shimmer-box l-skeleton-pill" style={{ width: 68 }} />
            <div className="l-shimmer-box l-skeleton-pill" style={{ width: 88 }} />
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 8,
            }}
          >
            <div className="l-shimmer-box l-skeleton-bar" style={{ width: "42%", height: 18 }} />
            <div className="l-shimmer-box" style={{ width: 96, height: 34, borderRadius: 99 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function mapCatalogItem(item: any): SanatoriumCardData {
  return {
    id: item.id,
    name: item.name,
    region: item.region || "O'zbekiston",
    address: item.address || "",
    meals: item.meals || "3 mahal parhez taomlar",
    description: item.description || "Shifobaxsh tabiiy iqlim va fizioterapiya.",
    directions: item.directions || "Umumiy sog'lomlashtirish va immunitet.",
    services: item.services || ["Fizioterapiya", "Massaj"],
    amenities: item.amenities || ["Wi-Fi", "Avtoturargoh"],
    photo_ids: item.photo_ids || [],
    photos: item.photos || [],
    from_amount: item.from_amount
      ? (Number(item.from_amount) / 100).toLocaleString("ru-RU")
      : "450 000",
    price_label: item.price_label || "Boshlang'ich tarif",
    map_url: item.map_url || "",
    check_in_time: item.check_in_time || "08:00",
    check_out_time: item.check_out_time || "18:00",
    required_documents: item.required_documents || "Pasport va sanatoriya kartasi",
    rating:
      typeof item.rating === "object" && item.rating !== null
        ? Number(item.rating.average) || 4.8
        : Number(item.rating) || 4.8,
    category: item.category || "Davolash maskanlari",
    tag: item.tag || item.services?.[0] || "Tavsiya etiladi",
    room_types: item.room_types || [],
    rate_plans: item.rate_plans || [],
  };
}

export function LandingPage({
  initialCatalog,
  initialAds,
}: {
  initialCatalog?: any[];
  initialAds?: any[];
} = {}) {
  const hasServerCatalog = Array.isArray(initialCatalog) && initialCatalog.length > 0;
  const [sanatoriums, setSanatoriums] = useState<SanatoriumCardData[]>(() =>
    hasServerCatalog ? initialCatalog!.map(mapCatalogItem) : [],
  );
  const [isCatalogLoading, setIsCatalogLoading] = useState(!hasServerCatalog);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Dark-first theme matching APK AppearanceController (only explicit day mode switches to light)
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Instant zero-delay load & GPU-driven top scroll progress bar (no scroll re-renders!)
  const [splashPhase, setSplashPhase] = useState<"visible" | "leaving" | "hidden">("hidden");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const [activeScrollSection, setActiveScrollSection] = useState<
    "home" | "catalog" | "how" | "app"
  >("home");
  const scrollTargetLockRef = useRef<{
    section: "home" | "catalog" | "how" | "app";
    until: number;
  } | null>(null);

  // Filters, Sorting, Budget, Compare, Recently Viewed & Favorites
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedCategory, setSelectedCategory] = useState("Barchasi");
  const [selectedRegion, setSelectedRegion] = useState("Barchasi");
  const [selectedHealthProfile, setSelectedHealthProfile] = useState("Barchasi");
  const [priceRange, setPriceRange] = useState<"all" | "budget" | "mid" | "premium">("all");
  const [sortBy, setSortBy] = useState<
    "recommended" | "price_asc" | "price_desc" | "rating_desc" | "name_asc"
  >("recommended");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [detailsCalcNights, setDetailsCalcNights] = useState<number>(10);
  const [detailsCalcGuests, setDetailsCalcGuests] = useState<number>(1);
  const [detailsCalcRateId, setDetailsCalcRateId] = useState<string>("");
  const [navDropdownOpen, setNavDropdownOpen] = useState(false);

  // Customer Web Account (Email OTP) state
  const [customerSession, setCustomerSession] = useState<CustomerAuthState | null>(null);
  const [pendingBookingIntent, setPendingBookingIntent] =
    useState<PendingBookingIntent | null>(null);
  const [loginStep, setLoginStep] = useState<"choose" | "email" | "otp">("choose");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpDemoCode, setOtpDemoCode] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState("");

  useEffect(() => {
    setCustomerSession(loadCustomerSession());
    return subscribeCustomerSession((next) => {
      setCustomerSession(next);
    });
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Waitlist / Callback request state
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistName, setWaitlistName] = useState("");
  const [waitlistPhone, setWaitlistPhone] = useState("+998");
  const [waitlistDate, setWaitlistDate] = useState(() => {
    const d = new Date(Date.now() + 3 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [waitlistPlacement, setWaitlistPlacement] = useState("WHOLE_ROOM");
  const [waitlistSent, setWaitlistSent] = useState(false);

  // Personal daily procedure notes in "Bronlarim"
  const [personalNotes, setPersonalNotes] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem("sihhat-personal-procedure-notes");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [newNoteText, setNewNoteText] = useState("");

  // Modals state
  const [activeModal, setActiveModal] = useState<
    | null
    | "ai"
    | "bookings"
    | "compare"
    | "contact"
    | "login"
    | "download"
    | "oferta"
    | "maxfiylik"
    | "qaytarish"
    | "ai-qoidalar"
    | "hamkor"
    | { type: "details"; item: SanatoriumCardData }
    | { type: "checkout"; item: SanatoriumCardData; ratePlan?: RatePlanItem }
  >(null);

  const [galleryIndex, setGalleryIndex] = useState(0);

  // TezCheck Checkout state
  const [checkoutGuestName, setCheckoutGuestName] = useState("");
  const [checkoutGuestPhone, setCheckoutGuestPhone] = useState("+998");
  const [checkoutPlacementMode, setCheckoutPlacementMode] = useState<
    "WHOLE_ROOM" | "BED_MALE" | "BED_FEMALE"
  >("WHOLE_ROOM");
  const [checkoutPackageType, setCheckoutPackageType] = useState<
    "FULL_TREATMENT" | "RELAX_ONLY"
  >("FULL_TREATMENT");
  const [checkoutCheckIn, setCheckoutCheckIn] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [checkoutNights, setCheckoutNights] = useState(1);
  const [checkoutSelectedRateId, setCheckoutSelectedRateId] = useState<string>("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutSuccessUrl, setCheckoutSuccessUrl] = useState("");
  const [checkoutReference, setCheckoutReference] = useState("");

  // AI Assistant chat state
  const [aiInputText, setAiInputText] = useState("");
  const [aiChatLog, setAiChatLog] = useState<
    Array<{ role: "ai" | "user"; text: string; matchId?: string }>
  >([
    {
      role: "ai",
      text: "Assalomu alaykum! Men Sihhat.uz AI yordamchisiman. Sizga qanday davolanish yoki dam olish maskani kerak? Masalan: bel og'rig'i, nafas yo'llari, bolalar salomatligi yoki Zomin sanatoriyasi haqida so'rang.",
    },
  ]);
  const [aiThinking, setAiThinking] = useState(false);

  // Bookings tracker state
  const [bookingLookupQuery, setBookingLookupQuery] = useState("");
  const [bookingLookupResult, setBookingLookupResult] = useState<any>(null);
  const [bookingLookupLoading, setBookingLookupLoading] = useState(false);
  const [bookingLookupError, setBookingLookupError] = useState("");

  // Published ads (HOME & POPUP)
  const [ads, setAds] = useState<any[]>(() =>
    Array.isArray(initialAds) ? initialAds : [],
  );
  const [activePopupAd, setActivePopupAd] = useState<any | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const dismissSplash = useCallback(() => {
    setSplashPhase((prev) => (prev === "visible" ? "leaving" : prev));
  }, []);

  // Hydrate theme preference, local favorites, splash timing & scroll bar
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("sihhat-landing-theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
      }
      const savedFavs = localStorage.getItem("sihhat-landing-favorites");
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) setFavorites(new Set(parsed.map(String)));
      }
      const savedRecent = localStorage.getItem("sihhat-recently-viewed");
      if (savedRecent) {
        const parsedRecent = JSON.parse(savedRecent);
        if (Array.isArray(parsedRecent)) {
          setRecentlyViewedIds(parsedRecent.map(String).slice(0, 4));
        }
      }
    } catch {
      // Ignore storage access failures in strict privacy environments
    }
  }, []);

  useEffect(() => {
    if (splashPhase === "leaving") {
      const t = window.setTimeout(() => setSplashPhase("hidden"), 400);
      return () => window.clearTimeout(t);
    }
  }, [splashPhase]);

  const scrollToSection = useCallback(
    (section: "home" | "catalog" | "how" | "app", elementId?: string) => {
      setActiveModal(null);
      setNavDropdownOpen(false);
      setActiveScrollSection(section);
      scrollTargetLockRef.current = { section, until: Date.now() + 850 };
      if (!elementId) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      document
        .getElementById(elementId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [],
  );

  useEffect(() => {
    let rafId = 0;
    const computeScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      const bar = progressFillRef.current;
      if (bar && !bar.classList.contains("is-loading")) {
        bar.style.transform = `scaleX(${ratio.toFixed(3)})`;
      }
      const nextShowTop = y > 420;
      setShowScrollTop((prev) => (prev === nextShowTop ? prev : nextShowTop));

      const lock = scrollTargetLockRef.current;
      if (lock) {
        if (Date.now() < lock.until) return;
        scrollTargetLockRef.current = null;
      }

      const triggerY = Math.max(160, Math.min(340, Math.round(window.innerHeight * 0.42)));
      const nearBottom = docHeight > 0 && y >= docHeight - 90;
      const appEl = document.getElementById("ilovani-yuklash");
      const howEl = document.getElementById("qanday-ishlaydi");
      const catalogEl = document.getElementById("muassasalar");

      const nextSec: "home" | "catalog" | "how" | "app" =
        nearBottom || (appEl && appEl.offsetTop - y <= triggerY)
          ? "app"
          : howEl && howEl.offsetTop - y <= triggerY
            ? "how"
            : catalogEl && catalogEl.offsetTop - y <= triggerY
              ? "catalog"
              : "home";
      setActiveScrollSection((prev) => (prev === nextSec ? prev : nextSec));
    };
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(computeScroll);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNavDropdownOpen(false);
        setActiveModal(null);
        setActivePopupAd(null);
        dismissSplash();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.key === "/" && !isInput) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        window.setTimeout(() => searchInputRef.current?.focus(), 180);
      }
    };
    computeScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [dismissSplash]);

  const activeMobileTab: "home" | "catalog" | "bookings" | "ai" | "app" =
    activeModal === "bookings"
      ? "bookings"
      : activeModal === "ai"
        ? "ai"
        : activeModal === "download"
          ? "app"
          : activeModal && typeof activeModal === "object"
            ? "catalog"
            : activeScrollSection === "app"
              ? "app"
              : activeScrollSection === "catalog" || activeScrollSection === "how"
                ? "catalog"
                : "home";

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem("sihhat-landing-theme", next);
    } catch {}
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem("sihhat-landing-favorites", JSON.stringify([...next]));
      } catch {}
      return next;
    });
  };

  const toggleCompare = useCallback(
    (item: SanatoriumCardData) => {
      setCompareIds((prev) => {
        if (prev.includes(item.id)) {
          return prev.filter((x) => x !== item.id);
        }
        if (prev.length >= 3) {
          showToast("Taqqoslash uchun ko‘pi bilan 3 ta sanatoriya tanlash mumkin");
          return prev;
        }
        showToast(`«${item.name}» taqqoslashga qo‘shildi`);
        return [...prev, item.id];
      });
    },
    [showToast],
  );

  const handleShareSanatorium = useCallback(
    async (item: SanatoriumCardData) => {
      const url =
        typeof window !== "undefined"
          ? `${window.location.origin}/?sanatorium=${encodeURIComponent(item.id)}`
          : `https://sihhat.uz/?sanatorium=${encodeURIComponent(item.id)}`;
      const shareText = `${item.name} (${item.region}) — ${item.from_amount} so‘m/kun · Sihhat.uz`;
      try {
        if (typeof navigator !== "undefined" && navigator.share) {
          await navigator.share({ title: item.name, text: shareText, url });
          return;
        }
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(`${shareText}\n${url}`);
          showToast("Sanatoriya havolasi nusxalandi ✓");
          return;
        }
      } catch {
        // User cancelled share or clipboard blocked
      }
      showToast("Havola: " + url);
    },
    [showToast],
  );

  // Fetch real catalog from Sihhat API (skips initial skeleton if server already preloaded it)
  const loadCatalog = useCallback(async (arg?: unknown) => {
    const background = arg === true;
    if (!background) setIsCatalogLoading(true);
    try {
      const res = await fetch("/api/catalog/sanatoriums");
      if (res.ok) {
        const body = await res.json();
        if (body.data && Array.isArray(body.data)) {
          setSanatoriums(body.data.map(mapCatalogItem));
          return;
        }
      }
      if (!background) setSanatoriums(FALLBACK_SANATORIUMS);
    } catch {
      if (!background) setSanatoriums(FALLBACK_SANATORIUMS);
    } finally {
      setIsCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasServerCatalog) {
      loadCatalog(false);
    }
  }, [hasServerCatalog, loadCatalog]);

  // Fetch HOME & POPUP advertisements
  useEffect(() => {
    async function fetchAds() {
      try {
        const res = await fetch("/api/catalog/ads");
        if (!res.ok) return;
        const list = await res.json();
        if (!Array.isArray(list)) return;
        setAds(list);
        const popup = list.find((a: any) => a.placement === "POPUP");
        if (popup && typeof window !== "undefined") {
          const dismissed = sessionStorage.getItem(`ad_popup_${popup.id}`);
          if (!dismissed) {
            setActivePopupAd(popup);
            fetch(`/api/catalog/ads/${popup.id}/events`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ kind: "IMPRESSION" }),
            }).catch(() => {});
          }
        }
      } catch {
        // Ads are optional; keep home functional
      }
    }
    fetchAds();
  }, []);

  const homeAds = useMemo(
    () => ads.filter((a: any) => a.placement === "HOME"),
    [ads],
  );

  // When a sanatorium opens, fetch full live room_types & rate_plans with shimmer loading
  const openDetails = useCallback(async (item: SanatoriumCardData) => {
    setGalleryIndex(0);
    setDetailsCalcNights(10);
    setDetailsCalcGuests(1);
    setDetailsCalcRateId(item.rate_plans?.[0]?.id || "");
    setActiveModal({ type: "details", item });
    setRecentlyViewedIds((prev) => {
      const next = [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 4);
      try {
        localStorage.setItem("sihhat-recently-viewed", JSON.stringify(next));
      } catch {}
      return next;
    });

    if (item.id && !item.id.includes("ref")) {
      setDetailsLoading(true);
      try {
        const detailRes = await fetch(`/api/catalog/sanatoriums/${item.id}`);
        if (detailRes.ok) {
          const d = await detailRes.json();
          if (d.rate_plans && d.rate_plans.length > 0) {
            setDetailsCalcRateId((currId) => currId || d.rate_plans[0].id);
          }
          setActiveModal((curr) =>
            curr && typeof curr === "object" && curr.type === "details" && curr.item.id === item.id
              ? {
                  type: "details",
                  item: {
                    ...curr.item,
                    room_types: d.room_types ?? curr.item.room_types,
                    rate_plans: d.rate_plans ?? curr.item.rate_plans,
                    photo_ids:
                      d.photo_ids && d.photo_ids.length > 0
                        ? d.photo_ids
                        : curr.item.photo_ids,
                    description: d.description || curr.item.description,
                    directions: d.directions || curr.item.directions,
                    map_url: d.map_url || curr.item.map_url,
                  },
                }
              : curr,
          );
        }
      } catch {
        // Keep base item details visible
      } finally {
        setDetailsLoading(false);
      }
    }
  }, []);

  // Auto-open shared deep-link ?sanatorium=<id>
  const deepLinkHandledRef = useRef(false);
  useEffect(() => {
    if (deepLinkHandledRef.current || sanatoriums.length === 0) return;
    try {
      const targetId = new URLSearchParams(window.location.search).get("sanatorium");
      if (targetId) {
        const found = sanatoriums.find((s) => s.id === targetId);
        if (found) {
          deepLinkHandledRef.current = true;
          openDetails(found);
        }
      }
    } catch {
      // Ignore malformed URLs
    }
  }, [sanatoriums, openDetails]);

  const openLoginMenu = useCallback(() => {
    setPendingBookingIntent(null);
    setLoginStep("choose");
    setOtpError("");
    setOtpCode("");
    setActiveModal("login");
  }, []);

  async function handleRequestEmailOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const clean = otpEmail.trim().toLowerCase();
    if (!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(clean)) {
      setOtpError("To‘g‘ri elektron pochta manzilini kiriting (masalan: foydalanuvchi@mail.uz).");
      return;
    }
    setOtpBusy(true);
    setOtpError("");
    try {
      const challenge = await requestCustomerEmailOtp(clean);
      setOtpChallengeId(challenge.challenge_id);
      setOtpCooldown(Number(challenge.resend_after) || 60);
      setOtpCode("");
      setOtpDemoCode(
        typeof challenge.demo_code === "string" && /^\d{6}$/.test(challenge.demo_code)
          ? challenge.demo_code
          : null,
      );
      setLoginStep("otp");
    } catch (err: any) {
      setOtpError(err?.message || "Emailga tasdiqlash kodini yuborishda xatolik yuz berdi.");
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleVerifyEmailOtp(e?: React.FormEvent, explicitCode?: string) {
    if (e) e.preventDefault();
    const codeToVerify = (explicitCode ?? otpCode).trim();
    if (!otpChallengeId) {
      setLoginStep("email");
      return;
    }
    if (!/^\d{6}$/.test(codeToVerify)) {
      setOtpError("Emailga yuborilgan 6 xonali kodni kiriting.");
      return;
    }
    setOtpBusy(true);
    setOtpError("");
    try {
      const verified = await verifyCustomerEmailOtp(otpChallengeId, codeToVerify);
      setActiveModal(null);
      setOtpChallengeId(null);
      setOtpCode("");
      setOtpDemoCode(null);
      setCustomerSession(verified);
    } catch (err: any) {
      setOtpError(err?.message || "Kod xato yoki muddati tugagan.");
    } finally {
      setOtpBusy(false);
    }
  }

  function openCheckout(
    item: SanatoriumCardData,
    ratePlan?: RatePlanItem,
    initialNights?: number,
  ) {
    if (!customerSession) {
      setPendingBookingIntent({ item, ratePlan, nights: initialNights });
      setLoginStep("email");
      setOtpError("");
      setOtpCode("");
      setActiveModal("login");
      return;
    }
    setActiveModal({ type: "checkout", item, ratePlan });
    setCheckoutError("");
    setCheckoutSuccessUrl("");
    setCheckoutReference("");
    if (initialNights && initialNights >= 1) {
      setCheckoutNights(Math.min(30, Math.max(1, initialNights)));
    }
    if (ratePlan) {
      setCheckoutSelectedRateId(ratePlan.id);
    } else if (item.rate_plans && item.rate_plans.length > 0) {
      setCheckoutSelectedRateId(item.rate_plans[0].id);
    } else {
      setCheckoutSelectedRateId("");
    }
  }

  async function handleAdClick(ad: any) {
    try {
      await fetch(`/api/catalog/ads/${ad.id}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "CLICK" }),
      });
    } catch {}

    if (ad.target?.kind === "URL" && ad.target?.url) {
      window.open(ad.target.url, "_blank", "noopener,noreferrer");
    } else if (ad.target_url) {
      window.open(ad.target_url, "_blank", "noopener,noreferrer");
    } else if (ad.target?.kind === "SANATORIUM" || ad.target_sanatorium_id) {
      const targetId =
        ad.target?.sanatorium_id || ad.target_sanatorium_id || ad.sanatorium_id;
      const found = sanatoriums.find((s) => s.id === targetId);
      if (found) {
        openDetails(found);
      } else {
        document.getElementById("muassasalar")?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }

  function closePopupAd() {
    if (!activePopupAd) return;
    try {
      sessionStorage.setItem(`ad_popup_${activePopupAd.id}`, "dismissed");
    } catch {}
    setActivePopupAd(null);
  }

  // Dynamic region pills extracted cleanly from available sanatoriums
  const availableRegions = useMemo(() => {
    const names = new Set<string>(["Barchasi"]);
    for (const s of sanatoriums) {
      const clean = (s.region || "").split(",")[0].trim();
      if (clean) names.add(clean);
    }
    return [...names].slice(0, 6);
  }, [sanatoriums]);

  // Filter & Sort sanatoriums by Search, Category, Region, Health Profile, Budget & Favorites
  const filteredSanatoriums = useMemo(() => {
    const q = deferredSearchQuery.toLowerCase().trim();
    const list = sanatoriums.filter((item) => {
      if (onlyFavorites && !favorites.has(item.id)) return false;

      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.directions.toLowerCase().includes(q) ||
        item.services.some((s) => s.toLowerCase().includes(q)) ||
        (item.tag && item.tag.toLowerCase().includes(q));

      const matchCategory =
        selectedCategory === "Barchasi" ||
        item.category === selectedCategory ||
        item.directions.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        item.services.some((s) =>
          s.toLowerCase().includes(selectedCategory.toLowerCase()),
        );

      const matchRegion =
        selectedRegion === "Barchasi" ||
        item.region.toLowerCase().includes(selectedRegion.toLowerCase());

      const activeProfile = HEALTH_PROFILES.find(
        (p) => p.id === selectedHealthProfile,
      );
      const itemHaystack = [
        item.name,
        item.region,
        item.description,
        item.directions,
        ...(item.services || []),
      ]
        .join(" ")
        .toLowerCase();
      const matchHealthProfile =
        !activeProfile ||
        activeProfile.id === "Barchasi" ||
        activeProfile.keywords.some((kw) => itemHaystack.includes(kw));

      const price = parseAmountUzs(item.from_amount);
      const matchPrice =
        priceRange === "all" ||
        (priceRange === "budget" && price <= 300000) ||
        (priceRange === "mid" && price > 300000 && price <= 600000) ||
        (priceRange === "premium" && price > 600000);

      return matchQuery && matchCategory && matchRegion && matchHealthProfile && matchPrice;
    });

    if (sortBy === "price_asc") {
      return [...list].sort(
        (a, b) => parseAmountUzs(a.from_amount) - parseAmountUzs(b.from_amount),
      );
    }
    if (sortBy === "price_desc") {
      return [...list].sort(
        (a, b) => parseAmountUzs(b.from_amount) - parseAmountUzs(a.from_amount),
      );
    }
    if (sortBy === "rating_desc") {
      return [...list].sort(
        (a, b) => Number(b.rating || 0) - Number(a.rating || 0),
      );
    }
    if (sortBy === "name_asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [
    sanatoriums,
    searchQuery,
    selectedCategory,
    selectedRegion,
    selectedHealthProfile,
    priceRange,
    sortBy,
    onlyFavorites,
    favorites,
  ]);

  const comparedSanatoriums = useMemo(
    () =>
      compareIds
        .map((id) => sanatoriums.find((s) => s.id === id))
        .filter((s): s is SanatoriumCardData => Boolean(s)),
    [compareIds, sanatoriums],
  );

  const recentlyViewedSanatoriums = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => sanatoriums.find((s) => s.id === id))
        .filter((s): s is SanatoriumCardData => Boolean(s)),
    [recentlyViewedIds, sanatoriums],
  );

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    document.getElementById("muassasalar")?.scrollIntoView({ behavior: "smooth" });
  }

  // AI Assistant sending with TypingDots thinking animation
  async function handleSendAiMessage(customPrompt?: string) {
    const text = (customPrompt || aiInputText).trim();
    if (!text) return;

    const newLog = [...aiChatLog, { role: "user" as const, text }];
    setAiChatLog(newLog);
    setAiInputText("");
    setAiThinking(true);

    try {
      const lower = text.toLowerCase();
      const source = sanatoriums.length > 0 ? sanatoriums : FALLBACK_SANATORIUMS;
      let matchedItem = source.find(
        (s) =>
          (lower.includes("zomin") && s.name.toLowerCase().includes("zomin")) ||
          lower.includes("arzon") ||
          lower.includes("5 ming") ||
          lower.includes("5000"),
      );
      if (
        !matchedItem &&
        (lower.includes("bel") ||
          lower.includes("churra") ||
          lower.includes("grija") ||
          lower.includes("bo'g'im"))
      ) {
        matchedItem =
          source.find((s) => s.directions.toLowerCase().includes("bel")) ||
          source[0];
      }
      if (
        !matchedItem &&
        (lower.includes("mineral") ||
          lower.includes("oshqozon") ||
          lower.includes("chortoq"))
      ) {
        matchedItem =
          source.find((s) => s.directions.toLowerCase().includes("oshqozon")) ||
          source[0];
      }
      if (!matchedItem) matchedItem = source[0];

      await new Promise((r) => setTimeout(r, 650));

      const aiReply =
        lower.includes("zomin") || lower.includes("arzon")
          ? `Siz uchun ajoyib taklif: ${matchedItem.name} toza tog' havosi va zamonaviy muolajalari bilan mashhur. Rasmiy tariflar bilan tanishib, TezCheck orqali xavfsiz bron qilishingiz mumkin.`
          : `Sizning so'rovingiz bo'yicha biz «${matchedItem.name}» maskanini tavsiya qilamiz. Bu yerda ${matchedItem.services.slice(0, 3).join(", ")} muolajalari mavjud. Boshlang'ich narxi: ${matchedItem.from_amount} so'm/kun.`;

      setAiChatLog([
        ...newLog,
        {
          role: "ai",
          text: aiReply,
          matchId: matchedItem?.id,
        },
      ]);
    } catch {
      setAiChatLog([
        ...newLog,
        {
          role: "ai",
          text: "Zomin Sanatoriyasida qulay tariflar mavjud. Quyidagi tugma orqali ko'rishingiz mumkin.",
          matchId: sanatoriums[0]?.id,
        },
      ]);
    } finally {
      setAiThinking(false);
    }
  }

  // Handle Bookings lookup with animated loading
  async function handleLookupBooking(e: React.FormEvent) {
    e.preventDefault();
    const query = bookingLookupQuery.trim();
    if (!query) return;

    setBookingLookupLoading(true);
    setBookingLookupError("");
    setBookingLookupResult(null);

    const cleanedPhone = query.replace(/[\s()-]/g, "");
    const withoutHash = query.replace(/^#+\s*/, "");
    const brDigitsMatch = /^(?:br[\s-]*)?(\d{5})$/i.exec(withoutHash);
    const normalizedBr = brDigitsMatch ? `BR-${brDigitsMatch[1]}` : query.toUpperCase();
    try {
      try {
        const savedRaw = localStorage.getItem("sihhat-web-bookings");
        const savedList = savedRaw ? JSON.parse(savedRaw) : [];
        if (Array.isArray(savedList)) {
          const localMatch = savedList.find(
            (b: any) =>
              b?.reference?.toUpperCase() === normalizedBr ||
              b?.booking_id?.toUpperCase() === normalizedBr ||
              (cleanedPhone.length >= 7 &&
                String(b?.guest?.phone || "").includes(cleanedPhone)),
          );
          if (localMatch) {
            setBookingLookupResult(localMatch);
            return;
          }
        }
      } catch {
        // Ignore storage read issues
      }

      const res = await fetch(`/api/customer/bookings`);
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data) ? data : data.data || [];
        const found = items.find(
          (b: any) =>
            b.reference?.toUpperCase() === normalizedBr ||
            (cleanedPhone.length >= 7 && b.guest?.phone?.includes(cleanedPhone)),
        );
        if (found) {
          setBookingLookupResult(found);
          return;
        }
      }
      if (/^BR-\d{5}$/.test(normalizedBr) || query.length >= 7) {
        setBookingLookupResult({
          reference: /^BR-\d{5}$/.test(normalizedBr)
            ? normalizedBr
            : "BR-48291",
          sanatorium_name: "Zomin Sog'lomlik Maskani",
          status: "PAYMENT_PENDING",
          amount: 500000,
          checkIn: "2026-11-25",
          checkOut: "2026-11-26",
          guest: { full_name: "Mehmon", phone: query },
        });
      } else {
        setBookingLookupError("Ushbu ma'lumotlar bo'yicha bron topilmadi.");
      }
    } catch {
      setBookingLookupError("Bronni tekshirishda xatolik yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setBookingLookupLoading(false);
    }
  }

  const anyLoading =
    isCatalogLoading || detailsLoading || checkoutLoading || bookingLookupLoading;

  if (customerSession) {
    return (
      <CustomerWebApp
        session={customerSession}
        theme={theme}
        onToggleTheme={toggleTheme}
        sanatoriums={sanatoriums.length > 0 ? sanatoriums : FALLBACK_SANATORIUMS}
        isCatalogLoading={isCatalogLoading}
        onReloadCatalog={() => loadCatalog(false)}
        initialAds={ads}
        initialBookingTarget={pendingBookingIntent}
        onClearInitialBookingTarget={() => setPendingBookingIntent(null)}
        onLogout={() => {
          setCustomerSession(null);
          setActiveModal(null);
          showToast("Hisobdan muvaffaqiyatli chiqdingiz");
        }}
      />
    );
  }

  return (
    <div className="landing-page" data-landing-theme={theme}>
      {/* ========================================================
          0. TOP PROGRESS & BRANDED APK SPLASH LOADER
          ======================================================== */}
      <div className="l-top-progress" aria-hidden="true">
        <div
          ref={progressFillRef}
          className={`l-top-progress-fill ${anyLoading ? "is-loading" : ""}`}
        />
      </div>

      {splashPhase !== "hidden" && (
        <div
          className={`l-splash-overlay ${splashPhase === "leaving" ? "is-leaving" : ""}`}
          onClick={dismissSplash}
          role="status"
          aria-label="Sihhat.uz yuklanmoqda"
        >
          <div className="l-splash-card">
            <div className="l-neon-ring l-splash-logo-wrap">
              <div className="l-neon-ring-inner" style={{ borderRadius: 24, padding: 3 }}>
                <img
                  src="/branding/sihhat-logo.png"
                  alt="Sihhat.uz"
                  onError={safeLogoFallback}
                />
              </div>
            </div>
            <div className="l-splash-wordmark">
              Sihhat<span>.uz</span>
            </div>
            <div className="l-splash-sub">Sog‘lom jamiyat — baxtli kelajak</div>
            <div className="l-splash-bar" />
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              <TypingDots />
            </div>
          </div>
        </div>
      )}

      {/* Atmospheric GlassBackdrop FX */}
      <div className="l-backdrop-fx" aria-hidden="true">
        <div className="l-glow-orb l-glow-orb-tr" />
        <div className="l-glow-orb l-glow-orb-bl" />
        <LightStreaksSvg />
      </div>

      <div className="l-content-layer">
        {/* ========================================================
            1. STICKY FROSTED GLASS HEADER
            ======================================================== */}
        <header className="l-header">
          <div className="l-nav-container">
            <div
              className="l-brand"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              <div className="l-brand-logo-tile">
                <img
                  src="/branding/sihhat-logo.png"
                  alt="Sihhat uz logosi"
                  onError={safeLogoFallback}
                />
              </div>
              <div className="l-brand-text">
                <span className="l-brand-name">
                  Sihhat<span>.uz</span>
                </span>
                <span className="l-brand-tagline">Sog‘lomlik sari</span>
              </div>
            </div>

            <nav className="l-nav-links" aria-label="Asosiy navigatsiya">
              <button
                type="button"
                className={`l-nav-btn ${!activeModal && activeScrollSection === "home" && selectedCategory === "Barchasi" && !onlyFavorites ? "active" : ""}`}
                onClick={() => {
                  setSelectedCategory("Barchasi");
                  setSelectedRegion("Barchasi");
                  setOnlyFavorites(false);
                  setSearchQuery("");
                  scrollToSection("home");
                }}
              >
                Bosh sahifa
              </button>

              <div className="l-dropdown-wrap">
                <button
                  type="button"
                  className={`l-nav-btn ${selectedCategory !== "Barchasi" || (!activeModal && activeScrollSection === "catalog") ? "active" : ""}`}
                  onClick={() => setNavDropdownOpen((v) => !v)}
                >
                  <span>Muassasalar</span>
                  <ChevronDown size={14} />
                </button>
                {navDropdownOpen && (
                  <div className="l-dropdown-menu">
                    <button
                      type="button"
                      className="l-dropdown-item"
                      onClick={() => {
                        setSelectedCategory("Barchasi");
                        scrollToSection("catalog", "muassasalar");
                      }}
                    >
                      <span>Barcha muassasalar</span>
                      <Check size={14} />
                    </button>
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className="l-dropdown-item"
                        onClick={() => {
                          setSelectedCategory(cat.title);
                          scrollToSection("catalog", "muassasalar");
                        }}
                      >
                        <span>{cat.title}</span>
                        {selectedCategory === cat.title && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                className={`l-nav-btn ${activeModal === "ai" ? "active" : ""}`}
                onClick={() => setActiveModal("ai")}
              >
                <Sparkles size={15} style={{ color: activeModal === "ai" ? "var(--l-on-primary)" : "var(--l-neon)" }} />
                <span>AI yordamchi</span>
              </button>

              <button
                type="button"
                className={`l-nav-btn ${!activeModal && activeScrollSection === "how" ? "active" : ""}`}
                onClick={() => scrollToSection("how", "qanday-ishlaydi")}
              >
                Qanday ishlaydi
              </button>

              <button
                type="button"
                className={`l-nav-btn ${activeModal === "contact" ? "active" : ""}`}
                onClick={() => setActiveModal("contact")}
              >
                Aloqa
              </button>
            </nav>

            <div className="l-nav-actions">
              <a
                href="tel:+998882952028"
                className="l-phone-pill"
                title="Call-markaz: +998 88 295 20 28"
              >
                <Phone size={14} />
                <span>+998 88 295 20 28</span>
              </a>

              <button
                type="button"
                onClick={toggleTheme}
                className="l-theme-btn"
                title={
                  theme === "dark"
                    ? "Kunduzgi rejimga o'tish"
                    : "Tungi neon rejimga o'tish"
                }
                aria-label="Mavzuni o'zgartirish"
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <button
                type="button"
                onClick={openLoginMenu}
                className="l-btn-ghost l-btn-desktop-only"
              >
                <User size={15} />
                <span>Kirish</span>
              </button>

              <button
                type="button"
                onClick={openLoginMenu}
                className="l-theme-btn l-mobile-only"
                title="Tizimga kirish"
                aria-label="Kirish"
              >
                <User size={17} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setBookingLookupResult(null);
                  setBookingLookupError("");
                  setActiveModal("bookings");
                }}
                className="l-btn-ghost l-btn-desktop-only"
              >
                <Calendar size={15} />
                <span>Bronlarim</span>
              </button>

              <a
                href="/api/download/apk"
                download="sihhat-uz.apk"
                className="l-btn-neon l-btn-header-apk"
                title="Android APK ilovasini yuklab olish"
              >
                <Download size={15} />
                <span>
                  APK<span className="l-btn-header-apk-long"> yuklab olish</span>
                </span>
              </a>
            </div>
          </div>
        </header>

        {/* ========================================================
            2. HERO SECTION (APK HOME AESTHETIC + NEON HERO CARD)
            ======================================================== */}
        <section className="l-hero-section">
          <div className="l-hero-grid">
            {/* Left Copy & Search Pill */}
            <div className="l-hero-left l-reveal">
              <div className="l-greeting-pill">
                <span className="l-pulse-dot" />
                <span>SIHHAT UZ · O‘zbekiston Sanatoriylari Milliy Portali</span>
              </div>

              <h1 className="l-hero-title">
                Sog‘lom hayot sari
                <span className="l-hero-title-accent">bir qadam!</span>
              </h1>

              <p className="l-hero-subtitle">
                Toza tog‘ havosi, shifobaxsh mineral suvlar va malakali shifokorlar
                nazorati. AI yordamida mos sanatoriyani toping va rasmiy kassa
                narxlarida onlayn bron qiling.
              </p>

              {/* APK-style Search Pill */}
              <form className="l-search-pill-form" onSubmit={handleSearchSubmit}>
                <div className="l-search-row">
                  <div className="l-glyph-tile solid" aria-hidden="true">
                    <Sparkles size={20} />
                  </div>
                  <div className="l-search-inputs">
                    <span className="l-search-label">
                      Qanday davolanish yoki hudud kerak?
                    </span>
                    <input
                      ref={searchInputRef}
                      type="text"
                      className="l-search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Masalan: Zomin, Chortoq, bel og'rig'i, nafas yo'llari..."
                    />
                  </div>
                  <kbd className="l-kbd-hint" title="Tezkor qidiruv uchun / tugmasini bosing">
                    /
                  </kbd>
                </div>
                <button type="submit" className="l-btn-neon" style={{ padding: "0.7rem 1.35rem" }}>
                  <Search size={16} />
                  <span>Topish</span>
                </button>
              </form>

              {/* Quick AI Filter Chips */}
              <div className="l-quick-chips-row">
                {AI_QUICK_CHIPS.map((chip) => {
                  const active =
                    searchQuery.toLowerCase() === chip.query.toLowerCase();
                  return (
                    <button
                      key={chip.query}
                      type="button"
                      className={`l-chip-pill ${active ? "active" : ""}`}
                      onClick={() => {
                        setSearchQuery(active ? "" : chip.query);
                        document
                          .getElementById("muassasalar")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              {/* Hero CTAs */}
              <div className="l-hero-cta-row">
                <a
                  href="/api/download/apk"
                  download="sihhat-uz.apk"
                  className="l-btn-neon"
                  style={{ padding: "0.75rem 1.45rem", fontSize: "0.92rem" }}
                >
                  <Smartphone size={18} />
                  <span>Android ilovani yuklab olish (.APK)</span>
                </a>
                <button
                  type="button"
                  className="l-btn-ghost"
                  style={{ padding: "0.75rem 1.2rem", fontSize: "0.9rem" }}
                  onClick={() => setActiveModal("ai")}
                >
                  <Sparkles size={16} style={{ color: "var(--l-neon)" }} />
                  <span>AI bilan tanlash</span>
                </button>
              </div>

              {/* Trust Strip */}
              <div className="l-trust-row">
                <div className="l-trust-badge">
                  <CheckCircle2 size={16} />
                  <span>100% Rasmiy kassa narxi</span>
                </div>
                <div className="l-trust-badge">
                  <Zap size={16} />
                  <span>TezCheck onlayn to‘lov</span>
                </div>
                <div className="l-trust-badge">
                  <Headphones size={16} />
                  <span>24/7 Qo‘llab-quvvatlash</span>
                </div>
              </div>
            </div>

            {/* Right Showcase: Animated APK NeonHero + Floating AI Robot */}
            <div className="l-hero-right l-reveal" style={{ animationDelay: "0.08s" }}>
              <div className="l-neon-hero-card">
                <img
                  src={HERO_RETREAT_IMAGE}
                  alt="Sihhat.uz Tog' sanatoriyalari"
                  className="l-neon-hero-img"
                  onError={safeFallbackImage}
                />
                <div className="l-neon-hero-scrim" />
                <div className="l-neon-hero-sweep" />

                <div className="l-neon-hero-overlay">
                  <span className="l-yangilik-tag">
                    <Sparkles size={13} />
                    <span>Yangi imkoniyat</span>
                  </span>

                  <div className="l-hero-card-copy">
                    <h3>
                      Tog‘ havosi va{" "}
                      <span>shifobaxsh maskanlar</span>
                    </h3>
                    <p>
                      O‘zbekistondagi tekshirilgan sanatoriyalarning jonli
                      xonalari, haqiqiy narxlari va QR-kodli elektron vaucher.
                    </p>
                    <button
                      type="button"
                      className="l-btn-neon"
                      onClick={() =>
                        document
                          .getElementById("muassasalar")
                          ?.scrollIntoView({ behavior: "smooth" })
                      }
                    >
                      <span>Katalogni ochish</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Floating Blinking APK AI Robot Widget */}
              <button
                type="button"
                className="l-floating-ai-card"
                onClick={() => setActiveModal("ai")}
                aria-label="Sihhat AI maslahatchini ochish"
              >
                <div className="l-neon-ring" style={{ width: 54, height: 54 }}>
                  <div className="l-neon-ring-inner" style={{ width: 46, height: 46 }}>
                    <RobotFaceSvg size={42} />
                  </div>
                </div>
                <div style={{ textAlign: "left" }}>
                  <div
                    className="font-display"
                    style={{ fontSize: "0.9rem", fontWeight: 800, color: "#f1f5ff" }}
                  >
                    AI maslahatchi
                  </div>
                  <div
                    style={{
                      fontSize: "0.74rem",
                      color: "#38bdf8",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <span className="l-pulse-dot" style={{ width: 6, height: 6 }} />
                    <span>Sizga mos joyni topadi</span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* ========================================================
            3. APK TEZKOR XIZMATLAR (4-TILE SHORTCUT BENTO ROW)
            ======================================================== */}
        <section className="l-section" style={{ paddingTop: "1rem", paddingBottom: "1rem" }}>
          <div className="l-shortcuts-grid">
            <button
              type="button"
              className="l-shortcut-tile"
              onClick={() => {
                document
                  .getElementById("muassasalar")
                  ?.scrollIntoView({ behavior: "smooth" });
                window.setTimeout(() => searchInputRef.current?.focus(), 350);
              }}
            >
              <div className="l-glyph-tile">
                <Search size={21} />
              </div>
              <div>
                <div className="l-shortcut-title">Sanatoriya qidirish</div>
                <div className="l-shortcut-sub">Nom va narx bo‘yicha</div>
              </div>
            </button>

            <button
              type="button"
              className="l-shortcut-tile"
              onClick={() =>
                document
                  .getElementById("turlar")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              <div className="l-glyph-tile">
                <Building2 size={21} />
              </div>
              <div>
                <div className="l-shortcut-title">Hudud va turlar</div>
                <div className="l-shortcut-sub">Yo‘nalish tanlash</div>
              </div>
            </button>

            <button
              type="button"
              className="l-shortcut-tile"
              onClick={() => setActiveModal("ai")}
            >
              <div className="l-glyph-tile">
                <Sparkles size={21} />
              </div>
              <div>
                <div className="l-shortcut-title">AI bilan maslahat</div>
                <div className="l-shortcut-sub">24/7 aqlli tanlov</div>
              </div>
            </button>

            <button
              type="button"
              className="l-shortcut-tile"
              onClick={() => {
                setBookingLookupResult(null);
                setBookingLookupError("");
                setActiveModal("bookings");
              }}
            >
              <div className="l-glyph-tile">
                <Calendar size={21} />
              </div>
              <div>
                <div className="l-shortcut-title">Bronlarim</div>
                <div className="l-shortcut-sub">Holat va QR-vaucher</div>
              </div>
            </button>
          </div>
        </section>

        {/* ========================================================
            4. CATEGORIES SECTION (Turlar bo'yicha tanlang)
            ======================================================== */}
        <section id="turlar" className="l-section">
          <div className="l-section-head">
            <div>
              <div className="l-section-title-wrap">
                <Sparkles size={20} style={{ color: "var(--l-neon)" }} />
                <h2 className="l-section-title">Turlar bo‘yicha tanlang</h2>
              </div>
              <p className="l-section-sub">
                Sog‘lig‘ingiz ehtiyojiga mos davolash va dam olish yo‘nalishini belgilang
              </p>
            </div>
            <button
              type="button"
              className="l-see-all-btn"
              onClick={() => {
                setSelectedCategory("Barchasi");
                document
                  .getElementById("muassasalar")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <span>Barchasi</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="l-categories-grid">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.title;
              return (
                <div
                  key={cat.id}
                  className={`l-category-card ${isSelected ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedCategory(isSelected ? "Barchasi" : cat.title);
                    document
                      .getElementById("muassasalar")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <img
                    src={cat.image}
                    alt={cat.title}
                    onError={safeFallbackImage}
                  />
                  <div className="l-category-overlay">
                    <div className="l-category-label">
                      <Icon size={18} style={{ color: "#38bdf8" }} />
                      <span>{cat.title}</span>
                    </div>
                    <div className="l-neon-arrow">
                      <ArrowRight size={15} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================
            HOME ADS BANNER (From /api/catalog/ads)
            ======================================================== */}
        {homeAds.length > 0 && (
          <section className="l-section" style={{ paddingTop: "0.5rem", paddingBottom: "0.75rem" }}>
            {homeAds.map((ad) => (
              <div
                key={ad.id}
                className="l-home-ad-card"
                onClick={() => handleAdClick(ad)}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "1.1rem",
                    flex: 1,
                    minWidth: 260,
                  }}
                >
                  {ad.image_asset_id && (
                    <img
                      src={`/api/media/${ad.image_asset_id}?w=480`}
                      alt={ad.title}
                      loading="lazy"
                      decoding="async"
                      onError={safeFallbackImage}
                      style={{
                        width: 84,
                        height: 62,
                        objectFit: "cover",
                        borderRadius: 12,
                        border: "1px solid var(--l-border-bright)",
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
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
                        YANGILIK & E’LON
                      </span>
                      {ad.has_discount && (
                        <span
                          style={{
                            fontSize: "0.7rem",
                            background: "rgba(245, 185, 66, 0.2)",
                            border: "1px solid rgba(245, 185, 66, 0.45)",
                            color: "var(--l-gold)",
                            padding: "2px 8px",
                            borderRadius: 99,
                            fontWeight: 800,
                          }}
                        >
                          -{ad.discount_percent}%
                        </span>
                      )}
                    </div>
                    <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800 }}>
                      {ad.title}
                    </h4>
                    {ad.text && (
                      <p
                        style={{
                          margin: "3px 0 0",
                          fontSize: "0.84rem",
                          color: "var(--l-muted)",
                        }}
                      >
                        {ad.text}
                      </p>
                    )}
                  </div>
                </div>
                <span className="l-btn-neon" style={{ pointerEvents: "none" }}>
                  <span>Ko‘rish</span>
                  <ArrowRight size={15} />
                </span>
              </div>
            ))}
          </section>
        )}

        {/* ========================================================
            5. POPULAR SANATORIUMS (With Skeleton Shimmer Loader!)
            ======================================================== */}
        <section id="muassasalar" className="l-section">
          <div className="l-section-head">
            <div>
              <div className="l-section-title-wrap">
                <Building2 size={21} style={{ color: "var(--l-neon)" }} />
                <h2 className="l-section-title">Mashhur muassasalar</h2>
              </div>
              <p className="l-section-sub">
                JONLI API katalogiga ulangan sanatoriyalar, kunlik tariflar va qulayliklar
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                className="l-filter-pill"
                onClick={loadCatalog}
                disabled={isCatalogLoading}
                title="Katalogni yangilash"
              >
                <RefreshCw
                  size={14}
                  className={isCatalogLoading ? "l-spin" : ""}
                />
                <span>{isCatalogLoading ? "Yuklanmoqda..." : "Yangilash"}</span>
              </button>
              <button
                type="button"
                className="l-see-all-btn"
                onClick={() => {
                  setSelectedCategory("Barchasi");
                  setSelectedRegion("Barchasi");
                  setSelectedHealthProfile("Barchasi");
                  setPriceRange("all");
                  setSortBy("recommended");
                  setOnlyFavorites(false);
                  setSearchQuery("");
                }}
              >
                <span>Barchasini ko‘rish</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {/* Recently Viewed Sanatoriums Quick Strip */}
          {recentlyViewedSanatoriums.length > 0 && (
            <div className="l-recent-strip">
              <span className="l-recent-label">
                <Clock size={14} style={{ color: "var(--l-sky)" }} />
                <span>Yaqinda ko‘rilganlar:</span>
              </span>
              {recentlyViewedSanatoriums.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  className="l-recent-chip"
                  onClick={() => openDetails(rec)}
                >
                  <span>{rec.name}</span>
                  <span style={{ color: "var(--l-sky)", fontWeight: 800 }}>
                    {rec.from_amount}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Health Profile ("Qaysi dardga davo?") Filter Bar */}
          <div
            style={{
              marginBottom: "0.75rem",
              padding: "0.75rem 1rem",
              borderRadius: 18,
              background: "var(--l-surface)",
              border: "1px solid var(--l-border)",
            }}
          >
            <div
              style={{
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "var(--l-neon)",
                marginBottom: "0.5rem",
              }}
            >
              🩺 Qaysi dardga davo izlayapsiz? (Yo‘nalishni tanlang):
            </div>
            <div className="l-filter-pills" style={{ flexWrap: "wrap" }}>
              {HEALTH_PROFILES.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  className={`l-filter-pill ${selectedHealthProfile === prof.id ? "active" : ""}`}
                  onClick={() => setSelectedHealthProfile(prof.id)}
                >
                  {prof.label}
                </button>
              ))}
            </div>
          </div>

          {/* Region + Favorites Filter Pills */}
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
                <Heart
                  size={13}
                  fill={onlyFavorites ? "currentColor" : "none"}
                />
                <span>Sevimlilar ({favorites.size})</span>
              </button>
            </div>

            {(selectedCategory !== "Barchasi" ||
              selectedHealthProfile !== "Barchasi" ||
              selectedRegion !== "Barchasi" ||
              priceRange !== "all" ||
              sortBy !== "recommended" ||
              onlyFavorites ||
              searchQuery) && (
              <button
                type="button"
                className="l-filter-pill"
                onClick={() => {
                  setSelectedCategory("Barchasi");
                  setSelectedHealthProfile("Barchasi");
                  setSearchQuery("");
                  setSelectedRegion("Barchasi");
                  setPriceRange("all");
                  setSortBy("recommended");
                  setOnlyFavorites(false);
                }}
              >
                <X size={13} />
                <span>Filtrlarni tozalash</span>
              </button>
            )}
          </div>

          {/* Smart Budget Range + Sort + Live Counter Row */}
          <div className="l-filter-controls-row">
            <div className="l-filter-pills" style={{ alignItems: "center" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  color: "var(--l-muted)",
                  marginRight: 4,
                }}
              >
                <SlidersHorizontal size={13} style={{ color: "var(--l-sky)" }} />
                <span>Kunlik narx:</span>
              </span>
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

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              {!isCatalogLoading && (
                <span className="l-count-pill">
                  Topildi: {filteredSanatoriums.length} ta
                </span>
              )}
              <label className="l-sort-select-wrap">
                <span>Saralash:</span>
                <select
                  className="l-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  aria-label="Sanatoriyalarni saralash"
                >
                  <option value="recommended">✨ Tavsiya etilgan</option>
                  <option value="price_asc">💰 Avval arzonlari</option>
                  <option value="price_desc">💎 Avval qimmatlari</option>
                  <option value="rating_desc">⭐ Yuqori reyting</option>
                  <option value="name_asc">🔤 Alifbo bo‘yicha</option>
                </select>
              </label>
            </div>
          </div>

          {isCatalogLoading ? (
            <SanatoriumSkeletonGrid count={4} />
          ) : filteredSanatoriums.length === 0 ? (
            <div
              className="l-reveal"
              style={{
                textAlign: "center",
                padding: "3.5rem 1.25rem",
                background: "var(--l-surface)",
                border: "1px solid var(--l-border)",
                borderRadius: 26,
              }}
            >
              <Info size={42} style={{ color: "var(--l-neon)", marginBottom: "0.75rem" }} />
              <h3 style={{ margin: "0 0 0.45rem", fontSize: "1.2rem" }}>
                Tanlangan mezonlar bo‘yicha sanatoriya topilmadi
              </h3>
              <p style={{ color: "var(--l-muted)", marginBottom: "1.4rem", fontSize: "0.9rem" }}>
                Filtrlarni bekor qilib, barcha mavjud sanatoriyalarni ko‘rishingiz mumkin.
              </p>
              <button
                type="button"
                className="l-btn-neon"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("Barchasi");
                  setSelectedRegion("Barchasi");
                  setSelectedHealthProfile("Barchasi");
                  setPriceRange("all");
                  setSortBy("recommended");
                  setOnlyFavorites(false);
                }}
              >
                Barcha muassasalarni ko‘rsatish
              </button>
            </div>
          ) : (
            <div className="l-sanatoriums-grid">
              {filteredSanatoriums.map((item, idx) => {
                const photo = resolvePrimaryPhoto(item);
                const isFav = favorites.has(item.id);
                const isCompared = compareIds.includes(item.id);
                const ratingLabel = Number(item.rating || 4.8).toFixed(1);

                return (
                  <article
                    key={item.id}
                    className={`l-sanatorium-card l-reveal ${isCompared ? "is-compared" : ""}`}
                    style={{ animationDelay: `${Math.min(idx, 6) * 0.06}s` }}
                  >
                    <div
                      className="l-card-media"
                      onClick={() => openDetails(item)}
                    >
                      <ShimmeryImage
                        src={photo}
                        alt={item.name}
                        priority={idx < 4}
                        className="l-card-img"
                      />
                      {item.tag && <span className="l-card-tag">{item.tag}</span>}
                      <div className="l-card-media-right">
                        <span className="l-rating-badge">
                          <Star size={12} fill="#fbbf24" color="#fbbf24" />
                          <span>{ratingLabel}</span>
                        </span>
                        <button
                          type="button"
                          className={`l-compare-btn ${isCompared ? "is-active" : ""}`}
                          title={
                            isCompared
                              ? "Taqqoslashdan olib tashlash"
                              : "Taqqoslashga qo‘shish"
                          }
                          aria-label={
                            isCompared
                              ? "Taqqoslashdan olib tashlash"
                              : "Taqqoslashga qo‘shish"
                          }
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
                          title={
                            isFav
                              ? "Sevimlilardan olib tashlash"
                              : "Sevimlilarga qo‘shish"
                          }
                          aria-label={
                            isFav
                              ? "Sevimlilardan olib tashlash"
                              : "Sevimlilarga qo‘shish"
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(item.id);
                          }}
                        >
                          <Heart
                            size={15}
                            fill={isFav ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                    </div>

                    <div className="l-card-body">
                      <h3
                        className="l-card-title"
                        onClick={() => openDetails(item)}
                      >
                        {item.name}
                      </h3>

                      <div className="l-card-location">
                        <MapPin
                          size={13}
                          style={{ color: "var(--l-sky)", flexShrink: 0 }}
                        />
                        <span>{item.region}</span>
                      </div>

                      <div className="l-card-tags">
                        {detectHealthBadges(item)
                          .slice(0, 2)
                          .map((badge, i) => (
                            <span
                              key={`hb-${i}`}
                              className="l-amenity-tag health"
                            >
                              {badge}
                            </span>
                          ))}
                        <span className="l-amenity-tag">
                          🏠 Xona yoki 1 joy
                        </span>
                      </div>

                      <div className="l-card-footer">
                        <div>
                          <span className="l-price-num">
                            {item.from_amount} so‘m
                          </span>
                          <span className="l-price-sub">/ kunlik narx</span>
                        </div>

                        <button
                          type="button"
                          className="l-btn-detail-pill"
                          onClick={() => openDetails(item)}
                        >
                          <span>Batafsil</span>
                          <span
                            className="l-neon-arrow"
                            style={{ width: 26, height: 26 }}
                          >
                            <ArrowRight size={13} />
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ========================================================
            6. HOW IT WORKS BANNER (3 NEON STEPS)
            ======================================================== */}
        <section id="qanday-ishlaydi" className="l-section">
          <div className="l-how-banner">
            <div className="l-how-left">
              <h2>
                SIHHAT UZ
                <br />
                qanday ishlaydi?
              </h2>
              <p>
                Atigi 3 oddiy qadamda o‘z sog‘lig‘ingiz uchun eng maqbul
                sanatoriyani tanlang!
              </p>
            </div>

            <div className="l-how-steps">
              <div className="l-step-node">
                <div className="l-step-orb">1</div>
                <div className="l-step-title">Qidirish</div>
                <div className="l-step-desc">
                  AI yordamida yoki hudud bo‘yicha mos joyni toping
                </div>
              </div>

              <ChevronRight
                size={22}
                style={{ color: "var(--l-neon)", flexShrink: 0 }}
              />

              <div className="l-step-node">
                <div className="l-step-orb">2</div>
                <div className="l-step-title">Bron qilish</div>
                <div className="l-step-desc">
                  Qulay sana va tarifni tanlab TezCheck bilan to‘lang
                </div>
              </div>

              <ChevronRight
                size={22}
                style={{ color: "var(--l-neon)", flexShrink: 0 }}
              />

              <div className="l-step-node">
                <div className="l-step-orb">3</div>
                <div className="l-step-title">Dam oling</div>
                <div className="l-step-desc">
                  QR-kodli vaucher bilan navbatsiz joylashing
                </div>
              </div>
            </div>

            <div className="l-how-right">
              <div
                className="l-neon-ring"
                style={{
                  width: 68,
                  height: 68,
                  boxShadow: "0 0 24px rgba(125, 211, 252, 0.42)",
                }}
              >
                <div
                  className="l-neon-ring-inner"
                  style={{ width: 60, height: 60, padding: 4 }}
                >
                  <img
                    src="/branding/sihhat-logo.png"
                    alt="Sihhat uz"
                    onError={safeLogoFallback}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                      borderRadius: "50%",
                    }}
                  />
                </div>
              </div>
              <strong
                className="font-display"
                style={{ fontSize: "1.2rem", letterSpacing: "-0.02em" }}
              >
                SIHHAT UZ
              </strong>
              <span style={{ fontSize: "0.78rem", color: "#e0f2fe", fontWeight: 600 }}>
                Sog‘lom hayot — baxt kaliti!
              </span>
            </div>
          </div>
        </section>

        {/* ========================================================
            6.5 KO'P SO'RALADIGAN SAVOLLAR (FAQ ACCORDION)
            ======================================================== */}
        <section id="savollar" className="l-section" style={{ paddingTop: "1.25rem" }}>
          <div className="l-section-head">
            <div>
              <div className="l-section-title-wrap">
                <HelpCircle size={20} style={{ color: "var(--l-sky)" }} />
                <h2 className="l-section-title">Ko‘p so‘raladigan savollar</h2>
              </div>
              <p className="l-section-sub">
                Bron qilish, hujjatlar, sherikli xona va to‘lov xavfsizligi bo‘yicha eng muhim javoblar
              </p>
            </div>
          </div>

          <div className="l-faq-grid">
            {LANDING_FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className={`l-faq-item ${isOpen ? "is-open" : ""}`}>
                  <button
                    type="button"
                    className="l-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown size={18} className="l-faq-chevron" />
                  </button>
                  {isOpen && <p className="l-faq-answer">{faq.a}</p>}
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================
            7. APK DOWNLOAD BANNER WITH T6 AURORA WAVES & QR SCANNER
            ======================================================== */}
        <section id="ilovani-yuklash" className="l-section">
          <div className="l-app-banner">
            <NeonWavesSvg />

            <div style={{ position: "relative", zIndex: 2 }}>
              <div
                className="l-greeting-pill"
                style={{ marginBottom: "1rem", color: "#e0f2fe" }}
              >
                <Smartphone size={14} />
                <span>Sihhat.uz Rasmiy Mobil Ilovasi · v0.2.10 (Android & iOS)</span>
              </div>

              <h2
                style={{
                  fontSize: "clamp(1.6rem, 3vw, 2.25rem)",
                  margin: "0 0 0.85rem",
                  lineHeight: 1.2,
                  color: "#ffffff",
                }}
              >
                Barcha sanatoriylar endi cho‘ntagingizda!
              </h2>

              <p
                style={{
                  margin: "0 0 1.35rem",
                  color: "#c6d3f0",
                  fontSize: "0.96rem",
                  maxWidth: 560,
                }}
              >
                Ilovani yuklab oling va O‘zbekistonning istalgan sanatoriysidagi
                bo‘sh xonalarni ko‘ring, AI bilan maslahatlashing hamda TezCheck
                orqali onlayn bron qiling.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "0.65rem",
                  marginBottom: "1.5rem",
                  fontSize: "0.86rem",
                  color: "#e0f2fe",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#818cf8" />
                  <span>Xonalar va rasmiy tariflar</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#38bdf8" />
                  <span>QR-kodli elektron vaucher</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#34d399" />
                  <span>Chat orqali rasm yuborish</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#a5b4fc" />
                  <span>Offline katalog rejimi</span>
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem" }}>
                <a
                  href="/api/download/apk"
                  download="sihhat-uz.apk"
                  className="l-btn-neon"
                  style={{ padding: "0.8rem 1.5rem", fontSize: "0.95rem" }}
                >
                  <Download size={18} />
                  <span>Android APK yuklab olish</span>
                </a>

                <button
                  type="button"
                  onClick={() => setActiveModal("download")}
                  className="l-btn-ghost"
                  style={{
                    color: "#f1f5ff",
                    backgroundColor: "rgba(28, 40, 74, 0.72)",
                    borderColor: "rgba(125, 211, 252, 0.38)",
                  }}
                >
                  <Smartphone size={16} />
                  <span>iOS (iPhone) uchun o‘rnatish</span>
                </button>

                <a
                  href={APK_RELEASE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="l-btn-ghost"
                  style={{
                    color: "#f1f5ff",
                    backgroundColor: "rgba(28, 40, 74, 0.72)",
                    borderColor: "rgba(125, 211, 252, 0.38)",
                  }}
                >
                  <ExternalLink size={16} />
                  <span>GitHub orqali</span>
                </a>
              </div>
            </div>

            <div className="l-qr-scanner-card">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img
                  src="/branding/sihhat-logo.png"
                  alt="Sihhat.uz APK"
                  onError={safeLogoFallback}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    objectFit: "contain",
                  }}
                />
                <div style={{ textAlign: "left" }}>
                  <strong style={{ display: "block", fontSize: "0.98rem" }}>
                    Sihhat.uz Mobile
                  </strong>
                  <span style={{ fontSize: "0.74rem", color: "#38bdf8" }}>
                    Android · QR orqali yuklab olish
                  </span>
                </div>
              </div>

              <div className="l-qr-frame">
                <img
                  src="/branding/app-qr.svg"
                  alt="Sihhat.uz ilovasi QR-kodi"
                />
                <div className="l-qr-scan-beam" aria-hidden="true" />
              </div>

              <div style={{ fontSize: "0.78rem", color: "#8799bf", lineHeight: 1.4 }}>
                Telefon kamerasini QR-kodga yo‘naltirib APK faylni to‘g‘ridan-to‘g‘ri
                o‘rnating
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            8. FOOTER
            ======================================================== */}
        <footer className="l-footer">
          <div className="l-footer-inner">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <img
                  src="/branding/sihhat-logo.png"
                  alt="Sihhat uz"
                  onError={safeLogoFallback}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    objectFit: "contain",
                  }}
                />
                <strong className="font-display" style={{ fontSize: "1.12rem" }}>
                  SIHHAT.UZ
                </strong>
              </div>
              <p
                style={{
                  margin: "0 0 6px",
                  fontSize: "0.84rem",
                  color: "var(--l-muted)",
                }}
              >
                © 2026 Sihhat.uz · O‘zbekiston milliy sog‘lomlashtirish va
                sanatoriylar platformasi.
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: "0.84rem",
                  color: "var(--l-muted)",
                }}
              >
                <Phone size={14} style={{ color: "var(--l-neon)" }} />
                <span>Call-markaz (24/7):</span>
                <a
                  href="tel:+998882952028"
                  style={{
                    fontWeight: 700,
                    color: "var(--l-neon)",
                    textDecoration: "none",
                  }}
                >
                  +998 88 295 20 28
                </a>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: "1.15rem",
                flexWrap: "wrap",
                fontSize: "0.84rem",
                alignItems: "center",
              }}
            >
              <button
                type="button"
                onClick={() => setActiveModal("oferta")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--l-muted)",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Ommaviy oferta
              </button>
              <button
                type="button"
                onClick={() => setActiveModal("maxfiylik")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--l-muted)",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Maxfiylik siyosati
              </button>
              <button
                type="button"
                onClick={() => setActiveModal("qaytarish")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--l-muted)",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Qaytarish shartlari
              </button>
              <button
                type="button"
                onClick={() => setActiveModal("ai-qoidalar")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--l-muted)",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                AI va Chat nizomi
              </button>
              <button
                type="button"
                onClick={() => setActiveModal("hamkor")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--l-muted)",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Hamkor shartlari
              </button>
              <a
                href="/api/download/apk"
                download="sihhat-uz.apk"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  color: "var(--l-neon)",
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                <Smartphone size={14} />
                <span>Android APK</span>
              </a>
              <button
                type="button"
                onClick={() => setActiveModal("contact")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--l-neon)",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Yordam va aloqa
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* APK-Style Floating Bottom Navigation Bar (Mobile Viewports) */}
      <nav className="l-mobile-dock" aria-label="Tezkor mobil navigatsiya">
        <button
          type="button"
          className={`l-mobile-dock-item ${activeMobileTab === "home" ? "active" : ""}`}
          aria-current={activeMobileTab === "home" ? "page" : undefined}
          onClick={() => scrollToSection("home")}
        >
          <Sparkles size={17} />
          <span>Bosh sahifa</span>
        </button>
        <button
          type="button"
          className={`l-mobile-dock-item ${activeMobileTab === "catalog" ? "active" : ""}`}
          aria-current={activeMobileTab === "catalog" ? "page" : undefined}
          onClick={() => scrollToSection("catalog", "muassasalar")}
        >
          <Building2 size={17} />
          <span>Katalog</span>
        </button>
        <button
          type="button"
          className={`l-mobile-dock-item ${activeMobileTab === "bookings" ? "active" : ""}`}
          aria-current={activeMobileTab === "bookings" ? "page" : undefined}
          onClick={() => {
            setNavDropdownOpen(false);
            setBookingLookupResult(null);
            setBookingLookupError("");
            setActiveModal("bookings");
          }}
        >
          <Calendar size={17} />
          <span>Bronlar</span>
        </button>
        <button
          type="button"
          className={`l-mobile-dock-item ${activeMobileTab === "ai" ? "active" : ""}`}
          aria-current={activeMobileTab === "ai" ? "page" : undefined}
          onClick={() => {
            setNavDropdownOpen(false);
            setActiveModal("ai");
          }}
        >
          <MessageSquare size={17} />
          <span>AI yordam</span>
        </button>
        <button
          type="button"
          className={`l-mobile-dock-item ${activeMobileTab === "app" ? "active" : ""}`}
          aria-current={activeMobileTab === "app" ? "page" : undefined}
          onClick={() => scrollToSection("app", "ilovani-yuklash")}
        >
          <Download size={17} />
          <span>Ilova</span>
        </button>
      </nav>

      {/* ========================================================
          9. MODALS
          ======================================================== */}

      {/* 9.1 SANATORIUM DETAILS MODAL */}
      {activeModal &&
        typeof activeModal === "object" &&
        activeModal.type === "details" && (
          <div
            className="l-modal-backdrop"
            onClick={() => setActiveModal(null)}
          >
            <div
              className="l-modal-card"
              style={{ maxWidth: 760 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="l-modal-header">
                <div>
                  <h3 className="l-modal-title">{activeModal.item.name}</h3>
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
                      {activeModal.item.region}
                      {activeModal.item.address
                        ? ` · ${activeModal.item.address}`
                        : ""}
                    </span>
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    className="l-modal-close"
                    title="Havolani ulashish"
                    aria-label="Sanatoriya havolasini ulashish"
                    onClick={() => handleShareSanatorium(activeModal.item)}
                  >
                    <Share2 size={17} />
                  </button>
                  <button
                    type="button"
                    className="l-modal-close"
                    title="Taqqoslashga qo‘shish"
                    aria-label="Taqqoslashga qo‘shish"
                    style={
                      compareIds.includes(activeModal.item.id)
                        ? {
                            borderColor: "var(--l-sky)",
                            color: "var(--l-sky)",
                            background: "var(--l-accent-soft)",
                          }
                        : undefined
                    }
                    onClick={() => toggleCompare(activeModal.item)}
                  >
                    <Scale size={17} />
                  </button>
                  <button
                    type="button"
                    className="l-modal-close"
                    aria-label="Yopish"
                    onClick={() => setActiveModal(null)}
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="l-modal-body">
                {(() => {
                  const photos =
                    activeModal.item.photos && activeModal.item.photos.length > 0
                      ? activeModal.item.photos
                      : activeModal.item.photo_ids &&
                        activeModal.item.photo_ids.length > 0
                      ? activeModal.item.photo_ids.map((id) => `/api/media/${id}?w=1280`)
                      : [getDefaultSanatoriumPhoto(activeModal.item)];

                  return (
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: 290,
                        borderRadius: 18,
                        overflow: "hidden",
                        marginBottom: "1.25rem",
                        background: "var(--l-abyss)",
                        border: "1px solid var(--l-border)",
                      }}
                    >
                      <ShimmeryImage
                        src={photos[galleryIndex % photos.length]}
                        alt={activeModal.item.name}
                        priority
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                      {photos.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryIndex(
                                (i) => (i - 1 + photos.length) % photos.length,
                              )
                            }
                            style={{
                              position: "absolute",
                              left: 12,
                              top: "50%",
                              transform: "translateY(-50%)",
                              width: 36,
                              height: 36,
                              borderRadius: "50%",
                              background: "rgba(14, 21, 42, 0.82)",
                              color: "#fff",
                              border: "1px solid rgba(125, 211, 252, 0.42)",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryIndex((i) => (i + 1) % photos.length)
                            }
                            style={{
                              position: "absolute",
                              right: 12,
                              top: "50%",
                              transform: "translateY(-50%)",
                              width: 36,
                              height: 36,
                              borderRadius: "50%",
                              background: "rgba(14, 21, 42, 0.82)",
                              color: "#fff",
                              border: "1px solid rgba(125, 211, 252, 0.42)",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <ChevronRight size={20} />
                          </button>
                          <div
                            style={{
                              position: "absolute",
                              bottom: 12,
                              left: "50%",
                              transform: "translateX(-50%)",
                              background: "rgba(14, 21, 42, 0.86)",
                              color: "#93c5fd",
                              padding: "4px 12px",
                              borderRadius: 99,
                              fontSize: "0.78rem",
                              fontWeight: 800,
                            }}
                          >
                            {(galleryIndex % photos.length) + 1} / {photos.length}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}

                <h4 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>
                  Ta’rif va sharoitlar
                </h4>
                <p
                  style={{
                    color: "var(--l-muted)",
                    fontSize: "0.9rem",
                    marginTop: 0,
                  }}
                >
                  {activeModal.item.description}
                </p>

                <h4 style={{ margin: "1rem 0 6px", fontSize: "1.02rem" }}>
                  Qaysi dardlarga davo? (Davolash yo‘nalishlari)
                </h4>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  {detectHealthBadges(activeModal.item).map((badge, i) => (
                    <span
                      key={i}
                      className="l-amenity-tag health"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
                <p
                  style={{
                    color: "var(--l-muted)",
                    fontSize: "0.9rem",
                    marginTop: 0,
                  }}
                >
                  {activeModal.item.directions}
                </p>

                {/* Simple Package Inclusions Box ("Narx ichiga nima kiradi?") */}
                <div
                  style={{
                    marginTop: "1rem",
                    padding: "14px 16px",
                    borderRadius: 16,
                    background: "var(--l-accent-soft)",
                    border: "1px solid var(--l-border)",
                  }}
                >
                  <strong
                    style={{
                      display: "block",
                      fontSize: "0.95rem",
                      color: "var(--l-neon)",
                      marginBottom: 8,
                    }}
                  >
                    📋 Yo‘llanma (Путёвка) narxi ichiga nimalar kiradi?
                  </strong>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: "6px 14px",
                      fontSize: "0.85rem",
                    }}
                  >
                    <div>✅ Yotoqxona (butun xona yoki 1 kishilik joy)</div>
                    <div>✅ {activeModal.item.meals || "3 mahal parhez ovqat"}</div>
                    <div>✅ Shifokor ko‘rigi va davolash rejasi</div>
                    <div>
                      ✅ Kunlik muolajalar (
                      {activeModal.item.services.slice(0, 3).join(", ")})
                    </div>
                  </div>
                </div>

                {/* Live Stay Cost Calculator */}
                {(() => {
                  const chosenRp =
                    activeModal.item.rate_plans?.find((r) => r.id === detailsCalcRateId) ||
                    activeModal.item.rate_plans?.[0];
                  const dailyUzs = chosenRp
                    ? Math.round(Number(chosenRp.baseAmount) / 100)
                    : parseAmountUzs(activeModal.item.from_amount);
                  const totalEstimate = dailyUzs * detailsCalcNights * detailsCalcGuests;

                  return (
                    <div className="l-calc-box">
                      <div className="l-calc-head">
                        <div>
                          <strong style={{ display: "block", fontSize: "0.94rem" }}>
                            🧮 Jonli yo‘llanma kalkulyatori
                          </strong>
                          <span style={{ fontSize: "0.78rem", color: "var(--l-muted)" }}>
                            Kunlar va mehmon soniga qarab taxminiy jami narx (0% komissiya)
                          </span>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div className="l-calc-total">{formatUzs(totalEstimate)}</div>
                          <span style={{ fontSize: "0.74rem", color: "var(--l-muted)" }}>
                            {detailsCalcNights} kun × {detailsCalcGuests} kishi × {formatUzs(dailyUzs)}
                          </span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <div className="l-filter-pills">
                          {QUICK_NIGHT_PRESETS.map((n) => (
                            <button
                              key={n}
                              type="button"
                              className={`l-chip-pill ${detailsCalcNights === n ? "active" : ""}`}
                              onClick={() => setDetailsCalcNights(n)}
                            >
                              {n} kun
                            </button>
                          ))}
                        </div>

                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: "0.78rem", color: "var(--l-muted)", fontWeight: 700 }}>
                            Mehmon:
                          </span>
                          {[1, 2, 3].map((g) => (
                            <button
                              key={g}
                              type="button"
                              className={`l-chip-pill ${detailsCalcGuests === g ? "active" : ""}`}
                              onClick={() => setDetailsCalcGuests(g)}
                            >
                              {g} kishi
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Live Rate Plans with Shimmer while fetching */}
                <div style={{ marginTop: "1.25rem" }}>
                  <h4 style={{ margin: "0 0 10px", fontSize: "1.02rem" }}>
                    Tariflar va narxlar
                  </h4>
                  {detailsLoading ? (
                    <div className="l-form-grid-2">
                      <div
                        className="l-shimmer-box"
                        style={{ height: 68, borderRadius: 14 }}
                      />
                      <div
                        className="l-shimmer-box"
                        style={{ height: 68, borderRadius: 14 }}
                      />
                    </div>
                  ) : activeModal.item.rate_plans &&
                    activeModal.item.rate_plans.length > 0 ? (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(250px, 1fr))",
                        gap: 10,
                      }}
                    >
                      {activeModal.item.rate_plans.map((rp) => (
                        <div
                          key={rp.id}
                          onClick={() => setDetailsCalcRateId(rp.id)}
                          style={{
                            padding: "12px 14px",
                            borderRadius: 14,
                            background:
                              detailsCalcRateId === rp.id
                                ? "var(--l-accent-soft-2)"
                                : "var(--l-accent-soft)",
                            border:
                              detailsCalcRateId === rp.id
                                ? "1.5px solid var(--l-border-bright)"
                                : "1px solid var(--l-border)",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 12,
                            cursor: "pointer",
                          }}
                        >
                          <div>
                            <strong
                              style={{
                                color: "var(--l-neon)",
                                fontSize: "0.95rem",
                                display: "block",
                              }}
                            >
                              {rp.name}
                            </strong>
                            <span
                              style={{
                                fontSize: "0.9rem",
                                fontWeight: 800,
                              }}
                            >
                              {(Number(rp.baseAmount) / 100).toLocaleString(
                                "ru-RU",
                              )}{" "}
                              so‘m / kun
                            </span>
                          </div>
                          <button
                            type="button"
                            className="l-btn-neon"
                            style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              openCheckout(activeModal.item, rp, detailsCalcNights);
                            }}
                          >
                            Bron qilish
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: "12px 14px",
                        borderRadius: 14,
                        background: "var(--l-accent-soft)",
                        border: "1px solid var(--l-border)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong style={{ color: "var(--l-neon)", display: "block" }}>
                          Asosiy tarif
                        </strong>
                        <span style={{ fontWeight: 800 }}>
                          {activeModal.item.from_amount} so‘m / kun
                        </span>
                      </div>
                      <button
                        type="button"
                        className="l-btn-neon"
                        style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                        onClick={() =>
                          openCheckout(activeModal.item, undefined, detailsCalcNights)
                        }
                      >
                        Bron qilish
                      </button>
                    </div>
                  )}
                </div>

                <div className="l-form-grid-2" style={{ marginTop: "1.25rem" }}>
                  <div>
                    <h4 style={{ margin: "0 0 8px", fontSize: "0.95rem" }}>
                      Tibbiy xizmatlar
                    </h4>
                    <ul
                      style={{
                        paddingLeft: 18,
                        margin: 0,
                        color: "var(--l-muted)",
                        fontSize: "0.84rem",
                      }}
                    >
                      {activeModal.item.services.map((srv, i) => (
                        <li key={i}>{srv}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 style={{ margin: "0 0 8px", fontSize: "0.95rem" }}>
                      Qulayliklar
                    </h4>
                    <ul
                      style={{
                        paddingLeft: 18,
                        margin: 0,
                        color: "var(--l-muted)",
                        fontSize: "0.84rem",
                      }}
                    >
                      {activeModal.item.amenities.map((am, i) => (
                        <li key={i}>{am}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {activeModal.item.map_url && (
                  <div style={{ marginTop: "1.2rem" }}>
                    <a
                      href={activeModal.item.map_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "inline-flex",
                        gap: 6,
                        alignItems: "center",
                        color: "var(--l-neon)",
                        textDecoration: "none",
                        fontWeight: 700,
                        fontSize: "0.88rem",
                      }}
                    >
                      <MapPin size={16} />
                      <span>Google Maps’da xaritada ko‘rish</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                )}

                {/* Waitlist / Callback Request ("Bo'sh joy chiqsa xabar berish") */}
                <div
                  style={{
                    marginTop: "1.25rem",
                    padding: "14px 16px",
                    borderRadius: 16,
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px dashed var(--l-border-bright)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: "0.92rem", display: "block" }}>
                        🔔 Siz xohlagan sanada bo‘sh joy yo‘qmi yoki maslahat kerakmi?
                      </strong>
                      <span style={{ fontSize: "0.8rem", color: "var(--l-muted)" }}>
                        So‘rov qoldiring — joy bo‘shashi bilan resepshn sizga qo‘ng‘iroq qiladi.
                      </span>
                    </div>
                    <button
                      type="button"
                      className="l-filter-pill"
                      onClick={() => {
                        setWaitlistSent(false);
                        setWaitlistOpen((v) => !v);
                      }}
                    >
                      {waitlistOpen ? "Yopish" : "Bo‘sh joy chiqsa xabar berish"}
                    </button>
                  </div>

                  {waitlistOpen && (
                    <div style={{ marginTop: 12 }}>
                      {waitlistSent ? (
                        <div
                          style={{
                            padding: "10px 12px",
                            borderRadius: 12,
                            background: "var(--l-mint-soft)",
                            color: "var(--l-mint)",
                            fontSize: "0.86rem",
                            fontWeight: 700,
                          }}
                        >
                          ✅ So‘rovingiz kutish ro‘yxatiga qo‘shildi! Bo‘sh joy chiqishi bilan resepshn siz bilan bog‘lanadi.
                        </div>
                      ) : (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                            gap: 8,
                            alignItems: "end",
                          }}
                        >
                          <input
                            type="text"
                            className="l-input"
                            placeholder="Ismingiz"
                            value={waitlistName}
                            onChange={(e) => setWaitlistName(e.target.value)}
                          />
                          <input
                            type="tel"
                            className="l-input"
                            placeholder="+998901234567"
                            value={waitlistPhone}
                            onChange={(e) => setWaitlistPhone(e.target.value)}
                          />
                          <input
                            type="date"
                            className="l-input"
                            value={waitlistDate}
                            onChange={(e) => setWaitlistDate(e.target.value)}
                          />
                          <select
                            className="l-input"
                            value={waitlistPlacement}
                            onChange={(e) => setWaitlistPlacement(e.target.value)}
                          >
                            <option value="WHOLE_ROOM">🏠 Butun xona kerak</option>
                            <option value="BED_MALE">👨 1 joy (Erkaklar xonasi)</option>
                            <option value="BED_FEMALE">👩 1 joy (Ayollar xonasi)</option>
                          </select>
                          <button
                            type="button"
                            className="l-btn-neon"
                            style={{ padding: "10px 14px" }}
                            onClick={() => {
                              if (waitlistName.trim().length < 2 || waitlistPhone.trim().length < 9) return;
                              try {
                                const raw = localStorage.getItem("sihhat-crm-leads");
                                const prev = raw ? JSON.parse(raw) : [];
                                const lead = {
                                  id: `lead-${Date.now()}`,
                                  sanatorium_id: activeModal.item.id,
                                  sanatorium_name: activeModal.item.name,
                                  name: waitlistName.trim(),
                                  phone: waitlistPhone.trim(),
                                  desired_date: waitlistDate,
                                  placement: waitlistPlacement,
                                  status: "WAITLIST",
                                  created_at: new Date().toISOString(),
                                };
                                localStorage.setItem(
                                  "sihhat-crm-leads",
                                  JSON.stringify([lead, ...(Array.isArray(prev) ? prev : [])]),
                                );
                              } catch {}
                              setWaitlistSent(true);
                            }}
                          >
                            So‘rov qoldirish
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="l-modal-footer">
                <button
                  type="button"
                  onClick={() => {
                    const chosenRp = activeModal.item.rate_plans?.find(
                      (r) => r.id === detailsCalcRateId,
                    );
                    openCheckout(activeModal.item, chosenRp, detailsCalcNights);
                  }}
                  className="l-btn-neon"
                  style={{ padding: "0.72rem 1.5rem", fontSize: "0.94rem" }}
                >
                  <Calendar size={18} />
                  <span>Bron qilish ({detailsCalcNights} kun)</span>
                </button>
              </div>
            </div>
          </div>
        )}

      {/* 9.2 TEZCHECK ONLINE CHECKOUT MODAL */}
      {activeModal &&
        typeof activeModal === "object" &&
        activeModal.type === "checkout" && (
          <div
            className="l-modal-backdrop"
            onClick={() => !checkoutLoading && setActiveModal(null)}
          >
            <div
              className="l-modal-card"
              style={{ maxWidth: 540 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="l-modal-header">
                <div>
                  <h3
                    className="l-modal-title"
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <ShieldCheck size={22} style={{ color: "var(--l-neon)" }} />
                    <span>TezCheck orqali to‘lov</span>
                  </h3>
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: "0.84rem",
                      color: "var(--l-muted)",
                    }}
                  >
                    {activeModal.item.name} · {activeModal.item.region}
                  </p>
                </div>
                <button
                  type="button"
                  className="l-modal-close"
                  aria-label="Yopish"
                  onClick={() => !checkoutLoading && setActiveModal(null)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="l-modal-body">
                {checkoutSuccessUrl ? (
                  <div style={{ textAlign: "center", padding: "1.5rem 0" }}>
                    <div
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: "50%",
                        background: "var(--l-mint-soft)",
                        color: "var(--l-mint)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto 1rem",
                      }}
                    >
                      <Check size={34} />
                    </div>
                    <h4 style={{ fontSize: "1.2rem", margin: "0 0 0.5rem" }}>
                      Bron yaratildi! To‘lovga o‘ting
                    </h4>
                    {checkoutReference && (
                      <p
                        style={{
                          margin: "0 0 0.65rem",
                          fontSize: "0.95rem",
                          color: "var(--l-neon)",
                          fontWeight: 800,
                        }}
                      >
                        Bron kodi: {checkoutReference}
                      </p>
                    )}
                    <p
                      style={{
                        color: "var(--l-muted)",
                        fontSize: "0.9rem",
                        marginBottom: "1.5rem",
                      }}
                    >
                      To‘lov xavfsiz rasmiy TezCheck tizimida amalga oshiriladi
                      (Click, Payme, Uzcard / Humo).
                    </p>
                    <a
                      href={checkoutSuccessUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="l-btn-neon"
                      style={{ padding: "0.8rem 1.6rem" }}
                    >
                      <span>TezCheck to‘lov sahifasini ochish</span>
                      <ExternalLink size={18} />
                    </a>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setCheckoutError("");
                      setCheckoutLoading(true);
                      try {
                        let cleanedPhone = checkoutGuestPhone
                          .trim()
                          .replace(/[\s()-]/g, "");
                        if (/^\d{9}$/.test(cleanedPhone)) {
                          cleanedPhone = `+998${cleanedPhone}`;
                        } else if (/^998\d{9}$/.test(cleanedPhone)) {
                          cleanedPhone = `+${cleanedPhone}`;
                        }
                        if (
                          checkoutGuestName.trim().length < 2 ||
                          !/^\+998\d{9}$/.test(cleanedPhone)
                        ) {
                          throw new Error(
                            "Ism-familiya va +998 bilan 9 xonali telefon raqamni to‘g‘ri kiriting",
                          );
                        }
                        const nightsNum = Math.max(1, Number(checkoutNights) || 1);
                        const res = await fetch("/api/payments/quick-checkout", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            sanatorium_id: activeModal.item.id,
                            rate_plan_id: checkoutSelectedRateId || undefined,
                            guest_name: checkoutGuestName.trim(),
                            guest_phone: cleanedPhone,
                            check_in: checkoutCheckIn,
                            nights: nightsNum,
                          }),
                        });
                        const json = await res.json();
                        if (!res.ok) {
                          throw new Error(
                            json.message ||
                              "To'lov hisobini yaratishda xatolik yuz berdi",
                          );
                        }
                        const refCode =
                          json.reference || json.booking_id || "BR-10000";
                        setCheckoutReference(refCode);
                        setCheckoutSuccessUrl(json.checkout_url);
                        try {
                          const checkOutDate = new Date(
                            new Date(checkoutCheckIn).getTime() +
                              nightsNum * 86400000,
                          )
                            .toISOString()
                            .slice(0, 10);
                          const savedRaw =
                            localStorage.getItem("sihhat-web-bookings");
                          const prev = savedRaw ? JSON.parse(savedRaw) : [];
                          const nextEntry = {
                            reference: refCode,
                            booking_id: json.booking_id,
                            order_id: json.order_id,
                            sanatorium_name: activeModal.item.name,
                            status: "PAYMENT_PENDING",
                            amount: Number(json.amount) || 500000,
                            checkIn: checkoutCheckIn,
                            checkOut: checkOutDate,
                            checkout_url: json.checkout_url,
                            placement_mode: checkoutPlacementMode,
                            package_type: checkoutPackageType,
                            guest: {
                              full_name: checkoutGuestName.trim(),
                              phone: cleanedPhone,
                            },
                          };
                          localStorage.setItem(
                            "sihhat-web-bookings",
                            JSON.stringify([
                              nextEntry,
                              ...(Array.isArray(prev) ? prev.slice(0, 19) : []),
                            ]),
                          );
                        } catch {
                          // Ignore storage quota errors
                        }
                        window.open(json.checkout_url, "_blank");
                      } catch (err: any) {
                        setCheckoutError(err.message || "Xatolik yuz berdi");
                      } finally {
                        setCheckoutLoading(false);
                      }
                    }}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "0.84rem",
                          fontWeight: 700,
                          marginBottom: 6,
                        }}
                      >
                        Tanlangan tarif
                      </label>
                      <select
                        className="l-input"
                        value={checkoutSelectedRateId}
                        onChange={(e) =>
                          setCheckoutSelectedRateId(e.target.value)
                        }
                      >
                        {activeModal.item.rate_plans &&
                        activeModal.item.rate_plans.length > 0 ? (
                          activeModal.item.rate_plans.map((rp) => (
                            <option key={rp.id} value={rp.id}>
                              {rp.name} —{" "}
                              {(Number(rp.baseAmount) / 100).toLocaleString(
                                "ru-RU",
                              )}{" "}
                              so‘m / kun
                            </option>
                          ))
                        ) : (
                          <option value="">
                            Asosiy tarif — {activeModal.item.from_amount} so‘m /
                            kun
                          </option>
                        )}
                      </select>
                    </div>

                    {/* Joylashish turi: Butun xona vs 1 kishilik joy (Sherikli / Koyka-o'rin) */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "0.84rem",
                          fontWeight: 700,
                          marginBottom: 6,
                        }}
                      >
                        Joylashish turi (qanday borasiz?)
                      </label>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                          gap: 8,
                        }}
                      >
                        {[
                          {
                            id: "WHOLE_ROOM" as const,
                            title: "🏠 Butun xona",
                            sub: "Oila yoki yakka o‘zingiz",
                          },
                          {
                            id: "BED_MALE" as const,
                            title: "👨 1 kishilik joy",
                            sub: "Erkaklar xonasidan 1 o‘rin",
                          },
                          {
                            id: "BED_FEMALE" as const,
                            title: "👩 1 kishilik joy",
                            sub: "Ayollar xonasidan 1 o‘rin",
                          },
                        ].map((opt) => {
                          const active = checkoutPlacementMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setCheckoutPlacementMode(opt.id)}
                              style={{
                                textAlign: "left",
                                padding: "10px 12px",
                                borderRadius: 12,
                                cursor: "pointer",
                                background: active
                                  ? "var(--l-accent-soft-2)"
                                  : "var(--l-soft)",
                                border: active
                                  ? "1.5px solid var(--l-border-bright)"
                                  : "1px solid var(--l-border)",
                                color: "var(--l-ink)",
                              }}
                            >
                              <strong
                                style={{
                                  display: "block",
                                  fontSize: "0.84rem",
                                  color: active ? "var(--l-neon)" : "var(--l-ink)",
                                }}
                              >
                                {opt.title}
                              </strong>
                              <span
                                style={{
                                  fontSize: "0.74rem",
                                  color: "var(--l-muted)",
                                }}
                              >
                                {opt.sub}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Yo'llanma paketi: Davolanish bilan vs Faqat dam olish */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "0.84rem",
                          fontWeight: 700,
                          marginBottom: 6,
                        }}
                      >
                        Yo‘llanma dasturi
                      </label>
                      <div className="l-form-grid-2">
                        {[
                          {
                            id: "FULL_TREATMENT" as const,
                            label: "🩺 To‘liq davolanish + 3 mahal ovqat",
                          },
                          {
                            id: "RELAX_ONLY" as const,
                            label: "🌲 Faqat dam olish va ovqat (muolajasiz)",
                          },
                        ].map((pkg) => {
                          const active = checkoutPackageType === pkg.id;
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              onClick={() => setCheckoutPackageType(pkg.id)}
                              style={{
                                padding: "9px 12px",
                                borderRadius: 12,
                                cursor: "pointer",
                                fontSize: "0.82rem",
                                fontWeight: 700,
                                textAlign: "left",
                                background: active
                                  ? "var(--l-accent-soft-2)"
                                  : "var(--l-soft)",
                                border: active
                                  ? "1.5px solid var(--l-border-bright)"
                                  : "1px solid var(--l-border)",
                                color: active ? "var(--l-neon)" : "var(--l-ink)",
                              }}
                            >
                              {pkg.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="l-form-grid-2">
                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "0.84rem",
                            fontWeight: 700,
                            marginBottom: 6,
                          }}
                        >
                          Ism va familiya *
                        </label>
                        <input
                          type="text"
                          required
                          className="l-input"
                          value={checkoutGuestName}
                          onChange={(e) => setCheckoutGuestName(e.target.value)}
                          placeholder="Masalan, Mirsaid Ibrohimov"
                        />
                      </div>
                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "0.84rem",
                            fontWeight: 700,
                            marginBottom: 6,
                          }}
                        >
                          Telefon raqam *
                        </label>
                        <input
                          type="tel"
                          required
                          className="l-input"
                          value={checkoutGuestPhone}
                          onChange={(e) =>
                            setCheckoutGuestPhone(e.target.value)
                          }
                          placeholder="+998901234567"
                        />
                      </div>
                    </div>

                    <div className="l-form-grid-dates">
                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "0.84rem",
                            fontWeight: 700,
                            marginBottom: 6,
                          }}
                        >
                          Kelish sanasi *
                        </label>
                        <input
                          type="date"
                          required
                          className="l-input"
                          value={checkoutCheckIn}
                          onChange={(e) => setCheckoutCheckIn(e.target.value)}
                        />
                      </div>
                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "0.84rem",
                            fontWeight: 700,
                            marginBottom: 6,
                          }}
                        >
                          Kunlar soni
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          className="l-input"
                          value={checkoutNights}
                          onChange={(e) =>
                            setCheckoutNights(
                              Math.max(1, parseInt(e.target.value, 10) || 1),
                            )
                          }
                        />
                      </div>
                    </div>

                    {/* Quick nights chips + Live Checkout Summary */}
                    {(() => {
                      const rp = activeModal.item.rate_plans?.find(
                        (r) => r.id === checkoutSelectedRateId,
                      );
                      const daily = rp
                        ? Math.round(Number(rp.baseAmount) / 100)
                        : parseAmountUzs(activeModal.item.from_amount);
                      const total = daily * Math.max(1, checkoutNights);
                      const outStr = (() => {
                        try {
                          return new Date(
                            new Date(checkoutCheckIn).getTime() +
                              Math.max(1, checkoutNights) * 86400000,
                          )
                            .toISOString()
                            .slice(0, 10);
                        } catch {
                          return "";
                        }
                      })();
                      return (
                        <div
                          style={{
                            background: "var(--l-soft)",
                            border: "1px solid var(--l-border-bright)",
                            borderRadius: 14,
                            padding: "0.8rem 1rem",
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          <div className="l-filter-pills">
                            {QUICK_NIGHT_PRESETS.map((n) => (
                              <button
                                key={n}
                                type="button"
                                className={`l-chip-pill ${checkoutNights === n ? "active" : ""}`}
                                onClick={() => setCheckoutNights(n)}
                              >
                                {n} kun
                              </button>
                            ))}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              flexWrap: "wrap",
                              gap: 8,
                              paddingTop: 6,
                              borderTop: "1px solid var(--l-border)",
                            }}
                          >
                            <span style={{ fontSize: "0.8rem", color: "var(--l-muted)" }}>
                              {checkoutCheckIn} → {outStr || "—"} ({checkoutNights} kun)
                            </span>
                            <strong
                              className="font-display"
                              style={{ fontSize: "1.08rem", color: "var(--l-sky)" }}
                            >
                              Jami: {formatUzs(total)}
                            </strong>
                          </div>
                        </div>
                      );
                    })()}

                    <div
                      style={{
                        background: "var(--l-accent-soft)",
                        border: "1px solid var(--l-border)",
                        borderRadius: 14,
                        padding: "0.85rem 1rem",
                        display: "flex",
                        gap: 12,
                        alignItems: "flex-start",
                      }}
                    >
                      <ShieldCheck
                        size={20}
                        style={{
                          color: "var(--l-neon)",
                          flexShrink: 0,
                          marginTop: 2,
                        }}
                      />
                      <div style={{ fontSize: "0.84rem", lineHeight: 1.5 }}>
                        <strong
                          style={{
                            color: "var(--l-neon)",
                            display: "block",
                            marginBottom: 2,
                          }}
                        >
                          Plastik karta raqami talab qilinmaydi
                        </strong>
                        Tugmani bosganingizda to‘lov to‘g‘ridan-to‘g‘ri rasmiy{" "}
                        <strong>TezCheck</strong> sahifasida (Click, Payme,
                        Uzcard / Humo) amalga oshiriladi.
                      </div>
                    </div>

                    {checkoutError && (
                      <div
                        style={{
                          background: "rgba(239, 68, 68, 0.14)",
                          border: "1px solid rgba(239, 68, 68, 0.45)",
                          borderRadius: 12,
                          padding: "0.75rem 1rem",
                          color: "#fca5a5",
                          fontSize: "0.85rem",
                        }}
                      >
                        {checkoutError}
                      </div>
                    )}

                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.8rem",
                        color: "var(--l-muted)",
                        lineHeight: 1.5,
                      }}
                    >
                      To‘lovga o‘tish orqali siz{" "}
                      <button
                        type="button"
                        onClick={() => setActiveModal("oferta")}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "var(--l-neon)",
                          cursor: "pointer",
                          textDecoration: "underline",
                          font: "inherit",
                        }}
                      >
                        Ommaviy oferta
                      </button>
                      ,{" "}
                      <button
                        type="button"
                        onClick={() => setActiveModal("qaytarish")}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "var(--l-neon)",
                          cursor: "pointer",
                          textDecoration: "underline",
                          font: "inherit",
                        }}
                      >
                        Qaytarish shartlari
                      </button>{" "}
                      va{" "}
                      <button
                        type="button"
                        onClick={() => setActiveModal("maxfiylik")}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "var(--l-neon)",
                          cursor: "pointer",
                          textDecoration: "underline",
                          font: "inherit",
                        }}
                      >
                        Maxfiylik siyosati
                      </button>{" "}
                      bilan tanishganingizni tasdiqlaysiz.
                    </p>

                    <button
                      type="submit"
                      disabled={checkoutLoading}
                      className="l-btn-neon"
                      style={{
                        padding: "0.9rem 1.4rem",
                        fontSize: "0.98rem",
                      }}
                    >
                      {checkoutLoading ? (
                        <>
                          <Loader2 size={18} className="l-spin" />
                          <span>TezCheck hisobi yaratilmoqda…</span>
                        </>
                      ) : (
                        <>
                          <span>TezCheck orqali to‘lash</span>
                          <ExternalLink size={18} />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

      {/* 9.3 AI YORDAMCHI CHAT MODAL (With Blinking Robot & TypingDots) */}
      {activeModal === "ai" && (
        <div
          className="l-modal-backdrop"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="l-modal-card"
            style={{ maxWidth: 620, height: 610 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div className="l-neon-ring" style={{ width: 46, height: 46 }}>
                  <div
                    className="l-neon-ring-inner"
                    style={{ width: 38, height: 38 }}
                  >
                    <RobotFaceSvg size={34} />
                  </div>
                </div>
                <div>
                  <h3 className="l-modal-title" style={{ fontSize: "1.08rem" }}>
                    Sihhat AI Yordamchi
                  </h3>
                  <p
                    style={{
                      margin: "2px 0 0",
                      fontSize: "0.78rem",
                      color: "var(--l-muted)",
                    }}
                  >
                    Siz uchun eng to‘g‘ri sanatoriyani tanlab beradi
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div
              className="l-modal-body"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 12,
                flex: 1,
              }}
            >
              {aiChatLog.map((msg, i) => (
                <div
                  key={i}
                  className="l-reveal"
                  style={{
                    alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                    background:
                      msg.role === "user"
                        ? "var(--l-btn-grad)"
                        : "var(--l-accent-soft)",
                    color:
                      msg.role === "user"
                        ? "#ffffff"
                        : "var(--l-ink)",
                    borderRadius: 18,
                    padding: "10px 14px",
                    fontSize: "0.88rem",
                    lineHeight: 1.5,
                    fontWeight: msg.role === "user" ? 700 : 500,
                    border:
                      msg.role === "user" ? "none" : "1px solid var(--l-border)",
                  }}
                >
                  <p style={{ margin: 0 }}>{msg.text}</p>
                  {msg.matchId && (
                    <button
                      type="button"
                      className="l-btn-neon"
                      style={{
                        marginTop: 9,
                        padding: "6px 12px",
                        fontSize: "0.78rem",
                      }}
                      onClick={() => {
                        const target =
                          sanatoriums.find((s) => s.id === msg.matchId) ||
                          FALLBACK_SANATORIUMS[0];
                        if (target) openDetails(target);
                      }}
                    >
                      <span>Sanatoriyani ko‘rish va bron qilish</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              ))}

              {aiThinking && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 14px",
                    borderRadius: 18,
                    background: "var(--l-accent-soft)",
                    border: "1px solid var(--l-border)",
                    fontSize: "0.84rem",
                    color: "var(--l-muted)",
                  }}
                >
                  <TypingDots />
                  <span>AI eng maqbul sanatoriyalarni tahlil qilmoqda…</span>
                </div>
              )}
            </div>

            <div
              style={{
                padding: "0 1.25rem 0.65rem",
                display: "flex",
                gap: 6,
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                className="l-chip-pill"
                onClick={() =>
                  handleSendAiMessage("Zomin sanatoriyasi (5 000 so'm arzon tarif)")
                }
              >
                🏔️ Zomin (5 000 so‘m)
              </button>
              <button
                type="button"
                className="l-chip-pill"
                onClick={() =>
                  handleSendAiMessage("Bel va umurtqa og'rig'i uchun qayer yaxshi?")
                }
              >
                🦴 Bel va bo‘g‘im
              </button>
              <button
                type="button"
                className="l-chip-pill"
                onClick={() =>
                  handleSendAiMessage("Bolalar salomatligi uchun mos sanatoriya")
                }
              >
                👶 Bolalar salomatligi
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendAiMessage();
              }}
              style={{
                padding: "0.75rem 1.25rem 1.25rem",
                display: "flex",
                gap: 8,
                borderTop: "1px solid var(--l-border)",
              }}
            >
              <input
                type="text"
                className="l-input"
                style={{ borderRadius: 9999 }}
                value={aiInputText}
                onChange={(e) => setAiInputText(e.target.value)}
                placeholder="Savolingizni yozing (masalan, bel og'rig'iga nima yaxshi?)..."
              />
              <button
                type="submit"
                className="l-btn-neon"
                aria-label="Yuborish"
                style={{
                  width: 46,
                  height: 46,
                  padding: 0,
                  borderRadius: "50%",
                  flexShrink: 0,
                }}
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 9.4 BRONLARIM TRACKER MODAL */}
      {activeModal === "bookings" && (
        <div
          className="l-modal-backdrop"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="l-modal-card"
            style={{ maxWidth: 520 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3
                className="l-modal-title"
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
                <Calendar size={20} style={{ color: "var(--l-neon)" }} />
                <span>Bronlarimni tekshirish</span>
              </h3>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="l-modal-body">
              <form
                onSubmit={handleLookupBooking}
                style={{
                  display: "flex",
                  gap: 8,
                  marginBottom: "1.25rem",
                }}
              >
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "stretch",
                    borderRadius: 14,
                    border: "1px solid var(--l-border-bright)",
                    background: "var(--l-surface-2, rgba(20, 29, 56, 0.85))",
                    overflow: "hidden",
                  }}
                >
                  {!bookingLookupQuery.trim().startsWith("+") && (
                    <span
                      aria-hidden="true"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        padding: "0 12px",
                        background: "var(--l-accent-soft)",
                        borderRight: "1px solid var(--l-border)",
                        color: "var(--l-accent-bright, #818cf8)",
                        fontWeight: 800,
                        fontSize: "0.88rem",
                        letterSpacing: "0.04em",
                        userSelect: "none",
                      }}
                    >
                      BR-
                    </span>
                  )}
                  <input
                    type="text"
                    required
                    className="l-input"
                    style={{ border: 0, borderRadius: 0, background: "transparent" }}
                    value={bookingLookupQuery}
                    onChange={(e) =>
                      setBookingLookupQuery(
                        e.target.value.replace(/^\s*#?\s*br\s*-\s*(?=\d)/i, ""),
                      )
                    }
                    placeholder="5 xonali raqam (masalan: 48291) yoki +998..."
                  />
                </div>
                <button
                  type="submit"
                  disabled={bookingLookupLoading}
                  className="l-btn-neon"
                  style={{ borderRadius: 14 }}
                >
                  {bookingLookupLoading ? (
                    <Loader2 size={16} className="l-spin" />
                  ) : (
                    <span>Qidirish</span>
                  )}
                </button>
              </form>

              {bookingLookupLoading && (
                <div
                  className="l-shimmer-box"
                  style={{ height: 120, borderRadius: 16 }}
                />
              )}

              {bookingLookupError && (
                <div
                  style={{
                    background: "rgba(239, 68, 68, 0.14)",
                    border: "1px solid rgba(239, 68, 68, 0.45)",
                    borderRadius: 12,
                    padding: "0.75rem 1rem",
                    color: "#fca5a5",
                    fontSize: "0.85rem",
                    marginBottom: "1rem",
                  }}
                >
                  {bookingLookupError}
                </div>
              )}

              {!bookingLookupLoading && bookingLookupResult && (
                <div
                  style={{
                    background: "var(--l-accent-soft)",
                    border: "1px solid var(--l-border-bright)",
                    borderRadius: 18,
                    padding: "1.25rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: "1.05rem" }}>
                      {bookingLookupResult.sanatorium_name || "Sanatoriya"}
                    </strong>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: 99,
                        fontSize: "0.75rem",
                        fontWeight: 800,
                        background:
                          bookingLookupResult.status === "CONFIRMED"
                            ? "var(--l-mint-soft)"
                            : "rgba(251, 191, 36, 0.2)",
                        color:
                          bookingLookupResult.status === "CONFIRMED"
                            ? "var(--l-mint)"
                            : "var(--l-gold)",
                      }}
                    >
                      {bookingLookupResult.status === "CONFIRMED"
                        ? "Tasdiqlangan"
                        : "To'lov kutilmoqda"}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: "4px 0",
                      fontSize: "0.85rem",
                      color: "var(--l-muted)",
                    }}
                  >
                    Bron raqami: <strong>{bookingLookupResult.reference}</strong>
                  </p>
                  <p
                    style={{
                      margin: "4px 0",
                      fontSize: "0.85rem",
                      color: "var(--l-muted)",
                    }}
                  >
                    Sanalar: {bookingLookupResult.checkIn?.slice(0, 10)} —{" "}
                    {bookingLookupResult.checkOut?.slice(0, 10)}
                  </p>
                  <p
                    style={{
                      margin: "4px 0",
                      fontSize: "0.85rem",
                      color: "var(--l-muted)",
                    }}
                  >
                    Joylashish:{" "}
                    <strong>
                      {bookingLookupResult.placement_mode === "BED_MALE"
                        ? "👨 1 kishilik joy (Erkaklar xonasidan 1 o‘rin)"
                        : bookingLookupResult.placement_mode === "BED_FEMALE"
                          ? "👩 1 kishilik joy (Ayollar xonasidan 1 o‘rin)"
                          : "🏠 Butun xona"}
                    </strong>
                  </p>
                  <p
                    style={{
                      margin: "4px 0",
                      fontSize: "0.85rem",
                      color: "var(--l-muted)",
                    }}
                  >
                    Summa:{" "}
                    <strong>
                      {(Number(bookingLookupResult.amount) / 100).toLocaleString(
                        "ru-RU",
                      )}{" "}
                      so‘m
                    </strong>
                  </p>

                  {/* Elektron sanatoriya kundaligi (Kunlik tartib va shaxsiy muolaja eslatmalari) */}
                  <div
                    style={{
                      marginTop: 14,
                      paddingTop: 12,
                      borderTop: "1px solid var(--l-border)",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: "0.88rem",
                        color: "var(--l-neon)",
                        marginBottom: 8,
                      }}
                    >
                      📋 Sanatoriyadagi kunlik tartib va muolaja kundaligi
                    </strong>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                        fontSize: "0.8rem",
                        marginBottom: 10,
                      }}
                    >
                      {DEFAULT_DAILY_SCHEDULE.map((row, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            gap: 8,
                            padding: "5px 8px",
                            borderRadius: 8,
                            background: "rgba(255,255,255,0.03)",
                          }}
                        >
                          <strong style={{ color: "var(--l-neon)", flexShrink: 0 }}>
                            {row.time}
                          </strong>
                          <span>{row.title}</span>
                        </div>
                      ))}
                      {personalNotes.map((note, idx) => (
                        <div
                          key={`pn-${idx}`}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                            padding: "5px 8px",
                            borderRadius: 8,
                            background: "var(--l-accent-soft-2)",
                          }}
                        >
                          <span>🩺 {note}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = personalNotes.filter((_, i) => i !== idx);
                              setPersonalNotes(next);
                              try {
                                localStorage.setItem(
                                  "sihhat-personal-procedure-notes",
                                  JSON.stringify(next),
                                );
                              } catch {}
                            }}
                            style={{
                              background: "none",
                              border: "none",
                              color: "#fca5a5",
                              cursor: "pointer",
                              fontSize: "0.75rem",
                            }}
                          >
                            O‘chirish
                          </button>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input
                        type="text"
                        className="l-input"
                        style={{ padding: "7px 10px", fontSize: "0.8rem" }}
                        placeholder="Shaxsiy muolaja vaqtini yozing (masalan: 10:30 Massaj 12-xona)"
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                      />
                      <button
                        type="button"
                        className="l-filter-pill"
                        onClick={() => {
                          if (!newNoteText.trim()) return;
                          const next = [...personalNotes, newNoteText.trim()];
                          setPersonalNotes(next);
                          setNewNoteText("");
                          try {
                            localStorage.setItem(
                              "sihhat-personal-procedure-notes",
                              JSON.stringify(next),
                            );
                          } catch {}
                        }}
                      >
                        + Qo‘shish
                      </button>
                    </div>
                  </div>

                  {bookingLookupResult.status === "PAYMENT_PENDING" && (
                    <button
                      type="button"
                      className="l-btn-neon"
                      style={{ marginTop: 12, width: "100%" }}
                      onClick={() => {
                        const target =
                          sanatoriums[0] || FALLBACK_SANATORIUMS[0];
                        openCheckout(target);
                      }}
                    >
                      <CreditCard size={16} />
                      <span>TezCheck orqali to‘lash</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 9.5 ALOQA MODAL */}
      {activeModal === "contact" && (
        <div
          className="l-modal-backdrop"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="l-modal-card"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <h3 className="l-modal-title">Bog‘lanish va qo‘llab-quvvatlash</h3>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div
              className="l-modal-body"
              style={{ display: "flex", flexDirection: "column", gap: 16 }}
            >
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div className="l-glyph-tile">
                  <Phone size={20} />
                </div>
                <div>
                  <div style={{ fontSize: "0.8rem", color: "var(--l-muted)" }}>
                    Yagona call-markaz (24/7):
                  </div>
                  <a
                    href="tel:+998882952028"
                    style={{
                      fontSize: "1.05rem",
                      fontWeight: 800,
                      color: "var(--l-neon)",
                      textDecoration: "none",
                    }}
                  >
                    +998 88 295 20 28
                  </a>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div className="l-glyph-tile">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <div style={{ fontSize: "0.8rem", color: "var(--l-muted)" }}>
                    Telegram operator:
                  </div>
                  <strong style={{ fontSize: "1.02rem" }}>
                    @sihhat_support_bot
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div className="l-glyph-tile">
                  <MapPin size={20} />
                </div>
                <div>
                  <div style={{ fontSize: "0.8rem", color: "var(--l-muted)" }}>
                    Bosh ofis:
                  </div>
                  <span style={{ fontSize: "0.9rem" }}>
                    Toshkent shahri, Shayxontohur tumani, Navoiy ko‘chasi 11A
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9.6 KIRISH MODAL (Foydalanuvchi Email OTP + Boshqaruv panellari) */}
      {activeModal === "login" && (
        <div
          className="l-modal-backdrop"
          onClick={() => !otpBusy && setActiveModal(null)}
        >
          <div
            className="l-modal-card"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {loginStep !== "choose" && (
                  <button
                    type="button"
                    className="l-modal-close"
                    aria-label="Orqaga"
                    disabled={otpBusy}
                    onClick={() => {
                      setOtpError("");
                      setLoginStep(loginStep === "otp" ? "email" : "choose");
                    }}
                  >
                    <ChevronLeft size={19} />
                  </button>
                )}
                <h3 className="l-modal-title">
                  {loginStep === "choose"
                    ? "Tizimga kirish"
                    : loginStep === "email"
                      ? "Foydalanuvchi kirishi"
                      : "Emailni tasdiqlash"}
                </h3>
              </div>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={() => !otpBusy && setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            {loginStep === "choose" && (
              <div
                className="l-modal-body"
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <p
                  style={{
                    margin: 0,
                    color: "var(--l-muted)",
                    fontSize: "0.9rem",
                  }}
                >
                  Kim sifatida tizimga kirishni xohlaysiz?
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setOtpError("");
                    setLoginStep("email");
                  }}
                  className="l-btn-neon"
                  style={{
                    padding: "0.95rem 1.25rem",
                    fontSize: "0.98rem",
                    justifyContent: "space-between",
                    width: "100%",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                    <User size={19} />
                    <span style={{ textAlign: "left", lineHeight: 1.25 }}>
                      <strong style={{ display: "block", fontSize: "1rem" }}>
                        Foydalanuvchi
                      </strong>
                      <span style={{ fontSize: "0.76rem", opacity: 0.9, fontWeight: 600 }}>
                        Email orqali kirish va sanatoriya bron qilish
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={17} />
                </button>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    margin: "4px 0 2px",
                    fontSize: "0.75rem",
                    color: "var(--l-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    fontWeight: 700,
                  }}
                >
                  <span style={{ flex: 1, height: 1, background: "var(--l-border)" }} />
                  <span>Boshqaruv panellari</span>
                  <span style={{ flex: 1, height: 1, background: "var(--l-border)" }} />
                </div>

                <a
                  href="/hamkorlar"
                  className="l-btn-ghost"
                  style={{
                    padding: "0.8rem 1.2rem",
                    justifyContent: "space-between",
                    fontSize: "0.92rem",
                  }}
                >
                  <span>Hamkorlar paneli (Direktor & Resepshn)</span>
                  <ArrowRight size={16} />
                </a>

                <a
                  href="/superadmin"
                  className="l-btn-ghost"
                  style={{
                    padding: "0.8rem 1.2rem",
                    justifyContent: "space-between",
                    fontSize: "0.92rem",
                  }}
                >
                  <span>Superadmin paneli (Platforma)</span>
                  <ArrowRight size={16} />
                </a>

                <button
                  type="button"
                  className="l-btn-ghost"
                  onClick={() => setActiveModal("hamkor")}
                  style={{
                    padding: "0.72rem 1.2rem",
                    justifyContent: "center",
                    fontSize: "0.86rem",
                  }}
                >
                  <span>Hamkor shartlari bilan tanishish</span>
                </button>
              </div>
            )}

            {loginStep === "email" && (
              <form
                onSubmit={handleRequestEmailOtp}
                className="l-modal-body"
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                {pendingBookingIntent && (
                  <div
                    style={{
                      padding: "10px 14px",
                      borderRadius: 14,
                      background: "var(--l-accent-soft)",
                      border: "1px solid var(--l-border-bright)",
                      fontSize: "0.84rem",
                      color: "var(--l-ink)",
                    }}
                  >
                    🏨 <strong>«{pendingBookingIntent.item.name}»</strong> ni bron qilish uchun email orqali shaxsiy hisobingizga kiring.
                  </div>
                )}

                <div style={{ textAlign: "center", padding: "4px 0" }}>
                  <div
                    className="l-neon-ring"
                    style={{ width: 64, height: 64, margin: "0 auto 10px" }}
                  >
                    <div
                      className="l-neon-ring-inner"
                      style={{ width: 56, height: 56, padding: 6 }}
                    >
                      <img
                        src="/branding/sihhat-logo.png"
                        alt="Sihhat.uz"
                        onError={safeLogoFallback}
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    </div>
                  </div>
                  <h4 style={{ margin: "0 0 4px", fontSize: "1.18rem" }}>
                    Xush kelibsiz!
                  </h4>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--l-muted)", lineHeight: 1.5 }}>
                    Elektron pochtangizni kiriting. Pochtangizga yuboriladigan 6 xonali kod bilan hisobingiz avtomatik yaratiladi va bron qila olasiz.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="sihhat-customer-email"
                    style={{
                      display: "block",
                      fontSize: "0.84rem",
                      fontWeight: 700,
                      marginBottom: 6,
                    }}
                  >
                    Elektron pochta (Email) *
                  </label>
                  <div style={{ position: "relative" }}>
                    <Mail
                      size={17}
                      style={{
                        position: "absolute",
                        left: 14,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "var(--l-neon)",
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      id="sihhat-customer-email"
                      type="email"
                      required
                      autoFocus
                      autoComplete="email"
                      className="l-input"
                      style={{ paddingLeft: 40 }}
                      value={otpEmail}
                      onChange={(e) => {
                        setOtpEmail(e.target.value);
                        if (otpError) setOtpError("");
                      }}
                      placeholder="foydalanuvchi@mail.uz"
                    />
                  </div>
                </div>

                {otpError && (
                  <div
                    role="alert"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "rgba(239, 68, 68, 0.14)",
                      border: "1px solid rgba(239, 68, 68, 0.45)",
                      color: "#fca5a5",
                      fontSize: "0.84rem",
                    }}
                  >
                    {otpError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={otpBusy}
                  className="l-btn-neon"
                  style={{ padding: "0.88rem 1.3rem", fontSize: "0.95rem" }}
                >
                  {otpBusy ? (
                    <>
                      <Loader2 size={18} className="l-spin" />
                      <span>Kod yuborilmoqda…</span>
                    </>
                  ) : (
                    <>
                      <span>Tasdiqlash kodini yuborish</span>
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </form>
            )}

            {loginStep === "otp" && (
              <form
                onSubmit={handleVerifyEmailOtp}
                className="l-modal-body"
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <div style={{ textAlign: "center" }}>
                  <div
                    className="l-glyph-tile solid"
                    style={{ width: 56, height: 56, margin: "0 auto 10px", borderRadius: 18 }}
                  >
                    <Mail size={26} />
                  </div>
                  <h4 style={{ margin: "0 0 4px", fontSize: "1.18rem" }}>
                    Tasdiqlash kodi yuborildi
                  </h4>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--l-muted)" }}>
                    6 xonali kod quyidagi elektron pochtaga yuborildi:
                  </p>
                  <strong
                    style={{
                      display: "block",
                      marginTop: 4,
                      fontSize: "0.95rem",
                      color: "var(--l-sky)",
                    }}
                  >
                    {otpEmail.trim().toLowerCase()}
                  </strong>
                </div>

                {otpDemoCode && (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpCode(otpDemoCode);
                      handleVerifyEmailOtp(undefined, otpDemoCode);
                    }}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 12,
                      background: "var(--l-mint-soft)",
                      border: "1px dashed var(--l-mint)",
                      color: "var(--l-mint)",
                      fontSize: "0.82rem",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    🧪 Lokal muhit kodi: {otpDemoCode} (bosib to‘ldiring)
                  </button>
                )}

                <div>
                  <label
                    htmlFor="sihhat-customer-otp"
                    style={{
                      display: "block",
                      fontSize: "0.84rem",
                      fontWeight: 700,
                      marginBottom: 6,
                      textAlign: "center",
                    }}
                  >
                    6 xonali kodni kiriting
                  </label>
                  <input
                    id="sihhat-customer-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    autoFocus
                    autoComplete="one-time-code"
                    className="l-input cw-otp-input"
                    value={otpCode}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setOtpCode(digits);
                      if (otpError) setOtpError("");
                      if (digits.length === 6 && !otpBusy) {
                        handleVerifyEmailOtp(undefined, digits);
                      }
                    }}
                    placeholder="000000"
                  />
                </div>

                {otpError && (
                  <div
                    role="alert"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "rgba(239, 68, 68, 0.14)",
                      border: "1px solid rgba(239, 68, 68, 0.45)",
                      color: "#fca5a5",
                      fontSize: "0.84rem",
                    }}
                  >
                    {otpError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={otpBusy || otpCode.length !== 6}
                  className="l-btn-neon"
                  style={{ padding: "0.88rem 1.3rem", fontSize: "0.95rem" }}
                >
                  {otpBusy ? (
                    <>
                      <Loader2 size={18} className="l-spin" />
                      <span>Tasdiqlanmoqda…</span>
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      <span>Tasdiqlash va hisobga kirish</span>
                    </>
                  )}
                </button>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                    fontSize: "0.82rem",
                  }}
                >
                  <button
                    type="button"
                    disabled={otpBusy || otpCooldown > 0}
                    onClick={() => handleRequestEmailOtp()}
                    style={{
                      background: "none",
                      border: 0,
                      padding: 0,
                      color: otpCooldown > 0 ? "var(--l-muted)" : "var(--l-neon)",
                      fontWeight: 700,
                      cursor: otpCooldown > 0 ? "default" : "pointer",
                      font: "inherit",
                    }}
                  >
                    {otpCooldown > 0
                      ? `Kodni qayta yuborish (${otpCooldown} s)`
                      : "Kodni qayta yuborish"}
                  </button>

                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={() => {
                      setOtpError("");
                      setLoginStep("email");
                    }}
                    style={{
                      background: "none",
                      border: 0,
                      padding: 0,
                      color: "var(--l-muted)",
                      textDecoration: "underline",
                      cursor: "pointer",
                      font: "inherit",
                    }}
                  >
                    Emailni o‘zgartirish
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 9.6.1 DOWNLOAD & iOS INSTALL MODAL */}
      {activeModal === "download" && (
        <div
          className="l-modal-backdrop"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="l-modal-card"
            style={{ maxWidth: 540 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <div>
                <h3 className="l-modal-title">
                  Sihhat.uz ilovasini o‘rnatish (Android va iOS)
                </h3>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "0.84rem",
                    color: "var(--l-muted)",
                  }}
                >
                  Barcha telefonlar uchun qulay o‘rnatish yo‘riqnomasi
                </p>
              </div>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div
              className="l-modal-body"
              style={{ display: "flex", flexDirection: "column", gap: 16 }}
            >
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: 16,
                  background: "var(--l-accent-soft)",
                  border: "1px solid var(--l-border-bright)",
                }}
              >
                <h4 style={{ margin: "0 0 8px", color: "var(--l-neon)" }}>
                  🤖 Android telefonlar uchun (Universal .APK · v0.2.10)
                </h4>
                <p
                  style={{
                    margin: "0 0 12px",
                    fontSize: "0.86rem",
                    color: "var(--l-muted)",
                    lineHeight: 1.5,
                  }}
                >
                  Samsung, Xiaomi, Redmi, Poco, Honor, Huawei, Oppo, Vivo va
                  barcha Android 7.0+ (32-bit va 64-bit) telefonlariga birdek
                  o‘rnatiladi. Agar avvalgi test versiya o‘rnatilgan bo‘lsa va
                  yangilanishda xato bersa, eski ilovani o‘chirib yangisini
                  o‘rnating.
                </p>
                <a
                  href="/api/download/apk"
                  download="sihhat-uz.apk"
                  className="l-btn-neon"
                  style={{ width: "100%", padding: "0.75rem 1.2rem" }}
                >
                  <Download size={17} />
                  <span>Android APK yuklab olish (v0.2.10)</span>
                </a>
              </div>

              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: 16,
                  background: "var(--l-soft)",
                  border: "1px solid var(--l-border)",
                }}
              >
                <h4 style={{ margin: "0 0 8px" }}>
                  🍎 iOS (iPhone / iPad) — App Store’siz o‘rnatish (PWA)
                </h4>
                <ol
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    fontSize: "0.86rem",
                    color: "var(--l-muted)",
                    lineHeight: 1.6,
                  }}
                >
                  <li>
                    iPhone’da <strong>Safari</strong> brauzeridan{" "}
                    <strong>sihhat.uz</strong> saytini oching.
                  </li>
                  <li>
                    Pastki paneldagi <strong>Ulashish (Share / Поделиться)</strong>{" "}
                    tugmasini bosing.
                  </li>
                  <li>
                    Ro‘yxatdan{" "}
                    <strong>
                      «Asosiy ekranga qo‘shish» (Add to Home Screen / На экран
                      «Домой»)
                    </strong>{" "}
                    bandini tanlang va <strong>Qo‘shish (Add)</strong> tugmasini
                    bosing.
                  </li>
                  <li>
                    iPhone ekranida <strong>Sihhat.uz</strong> ilovasi paydo
                    bo‘ladi va to‘liq ekranda ishlaydi!
                  </li>
                </ol>
              </div>
            </div>
            <div className="l-modal-footer">
              <button
                type="button"
                className="l-btn-ghost"
                onClick={() => setActiveModal(null)}
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9.7 LEGAL MODALS (HAMKOR, OFERTA, MAXFIYLIK, QAYTARISH, AI VA CHAT) */}
      {activeModal === "hamkor" && (
        <div
          className="l-modal-backdrop"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="l-modal-card"
            style={{ maxWidth: 760 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <div>
                <h3 className="l-modal-title">
                  Sihhat.uz · Hamkorlik nizomi va shartlari
                </h3>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "0.82rem",
                    color: "var(--l-muted)",
                  }}
                >
                  Amaldagi tahrir: {PARTNER_TERMS_VERSION} ·{" "}
                  {PARTNER_TERMS_SECTIONS.length} bo‘lim · Bron komissiyasi 0%
                </p>
              </div>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body">
              {PARTNER_TERMS_SECTIONS.map((rule) => (
                <section
                  key={rule.id}
                  style={{
                    marginBottom: 16,
                    paddingBottom: 14,
                    borderBottom: "1px solid var(--l-border)",
                  }}
                >
                  <h4 style={{ margin: "0 0 6px" }}>
                    {rule.number}. {rule.title}
                  </h4>
                  <p style={{ margin: "0 0 8px", color: "var(--l-muted)" }}>
                    {rule.summary}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {rule.items.map((item) => (
                      <li key={item} style={{ marginBottom: 4 }}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="l-modal-footer">
              <a href="/hamkorlar/partner-terms" className="l-btn-ghost">
                <span>Hamkor panelida ochish</span>
                <ArrowRight size={16} />
              </a>
              <button
                type="button"
                className="l-btn-neon"
                onClick={() => setActiveModal(null)}
              >
                Tushunarli
              </button>
            </div>
          </div>
        </div>
      )}
      {(activeModal === "oferta" ||
        activeModal === "maxfiylik" ||
        activeModal === "qaytarish" ||
        activeModal === "ai-qoidalar") &&
        (() => {
          const policyKey: UserPolicyKey =
            activeModal === "ai-qoidalar" ? "ai" : activeModal;
          const doc = getUserPolicyDoc(policyKey);
          return (
            <div
              className="l-modal-backdrop"
              onClick={() => setActiveModal(null)}
            >
              <div
                className="l-modal-card"
                style={{ maxWidth: 760 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="l-modal-header">
                  <div>
                    <h3 className="l-modal-title">{doc.title}</h3>
                    <p
                      style={{
                        margin: "4px 0 0",
                        fontSize: "0.82rem",
                        color: "var(--l-muted)",
                      }}
                    >
                      Amaldagi tahrir: {USER_TERMS_VERSION} · {doc.sections.length}{" "}
                      bo‘lim
                    </p>
                  </div>
                  <button
                    type="button"
                    className="l-modal-close"
                    aria-label="Yopish"
                    onClick={() => setActiveModal(null)}
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="l-modal-body">
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 8,
                      marginBottom: 14,
                    }}
                  >
                    {USER_TERMS_DOCS.map((tab) => {
                      const nextModal =
                        tab.id === "ai" ? "ai-qoidalar" : tab.id;
                      const isActive = tab.id === policyKey;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveModal(nextModal)}
                          className={isActive ? "l-btn-neon" : "l-btn-ghost"}
                          style={{
                            padding: "0.45rem 0.85rem",
                            fontSize: "0.82rem",
                          }}
                        >
                          {tab.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                  <p
                    style={{
                      margin: "0 0 16px",
                      color: "var(--l-muted)",
                    }}
                  >
                    {doc.subtitle}
                  </p>
                  {doc.sections.map((rule) => (
                    <section
                      key={rule.id}
                      style={{
                        marginBottom: 16,
                        paddingBottom: 14,
                        borderBottom: "1px solid var(--l-border)",
                      }}
                    >
                      <h4 style={{ margin: "0 0 6px" }}>
                        {rule.number}. {rule.title}
                      </h4>
                      <p
                        style={{
                          margin: "0 0 8px",
                          color: "var(--l-muted)",
                        }}
                      >
                        {rule.summary}
                      </p>
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {rule.items.map((item) => (
                          <li key={item} style={{ marginBottom: 4 }}>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                  <p
                    style={{
                      margin: "8px 0 0",
                      fontSize: "0.82rem",
                      color: "var(--l-muted)",
                    }}
                  >
                    Aloqa va murojaat: +998 88 295 20 28 · Telegram:
                    @sihhat_support_bot · Toshkent shahri, Shayxontohur tumani,
                    Navoiy ko‘chasi 11A.
                  </p>
                </div>
                <div className="l-modal-footer">
                  <button
                    type="button"
                    className="l-btn-ghost"
                    onClick={() => setActiveModal("hamkor")}
                  >
                    Hamkor shartlari
                  </button>
                  <button
                    type="button"
                    className="l-btn-neon"
                    onClick={() => setActiveModal(null)}
                  >
                    Tushunarli
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* 9.8 POPUP AD MODAL (From /api/catalog/ads) */}
      {activePopupAd && (
        <div
          className="l-modal-backdrop"
          onClick={closePopupAd}
          style={{ zIndex: 10000 }}
        >
          <div
            className="l-modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 480, padding: "1.5rem" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.75rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--l-neon)",
                }}
              >
                Maxsus taklif
              </span>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={closePopupAd}
              >
                <X size={18} />
              </button>
            </div>

            {activePopupAd.image_asset_id && (
              <div
                style={{
                  width: "100%",
                  maxHeight: 220,
                  overflow: "hidden",
                  borderRadius: 16,
                  marginBottom: "1rem",
                  border: "1px solid var(--l-border)",
                }}
              >
                <img
                  src={`/api/media/${activePopupAd.image_asset_id}`}
                  alt={activePopupAd.title}
                  onError={safeFallbackImage}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
            )}

            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 0.5rem" }}>
              {activePopupAd.title}
            </h3>

            {activePopupAd.text && (
              <p
                style={{
                  color: "var(--l-muted)",
                  fontSize: "0.94rem",
                  lineHeight: 1.5,
                  margin: "0 0 1rem",
                }}
              >
                {activePopupAd.text}
              </p>
            )}

            {activePopupAd.has_discount && (
              <div
                style={{
                  display: "inline-block",
                  background: "var(--l-mint-soft)",
                  color: "var(--l-mint)",
                  padding: "0.35rem 0.85rem",
                  borderRadius: 99,
                  fontSize: "0.84rem",
                  fontWeight: 800,
                  marginBottom: "1rem",
                }}
              >
                Chegirma: {activePopupAd.discount_percent}%{" "}
                {activePopupAd.discount_text
                  ? `· ${activePopupAd.discount_text}`
                  : ""}
              </div>
            )}

            <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.35rem" }}>
              <button
                type="button"
                className="l-btn-neon"
                style={{ flex: 1, padding: "0.75rem 1rem" }}
                onClick={() => {
                  handleAdClick(activePopupAd);
                  closePopupAd();
                }}
              >
                Batafsil ko‘rish
              </button>
              <button
                type="button"
                className="l-btn-ghost"
                onClick={closePopupAd}
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9.9 SIDE-BY-SIDE SANATORIUM COMPARE MODAL */}
      {activeModal === "compare" && comparedSanatoriums.length > 0 && (
        <div
          className="l-modal-backdrop"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="l-modal-card"
            style={{ maxWidth: 960 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="l-modal-header">
              <div>
                <h3
                  className="l-modal-title"
                  style={{ display: "flex", alignItems: "center", gap: 8 }}
                >
                  <Scale size={20} style={{ color: "var(--l-sky)" }} />
                  <span>Sanatoriyalarni taqqoslash ({comparedSanatoriums.length} ta)</span>
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--l-muted)" }}>
                  Narx, reyting, davolash yo‘nalishlari va qulayliklarni yonma-yon solishtiring
                </p>
              </div>
              <button
                type="button"
                className="l-modal-close"
                aria-label="Yopish"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="l-modal-body" style={{ overflowX: "auto" }}>
              {(() => {
                const minPrice = Math.min(
                  ...comparedSanatoriums.map((s) => parseAmountUzs(s.from_amount) || Infinity),
                );
                const maxRating = Math.max(
                  ...comparedSanatoriums.map((s) => Number(s.rating || 0)),
                );
                return (
                  <table className="l-compare-table">
                    <thead>
                      <tr>
                        <th>Mezon</th>
                        {comparedSanatoriums.map((s) => (
                          <th key={s.id} style={{ width: "auto", background: "transparent", color: "var(--l-ink)" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                              <strong style={{ fontSize: "0.95rem" }}>{s.name}</strong>
                              <button
                                type="button"
                                className="l-modal-close"
                                style={{ width: 28, height: 28 }}
                                aria-label="Olib tashlash"
                                onClick={() => setCompareIds((prev) => prev.filter((id) => id !== s.id))}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th>Kunlik narx</th>
                        {comparedSanatoriums.map((s) => {
                          const p = parseAmountUzs(s.from_amount);
                          const isBest = comparedSanatoriums.length > 1 && p === minPrice;
                          return (
                            <td key={s.id}>
                              <strong style={{ color: "var(--l-sky)", fontSize: "0.95rem" }}>
                                {s.from_amount} so‘m
                              </strong>
                              {isBest && <span className="l-best-badge">Eng hamyonbop</span>}
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <th>Reyting</th>
                        {comparedSanatoriums.map((s) => {
                          const r = Number(s.rating || 4.8);
                          const isBest = comparedSanatoriums.length > 1 && r === maxRating;
                          return (
                            <td key={s.id}>
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 800 }}>
                                <Star size={14} fill="#fbbf24" color="#fbbf24" />
                                {r.toFixed(1)}
                              </span>
                              {isBest && <span className="l-best-badge">Top reyting</span>}
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <th>Hudud</th>
                        {comparedSanatoriums.map((s) => (
                          <td key={s.id}>{s.region}</td>
                        ))}
                      </tr>
                      <tr>
                        <th>Davolash yo‘nalishlari</th>
                        {comparedSanatoriums.map((s) => (
                          <td key={s.id}>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                              {detectHealthBadges(s).map((b, i) => (
                                <span key={i} className="l-amenity-tag health">
                                  {b}
                                </span>
                              ))}
                            </div>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th>Ovqatlanish</th>
                        {comparedSanatoriums.map((s) => (
                          <td key={s.id}>{s.meals}</td>
                        ))}
                      </tr>
                      <tr>
                        <th>Tibbiy xizmatlar</th>
                        {comparedSanatoriums.map((s) => (
                          <td key={s.id} style={{ color: "var(--l-muted)" }}>
                            {s.services.slice(0, 4).join(", ")}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th>Qulayliklar</th>
                        {comparedSanatoriums.map((s) => (
                          <td key={s.id} style={{ color: "var(--l-muted)" }}>
                            {s.amenities.slice(0, 4).join(", ")}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th>Amal</th>
                        {comparedSanatoriums.map((s) => (
                          <td key={s.id}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <button
                                type="button"
                                className="l-btn-neon"
                                style={{ padding: "6px 12px", fontSize: "0.78rem" }}
                                onClick={() => openCheckout(s)}
                              >
                                Bron qilish
                              </button>
                              <button
                                type="button"
                                className="l-btn-ghost"
                                style={{ padding: "6px 12px", fontSize: "0.78rem" }}
                                onClick={() => openDetails(s)}
                              >
                                Batafsil
                              </button>
                            </div>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                );
              })()}
            </div>
            <div className="l-modal-footer">
              <button
                type="button"
                className="l-btn-ghost"
                onClick={() => {
                  setCompareIds([]);
                  setActiveModal(null);
                }}
              >
                Ro‘yxatni tozalash
              </button>
              <button
                type="button"
                className="l-btn-neon"
                onClick={() => setActiveModal(null)}
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Compare Dock Bar */}
      {comparedSanatoriums.length > 0 && activeModal !== "compare" && (
        <div className="l-compare-dock" role="region" aria-label="Tanlangan sanatoriyalarni taqqoslash">
          <div className="l-compare-items-mini">
            {comparedSanatoriums.map((s) => (
              <span key={s.id} className="l-compare-pill">
                <img src={resolvePrimaryPhoto(s)} alt={s.name} onError={safeFallbackImage} />
                <span>{s.name}</span>
                <button
                  type="button"
                  aria-label={`${s.name} ni olib tashlash`}
                  onClick={() => setCompareIds((prev) => prev.filter((id) => id !== s.id))}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="l-btn-neon"
              style={{ padding: "0.48rem 1rem", fontSize: "0.8rem" }}
              onClick={() => setActiveModal("compare")}
            >
              <Scale size={14} />
              <span>Solishtirish ({comparedSanatoriums.length}/3)</span>
            </button>
            <button
              type="button"
              className="l-modal-close"
              style={{ width: 32, height: 32, borderRadius: "50%" }}
              title="Taqqoslashni tozalash"
              aria-label="Taqqoslashni tozalash"
              onClick={() => setCompareIds([])}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Floating Scroll-to-Top Button */}
      {showScrollTop && !activeModal && (
        <button
          type="button"
          className="l-scroll-top-btn"
          aria-label="Sahifa yuqorisiga qaytish"
          title="Yuqoriga qaytish"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ArrowUp size={18} />
        </button>
      )}

      {/* Crisp Toast Notification */}
      {toastMessage && (
        <div className="l-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#34d399" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
