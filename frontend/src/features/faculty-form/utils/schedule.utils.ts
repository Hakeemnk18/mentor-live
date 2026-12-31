import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { DAY_SHORT, WEEKDAYS, dayOrder, type Weekday } from "../../../shared/utils/day.utils";
import type { TimeRow } from "../types";
import { ALL_SUBJECTS } from "../constants";

/** "09:30" → 570 */
export const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** 570 → "09:30" */
export const toHHMM = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** All days ticked for one subject in one row */
export const rowDays = (row: TimeRow, variantId: string): Weekday[] => row.days[variantId] ?? [];

/** Unique days, Mon → Sun */
export const sortDays = (days: Weekday[]) => [...new Set(days)].sort((a, b) => dayOrder(a) - dayOrder(b));

/**
 * Saved class times → the rows of the class times step. One shared schedule when every subject
 * has the same times, else a schedule per subject.
 */
export const rowsFromSlots = (
  slots: { variantId?: string; day?: string; time: string }[],
  variantIds: string[],
): { rows: TimeRow[]; same: boolean } => {
  const byTime = new Map<string, TimeRow>();
  for (const s of slots) {
    if (!s.variantId || !s.day || !variantIds.includes(s.variantId)) continue;
    const row = byTime.get(s.time) ?? { time: s.time, days: {} };
    row.days[s.variantId] = sortDays([...rowDays(row, s.variantId), s.day as Weekday]);
    byTime.set(s.time, row);
  }
  const rows = [...byTime.values()].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
  const same = rows.every((r) => variantIds.every((v) => rowDays(r, v).join() === rowDays(r, variantIds[0]).join()));
  if (!same) return { rows, same };
  return { rows: rows.map((r) => ({ time: r.time, days: { [ALL_SUBJECTS]: rowDays(r, variantIds[0]) } })), same };
};

/** "Every day", "Mon – Fri", "Sat – Sun", "Fri – Sun", or "Mon, Wed, Fri" */
export const describeDays = (days: Weekday[]): string => {
  const sorted = sortDays(days);
  if (sorted.length === WEEKDAYS.length) return "Every day";
  if (sorted.length >= 5) {
    const off = WEEKDAYS.filter((d) => !sorted.includes(d)).map((d) => DAY_SHORT[d]);
    const workweek = sorted.join(",") === "mon,tue,wed,thu,fri";
    if (!workweek) return `Every day except ${off.join(" & ")}`;
  }
  const idx = sorted.map((d) => dayOrder(d));
  const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  if (consecutive && sorted.length >= 2) return `${DAY_SHORT[sorted[0]]} – ${DAY_SHORT[sorted[sorted.length - 1]]}`;
  return sorted.map((d) => DAY_SHORT[d]).join(", ");
};

/** "3:00 PM – 7:00 PM" for 3+ back-to-back hourly classes, else "6:30 AM, 7:30 AM, 3:30 PM" */
export const describeTimes = (times: string[]): string => {
  const mins = times.map(toMinutes).sort((a, b) => a - b);
  const hourly = mins.length >= 3 && mins.every((m, i) => i === 0 || m - mins[i - 1] === 60);
  if (hourly) {
    const endHHMM = toHHMM((mins[mins.length - 1] + 60) % (24 * 60));
    return `${formatTimeAMPM(times.find((t) => toMinutes(t) === mins[0])!)} – ${formatTimeAMPM(endHHMM)}`;
  }
  return mins.map((m) => formatTimeAMPM(toHHMM(m))).join(", ");
};

/**
 * Plain-English lines for one weekly schedule, grouping times that share the same days:
 *   ["Every day · 3:00 PM – 7:00 PM", "Sat – Sun · 10:00 AM"]
 */
export const describeSchedule = (rows: { time: string; days: Weekday[] }[]): string[] => {
  const byDays = new Map<string, { days: Weekday[]; times: string[] }>();
  for (const r of rows) {
    if (r.days.length === 0) continue;
    const key = sortDays(r.days).join(",");
    if (!byDays.has(key)) byDays.set(key, { days: r.days, times: [] });
    byDays.get(key)!.times.push(r.time);
  }
  return [...byDays.values()].map((g) => {
    const n = g.times.length;
    const perDay = n >= 3 && describeTimes(g.times).includes("–") ? ` (${n} classes a day)` : "";
    return `${describeDays(g.days)} · ${describeTimes(g.times)}${perDay}`;
  });
};

/**
 * "HH:mm" (today's date, local time) → the ISO timestamp the API stores.
 * Used for every class slot sent to the backend.
 */
export const timeStringToISOSlot = (time: string): { time: string } => {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  const localIsoDate = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return { time: localIsoDate.toISOString() };
};
