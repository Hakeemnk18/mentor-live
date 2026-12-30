import type { ReactNode } from "react";
import { DAY_LONG, DAY_SHORT, WEEKDAYS } from "../../../../shared/utils/day.utils";
import type { ClassTime } from "../../types";
import { feeOf, type NewItem, type Pick } from "../../utils/pick";
import { groupWeek } from "../../utils/week";

/** Step 3: the new subjects, their fees and their times at a glance, each part with an Edit button */
export default function CheckStep({
  picks,
  weeks,
  note,
  nextSteps,
  onEdit,
}: {
  picks: Pick[];
  /** subjects that share a week, together */
  weeks: { items: NewItem[]; times: ClassTime[] }[];
  note: string;
  /** what happens after saving, in order (left out when it is live at once) */
  nextSteps?: string[];
  onEdit: (step: number) => void;
}) {
  const total = picks.reduce((n, p) => n + p.classes.length, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-[#E4DDF2] divide-y divide-[#EFE9FA]">
        <Part title="Subjects and fees" onEdit={() => onEdit(0)}>
          <div className="flex flex-col gap-4">
            {picks.map((p) => (
              <div key={p.key} className="flex flex-col gap-2">
                <p className="m-0 flex flex-wrap items-center gap-2 text-base font-bold text-[#2A1650]">
                  {p.subjectName}
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4F1FA] text-xs font-semibold text-[#6D35D9]">{p.syllabus}</span>
                </p>
                <ul className="m-0 p-0 list-none grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {p.classes.map((c) => (
                    <li key={c.id} className="rounded-lg bg-[#FAF8FE] border border-[#EFE9FA] px-3 py-2 text-center">
                      <span className="block text-xs text-[#655B7E]">{c.name}</span>
                      <span className="block text-base font-bold text-[#2A1650]">
                        ₹{feeOf(p, c.id)}
                        <span className="text-xs font-normal text-gray-400">/hr</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Part>

        <Part title="Class times" onEdit={() => onEdit(1)}>
          <div className="flex flex-col gap-4">
            {weeks.map((w) => (
              <div key={w.items[0].id} className="flex flex-col gap-2">
                {total > 1 && (
                  <p className="m-0 text-sm font-semibold text-[#2A1650]">
                    {weeks.length === 1 ? `Same times for all ${total}` : w.items.map((i) => i.label).join(", ")}
                  </p>
                )}
                <Week times={w.times} />
              </div>
            ))}
          </div>
        </Part>
      </div>

      {nextSteps && (
        <ol className="m-0 p-0 list-none grid sm:grid-cols-3 gap-2">
          {nextSteps.map((text, i) => (
            <li key={text} className="flex items-center gap-2 text-xs font-medium text-[#655B7E]">
              <span className="w-6 h-6 shrink-0 rounded-full bg-[#EDE6FB] text-[#6D35D9] font-bold flex items-center justify-center">{i + 1}</span>
              {text}
            </li>
          ))}
        </ol>
      )}
      <p className="m-0 rounded-lg bg-[#F1FBF5] border border-[#C3EAD3] px-3 py-2 text-xs text-[#1E7A4B]">✓ {note}</p>
    </div>
  );
}

function Week({ times }: { times: ClassTime[] }) {
  return (
    <ul className="m-0 p-0 list-none flex flex-col gap-3">
      {groupWeek(times).map((g) => (
        <li key={g.days.join()} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span className="flex gap-1" role="img" aria-label={g.days.map((d) => DAY_LONG[d]).join(", ")}>
            {WEEKDAYS.map((d) => (
              <span
                key={d}
                className={`w-9 h-7 rounded-md text-[11px] font-semibold flex items-center justify-center ${
                  g.days.includes(d) ? "bg-[#6D35D9] text-white" : "bg-gray-100 text-gray-300"
                }`}
              >
                {DAY_SHORT[d]}
              </span>
            ))}
          </span>
          <span className="text-sm font-semibold text-[#2A1650]">
            {g.label}
            <span className="ml-1.5 text-xs font-normal text-gray-500">
              {g.perDay} class{g.perDay === 1 ? "" : "es"} a day
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Part({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <section className="p-3 sm:p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="m-0 text-xs font-semibold text-gray-500">{title}</h3>
        <button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className="text-xs font-semibold text-[#6D35D9] hover:underline cursor-pointer">
          Edit
        </button>
      </div>
      {children}
    </section>
  );
}
