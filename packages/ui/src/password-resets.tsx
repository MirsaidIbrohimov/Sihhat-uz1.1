"use client";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
  XCircle,
} from "lucide-react";
import { api, query } from "@sihhat/api-client";
import { formatUserPublicId } from "./account";
import {
  Act,
  Badge,
  Card,
  Empty,
  ErrorBox,
  Loading,
  PageHeading,
  Pager,
  Table,
  dateTime,
  label,
  usePortal,
  useRemote,
  type Row,
} from "./components";

function generateStrongPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => {
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return pool[buf[0] % pool.length];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const chars = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    ...Array.from({ length: 4 }, () => pick(all)),
  ];
  for (let i = chars.length - 1; i > 0; i--) {
    const j =
      typeof crypto !== "undefined" && crypto.getRandomValues
        ? crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
        : Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

type ResolvedCredentials = {
  name: string;
  login: string;
  password: string;
  phone?: string | null;
  email?: string | null;
  emailStatus?: string;
  sanatoriumName?: string | null;
  mustChangePassword?: boolean;
};

function ResolvePasswordResetModal({
  request,
  onClose,
  onResolved,
}: {
  request: Row;
  onClose: () => void;
  onResolved: (creds: ResolvedCredentials) => void;
}) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [mustChange, setMustChange] = useState(false);
  const [sendEmail, setSendEmail] = useState(true);
  const [reason, setReason] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string>(
    String(request.user?.id ?? request.userId ?? ""),
  );
  const [staffOptions, setStaffOptions] = useState<Row[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const needsManualPick = !request.user?.id && !request.userId;

  useEffect(() => {
    if (!needsManualPick) return;
    let active = true;
    setStaffLoading(true);
    api("/superadmin/staff?limit=100")
      .then((res) => {
        if (!active) return;
        const rows: Row[] = Array.isArray(res?.data) ? res.data : [];
        const uniqueByUser = new Map<string, Row>();
        for (const r of rows) {
          const uid = String(r.user?.id ?? r.userId ?? "");
          if (uid && !uniqueByUser.has(uid)) {
            uniqueByUser.set(uid, r);
          }
        }
        setStaffOptions([...uniqueByUser.values()]);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setStaffLoading(false);
      });
    return () => {
      active = false;
    };
  }, [needsManualPick]);

  const pickedStaff = needsManualPick
    ? staffOptions.find((s) => String(s.user?.id ?? s.userId) === selectedUserId)
    : null;
  const targetUser = request.user ?? pickedStaff?.user ?? null;
  const targetEmail =
    targetUser?.email ?? request.userEmail ?? null;
  const targetName =
    targetUser?.name ?? request.userName ?? "Xodim";
  const targetLogin =
    targetUser?.login ?? request.userLogin ?? request.attemptedLogin;
  const targetPhone =
    request.contactPhone ?? targetUser?.phone ?? request.userPhone ?? null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (needsManualPick && !selectedUserId) {
      setError("Parolni tiklash uchun tegishli xodim hisobini tanlang.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Parol kamida 8 ta belgidan iborat bo‘lsin.");
      return;
    }
    if (!/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError("Parolda katta harf, kichik harf va raqam bo‘lishi shart.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Yangi parollar bir xil bo‘lsin.");
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        version: request.version,
        new_password: newPassword,
        confirm_password: confirmPassword,
        must_change_password: mustChange,
        send_email: sendEmail,
        ...(needsManualPick && selectedUserId ? { user_id: selectedUserId } : {}),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      };
      const res = await api(`/superadmin/password-resets/${request.id}/resolve`, "POST", payload);
      onResolved({
        name: res?.user?.name ?? targetName,
        login: res?.user?.login ?? targetLogin,
        password: newPassword,
        phone: targetPhone ?? res?.user?.phone ?? null,
        email: res?.user?.email ?? targetEmail ?? null,
        emailStatus: res?.email_status,
        sanatoriumName: res?.request?.sanatoriumName ?? request.sanatoriumName ?? null,
        mustChangePassword: mustChange,
      });
    } catch (err: any) {
      setError(err?.message || "Parolni tiklashda xatolik yuz berdi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      style={{ zIndex: 1220 }}
      onClick={() => !busy && onClose()}
    >
      <section
        className="modal partner-reg-modal"
        style={{ maxWidth: 560 }}
        role="dialog"
        aria-modal="true"
        aria-label="Parolni tiklash"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              PAROLNI TIKLASH ARIZASI
            </p>
            <h2 style={{ margin: 0 }}>Yangi parol o‘rnatish</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Saqlangach kiritilgan parol darhol kuchga kiradi va xodimning eski sessiyalari yopiladi.
            </p>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Yopish"
            disabled={busy}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <form className="partner-reg-body" onSubmit={handleSubmit}>
          <div className="partner-detail-box">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <div>
                <strong>{targetName}</strong>
                {targetUser?.publicId && (
                  <span className="id-chip" style={{ marginLeft: 6 }}>
                    #{formatUserPublicId(targetUser)}
                  </span>
                )}
              </div>
              <span className="ip-chip">@{targetLogin}</span>
            </div>
            <div className="subcell" style={{ marginTop: 6 }}>
              {request.sanatoriumName ? `Sanatoriya: ${request.sanatoriumName}` : "Sanatoriya biriktirilmagan"}
              {targetPhone ? ` · Tel: ${targetPhone}` : ""}
              {targetEmail ? ` · ${targetEmail}` : ""}
            </div>
          </div>

          {needsManualPick && (
            <label className="field">
              <span>
                Hisob bazadan avtomatik topilmadi — xodimni qo‘lda tanlang <b className="required">*</b>
              </span>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                required
                disabled={busy || staffLoading}
              >
                <option value="">
                  {staffLoading ? "Xodimlar yuklanmoqda…" : "— Xodim hisobini tanlang —"}
                </option>
                {staffOptions.map((s) => {
                  const u = s.user ?? {};
                  const uid = String(u.id ?? s.userId ?? "");
                  return (
                    <option key={uid} value={uid}>
                      {u.name || "Xodim"} (@{u.login || "—"}) · {label[s.role] ?? s.role}
                      {u.phone ? ` · ${u.phone}` : ""}
                    </option>
                  );
                })}
              </select>
              <small>
                Hamkor loginni xato yozgan bo‘lsa, aloqa telefoni yoki izohiga qarab to‘g‘ri xodimni tanlang.
              </small>
            </label>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="button secondary"
              style={{ padding: "7px 12px", fontSize: 12.5 }}
              disabled={busy}
              onClick={() => {
                const pwd = generateStrongPassword();
                setNewPassword(pwd);
                setConfirmPassword(pwd);
                setShowPass(true);
              }}
            >
              <Sparkles size={14} />
              Tasodifiy kuchli parol yaratish
            </button>
          </div>

          <label className="field">
            <span>
              Yangi parol <b className="required">*</b>
            </span>
            <span className="password-input">
              <input
                name="new_password"
                type={showPass ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
                disabled={busy}
                autoComplete="new-password"
                placeholder="Kamida 8 belgi"
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPass ? "Parolni yashirish" : "Parolni ko‘rsatish"}
                onClick={() => setShowPass((v) => !v)}
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
            <small>Kamida 8 belgi: katta harf, kichik harf va raqam.</small>
          </label>

          <label className="field">
            <span>
              Parolni takrorlang <b className="required">*</b>
            </span>
            <input
              name="confirm_password"
              type={showPass ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              maxLength={128}
              disabled={busy}
              autoComplete="new-password"
              placeholder="Yangi parolni qayta kiriting"
            />
          </label>

          <label className="check-field">
            <input
              type="checkbox"
              checked={mustChange}
              onChange={(e) => setMustChange(e.target.checked)}
              disabled={busy}
            />
            <span>Xodim ilk kirishda parolni o‘zi almashtirishini talab qilish</span>
          </label>

          {targetEmail && (
            <label className="check-field">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                disabled={busy}
              />
              <span>
                <strong>{targetEmail}</strong> manziliga parol yangilangani haqida xabarnoma yuborish
              </span>
            </label>
          )}

          <label className="field">
            <span>Ichki izoh (ixtiyoriy)</span>
            <textarea
              name="reason"
              rows={2}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
              placeholder="Masalan: Telefon orqali shaxsi tasdiqlandi va vaqtinchalik parol berildi"
            />
          </label>

          {error && <ErrorBox message={error} />}

          <div className="modal-footer">
            <button type="button" className="button secondary" disabled={busy} onClick={onClose}>
              Bekor qilish
            </button>
            <button type="submit" className="button primary" disabled={busy}>
              <KeyRound size={16} />
              {busy ? "Saqlanmoqda…" : "Parolni tiklash va yopish"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function PasswordResets() {
  const ctx = usePortal();
  const [statusTab, setStatusTab] = useState<"PENDING" | "RESOLVED" | "REJECTED" | "ALL">("PENDING");
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Row | null>(null);
  const [resolving, setResolving] = useState<Row | null>(null);
  const [resolvedCredentials, setResolvedCredentials] = useState<ResolvedCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  const remote = useRemote(
    "/superadmin/password-resets" +
      query({
        page,
        limit: 15,
        status: statusTab === "ALL" ? undefined : statusTab,
        q: q || undefined,
      }),
    ctx.epoch,
  );

  const rows: Row[] = remote.data?.data ?? [];
  const pendingCount = Number(remote.data?.pending_count ?? 0);
  const resolvedCount = Number(remote.data?.resolved_count ?? 0);
  const rejectedCount = Number(remote.data?.rejected_count ?? 0);

  function openReject(req: Row) {
    ctx.form({
      title: `Parol tiklash arizasini rad etish (@${req.attemptedLogin})`,
      description:
        "Ariza rad etilgani tizimda va amallar tarixida saqlanadi; xodim paroli o‘zgarmaydi.",
      button: "Rad etish",
      fields: [
        {
          key: "reason",
          label: "Rad etish sababi",
          type: "textarea",
          required: true,
          minLength: 3,
          maxLength: 500,
          hint: "Masalan: Shaxsi tasdiqlanmadi yoki bunday hisob tizimda mavjud emas",
        },
      ],
      submit: async (v) => {
        const res = await api(`/superadmin/password-resets/${req.id}/reject`, "POST", {
          version: req.version,
          reason: v.reason,
        });
        setSelected(null);
        ctx.notice(`@${req.attemptedLogin} bo‘yicha parol tiklash arizasi rad etildi.`);
        return res;
      },
      done: () => {
        ctx.refresh();
      },
    });
  }

  function copyCredentials(creds: ResolvedCredentials) {
    const text = `Sihhat.uz Hamkorlar paneli kirish ma’lumotlari\nLogin: ${creds.login}\nYangi parol: ${creds.password}`;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        })
        .catch(() => undefined);
    }
  }

  return (
    <>
      <PageHeading
        title="Parol tiklash arizalari"
        subtitle="Hamkorlar panelining «Parolni unutdingizmi?» oynasidan kelib tushgan parolni tiklash so‘rovlarini ko‘rib chiqing va yangi parol bering."
      >
        <button type="button" className="button secondary" onClick={remote.reload}>
          <RefreshCw size={16} />
          Yangilash
        </button>
      </PageHeading>

      {resolvedCredentials && (
        <div className="alert-note" role="status" style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <strong>
                {resolvedCredentials.name} uchun yangi parol o‘rnatildi
              </strong>
              <p style={{ margin: "6px 0" }}>
                Login: <strong>@{resolvedCredentials.login}</strong>
                {resolvedCredentials.sanatoriumName ? ` (${resolvedCredentials.sanatoriumName})` : ""}
                <br />
                Yangi parol: <code>{resolvedCredentials.password}</code>
                {resolvedCredentials.phone && (
                  <>
                    <br />
                    Aloqa telefoni:{" "}
                    <a href={`tel:${resolvedCredentials.phone}`} style={{ color: "var(--green)", fontWeight: 700 }}>
                      {resolvedCredentials.phone}
                    </a>
                  </>
                )}
              </p>
              <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                {resolvedCredentials.mustChangePassword
                  ? "Xodim ilk kirishda parolni shaxsiy parolga almashtiradi."
                  : "Ushbu parol darhol amal qiladi; eski qurilma sessiyalari yopildi."}
                {resolvedCredentials.email && resolvedCredentials.emailStatus === "SENT"
                  ? ` ${resolvedCredentials.email} manziliga bildirishnoma yuborildi.`
                  : ""}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                type="button"
                className="button secondary"
                style={{ padding: "7px 12px", fontSize: 12.5 }}
                onClick={() => copyCredentials(resolvedCredentials)}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Nusxalandi" : "Nusxalash"}
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => setResolvedCredentials(null)}
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
        <div className="stat-card">
          <div className="stat-icon">
            <Clock size={18} />
          </div>
          <div className="stat-label">Kutilayotgan arizalar</div>
          <div className="stat-number">{pendingCount}</div>
          <div className="stat-detail">Superadmin qarorini kutmoqda</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle2 size={18} />
          </div>
          <div className="stat-label">Paroli tiklanganlar</div>
          <div className="stat-number">{resolvedCount}</div>
          <div className="stat-detail">Yangi parol berilib yopilgan</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <XCircle size={18} />
          </div>
          <div className="stat-label">Rad etilgan arizalar</div>
          <div className="stat-number">{rejectedCount}</div>
          <div className="stat-detail">Tasdiqlanmagan yoki xato so‘rovlar</div>
        </div>
      </div>

      <Card
        title="Parol tiklash arizalari ro‘yxati"
        aside={
          <div className="toolbar" style={{ margin: 0, gap: 8 }}>
            <input
              type="search"
              placeholder="Login, ism, telefon, sanatoriya, #ID…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setPage(1);
                  setQ(searchInput.trim());
                }
              }}
              style={{ minWidth: 230 }}
            />
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setPage(1);
                setQ(searchInput.trim());
              }}
            >
              <Search size={15} /> Qidirish
            </button>
          </div>
        }
      >
        <div className="card-body" style={{ paddingBottom: 0 }}>
          <div className="tabs">
            {(
              [
                ["PENDING", `Kutilmoqda (${pendingCount})`],
                ["RESOLVED", `Tiklangan (${resolvedCount})`],
                ["REJECTED", `Rad etilgan (${rejectedCount})`],
                ["ALL", "Barchasi"],
              ] as const
            ).map(([key, text]) => (
              <button
                key={key}
                type="button"
                className={`tab ${statusTab === key ? "active" : ""}`}
                onClick={() => {
                  setStatusTab(key);
                  setPage(1);
                }}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        {remote.loading ? (
          <Loading />
        ) : remote.error ? (
          <ErrorBox message={remote.error} retry={remote.reload} />
        ) : !rows.length ? (
          <Empty text="Ushbu bo‘limda parol tiklash arizalari yo‘q" />
        ) : (
          <>
            <Table
              rows={rows}
              columns={[
                {
                  label: "Kiritilgan login va izoh",
                  render: (r) => (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <strong>@{r.attemptedLogin}</strong>
                        <span className={`badge ${r.userFound ? "green" : "amber"}`}>
                          {r.userFound ? "Hisob topildi" : "Topilmadi"}
                        </span>
                      </div>
                      {r.note && (
                        <span className="subcell" style={{ display: "block", marginTop: 3 }}>
                          «{r.note}»
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  label: "Xodim va sanatoriya",
                  render: (r) => {
                    const liveUser = r.user;
                    const displayName = liveUser?.name ?? r.userName;
                    const pubId = liveUser?.publicId ?? r.userPublicId;
                    if (!displayName) {
                      return (
                        <span className="subcell">
                          Bazadan xodim topilmadi
                        </span>
                      );
                    }
                    return (
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <strong>{displayName}</strong>
                          {pubId && (
                            <span className="id-chip">#{formatUserPublicId({ publicId: pubId })}</span>
                          )}
                        </div>
                        <span className="subcell">
                          {r.userRole ? label[r.userRole] ?? r.userRole : "Xodim"}
                          {r.sanatoriumName ? ` · ${r.sanatoriumName}` : ""}
                        </span>
                        {liveUser?.status && liveUser.status !== "ACTIVE" && (
                          <span className="subcell" style={{ color: "var(--red, #ef4444)", fontWeight: 600 }}>
                            Hisob holati: {label[liveUser.status] ?? liveUser.status}
                          </span>
                        )}
                      </div>
                    );
                  },
                },
                {
                  label: "Aloqa ma’lumotlari",
                  render: (r) => {
                    const phone = r.contactPhone || r.user?.phone || r.userPhone;
                    const email = r.user?.email || r.userEmail;
                    return (
                      <div>
                        {phone ? (
                          <a
                            href={`tel:${phone}`}
                            style={{ color: "var(--green)", textDecoration: "none", fontWeight: 600 }}
                          >
                            {phone}
                          </a>
                        ) : (
                          <span className="subcell">Telefon ko‘rsatilmagan</span>
                        )}
                        {email && (
                          <span className="subcell" style={{ display: "block" }}>
                            {email}
                          </span>
                        )}
                      </div>
                    );
                  },
                },
                {
                  label: "Yuborilgan manba",
                  render: (r) => (
                    <div>
                      <div>{dateTime(r.createdAt)}</div>
                      <span className="subcell">
                        {r.submittedDevice || "Brauzer"}
                        {r.submittedIp ? ` · ${r.submittedIp}` : ""}
                      </span>
                    </div>
                  ),
                },
                {
                  label: "Holat",
                  render: (r) => <Badge value={r.status} />,
                },
              ]}
              actions={(r) => (
                <>
                  <Act onClick={() => setSelected(r)}>Batafsil</Act>
                  {r.status === "PENDING" && (
                    <>
                      <Act onClick={() => setResolving(r)}>Parolni tiklash</Act>
                      <Act danger onClick={() => openReject(r)}>
                        Rad etish
                      </Act>
                    </>
                  )}
                </>
              )}
            />
            {remote.data && (
              <Pager
                page={page}
                pages={remote.data.pages ?? 1}
                total={remote.data.total ?? rows.length}
                onChange={setPage}
              />
            )}
          </>
        )}
      </Card>

      {selected && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1200 }}
          onClick={() => setSelected(null)}
        >
          <section
            className="modal partner-reg-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Parol tiklash arizasi: @${selected.attemptedLogin}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <h2 style={{ margin: 0 }}>@{selected.attemptedLogin}</h2>
                  <Badge value={selected.status} />
                  <span className={`badge ${selected.userFound ? "green" : "amber"}`}>
                    {selected.userFound ? "Hisob topildi" : "Bazadan topilmadi"}
                  </span>
                </div>
                <p className="muted" style={{ margin: "4px 0 0" }}>
                  Yuborilgan: {dateTime(selected.createdAt)}
                  {selected.sanatoriumName ? ` · ${selected.sanatoriumName}` : ""}
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Yopish"
                onClick={() => setSelected(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="partner-reg-body">
              {!selected.userFound && (
                <div className="partner-detail-box" style={{ borderColor: "rgba(245, 158, 11, 0.45)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700 }}>
                    <AlertTriangle size={16} />
                    <span>Kiritilgan login bazadan topilmadi</span>
                  </div>
                  <p className="muted" style={{ margin: "6px 0 0" }}>
                    Hamkor loginni xato yozgan bo‘lishi mumkin. Aloqa telefoni orqali bog‘lanib aniqlashtiring —
                    «Parolni tiklash» bosilganda to‘g‘ri xodim hisobini qo‘lda tanlab parol o‘rnatishingiz yoki arizani rad etishingiz mumkin.
                  </p>
                </div>
              )}

              <div className="detail-grid">
                <dl>
                  <dt><ShieldCheck size={13} /> Kiritilgan login</dt>
                  <dd><strong>@{selected.attemptedLogin}</strong></dd>
                </dl>
                <dl>
                  <dt><User size={13} /> Hisob egasi</dt>
                  <dd>
                    {selected.user?.name || selected.userName || "Topilmadi"}
                    {(selected.user?.publicId ?? selected.userPublicId) && (
                      <span className="id-chip" style={{ marginLeft: 6 }}>
                        #{formatUserPublicId({ publicId: selected.user?.publicId ?? selected.userPublicId })}
                      </span>
                    )}
                  </dd>
                </dl>
                <dl>
                  <dt><Building2 size={13} /> Sanatoriya va lavozim</dt>
                  <dd>
                    {selected.sanatoriumName || "—"}
                    {selected.userRole ? ` · ${label[selected.userRole] ?? selected.userRole}` : ""}
                  </dd>
                </dl>
                <dl>
                  <dt><Phone size={13} /> Aloqa telefoni</dt>
                  <dd>
                    {selected.contactPhone ? (
                      <a href={`tel:${selected.contactPhone}`} style={{ color: "var(--green)", fontWeight: 600 }}>
                        {selected.contactPhone}
                      </a>
                    ) : "Ko‘rsatilmagan"}
                    {(selected.user?.phone || selected.userPhone) &&
                    (selected.user?.phone || selected.userPhone) !== selected.contactPhone
                      ? ` · Profil: ${selected.user?.phone || selected.userPhone}`
                      : ""}
                  </dd>
                </dl>
                <dl>
                  <dt><Mail size={13} /> Elektron pochta</dt>
                  <dd>{selected.user?.email || selected.userEmail || "—"}</dd>
                </dl>
                <dl>
                  <dt><Globe size={13} /> IP va Qurilma</dt>
                  <dd>
                    <span className="ip-chip">{selected.submittedIp || "—"}</span>{" "}
                    <span>{selected.submittedDevice || "—"}</span>
                  </dd>
                </dl>
                {selected.reviewedAt && (
                  <dl>
                    <dt>Ko‘rib chiqilgan</dt>
                    <dd>
                      {dateTime(selected.reviewedAt)}
                      {selected.reviewer?.name ? ` · ${selected.reviewer.name}` : ""}
                    </dd>
                  </dl>
                )}
              </div>

              {selected.note && (
                <div className="partner-detail-box">
                  <strong>Hamkor izohi</strong>
                  <p style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{selected.note}</p>
                </div>
              )}

              {selected.decisionReason && (
                <div className="partner-detail-box">
                  <strong>Administrator izohi</strong>
                  <p style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{selected.decisionReason}</p>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="button secondary"
                onClick={() => setSelected(null)}
              >
                Yopish
              </button>
              {selected.status === "PENDING" && (
                <>
                  <button
                    type="button"
                    className="button danger-soft"
                    onClick={() => openReject(selected)}
                  >
                    <XCircle size={16} />
                    Rad etish
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => {
                      const target = selected;
                      setSelected(null);
                      setResolving(target);
                    }}
                  >
                    <KeyRound size={16} />
                    Parolni tiklash
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {resolving && (
        <ResolvePasswordResetModal
          request={resolving}
          onClose={() => setResolving(null)}
          onResolved={(creds) => {
            setResolving(null);
            setResolvedCredentials(creds);
            setCopied(false);
            ctx.notice(`@${creds.login} hisobi uchun yangi parol o‘rnatildi!`);
            ctx.refresh();
          }}
        />
      )}
    </>
  );
}
