import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMonthGrid,
  dashboardRangePresets,
  formatDisplayDate,
  formatDisplayMonth,
  formatHumanUzDate,
  isDateDisabled,
  isValidIsoDate,
  parseUserDateInput,
  parseUserMonthInput,
  shiftIsoDate,
  shiftYearMonth,
} from "../src/date-calendar";

test("isValidIsoDate validates leap years and rejects nonexistent calendar dates", () => {
  assert.equal(isValidIsoDate("2028-02-29"), true);
  assert.equal(isValidIsoDate("2026-02-29"), false);
  assert.equal(isValidIsoDate("2026-11-31"), false);
  assert.equal(isValidIsoDate("2026-11-01"), true);
  assert.equal(isValidIsoDate("01.11.2026"), false);
});

test("parseUserDateInput accepts ISO and Uzbek DD.MM.YYYY formats cleanly", () => {
  assert.equal(parseUserDateInput(""), "");
  assert.equal(parseUserDateInput("2026-11-01"), "2026-11-01");
  assert.equal(parseUserDateInput("01.11.2026"), "2026-11-01");
  assert.equal(parseUserDateInput("5.3.2026"), "2026-03-05");
  assert.equal(parseUserDateInput("29/02/2028"), "2028-02-29");
  assert.equal(parseUserDateInput("29.02.2026"), null);
  assert.equal(parseUserDateInput("not-a-date"), null);
});

test("parseUserMonthInput and Uzbek formatting work for dates and months", () => {
  assert.equal(parseUserMonthInput("2028-02"), "2028-02");
  assert.equal(parseUserMonthInput("02.2028"), "2028-02");
  assert.equal(parseUserMonthInput("13.2028"), null);
  assert.equal(formatDisplayDate("2026-11-01"), "01.11.2026");
  assert.equal(formatHumanUzDate("2026-11-01"), "1-noyabr 2026");
  assert.equal(formatDisplayMonth("2026-11"), "Noyabr 2026");
  assert.equal(formatDisplayMonth("2028-02"), "Fevral 2028");
});

test("buildMonthGrid produces 42 Monday-first cells with exact weekday alignment", () => {
  // 2026-11-01 is a Sunday -> column index 6 (Ya), preceded by 6 October days (Mon 26..Sat 31).
  const cells = buildMonthGrid(2026, 10);
  assert.equal(cells.length, 42);
  assert.equal(cells[0].iso, "2026-10-26");
  assert.equal(cells[0].inMonth, false);
  assert.equal(cells[6].iso, "2026-11-01");
  assert.equal(cells[6].inMonth, true);
  assert.equal(cells[6].isWeekend, true);
  assert.equal(cells[7].iso, "2026-11-02");
  assert.equal(cells[7].isWeekend, false);
  const nov30 = cells.find((c) => c.iso === "2026-11-30");
  assert.equal(nov30?.inMonth, true);
  assert.equal(cells[41].iso, "2026-12-06");
  assert.equal(cells[41].inMonth, false);
});

test("dashboardRangePresets builds half-open [from, to) ranges including year rollover", () => {
  const dec = dashboardRangePresets("2026-12-15");
  assert.deepEqual(
    dec.find((p) => p.id === "THIS_MONTH"),
    { id: "THIS_MONTH", label: "Bu oy", from: "2026-12-01", to: "2027-01-01" },
  );
  assert.deepEqual(
    dec.find((p) => p.id === "PREV_MONTH"),
    { id: "PREV_MONTH", label: "O‘tgan oy", from: "2026-11-01", to: "2026-12-01" },
  );
  assert.deepEqual(
    dec.find((p) => p.id === "TODAY"),
    { id: "TODAY", label: "Bugun", from: "2026-12-15", to: "2026-12-16" },
  );
  assert.equal(shiftIsoDate("2028-02-28", 1), "2028-02-29");
  assert.deepEqual(shiftYearMonth(2026, 0, -1), { year: 2025, monthIndex: 11 });
  assert.equal(isDateDisabled("2026-11-01", "2026-11-05", undefined), true);
  assert.equal(isDateDisabled("2026-11-05", "2026-11-05", "2026-11-10"), false);
  assert.equal(isDateDisabled("2026-11-11", "2026-11-05", "2026-11-10"), true);
});
