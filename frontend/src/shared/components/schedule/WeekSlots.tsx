import { DAY_LONG, DAY_SHORT, WEEKDAYS, type Weekday } from "../../utils/day.utils";
import { formatTimeAMPM } from "../../utils/time.utils";

export type SlotTone = "open" | "booked" | "blocked" | "added" | "removing";

export type WeekSlot = {
  key: string;
  day: Weekday;
  /** HH:mm */
  time: string;
  tone: SlotTone;
  /** short extra line: "2/5", "Blocked", "New" */
  note?: string;
};

const TONES: Record<SlotTone, { chip: string; label: string }> = {
  open: { chip: "bg-white border-[#CBB9F0] text-[#2A1650]", label: "Open" },
  booked: { chip: "bg-[#EFE7FD] border-[#6D35D9] text-[#5B2BC0]", label: "Has students" },
  blocked: { chip: "bg-gray-100 border-gray-200 text-gray-500", label: "Blocked" },
  added: { chip: "bg-[#FFF1D6] border-[#FBE2AE] text-[#8A5A00]", label: "Waiting to be added" },
  removing: { chip: "bg-[#FFE3DF] border-[#FFCBC4] text-[#C8372D] line-through", label: "Waiting to be removed" },
};

/**
 * A week in a small space: one column per day on wide screens, one line per day on phones.
 * Days without a class are left out. Chips become buttons when `onSelect` is given.
 */
export default function WeekSlots({ slots, onSelect }: { slots: WeekSlot[]; onSelect?: (key: string) => void }) {
  const used = [...new Set(slots.map((s) => s.tone))];
  const days = WEEKDAYS.filter((day) => slots.some((s) => s.day === day));
  // the key only helps when something is not a plain open time
  const showKey = used.some((tone) => tone !== "open");

  return (
    <div className="space-y-2">
      <div className="rounded-xl border border-[#EFE9FA] divide-y md:divide-y-0 md:divide-x divide-[#EFE9FA] md:grid md:grid-flow-col md:auto-cols-[minmax(0,9rem)] md:w-fit md:max-w-full">
        {days.map((day) => {
          const list = slots.filter((s) => s.day === day).sort((a, b) => a.time.localeCompare(b.time));
          return (
            <div key={day} className="flex md:flex-col gap-2 p-2 min-w-0">
              <p className="m-0 w-9 md:w-auto shrink-0 pt-1.5 md:pt-0 md:text-center text-xs font-semibold text-[#655B7E]">
                <abbr title={DAY_LONG[day]} className="no-underline">{DAY_SHORT[day]}</abbr>
              </p>
              <ul className="flex flex-wrap md:flex-col gap-1.5 min-w-0 flex-1">
                {list.map((slot) => (
                  <li key={slot.key}>
                    <Chip slot={slot} onSelect={onSelect} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      {showKey && (
        <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500">
          {used.map((tone) => (
            <span key={tone} className="inline-flex items-center gap-1">
              <span className={`w-3 h-3 rounded border ${TONES[tone].chip}`} aria-hidden />
              {TONES[tone].label}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function Chip({ slot, onSelect }: { slot: WeekSlot; onSelect?: (key: string) => void }) {
  const cls = `block w-full min-w-[5rem] md:min-w-0 rounded-lg border px-1.5 py-1 text-center text-xs font-semibold whitespace-nowrap ${TONES[slot.tone].chip}`;
  const body = (
    <>
      {formatTimeAMPM(slot.time)}
      {slot.note && <span className="block text-[10px] font-normal">{slot.note}</span>}
    </>
  );
  if (!onSelect) return <span className={cls}>{body}</span>;
  return (
    <button
      type="button"
      onClick={() => onSelect(slot.key)}
      className={`${cls} cursor-pointer hover:shadow-sm hover:brightness-95 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#6D35D9]/25`}
    >
      {body}
    </button>
  );
}
