import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import DayGrid from "../../../shared/components/schedule/DayGrid";
import type { Weekday } from "../../../shared/utils/day.utils";
import type { ClassTime, TeachingSlot } from "../types";
import { addTimes, skippedNote, sortTimes, timeKey } from "../utils/week";
import { ALL_DAYS, allOn, cells, gridRows } from "../utils/week.grid";
import TimeAdder from "./TimeAdder";

const card = "rounded-xl border border-[#E4DDF2] p-3 sm:p-4 flex flex-col gap-3 min-w-0";

/** One week: add the class times, then tick their days in the table (same table as the sign-up form). */
export default function WeekEditor({
  times,
  fixed = [],
  onChange,
  onPending,
}: {
  times: ClassTime[];
  /** booked or blocked times of this subject: shown, never changed */
  fixed?: TeachingSlot[];
  onChange: (times: ClassTime[]) => void;
  /** true while a time is typed but not added yet; pass a stable function */
  onPending?: (pending: boolean) => void;
}) {
  /** times seen so far, so a row stays when its last day is unticked */
  const [starts, setStarts] = useState<string[]>(() => times.map((t) => t.time));
  const [added, setAdded] = useState(0);
  const daysCard = useRef<HTMLDivElement>(null);
  const rows = gridRows(starts, times, fixed);
  const total = times.length + fixed.length;

  /** Adds these classes. Ones too close to another class of this subject are skipped. Returns how many were added. */
  const tick = (wanted: ClassTime[]) => {
    const { added, skipped } = addTimes([...times, ...fixed], wanted);
    if (added.length > 0) {
      if (skipped.length > 0) toast(skippedNote(skipped), { id: "overlap" });
      setStarts([...new Set([...starts, ...added.map((t) => t.time)])]);
      onChange(sortTimes([...times, ...added]));
    }
    return added.length;
  };

  /** New times get an empty row; the tutor then ticks the days */
  const addRows = (wanted: string[]) => {
    const fresh = wanted.filter((t) => !rows.some((r) => r.time === t));
    if (fresh.length === 0) return "Already in the table below";
    setStarts([...starts, ...fresh]);
    setAdded((n) => n + 1);
    return "";
  };

  // the days are the next step, so bring them into view
  useEffect(() => {
    if (added > 0) daysCard.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [added]);

  /** Quick fill: exactly these days on every row; an empty list clears */
  const fill = (days: Weekday[]) => {
    const { added, skipped } = addTimes(fixed, cells(rows, days));
    if (skipped.length > 0) toast(skippedNote(skipped), { id: "overlap" });
    setStarts(rows.map((r) => r.time));
    onChange(sortTimes(added));
  };

  const toggle = (part: typeof rows, days: Weekday[]) => {
    const wanted = cells(part, days);
    if (!allOn(part, days) && tick(wanted) > 0) return;
    // everything that can be on is on, so this tap switches it off
    const keys = new Set(wanted.map(timeKey));
    const rest = times.filter((t) => !keys.has(timeKey(t)));
    if (rest.length < times.length) onChange(rest);
    else if (wanted.length > 0) toast("Less than 1 hour from another class of this subject on that day", { id: "overlap" });
  };
  const rowAt = (time: string) => rows.filter((r) => r.time === time);

  return (
    <div className="flex flex-col gap-4">
      <div className={card}>
        <div>
          <p className="m-0 text-sm font-semibold text-[#2A1650]">1. Class times</p>
          <p className="m-0 mt-0.5 text-xs text-gray-500">Choose a start and end time. Each class is 1 hour, so 4 PM to 7 PM makes 3 classes (4, 5 and 6 PM).</p>
        </div>
        <TimeAdder onAdd={addRows} onPending={onPending} />
      </div>

      {rows.length > 0 && (
        <div ref={daysCard} className={`${card} scroll-my-3`}>
          <p className="m-0 flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold text-[#2A1650]">
            2. Days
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
            onFill={fill}
            onRemoveRow={(time) => {
              setStarts(starts.filter((t) => t !== time));
              onChange(times.filter((t) => t.time !== time));
            }}
          />
          {rows.some((r) => r.days.length === 0 && !r.locked?.length) && (
            <p className="m-0 text-xs text-[#8A5A00]">Choose the days for each time. A time without a day is not saved.</p>
          )}
          {fixed.length > 0 && (
            <p className="m-0 text-[11px] text-gray-500">Grey ones are booked or blocked and stay as they are.</p>
          )}
        </div>
      )}
    </div>
  );
}
