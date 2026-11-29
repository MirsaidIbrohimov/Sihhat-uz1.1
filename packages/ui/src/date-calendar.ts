export const UZ_MONTHS = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
] as const;

export const UZ_MONTHS_SHORT = [
  "Yan",
  "Fev",
  "Mar",
  "Apr",
  "May",
  "Iyn",
  "Iyl",
  "Avg",
  "Sen",
  "Okt",
  "Noy",
  "Dek",
] as const;

export const UZ_WEEKDAYS = [
  "Du",
  "Se",
  "Ch",
  "Pa",
  "Ju",
  "Sh",
  "Ya",
] as const;

export type CalendarDayCell = {
  iso: string;
  day: number;
  inMonth: boolean;
  isWeekend: boolean;
};

export type DateRangePreset = {
  id: string;
  label: string;
  from: string;
  to: string;
};

export function todayTashkent(now = Date.now()): string {
  return new Date(now + 5 * 3600000).toISOString().slice(0, 10);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function isValidIsoMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function parseUserDateInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (isValidIsoDate(trimmed)) return trimmed;
  const dmy = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dmy) {
    const candidate = `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
    return isValidIsoDate(candidate) ? candidate : null;
  }
  return null;
}

export function parseUserMonthInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (isValidIsoMonth(trimmed)) return trimmed;
  const my = trimmed.match(/^(\d{1,2})[./-](\d{4})$/);
  if (my) {
    const candidate = `${my[2]}-${my[1].padStart(2, "0")}`;
    return isValidIsoMonth(candidate) ? candidate : null;
  }
  return null;
}

export function formatDisplayDate(iso: string): string {
  if (!isValidIsoDate(iso)) return "";
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
}

export function formatHumanUzDate(iso: string): string {
  if (!isValidIsoDate(iso)) return "";
  const day = Number(iso.slice(8, 10));
  const month = UZ_MONTHS[Number(iso.slice(5, 7)) - 1]?.toLowerCase() ?? "";
  return `${day}-${month} ${iso.slice(0, 4)}`;
}

export function formatDisplayMonth(isoMonth: string): string {
  if (!isValidIsoMonth(isoMonth)) return "";
  const month = UZ_MONTHS[Number(isoMonth.slice(5, 7)) - 1] ?? "";
  return `${month} ${isoMonth.slice(0, 4)}`;
}

export function shiftIsoDate(iso: string, days: number): string {
  if (!isValidIsoDate(iso)) return "";
  const dt = new Date(
    Date.UTC(
      Number(iso.slice(0, 4)),
      Number(iso.slice(5, 7)) - 1,
      Number(iso.slice(8, 10)) + days,
    ),
  );
  return dt.toISOString().slice(0, 10);
}

export function shiftYearMonth(
  year: number,
  monthIndex: number,
  deltaMonths: number,
): { year: number; monthIndex: number } {
  const total = year * 12 + monthIndex + deltaMonths;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12;
  return { year: nextYear, monthIndex: nextMonth };
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
): CalendarDayCell[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1));
  const mondayOffset = (firstOfMonth.getUTCDay() + 6) % 7;
  const startUtc = Date.UTC(year, monthIndex, 1 - mondayOffset);
  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(startUtc + i * 86400000);
    const iso = dt.toISOString().slice(0, 10);
    const col = i % 7;
    cells.push({
      iso,
      day: dt.getUTCDate(),
      inMonth:
        dt.getUTCFullYear() === year && dt.getUTCMonth() === monthIndex,
      isWeekend: col === 5 || col === 6,
    });
  }
  return cells;
}

export function isDateDisabled(
  iso: string,
  min?: string,
  max?: string,
): boolean {
  if (!isValidIsoDate(iso)) return true;
  if (min && isValidIsoDate(min) && iso < min) return true;
  if (max && isValidIsoDate(max) && iso > max) return true;
  return false;
}

export function dashboardRangePresets(today: string): DateRangePreset[] {
  const safeToday = isValidIsoDate(today) ? today : todayTashkent();
  const year = Number(safeToday.slice(0, 4));
  const monthIndex = Number(safeToday.slice(5, 7)) - 1;
  const thisMonthStart = `${safeToday.slice(0, 8)}01`;
  const nextMonth = shiftYearMonth(year, monthIndex, 1);
  const nextMonthStart = `${String(nextMonth.year).padStart(4, "0")}-${String(nextMonth.monthIndex + 1).padStart(2, "0")}-01`;
  const prevMonth = shiftYearMonth(year, monthIndex, -1);
  const prevMonthStart = `${String(prevMonth.year).padStart(4, "0")}-${String(prevMonth.monthIndex + 1).padStart(2, "0")}-01`;
  const tomorrow = shiftIsoDate(safeToday, 1);
  return [
    { id: "TODAY", label: "Bugun", from: safeToday, to: tomorrow },
    {
      id: "DAYS_7",
      label: "7 kun",
      from: shiftIsoDate(safeToday, -6),
      to: tomorrow,
    },
    {
      id: "DAYS_30",
      label: "30 kun",
      from: shiftIsoDate(safeToday, -29),
      to: tomorrow,
    },
    { id: "THIS_MONTH", label: "Bu oy", from: thisMonthStart, to: nextMonthStart },
    {
      id: "PREV_MONTH",
      label: "O‘tgan oy",
      from: prevMonthStart,
      to: thisMonthStart,
    },
  ];
}
