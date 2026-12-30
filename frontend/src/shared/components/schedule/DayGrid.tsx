import { DAY_LONG, DAY_SHORT, WEEKDAYS, type Weekday } from "../../utils/day.utils";
import { formatTimeAMPM } from "../../utils/time.utils";

export type DayGridRow = {
  /** HH:mm */
  time: string;
  days: Weekday[];
  /** booked or blocked days: shown, but cannot be changed */
  locked?: Weekday[];
};

const QUICK_FILLS: { label: string; days: Weekday[] }[] = [
  { label: "Every day", days: [...WEEKDAYS] },
  { label: "Mon – Fri", days: ["mon", "tue", "wed", "thu", "fri"] },
  { label: "Sat – Sun", days: ["sat", "sun"] },
];

const pill = "h-8 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer";

/** Ticked or locked: the class exists on that day */
const taken = (row: DayGridRow, day: Weekday) => row.days.includes(day) || !!row.locked?.includes(day);

/**
 * Day picker for a week: one row per class time, one column per day, with quick fill buttons.
 * Used by the sign-up and admin forms, and when adding a subject or changing its times.
 */
export default function DayGrid({
  rows,
  label,
  onToggleDay,
  onToggleColumn,
  onToggleRow,
  onFill,
  onRemoveRow,
}: {
  rows: DayGridRow[];
  /** whose week this is, for screen readers */
  label: string;
  onToggleDay: (time: string, day: Weekday) => void;
  onToggleColumn: (day: Weekday) => void;
  onToggleRow: (time: string) => void;
  /** set these days on every row; an empty list clears */
  onFill?: (days: Weekday[]) => void;
  /** shows a remove button on rows without a locked day */
  onRemoveRow?: (time: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 min-w-0">
      {onFill && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-gray-500 mr-1">Quick fill:</span>
          {QUICK_FILLS.map((q) => (
            <button key={q.label} type="button" onClick={() => onFill(q.days)} className={`${pill} text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB]`}>
              {q.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onFill([])}
            className={`${pill} bg-white border border-[#E4DDF2] text-gray-500 hover:text-red-500 hover:border-red-200`}
          >
            Clear
          </button>
        </div>
      )}
      <p className="m-0 text-[11px] text-gray-500">
        {onFill ? (
          <>
            Tip: tap a <b>day</b> to switch it on or off for every time (e.g. Every day, then tap FRI to remove Friday). Tap{" "}
            <b>All</b> on a row to do the same for one time.
          </>
        ) : (
          "Tap a box to add or remove one class. Tap a day name to change that day for every time."
        )}
      </p>

      <div className="border border-gray-200 rounded-lg overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-3 py-2 text-[11px] font-semibold text-gray-500 uppercase tracking-wide w-[92px]">Time</th>
              {WEEKDAYS.map((d) => (
                <th key={d} className="px-0.5 py-1.5 text-center">
                  <DaySwitch day={d} rows={rows} onClick={() => onToggleColumn(d)} />
                </th>
              ))}
              <th className="w-[44px]" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const full = WEEKDAYS.every((d) => taken(row, d));
              return (
                <tr key={row.time} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                  <td className="px-3 py-1.5 font-semibold text-gray-800 whitespace-nowrap">
                    {formatTimeAMPM(row.time)}
                    {onRemoveRow && !row.locked?.length && (
                      <button
                        type="button"
                        onClick={() => onRemoveRow(row.time)}
                        aria-label={`Remove ${formatTimeAMPM(row.time)}`}
                        title="Remove this time"
                        className="ml-1 w-6 h-6 rounded-full text-base font-normal leading-none text-gray-400 hover:text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </td>
                  {WEEKDAYS.map((d) => (
                    <td key={d} className="px-0.5 py-1.5 text-center">
                      <DayCell row={row} day={d} label={label} onClick={() => onToggleDay(row.time, d)} />
                    </td>
                  ))}
                  <td className="px-1 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => onToggleRow(row.time)}
                      className="h-6 px-2 rounded-full bg-[#F4F1FA] text-[10px] font-semibold text-[#6D35D9] hover:bg-[#EDE6FB] whitespace-nowrap cursor-pointer"
                      title={full ? "Untick every day at this time" : "Tick every day at this time"}
                    >
                      {full ? "None" : "All"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Day header: on for every time / off for every time */
function DaySwitch({ day, rows, onClick }: { day: Weekday; rows: DayGridRow[]; onClick: () => void }) {
  const onRows = rows.filter((r) => taken(r, day)).length;
  const state = onRows === 0 ? "off" : onRows === rows.length ? "on" : "some";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={state === "on" ? "true" : state === "some" ? "mixed" : "false"}
      onClick={onClick}
      title={state === "on" ? `Turn ${DAY_LONG[day]} off for every time` : `Turn ${DAY_LONG[day]} on for every time`}
      className={`w-10 h-7 rounded-full text-[11px] font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
        state === "on"
          ? "bg-[#6D35D9] border-[#6D35D9] text-white"
          : state === "some"
            ? "bg-[#EDE6FB] border-[#CBB9F0] text-[#6D35D9]"
            : "bg-white border-[#E4DDF2] text-gray-400 hover:border-[#6D35D9] hover:text-[#6D35D9]"
      }`}
    >
      {DAY_SHORT[day]}
    </button>
  );
}

function DayCell({ row, day, label, onClick }: { row: DayGridRow; day: Weekday; label: string; onClick: () => void }) {
  const locked = !!row.locked?.includes(day);
  const on = row.days.includes(day);
  const name = `${label}: ${DAY_LONG[day]} ${formatTimeAMPM(row.time)}`;
  return (
    <button
      type="button"
      aria-pressed={on || locked}
      aria-label={locked ? `${name}, booked or blocked` : name}
      title={locked ? "Booked or blocked, so it cannot be changed" : undefined}
      disabled={locked}
      onClick={onClick}
      className={`w-8 h-8 rounded-lg border text-xs font-bold transition-colors ${
        locked
          ? "bg-gray-200 border-gray-300 text-gray-500 cursor-not-allowed"
          : on
            ? "bg-[#6D35D9] border-[#6D35D9] text-white cursor-pointer"
            : "bg-white border-[#E4DDF2] text-transparent hover:border-[#6D35D9] cursor-pointer"
      }`}
    >
      ✓
    </button>
  );
}
