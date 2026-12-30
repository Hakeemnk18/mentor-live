import { useState } from "react";
import toast from "react-hot-toast";
import DayGrid from "../../../shared/components/schedule/DayGrid";
import type { Weekday } from "../../../shared/utils/day.utils";
import type { ClassTime, TeachingSlot } from "../types";
import { addTimes, sortTimes, timeKey } from "../utils/week";
import { ALL_DAYS, allOn, cells, gridRows } from "../utils/week.grid";
import TimeAdder from "./TimeAdder";

const card = "rounded-xl border border-[#E4DDF2] p-3 sm:p-4 flex flex-col gap-3 min-w-0";

/** One week: add a time with its days, then fix single days in the table. */
export default function WeekEditor({
  times,
  fixed = [],
  others,
  onChange,
}: {
  times: ClassTime[];
  /** booked or blocked times of this subject: shown, never changed */
  fixed?: TeachingSlot[];
  /** times of the other subjects */
  others: ClassTime[];
  onChange: (times: ClassTime[]) => void;
}) {
  /** times seen so far, so a row stays when its last day is unticked */
  const [starts, setStarts] = useState<string[]>(() => times.map((t) => t.time));
  const rows = gridRows(starts, times, fixed);
  const total = times.length + fixed.length;

  /** Adds these classes. Ones that overlap another class are skipped. Returns how many were added. */
  const tick = (wanted: ClassTime[]) => {
    const { added, skipped } = addTimes([...times, ...fixed], others, wanted);
    if (added.length > 0) {
      if (skipped.length > 0) toast(`Skipped, they overlap another class: ${skipped.join(", ")}`, { id: "overlap" });
      setStarts([...new Set([...starts, ...added.map((t) => t.time)])]);
      onChange(sortTimes([...times, ...added]));
    }
    return added.length;
  };

  const add = (from: string[], days: Weekday[]) =>
    tick(from.flatMap((time) => days.map((day) => ({ day, time })))) > 0
      ? ""
      : "These classes are already in the week, or overlap another class.";

  const toggle = (part: typeof rows, days: Weekday[]) => {
    const wanted = cells(part, days);
    if (!allOn(part, days) && tick(wanted) > 0) return;
    // everything that can be on is on, so this tap switches it off
    const keys = new Set(wanted.map(timeKey));
    const rest = times.filter((t) => !keys.has(timeKey(t)));
    if (rest.length < times.length) onChange(rest);
    else if (wanted.length > 0) toast("This overlaps another class on that day", { id: "overlap" });
  };
  const rowAt = (time: string) => rows.filter((r) => r.time === time);

  return (
    <div className="flex flex-col gap-4">
      <div className={card}>
        <div>
          <p className="m-0 text-sm font-semibold text-[#2A1650]">Add class times</p>
          <p className="m-0 mt-0.5 text-xs text-gray-500">Each class is 1 hour. 4 PM to 7 PM makes 3 classes.</p>
        </div>
        <TimeAdder onAdd={add} />
      </div>

      {rows.length > 0 && (
        <div className={card}>
          <p className="m-0 flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold text-[#2A1650]">
            Weekly classes
            <span className="text-xs font-normal text-gray-500">
              {total} class{total === 1 ? "" : "es"} a week
            </span>
          </p>
          <DayGrid
            rows={rows}
            label="Class times"
            onToggleDay={(time, day) => toggle(rowAt(time), [day])}
            onToggleColumn={(day) => toggle(rows, [day])}
            onToggleRow={(time) => toggle(rowAt(time), ALL_DAYS)}
            onRemoveRow={(time) => {
              setStarts(starts.filter((t) => t !== time));
              onChange(times.filter((t) => t.time !== time));
            }}
          />
          {fixed.length > 0 && (
            <p className="m-0 text-[11px] text-gray-500">Grey ones are booked or blocked and stay as they are.</p>
          )}
        </div>
      )}
    </div>
  );
}
