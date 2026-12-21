import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { DAY_LONG, DAY_SHORT, WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import type { FacultyForm } from "../hooks/useFacultyForm";
import { rowDays } from "../utils/schedule.utils";

/**
 * Weekly grid: one row per class time, one column per day. Tick a cell = that subject is taught then.
 * `gridKey` is the shared schedule (ALL_SUBJECTS) or one subject's id.
 */
export default function ScheduleGrid({
  form,
  gridKey,
  gridLabel,
}: {
  form: FacultyForm;
  gridKey: string;
  gridLabel: string;
}) {
  const { timeRows, clearFieldError } = form;
  const touch = (fn: () => void) => { fn(); clearFieldError("slots"); };

  return (
    <div className="border border-gray-200 rounded-lg overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-gray-500 uppercase tracking-wide w-[92px]">Time</th>
            {WEEKDAYS.map((d) => {
              const onRows = timeRows.filter((r) => rowDays(r, gridKey).includes(d)).length;
              const state = onRows === 0 ? "off" : onRows === timeRows.length ? "on" : "some";
              return (
                <th key={d} className="px-0.5 py-1.5 text-center">
                  {/* day switch: on for every time / off for every time */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state === "on" ? "true" : state === "some" ? "mixed" : "false"}
                    onClick={() => touch(() => form.handleToggleColumn(gridKey, d))}
                    title={state === "on" ? `Turn ${DAY_LONG[d]} off for every time` : `Turn ${DAY_LONG[d]} on for every time`}
                    className={`w-10 h-7 rounded-full text-[11px] font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
                      state === "on"
                        ? "bg-[#6D35D9] border-[#6D35D9] text-white"
                        : state === "some"
                          ? "bg-[#EDE6FB] border-[#CBB9F0] text-[#6D35D9]"
                          : "bg-white border-[#E4DDF2] text-gray-400 hover:border-[#6D35D9] hover:text-[#6D35D9]"
                    }`}
                  >
                    {DAY_SHORT[d]}
                  </button>
                </th>
              );
            })}
            <th className="w-[44px]" />
          </tr>
        </thead>
        <tbody>
          {timeRows.map((row) => {
            const days = rowDays(row, gridKey);
            const full = days.length === WEEKDAYS.length;
            return (
              <tr key={row.time} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                <td className="px-3 py-1.5 font-semibold text-gray-800 whitespace-nowrap">{formatTimeAMPM(row.time)}</td>
                {WEEKDAYS.map((d: Weekday) => {
                  const on = days.includes(d);
                  return (
                    <td key={d} className="px-0.5 py-1.5 text-center">
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${gridLabel}: ${DAY_LONG[d]} ${formatTimeAMPM(row.time)}`}
                        onClick={() => touch(() => form.handleToggleDay(row.time, gridKey, d))}
                        className={`w-8 h-8 rounded-lg border text-xs font-bold transition-colors ${
                          on
                            ? "bg-[#6D35D9] border-[#6D35D9] text-white"
                            : "bg-white border-[#E4DDF2] text-transparent hover:border-[#6D35D9]"
                        }`}
                      >
                        ✓
                      </button>
                    </td>
                  );
                })}
                <td className="px-1 py-1.5 text-center">
                  <button
                    type="button"
                    onClick={() => touch(() => form.handleToggleRowAllDays(row.time, gridKey))}
                    className="h-6 px-2 rounded-full bg-[#F4F1FA] text-[10px] font-semibold text-[#6D35D9] hover:bg-[#EDE6FB] whitespace-nowrap"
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
  );
}
