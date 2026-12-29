import { DAY_LONG, DAY_SHORT, WEEKDAYS, type Weekday } from "../utils/day.utils";
import { formatTimeAMPM } from "../utils/time.utils";

type GridSlot = { day: Weekday; time: string };
type State = "kept" | "added" | "removed";

const CELL: Record<State, { mark: string; cls: string; label: string }> = {
  added: { mark: "+", cls: "bg-[#DDF3E6] text-[#1E7A4B]", label: "Added" },
  removed: { mark: "−", cls: "bg-[#FFE3DF] text-[#C8372D]", label: "Removed" },
  kept: { mark: "•", cls: "bg-[#F4F1FA] text-[#A39CB5]", label: "No change" },
};

/** One week (days across, times down) showing which class times are added, removed or unchanged. */
export default function WeekChangeGrid({ kept, added, removed }: { kept: GridSlot[]; added: GridSlot[]; removed: GridSlot[] }) {
  const states = new Map<string, State>();
  const put = (slots: GridSlot[], state: State) => slots.forEach((s) => states.set(`${s.day}|${s.time}`, state));
  put(kept, "kept");
  put(added, "added");
  put(removed, "removed");
  const times = [...new Set([...kept, ...added, ...removed].map((s) => s.time))].sort();
  const shown = [...new Set(states.values())];

  return (
    <div className="space-y-2">
      <table className="w-full table-fixed border-separate border-spacing-0.5 text-center">
        <thead>
          <tr>
            <th className="w-16 sm:w-20" aria-label="Time" />
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" className="text-[11px] font-semibold text-[#655B7E] py-1">
                {DAY_SHORT[d]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {times.map((time) => (
            <tr key={time}>
              <th scope="row" className="text-left text-[11px] font-semibold text-[#2A1650] whitespace-nowrap">
                {formatTimeAMPM(time)}
              </th>
              {WEEKDAYS.map((d) => {
                const state = states.get(`${d}|${time}`);
                return (
                  <td
                    key={d}
                    className={`h-7 rounded-md text-sm font-bold ${state ? CELL[state].cls : ""}`}
                    title={state ? `${DAY_LONG[d]} ${formatTimeAMPM(time)}: ${CELL[state].label}` : undefined}
                  >
                    {state && (
                      <>
                        <span aria-hidden>{CELL[state].mark}</span>
                        <span className="sr-only">{CELL[state].label}</span>
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="m-0 flex flex-wrap gap-3 text-[11px] text-gray-500">
        {shown.map((s) => (
          <span key={s} className="inline-flex items-center gap-1">
            <span className={`w-4 h-4 rounded inline-flex items-center justify-center font-bold ${CELL[s].cls}`} aria-hidden>
              {CELL[s].mark}
            </span>
            {CELL[s].label}
          </span>
        ))}
      </p>
    </div>
  );
}
