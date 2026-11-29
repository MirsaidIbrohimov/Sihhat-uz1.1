"use client";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import {
  buildMonthGrid,
  formatDisplayDate,
  formatDisplayMonth,
  formatHumanUzDate,
  isDateDisabled,
  isValidIsoDate,
  isValidIsoMonth,
  parseUserDateInput,
  parseUserMonthInput,
  shiftYearMonth,
  todayTashkent,
  UZ_MONTHS,
  UZ_WEEKDAYS,
  type DateRangePreset,
} from "./date-calendar";

export {
  dashboardRangePresets,
  formatDisplayDate,
  formatDisplayMonth,
  formatHumanUzDate,
  type DateRangePreset,
} from "./date-calendar";

export function tashkentDateTime(value: string | number | Date = new Date()) {
  if (typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))
    return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? ""
    : new Date(parsed.getTime() + 5 * 3600000).toISOString().slice(0, 16);
}

function computePopoverStyle(
  anchor: HTMLElement | null,
  preferredWidth: number,
  estimatedHeight: number,
  align: "start" | "end",
): CSSProperties {
  if (!anchor || typeof window === "undefined") {
    return { position: "fixed", top: 12, left: 12, width: preferredWidth };
  }
  const rect = anchor.getBoundingClientRect();
  const margin = 12;
  const width = Math.min(preferredWidth, Math.max(260, window.innerWidth - margin * 2));
  const preferredLeft = align === "end" ? rect.right - width : rect.left;
  const left = Math.max(
    margin,
    Math.min(preferredLeft, window.innerWidth - width - margin),
  );
  const spaceBelow = window.innerHeight - rect.bottom - margin;
  const spaceAbove = rect.top - margin;
  let top: number;
  if (spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove) {
    top = Math.max(
      margin,
      Math.min(rect.bottom + 8, window.innerHeight - Math.min(estimatedHeight, window.innerHeight - margin * 2) - margin),
    );
  } else {
    top = Math.max(margin, rect.top - estimatedHeight - 8);
  }
  return {
    position: "fixed",
    top: Math.round(top),
    left: Math.round(left),
    width: Math.round(width),
  };
}

export type DatePickerProps = {
  name?: string;
  id?: string;
  ariaLabel?: string;
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  placeholder?: string;
  variant?: "default" | "pill" | "compact";
  align?: "start" | "end";
  showIcon?: boolean;
  rangeFrom?: string;
  rangeTo?: string;
  rangeRole?: "start" | "end";
  presets?: DateRangePreset[];
  onSelectPreset?: (preset: DateRangePreset) => void;
  onChange?: (value: string) => void;
  className?: string;
};

export function DatePicker({
  name,
  id,
  ariaLabel,
  value,
  defaultValue = "",
  min,
  max,
  required = false,
  disabled = false,
  clearable = false,
  placeholder = "Sana tanlang",
  variant = "default",
  align = "start",
  showIcon = true,
  rangeFrom,
  rangeTo,
  rangeRole,
  presets,
  onSelectPreset,
  onChange,
  className,
}: DatePickerProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"days" | "months">("days");
  const today = useMemo(() => todayTashkent(), []);
  const currentIso = isControlled ? value : internal;

  const initialAnchorIso = isValidIsoDate(currentIso)
    ? currentIso
    : isValidIsoDate(rangeFrom ?? "")
      ? rangeFrom!
      : today;
  const [viewYear, setViewYear] = useState(() => Number(initialAnchorIso.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(initialAnchorIso.slice(5, 7)) - 1);

  const rootRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties>({});

  useEffect(() => {
    if (!isControlled) setInternal(defaultValue);
  }, [defaultValue, isControlled]);

  const syncViewToIso = useCallback(
    (iso: string) => {
      const base = isValidIsoDate(iso) ? iso : today;
      setViewYear(Number(base.slice(0, 4)));
      setViewMonth(Number(base.slice(5, 7)) - 1);
    },
    [today],
  );

  const commitDate = useCallback(
    (nextIso: string) => {
      setDraft(null);
      if (!isControlled) setInternal(nextIso);
      onChange?.(nextIso);
    },
    [isControlled, onChange],
  );

  const updatePosition = useCallback(() => {
    const preferredWidth = presets?.length ? 340 : 308;
    const measuredHeight =
      popoverRef.current?.offsetHeight ||
      (presets?.length ? 404 : 362);
    setPopoverStyle(
      computePopoverStyle(rootRef.current, preferredWidth, measuredHeight, align),
    );
  }, [align, presets?.length]);

  const openPopover = useCallback(() => {
    if (disabled) return;
    syncViewToIso(currentIso);
    setViewMode("days");
    setOpen(true);
  }, [currentIso, disabled, syncViewToIso]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (rootRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyCapture = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        inputRef.current?.focus();
      }
    };
    const onViewport = () => updatePosition();
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKeyCapture, true);
    window.addEventListener("resize", onViewport);
    window.addEventListener("scroll", onViewport, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKeyCapture, true);
      window.removeEventListener("resize", onViewport);
      window.removeEventListener("scroll", onViewport, true);
    };
  }, [open, updatePosition, viewMode]);

  const grid = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const effectiveRange = useMemo(() => {
    const a = isValidIsoDate(rangeFrom ?? "") ? rangeFrom! : "";
    const b = isValidIsoDate(rangeTo ?? "") ? rangeTo! : "";
    if (!a || !b) return null;
    return a <= b ? { start: a, end: b } : { start: b, end: a };
  }, [rangeFrom, rangeTo]);

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    if (!raw.trim()) {
      commitDate("");
      return;
    }
    const parsed = parseUserDateInput(raw);
    if (parsed && !isDateDisabled(parsed, min, max)) {
      syncViewToIso(parsed);
      commitDate(parsed);
    } else if (parsed && isValidIsoDate(parsed)) {
      syncViewToIso(parsed);
      commitDate(parsed);
    } else {
      setDraft(raw);
    }
  }

  function handleInputBlur() {
    if (draft !== null) {
      const parsed = parseUserDateInput(draft);
      if (parsed !== null) {
        commitDate(parsed);
      } else {
        setDraft(null);
      }
    }
  }

  function handleInputKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
      if (!open) {
        e.preventDefault();
        openPopover();
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  }

  function stepMonth(delta: number) {
    const next = shiftYearMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.monthIndex);
  }

  const displayValue = formatDisplayDate(currentIso);
  const inputValue = draft !== null ? draft : currentIso;
  const todayDisabled = isDateDisabled(today, min, max);
  const canClear = clearable && !required && Boolean(currentIso);

  return (
    <span
      ref={rootRef}
      className={[
        "sihhat-date-picker",
        `variant-${variant}`,
        open ? "is-open" : "",
        displayValue ? "has-value" : "is-empty",
        disabled ? "is-disabled" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <input
        ref={inputRef}
        type="text"
        id={id}
        name={name}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        autoComplete="off"
        spellCheck={false}
        required={required}
        disabled={disabled}
        value={inputValue}
        placeholder={placeholder}
        className="sihhat-date-native-input"
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onKeyDown={handleInputKeyDown}
        onClick={(e) => {
          e.stopPropagation();
          if (open) setOpen(false);
          else openPopover();
        }}
      />
      <span className="sihhat-date-face" aria-hidden="true">
        {showIcon && (
          <CalendarDays
            size={variant === "compact" ? 14 : 15}
            className="sihhat-date-icon"
          />
        )}
        <span className="sihhat-date-text">{displayValue || placeholder}</span>
      </span>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="dialog"
            aria-label={ariaLabel ? `${ariaLabel} kalendari` : "Sana tanlash"}
            className="sihhat-cal-popover"
            style={popoverStyle}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {(rangeRole || presets?.length) && (
              <div className="sihhat-cal-context">
                {rangeRole && (
                  <div className="sihhat-cal-range-strip">
                    <span
                      className={`sihhat-cal-range-chip ${rangeRole === "start" ? "active" : ""}`}
                    >
                      <small>Boshi</small>
                      <strong>{formatDisplayDate(rangeFrom ?? "") || "—"}</strong>
                    </span>
                    <ArrowRight size={13} className="sihhat-cal-range-arrow" aria-hidden="true" />
                    <span
                      className={`sihhat-cal-range-chip ${rangeRole === "end" ? "active" : ""}`}
                    >
                      <small>Oxiri</small>
                      <strong>{formatDisplayDate(rangeTo ?? "") || "—"}</strong>
                    </span>
                  </div>
                )}
                {presets && presets.length > 0 && onSelectPreset && (
                  <div className="sihhat-cal-presets" role="group" aria-label="Tezkor davrlar">
                    {presets.map((preset) => {
                      const active =
                        rangeFrom === preset.from && rangeTo === preset.to;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          className={`sihhat-cal-preset ${active ? "active" : ""}`}
                          onClick={() => {
                            onSelectPreset(preset);
                            setOpen(false);
                          }}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="sihhat-cal-header">
              <button
                type="button"
                className="sihhat-cal-nav"
                aria-label={viewMode === "days" ? "Oldingi oy" : "Oldingi yil"}
                onClick={() =>
                  viewMode === "days"
                    ? stepMonth(-1)
                    : setViewYear((y) => y - 1)
                }
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className={`sihhat-cal-title-btn ${viewMode === "months" ? "active" : ""}`}
                aria-label="Oy va yilni tanlash"
                onClick={() =>
                  setViewMode((m) => (m === "days" ? "months" : "days"))
                }
              >
                <span>
                  {viewMode === "days"
                    ? `${UZ_MONTHS[viewMonth]} ${viewYear}`
                    : `${viewYear}-yil`}
                </span>
                <ChevronDown
                  size={14}
                  className={viewMode === "months" ? "rotated" : ""}
                />
              </button>
              <button
                type="button"
                className="sihhat-cal-nav"
                aria-label={viewMode === "days" ? "Keyingi oy" : "Keyingi yil"}
                onClick={() =>
                  viewMode === "days"
                    ? stepMonth(1)
                    : setViewYear((y) => y + 1)
                }
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {viewMode === "months" ? (
              <div className="sihhat-cal-months" role="grid" aria-label="Oylar">
                {UZ_MONTHS.map((monthName, idx) => {
                  const isCurrentMonth =
                    viewYear === Number(today.slice(0, 4)) &&
                    idx === Number(today.slice(5, 7)) - 1;
                  const isSelectedMonth =
                    isValidIsoDate(currentIso) &&
                    viewYear === Number(currentIso.slice(0, 4)) &&
                    idx === Number(currentIso.slice(5, 7)) - 1;
                  return (
                    <button
                      key={monthName}
                      type="button"
                      className={[
                        "sihhat-cal-month-btn",
                        isSelectedMonth ? "is-selected" : "",
                        isCurrentMonth ? "is-today" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => {
                        setViewMonth(idx);
                        setViewMode("days");
                      }}
                    >
                      {monthName}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="sihhat-cal-weekdays" aria-hidden="true">
                  {UZ_WEEKDAYS.map((dayName, idx) => (
                    <span
                      key={dayName}
                      className={idx >= 5 ? "is-weekend" : undefined}
                    >
                      {dayName}
                    </span>
                  ))}
                </div>
                <div className="sihhat-cal-grid" role="grid" aria-label={`${UZ_MONTHS[viewMonth]} ${viewYear}`}>
                  {grid.map((cell) => {
                    const isDisabled = isDateDisabled(cell.iso, min, max);
                    const isToday = cell.iso === today;
                    const isSingleSelected = cell.iso === currentIso;
                    const isRangeStart = Boolean(
                      effectiveRange && cell.iso === effectiveRange.start,
                    );
                    const isRangeEnd = Boolean(
                      effectiveRange && cell.iso === effectiveRange.end,
                    );
                    const isInRange = Boolean(
                      effectiveRange &&
                        cell.iso > effectiveRange.start &&
                        cell.iso < effectiveRange.end,
                    );
                    const isSelected =
                      isSingleSelected || isRangeStart || isRangeEnd;
                    const rangeSpan = Boolean(
                      effectiveRange &&
                        effectiveRange.start < effectiveRange.end,
                    );
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={isDisabled}
                        aria-pressed={isSelected}
                        aria-label={formatHumanUzDate(cell.iso)}
                        title={
                          formatHumanUzDate(cell.iso) +
                          (isToday ? " · Bugun" : "")
                        }
                        className={[
                          "sihhat-cal-day",
                          !cell.inMonth ? "is-outside" : "",
                          cell.isWeekend ? "is-weekend" : "",
                          isToday ? "is-today" : "",
                          isInRange ? "is-in-range" : "",
                          isRangeStart && rangeSpan ? "is-range-start" : "",
                          isRangeEnd && rangeSpan ? "is-range-end" : "",
                          isSelected ? "is-selected" : "",
                          isSingleSelected ? "is-active-endpoint" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        onClick={() => {
                          commitDate(cell.iso);
                          setOpen(false);
                        }}
                      >
                        <span className="sihhat-cal-day-num">{cell.day}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="sihhat-cal-footer">
              <button
                type="button"
                className="sihhat-cal-foot-btn is-today-btn"
                disabled={todayDisabled}
                onClick={() => {
                  syncViewToIso(today);
                  commitDate(today);
                  setOpen(false);
                }}
              >
                <span className="sihhat-cal-today-dot" aria-hidden="true" />
                Bugun
              </button>
              <span className="sihhat-cal-foot-caption">
                {formatHumanUzDate(currentIso) || "Sana tanlang"}
              </span>
              {canClear ? (
                <button
                  type="button"
                  className="sihhat-cal-foot-btn is-clear-btn"
                  onClick={() => {
                    commitDate("");
                    setOpen(false);
                  }}
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  Tozalash
                </button>
              ) : (
                <button
                  type="button"
                  className="sihhat-cal-foot-btn"
                  onClick={() => setOpen(false)}
                >
                  Yopish
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </span>
  );
}

export function MonthPicker({
  name,
  id,
  ariaLabel,
  value,
  defaultValue = "",
  required = false,
  disabled = false,
  placeholder = "Oy tanlang",
  align = "start",
  onChange,
  className,
}: {
  name?: string;
  id?: string;
  ariaLabel?: string;
  value?: string;
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  align?: "start" | "end";
  onChange?: (value: string) => void;
  className?: string;
}) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const today = useMemo(() => todayTashkent(), []);
  const currentMonth = isControlled ? value : internal;
  const todayMonth = today.slice(0, 7);

  const [viewYear, setViewYear] = useState(() =>
    isValidIsoMonth(currentMonth)
      ? Number(currentMonth.slice(0, 4))
      : Number(today.slice(0, 4)),
  );

  const rootRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties>({});

  useEffect(() => {
    if (!isControlled) setInternal(defaultValue);
  }, [defaultValue, isControlled]);

  const commitMonth = useCallback(
    (next: string) => {
      setDraft(null);
      if (!isControlled) setInternal(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );

  const updatePosition = useCallback(() => {
    const measuredHeight = popoverRef.current?.offsetHeight || 280;
    setPopoverStyle(computePopoverStyle(rootRef.current, 296, measuredHeight, align));
  }, [align]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (rootRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyCapture = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        inputRef.current?.focus();
      }
    };
    const onViewport = () => updatePosition();
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKeyCapture, true);
    window.addEventListener("resize", onViewport);
    window.addEventListener("scroll", onViewport, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKeyCapture, true);
      window.removeEventListener("resize", onViewport);
      window.removeEventListener("scroll", onViewport, true);
    };
  }, [open, updatePosition]);

  const displayValue = formatDisplayMonth(currentMonth);
  const inputValue = draft !== null ? draft : currentMonth;

  return (
    <span
      ref={rootRef}
      className={[
        "sihhat-date-picker",
        "variant-default",
        "is-month-picker",
        open ? "is-open" : "",
        displayValue ? "has-value" : "is-empty",
        disabled ? "is-disabled" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <input
        ref={inputRef}
        type="text"
        id={id}
        name={name}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        autoComplete="off"
        spellCheck={false}
        required={required}
        disabled={disabled}
        value={inputValue}
        placeholder={placeholder}
        className="sihhat-date-native-input"
        onChange={(e) => {
          const raw = e.target.value;
          if (!raw.trim()) {
            commitMonth("");
            return;
          }
          const parsed = parseUserMonthInput(raw);
          if (parsed) {
            setViewYear(Number(parsed.slice(0, 4)));
            commitMonth(parsed);
          } else {
            setDraft(raw);
          }
        }}
        onBlur={() => {
          if (draft !== null) {
            const parsed = parseUserMonthInput(draft);
            if (parsed !== null) commitMonth(parsed);
            else setDraft(null);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
            if (!open) {
              e.preventDefault();
              if (isValidIsoMonth(currentMonth))
                setViewYear(Number(currentMonth.slice(0, 4)));
              setOpen(true);
            }
          }
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (open) setOpen(false);
          else {
            if (isValidIsoMonth(currentMonth))
              setViewYear(Number(currentMonth.slice(0, 4)));
            setOpen(true);
          }
        }}
      />
      <span className="sihhat-date-face" aria-hidden="true">
        <CalendarDays size={15} className="sihhat-date-icon" />
        <span className="sihhat-date-text">{displayValue || placeholder}</span>
      </span>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="dialog"
            aria-label={ariaLabel ? `${ariaLabel} tanlash` : "Oy tanlash"}
            className="sihhat-cal-popover"
            style={popoverStyle}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="sihhat-cal-header">
              <button
                type="button"
                className="sihhat-cal-nav"
                aria-label="Oldingi yil"
                onClick={() => setViewYear((y) => y - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="sihhat-cal-year-label">{viewYear}-yil</span>
              <button
                type="button"
                className="sihhat-cal-nav"
                aria-label="Keyingi yil"
                onClick={() => setViewYear((y) => y + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="sihhat-cal-months" role="grid" aria-label="Oylar">
              {UZ_MONTHS.map((monthName, idx) => {
                const isoMonth = `${String(viewYear).padStart(4, "0")}-${String(idx + 1).padStart(2, "0")}`;
                const isSelected = isoMonth === currentMonth;
                const isCurrent = isoMonth === todayMonth;
                return (
                  <button
                    key={monthName}
                    type="button"
                    className={[
                      "sihhat-cal-month-btn",
                      isSelected ? "is-selected" : "",
                      isCurrent ? "is-today" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => {
                      commitMonth(isoMonth);
                      setOpen(false);
                    }}
                  >
                    {monthName}
                  </button>
                );
              })}
            </div>
            <div className="sihhat-cal-footer">
              <button
                type="button"
                className="sihhat-cal-foot-btn is-today-btn"
                onClick={() => {
                  setViewYear(Number(todayMonth.slice(0, 4)));
                  commitMonth(todayMonth);
                  setOpen(false);
                }}
              >
                <span className="sihhat-cal-today-dot" aria-hidden="true" />
                Joriy oy
              </button>
              <button
                type="button"
                className="sihhat-cal-foot-btn"
                onClick={() => setOpen(false)}
              >
                Yopish
              </button>
            </div>
          </div>,
          document.body,
        )}
    </span>
  );
}

export function TimePicker({
  name,
  label,
  value = "",
  required = false,
  onChange,
}: {
  name?: string;
  label: string;
  value?: string;
  required?: boolean;
  onChange?: (value: string) => void;
}) {
  const [selected, setSelected] = useState(value);
  useEffect(() => setSelected(value), [value]);
  const [hour = "", minute = ""] = selected.split(":");
  function change(h: string, m: string) {
    const next = h && m ? `${h}:${m}` : "";
    setSelected(next);
    onChange?.(next);
  }
  const minutes = [
    ...new Set([
      ...Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0")),
      ...(minute ? [minute] : []),
    ]),
  ].sort();
  return (
    <span className="time-picker">
      {name && <input type="hidden" name={name} value={selected} />}
      <select
        aria-label={`${label} — soat`}
        value={hour}
        required={required}
        onChange={(e) => change(e.target.value, minute || "00")}
      >
        <option value="">Soat</option>
        {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0")).map(
          (h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ),
        )}
      </select>
      <span aria-hidden="true">:</span>
      <select
        aria-label={`${label} — daqiqa`}
        value={minute}
        required={required}
        onChange={(e) => change(hour || "09", e.target.value)}
      >
        <option value="">Daqiqa</option>
        {minutes.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </span>
  );
}

export function DateTimePicker({
  name,
  label,
  value = "",
  required = false,
  onChange,
}: {
  name?: string;
  label: string;
  value?: string;
  required?: boolean;
  onChange?: (value: string) => void;
}) {
  const initial = value ? tashkentDateTime(value) : "";
  const [date, setDate] = useState(initial.slice(0, 10));
  const [time, setTime] = useState(initial.slice(11, 16) || "09:00");
  useEffect(() => {
    const next = value ? tashkentDateTime(value) : "";
    setDate(next.slice(0, 10));
    setTime(next.slice(11, 16) || "09:00");
  }, [value]);
  const selected = date ? `${date}T${time}` : "";
  return (
    <span className="date-time-picker">
      {name && <input type="hidden" name={name} value={selected} />}
      <DatePicker
        ariaLabel={`${label} — sana`}
        value={date}
        required={required}
        onChange={(nextDate) => {
          setDate(nextDate);
          onChange?.(nextDate ? `${nextDate}T${time}` : "");
        }}
      />
      <TimePicker
        label={label}
        value={time}
        required={required}
        onChange={(next) => {
          setTime(next);
          onChange?.(date ? `${date}T${next}` : "");
        }}
      />
    </span>
  );
}
