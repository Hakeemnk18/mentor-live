/** Turns a week of classes into rows of the day picker, and back. */
import type { DayGridRow } from "../../../shared/components/schedule/DayGrid";
import { WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import type { ClassTime } from "../types";

const daysAt = (list: ClassTime[], time: string) => list.filter((t) => t.time === time).map((t) => t.day);

/** One row per time. `starts` keeps times whose days are not ticked yet. */
export const gridRows = (starts: string[], times: ClassTime[], fixed: ClassTime[]): DayGridRow[] =>
  [...new Set([...starts, ...times.map((t) => t.time), ...fixed.map((t) => t.time)])]
    .sort()
    .map((time) => ({ time, days: daysAt(times, time), locked: daysAt(fixed, time) }));

export const cells = (rows: DayGridRow[], days: Weekday[]): ClassTime[] =>
  rows.flatMap((r) => days.filter((d) => !r.locked?.includes(d)).map((day) => ({ day, time: r.time })));

/** Everything is ticked already, so the next tap unticks it */
export const allOn = (rows: DayGridRow[], days: Weekday[]) =>
  cells(rows, days).every((c) => rows.some((r) => r.time === c.time && r.days.includes(c.day)));

export const ALL_DAYS: Weekday[] = [...WEEKDAYS];
