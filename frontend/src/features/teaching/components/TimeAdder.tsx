import { useState } from "react";
import TimeInput from "../../../shared/components/TimeInput";
import { DAY_LONG, DAY_SHORT, WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { AdminButton } from "../../admin/components/ui";
import { hourlyStarts } from "../utils/week";

const PRESETS: { label: string; days: Weekday[] }[] = [
  { label: "Every day", days: [...WEEKDAYS] },
  { label: "Mon – Fri", days: ["mon", "tue", "wed", "thu", "fri"] },
  { label: "Sat – Sun", days: ["sat", "sun"] },
];

/** Start, end and days, added to the week in one go. `onAdd` returns a message when nothing could be added. */
export default function TimeAdder({ onAdd }: { onAdd: (starts: string[], days: Weekday[]) => string }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [days, setDays] = useState<Weekday[]>([]);
  const [error, setError] = useState("");
  /** remounts the two time inputs so they empty after adding */
  const [round, setRound] = useState(0);
  const starts = hourlyStarts(from, to);

  const problem = () => {
    if (!from || !to) return "Enter a start time and an end time";
    if (starts.length === 0) return "The end time must be at least 1 hour after the start. Check AM and PM.";
    if (days.length === 0) return "Choose at least one day";
    return onAdd(starts, days);
  };

  const add = () => {
    const message = problem();
    setError(message);
    if (message) return;
    // the days stay, for a second time on the same days
    setFrom("");
    setTo("");
    setRound((n) => n + 1);
  };

  const pickDays = (next: Weekday[]) => {
    setDays(next);
    setError("");
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <div role="group" aria-label="Start time">
          <p className="m-0 mb-1 text-xs font-medium text-gray-600">Start</p>
          <TimeInput key={`from-${round}`} value={from} onChange={(v) => { setFrom(v); setError(""); }} />
        </div>
        <div role="group" aria-label="End time">
          <p className="m-0 mb-1 text-xs font-medium text-gray-600">End</p>
          <TimeInput key={`to-${round}`} value={to} onChange={(v) => { setTo(v); setError(""); }} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs font-medium text-gray-600">Days</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => pickDays(p.days)}
              className="py-1 text-xs font-semibold text-[#6D35D9] hover:underline cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((d) => {
            const on = days.includes(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                aria-label={DAY_LONG[d]}
                onClick={() => pickDays(on ? days.filter((x) => x !== d) : [...days, d])}
                className={`h-9 min-w-[3rem] px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  on ? "bg-[#6D35D9] border-[#6D35D9] text-white" : "bg-white border-[#E4DDF2] text-[#655B7E] hover:border-[#6D35D9]"
                }`}
              >
                {DAY_SHORT[d]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <AdminButton size="sm" variant="soft" onClick={add} className="w-full sm:w-auto">
          + Add to week
        </AdminButton>
        {starts.length > 0 && !error && (
          <span className="text-xs text-gray-500">
            {starts.length === 1 ? "1 class" : `${starts.length} classes`} a day: {starts.map(formatTimeAMPM).join(", ")}
          </span>
        )}
      </div>
      {error && <p role="alert" className="m-0 text-xs text-red-500">{error}</p>}
    </div>
  );
}
