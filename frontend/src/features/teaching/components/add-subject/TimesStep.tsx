import { useState } from "react";
import toast from "react-hot-toast";
import ConfirmModal from "../../../admin/components/ConfirmModal";
import { AdminSelect } from "../../../admin/components/ui";
import type { ClassTime, TeachingSubject } from "../../types";
import type { NewItem } from "../../utils/pick";
import { copyToAll, groupByWeek, joinWeeks, openTimes, setWeek, splitWeeks, weekOf, type Plan } from "../../utils/plan";
import { addTimes, sortTimes } from "../../utils/week";
import ChoiceCards from "../ChoiceCards";
import WeekEditor from "../WeekEditor";

/** Step 2: one week for every new subject, or a week for each. Current subjects are not touched. */
export default function TimesStep({
  items,
  plan,
  activeId,
  sources,
  others,
  onActive,
  onChange,
}: {
  items: NewItem[];
  plan: Plan;
  /** the subject whose week is open */
  activeId: string;
  /** current subjects that have class times to copy */
  sources: TeachingSubject[];
  /** times of the current subjects */
  others: ClassTime[];
  onActive: (id: string) => void;
  onChange: (next: Plan) => void;
}) {
  const [askJoin, setAskJoin] = useState(false);
  /** remounts the editor after the whole week was replaced */
  const [round, setRound] = useState(0);

  const active = items.find((i) => i.id === activeId) ?? items[0];
  const week = weekOf(plan, active.id);
  // a tutor cannot teach two half-overlapping classes, so the other new subjects count too
  const busy = plan.same ? others : [...others, ...items.filter((i) => i.id !== active.id).flatMap((i) => weekOf(plan, i.id))];
  const differ = groupByWeek(plan, items).length > 1;

  const copyFrom = (id: string) => {
    const source = sources.find((s) => s.id === id);
    if (!source) return;
    const { added, skipped } = addTimes([], busy, openTimes(source));
    if (added.length === 0) return void toast.error("These times overlap your other new subjects");
    onChange(setWeek(plan, active.id, sortTimes(added)));
    setRound((n) => n + 1);
    if (skipped.length > 0) toast(`Skipped, they overlap another class: ${skipped.join(", ")}`, { id: "overlap" });
    else toast.success("Times copied. You can still change them.");
  };

  const join = () => {
    onChange(joinWeeks(plan, active.id));
    setAskJoin(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {items.length > 1 && (
        <ChoiceCards
          label="Class times"
          value={plan.same ? "same" : "each"}
          options={[
            { value: "same", title: `Same times for all ${items.length}` },
            { value: "each", title: "Different times for each" },
          ]}
          onPick={(choice) => {
            if ((choice === "same") === plan.same) return;
            if (choice === "each") onChange(splitWeeks(plan, items));
            else if (differ) setAskJoin(true);
            else join();
          }}
        />
      )}

      {plan.same || items.length === 1 ? (
        <p className="m-0 text-xs text-gray-500">
          For: <b className="font-semibold text-[#2A1650]">{items.map((i) => i.label).join(", ")}</b>
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-xs font-semibold text-gray-600">Choose a subject, then set its times</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Subject">
            {items.map((i) => {
              const on = i.id === active.id;
              const count = weekOf(plan, i.id).length;
              return (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onActive(i.id)}
                  className={`min-h-9 px-3 py-1.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                    on ? "bg-[#6D35D9] border-[#6D35D9] text-white" : "bg-white border-[#E4DDF2] text-[#2A1650] hover:border-[#6D35D9]"
                  }`}
                >
                  {i.label}
                  <span className={`block font-normal ${on ? "text-white/85" : count > 0 ? "text-gray-500" : "text-red-500"}`}>
                    {count > 0 ? `✓ ${count} class${count === 1 ? "" : "es"} a week` : "No times yet"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sources.length > 0 && (
        <div>
          <p className="m-0 mb-1.5 text-xs font-semibold text-gray-600">
            Copy times from a current subject{" "}
            <span className="font-normal text-gray-400">({week.length > 0 ? "replaces the times below" : "optional"})</span>
          </p>
          <AdminSelect
            label="Copy times from a current subject"
            placeholder="Choose a subject to copy"
            searchable={sources.length > 6}
            value=""
            onChange={copyFrom}
            options={sources.map((s) => ({ value: s.id, label: s.label }))}
          />
        </div>
      )}

      <WeekEditor
        key={`${plan.same ? "all" : active.id}-${round}`}
        times={week}
        others={busy}
        onChange={(times) => onChange(setWeek(plan, active.id, times))}
      />

      {!plan.same && items.length > 1 && week.length > 0 && differ && (
        <button
          type="button"
          onClick={() => {
            onChange(copyToAll(plan, active.id, items));
            toast.success(`Times copied to all ${items.length} new subjects`);
          }}
          className="self-start min-h-9 px-4 rounded-full bg-[#F4F1FA] text-xs font-semibold text-[#6D35D9] hover:bg-[#EDE6FB] cursor-pointer"
        >
          Apply these times to all {items.length} new subjects
        </button>
      )}

      <p className="m-0 text-xs text-gray-500">
        Only the new subjects get these times. When two subjects share a time, one booking closes it for both.
      </p>

      <ConfirmModal
        open={askJoin}
        title="Use the same times for all?"
        message={`The times of ${active.label} will be used for all ${items.length} new subjects. The other times you set here are replaced.`}
        confirmLabel="Use these times"
        confirmVariant="warning"
        onConfirm={join}
        onClose={() => setAskJoin(false)}
      />
    </div>
  );
}
