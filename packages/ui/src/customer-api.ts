export interface CustomerUser {
  id: string;
  publicId?: number | null;
  kind: "CUSTOMER";
  name: string;
  phone?: string | null;
  email?: string | null;
  login?: string | null;
  avatarUrl?: string | null;
  must_change_password?: boolean;
}

export interface CustomerAuthState {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  refreshExpiresAt: string;
  sessionId?: string;
  user: CustomerUser;
}

export class CustomerApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: unknown = null,
  ) {
    super(message);
  }
}

const STORAGE_KEY = "sihhat-customer-web-session";
const listeners = new Set<(session: CustomerAuthState | null) => void>();
const pendingIdempotencyKeys = new Map<string, string>();
let activeRefreshPromise: Promise<CustomerAuthState | null> | null = null;

export function detectCustomerWebDevice(): string | null {
  if (typeof navigator === "undefined") return null;
  try {
    const ua = navigator.userAgent || "";
    const browser = /Edg\//i.test(ua)
      ? "Edge"
      : /OPR\/|Opera/i.test(ua)
        ? "Opera"
        : /YaBrowser\//i.test(ua)
          ? "Yandex Browser"
          : /SamsungBrowser\//i.test(ua)
            ? "Samsung Browser"
            : /Firefox\//i.test(ua)
              ? "Firefox"
              : /Chrome\//i.test(ua)
                ? "Chrome"
                : /Safari\//i.test(ua)
                  ? "Safari"
                  : "Brauzer";
    let os = "Veb";
    if (/iPad/i.test(ua)) os = "iPad (iOS)";
    else if (/iPhone/i.test(ua)) os = "iPhone (iOS)";
    else if (/Android/i.test(ua)) {
      const m = /Android\s+[\d.]+;\s*([^;)]+?)(?:\s+Build\/|\))/i.exec(ua);
      const model = m?.[1]?.trim().slice(0, 32);
      os = model && !/^K$|^wv$/i.test(model) ? `Android (${model})` : "Android";
    } else if (/Windows/i.test(ua)) os = "Windows";
    else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
    else if (/Linux/i.test(ua)) os = "Linux";
    return `${browser} · ${os} (sihhat.uz)`.slice(0, 110);
  } catch {
    return null;
  }
}

export function loadCustomerSession(): CustomerAuthState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomerAuthState>;
    if (
      !parsed ||
      typeof parsed.accessToken !== "string" ||
      typeof parsed.refreshToken !== "string" ||
      !parsed.user ||
      parsed.user.kind !== "CUSTOMER"
    ) {
      return null;
    }
    if (parsed.refreshExpiresAt) {
      const exp = Date.parse(parsed.refreshExpiresAt);
      if (Number.isFinite(exp) && exp <= Date.now()) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
    }
    return parsed as CustomerAuthState;
  } catch {
    return null;
  }
}

export function saveCustomerSession(session: CustomerAuthState | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
  for (const listener of listeners) {
    try {
      listener(session);
    } catch {
      // Listener errors should not break state propagation
    }
  }
}

export function subscribeCustomerSession(
  listener: (session: CustomerAuthState | null) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function mapRawAuthResponse(raw: any): CustomerAuthState {
  const user: CustomerUser = {
    id: String(raw.user?.id || ""),
    publicId:
      typeof raw.user?.publicId === "number"
        ? raw.user.publicId
        : typeof raw.user?.public_id === "number"
          ? raw.user.public_id
          : null,
    kind: "CUSTOMER",
    name: String(raw.user?.name || "Mijoz"),
    phone: raw.user?.phone ?? null,
    email:
      raw.user?.email ??
      (typeof raw.user?.login === "string" && raw.user.login.includes("@")
        ? raw.user.login
        : null),
    login: raw.user?.login ?? null,
    avatarUrl: raw.user?.avatarUrl ?? raw.user?.avatar_url ?? null,
    must_change_password: Boolean(raw.user?.must_change_password),
  };
  return {
    accessToken: String(raw.access_token),
    refreshToken: String(raw.refresh_token),
    expiresAt: String(
      raw.expires_at || new Date(Date.now() + 30 * 60_000).toISOString(),
    ),
    refreshExpiresAt: String(
      raw.refresh_expires_at ||
        new Date(Date.now() + 30 * 86400_000).toISOString(),
    ),
    sessionId: raw.session_id ? String(raw.session_id) : undefined,
    user,
  };
}

export interface EmailOtpChallenge {
  challenge_id: string;
  expires_at: string;
  resend_after: number;
  demo_code?: string;
}

export async function requestCustomerEmailOtp(
  email: string,
): Promise<EmailOtpChallenge> {
  const cleanEmail = email.trim().toLowerCase();
  const deviceLabel = detectCustomerWebDevice();
  let res: Response;
  try {
    res = await fetch("/api/auth/customer/otp/request", {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(deviceLabel ? { "X-Device-Label": deviceLabel } : {}),
      },
      body: JSON.stringify({ email: cleanEmail }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new CustomerApiError(
      0,
      "NETWORK_ERROR",
      "Server bilan aloqa uzildi. Internetni tekshirib qayta urinib ko‘ring.",
    );
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new CustomerApiError(
      res.status,
      body?.code || "OTP_REQUEST_FAILED",
      body?.message || "Emailga tasdiqlash kodini yuborishda xatolik yuz berdi.",
      body?.details,
    );
  }
  return body as EmailOtpChallenge;
}

export async function verifyCustomerEmailOtp(
  challengeId: string,
  code: string,
): Promise<CustomerAuthState> {
  const cleanCode = code.trim();
  const deviceLabel = detectCustomerWebDevice();
  let res: Response;
  try {
    res = await fetch("/api/auth/customer/otp/verify", {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(deviceLabel ? { "X-Device-Label": deviceLabel } : {}),
      },
      body: JSON.stringify({ challenge_id: challengeId, code: cleanCode }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new CustomerApiError(
      0,
      "NETWORK_ERROR",
      "Server bilan aloqa uzildi. Qayta urinib ko‘ring.",
    );
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new CustomerApiError(
      res.status,
      body?.code || "OTP_INVALID",
      body?.message || "Tasdiqlash kodi xato yoki muddati tugagan.",
      body?.details,
    );
  }
  if (!body?.user || body.user.kind !== "CUSTOMER") {
    throw new CustomerApiError(
      403,
      "CUSTOMER_AUTH_ONLY",
      "Ushbu hisob mijoz profili emas.",
    );
  }
  const session = mapRawAuthResponse(body);
  saveCustomerSession(session);
  return session;
}

export async function refreshCustomerSession(): Promise<CustomerAuthState | null> {
  if (activeRefreshPromise) return activeRefreshPromise;
  activeRefreshPromise = (async () => {
    const current = loadCustomerSession();
    if (!current?.refreshToken) {
      saveCustomerSession(null);
      return null;
    }
    const deviceLabel = detectCustomerWebDevice();
    try {
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          ...(deviceLabel ? { "X-Device-Label": deviceLabel } : {}),
        },
        body: JSON.stringify({ refresh_token: current.refreshToken }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          saveCustomerSession(null);
        }
        return null;
      }
      const body = await res.json().catch(() => null);
      if (!body?.access_token || !body?.refresh_token || body?.user?.kind !== "CUSTOMER") {
        saveCustomerSession(null);
        return null;
      }
      const next = mapRawAuthResponse(body);
      saveCustomerSession(next);
      return next;
    } catch {
      return current;
    } finally {
      activeRefreshPromise = null;
    }
  })();
  return activeRefreshPromise;
}

export async function customerApi<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
  retry = true,
): Promise<T> {
  let session = loadCustomerSession();
  if (!session?.accessToken) {
    throw new CustomerApiError(
      401,
      "UNAUTHENTICATED",
      "Davom etish uchun email orqali hisobingizga kiring.",
    );
  }

  // Proactively refresh if access token already passed expiry
  const expMs = Date.parse(session.expiresAt);
  if (retry && Number.isFinite(expMs) && expMs <= Date.now() + 5_000 && !path.startsWith("/auth/")) {
    const rotated = await refreshCustomerSession();
    if (rotated) session = rotated;
  }

  const mutation = !["GET", "HEAD"].includes(method.toUpperCase());
  const sig = `${method}:${path}:${body !== undefined ? JSON.stringify(body) : ""}`;
  if (mutation && !pendingIdempotencyKeys.has(sig)) {
    pendingIdempotencyKeys.set(sig, crypto.randomUUID());
  }
  const deviceLabel = detectCustomerWebDevice();

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.accessToken}`,
        ...(deviceLabel ? { "X-Device-Label": deviceLabel } : {}),
        ...(mutation
          ? { "Idempotency-Key": pendingIdempotencyKeys.get(sig)! }
          : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new CustomerApiError(
      0,
      "NETWORK_ERROR",
      "Server bilan aloqa uzildi. Internetni tekshirib qayta urinib ko‘ring.",
    );
  }

  if (res.status === 401 && retry && !path.startsWith("/auth/refresh")) {
    const rotated = await refreshCustomerSession();
    if (rotated?.accessToken && rotated.accessToken !== session.accessToken) {
      return customerApi<T>(path, method, body, false);
    }
    saveCustomerSession(null);
    throw new CustomerApiError(
      401,
      "SESSION_EXPIRED",
      "Kirish muddati tugadi. Iltimos, qaytadan kiring.",
    );
  }

  const json = await res.json().catch(() => ({
    code: "INVALID_RESPONSE",
    message: "Server javobini o‘qib bo‘lmadi.",
  }));

  if (!res.ok) {
    if (res.status < 500) pendingIdempotencyKeys.delete(sig);
    throw new CustomerApiError(
      res.status,
      json?.code || "REQUEST_FAILED",
      json?.message || "So‘rovni bajarib bo‘lmadi.",
      json?.details,
    );
  }

  pendingIdempotencyKeys.delete(sig);
  return json as T;
}

export async function validateAndSyncCustomerProfile(): Promise<CustomerUser | null> {
  const current = loadCustomerSession();
  if (!current) return null;
  try {
    const me = await customerApi<any>("/auth/me", "GET");
    if (!me || me.kind !== "CUSTOMER") {
      saveCustomerSession(null);
      return null;
    }
    const latest = loadCustomerSession();
    if (!latest) return null;
    const updatedUser: CustomerUser = {
      id: String(me.id),
      publicId:
        typeof me.publicId === "number"
          ? me.publicId
          : latest.user.publicId ?? null,
      kind: "CUSTOMER",
      name: String(me.name || latest.user.name || "Mijoz"),
      phone: me.phone ?? latest.user.phone ?? null,
      email:
        me.email ??
        (typeof me.login === "string" && me.login.includes("@")
          ? me.login
          : latest.user.email ?? null),
      login: me.login ?? latest.user.login ?? null,
      avatarUrl: me.avatarUrl ?? latest.user.avatarUrl ?? null,
    };
    saveCustomerSession({ ...latest, user: updatedUser });
    return updatedUser;
  } catch (err) {
    if (err instanceof CustomerApiError && (err.status === 401 || err.status === 403)) {
      saveCustomerSession(null);
      return null;
    }
    return current.user;
  }
}

export async function logoutCustomerSession(): Promise<void> {
  const current = loadCustomerSession();
  if (current?.accessToken) {
    const deviceLabel = detectCustomerWebDevice();
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${current.accessToken}`,
          ...(deviceLabel ? { "X-Device-Label": deviceLabel } : {}),
        },
        body: JSON.stringify({}),
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      // Ignore logout network failures; clear local session regardless
    }
  }
  saveCustomerSession(null);
}

export function formatCustomerPublicId(user?: Partial<CustomerUser> | null): string {
  if (!user) return "100000";
  const raw = user.publicId;
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 10000) {
    return String(raw);
  }
  const uid = String(user.id || "");
  let h = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return String(100000 + (h % 900000));
}

export function formatMinorUzs(minor: string | number | bigint | null | undefined): string {
  try {
    const rawStr = String(minor ?? "0").replace(/[^\d-]/g, "");
    const n = BigInt(rawStr || "0");
    const abs = n < 0n ? -n : n;
    const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return `${n < 0n ? "−" : ""}${whole} so‘m`;
  } catch {
    return "0 so‘m";
  }
}

export function normalizeUzbekPhoneInput(raw: string): string {
  const cleaned = raw.trim().replace(/[\s()-]/g, "");
  if (/^\d{9}$/.test(cleaned)) return `+998${cleaned}`;
  if (/^998\d{9}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
}
