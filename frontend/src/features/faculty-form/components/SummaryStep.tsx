import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { DAY_LONG, DAY_SHORT, WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import type { FacultyForm } from "../hooks/useFacultyForm";
import { blockFee } from "../utils/subject.utils";
import { describeSchedule, rowDays } from "../utils/schedule.utils";
import { SummaryCard } from "./FormParts";

/**
 * Last step: everything in one place, each card has an Edit button back to its step.
 * In edit mode a card is marked CHANGED when it differs from the saved faculty.
 */
export default function SummaryStep({ form }: { form: FacultyForm }) {
  const { mode, options } = form;
  const showTimes = mode === "create" || !!options.editSchedule || form.newVariantIds.size > 0;
  const needsApproval = !!options.editSchedule && (form.subjectsChanged || form.timesChanged);

  return (
    <div className="space-y-3">
      {needsApproval && (
        <p className="m-0 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
          Subject, fee and class time changes go to the admin for approval. Your current ones stay live until then.
        </p>
      )}
      <ProfileCard form={form} onEdit={() => form.goToStepKey("profile")} />
      {options.contact && (
        <SummaryCard title="Contact" onEdit={() => form.goToStepKey("contact")}>
          <p className="m-0 text-sm text-[#2A1650]">{form.contactEmail}</p>
          <p className="m-0 mt-0.5 text-sm text-gray-600">
            {form.contactPhone} {form.phoneVerified && <span className="text-xs font-semibold text-green-600">· confirmed</span>}
          </p>
        </SummaryCard>
      )}
      <SubjectsCard form={form} onEdit={() => form.goToStepKey("subjects")} />
      {showTimes && <TimesCard form={form} onEdit={() => form.goToStepKey("times")} />}
      {mode === "create" && options.chapters && (
        <SummaryCard title="Chapter classes" onEdit={() => form.goToStepKey("chapters")}>
          {form.chapterSlots.length === 0 ? (
            <p className="text-sm text-gray-400">None added (optional)</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {form.chapterSlots.map((cs) => (
                <span key={cs.chapter} className="px-2.5 py-1 rounded-full bg-[#F4F1FA] text-xs font-medium text-[#6D35D9]">
                  {cs.label ?? cs.chapter}
                </span>
              ))}
            </div>
          )}
        </SummaryCard>
      )}
    </div>
  );
}

function ProfileCard({ form, onEdit }: { form: FacultyForm; onEdit: () => void }) {
  return (
    <SummaryCard title="Profile & photo" changed={form.profileChanged || form.photoChanged} onEdit={onEdit}>
      <div className="flex gap-3">
        {form.imageUrl && (
          <img src={form.imageUrl} alt="" className="w-24 aspect-[7/5] rounded-lg object-cover shrink-0 border border-[#E4DDF2]" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#2A1650]">{form.name}</p>
          <p className="text-xs font-semibold text-[#FF6B5E] mt-0.5">
            {form.qualifications.split(",").map((q) => q.trim()).filter(Boolean).join(" · ")}
          </p>
          <p className="text-xs text-gray-500 mt-1 line-clamp-3">{form.description}</p>
          {form.photoChanged && <p className="mt-1 text-[11px] font-semibold text-[#FF6B5E]">New photo</p>}
        </div>
      </div>
      {(form.options.demoClass || form.options.featured) && (
        <div className="mt-3 grid gap-1 text-xs">
          {form.options.demoClass && (
            <p className="text-gray-500 truncate">
              Demo video:{" "}
              <a href={form.demoClass} target="_blank" rel="noreferrer" className="text-[#6D35D9] hover:underline">
                {form.demoClass}
              </a>
            </p>
          )}
          {form.options.featured && (
            <p className="text-gray-500">
              Home page: <span className="font-semibold text-[#2A1650]">{form.isFeatured ? "Shown" : "Not shown"}</span>
            </p>
          )}
        </div>
      )}
    </SummaryCard>
  );
}

function SubjectsCard({ form, onEdit }: { form: FacultyForm; onEdit: () => void }) {
  const rupee = String.fromCharCode(8377);
  return (
    <SummaryCard title="Subjects & fees" changed={form.subjectsChanged} onEdit={onEdit}>
      {/* one line per subject: "Mathematics · State · 8th, 9th, 10th · ₹400/hr" */}
      <ul className="m-0 pl-0 list-none space-y-2">
        {form.blocks
          .filter((b) => b.syllabusId && b.subjectName && b.classIds.some((c) => form.classAvailable(b, c)))
          .map((b) => {
            const cls = b.classIds.filter((c) => form.classAvailable(b, c));
            const fees = cls.map((c) => blockFee(b, c));
            const sameFee = fees.every((f) => f === fees[0]);
            return (
              <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                <span className="text-[#2A1650]">
                  <b className="font-semibold">{b.subjectName}</b>
                  <span className="text-gray-500"> · {form.syllabusName(b.syllabusId)} · {cls.map(form.className).join(", ")}</span>
                </span>
                <span className="font-semibold text-[#2A1650] whitespace-nowrap">
                  {sameFee
                    ? <>{rupee}{fees[0] ?? 0}<span className="text-xs font-normal text-gray-400">/hr</span></>
                    : <span className="text-xs font-normal text-gray-600">
                        {cls.map((c) => `${form.className(c)} ${rupee}${blockFee(b, c)}`).join(" · ")} /hr
                      </span>}
                </span>
              </li>
            );
          })}
      </ul>
      <p className="m-0 mt-2 text-xs text-gray-400">
        {form.subjectGroups.reduce((n, g) => n + g.selected.length, 0)} subject + class combinations in total
      </p>
    </SummaryCard>
  );
}

function TimesCard({ form, onEdit }: { form: FacultyForm; onEdit: () => void }) {
  const { mode, options, timeRows } = form;
  /* subjects shown here, grouped by identical weekly schedule */
  const vids = [...form.variantLabel.keys()].filter(form.needsTimes);
  const scheduleOf = (vid: string) => timeRows.map((r) => ({ time: r.time, days: rowDays(r, form.scheduleKey(vid)) }));

  const groups = new Map<string, { vids: string[]; rows: { time: string; days: Weekday[] }[] }>();
  for (const vid of vids) {
    const rows = scheduleOf(vid);
    const sig = rows.map((r) => `${r.time}=${r.days.join(",")}`).join("|");
    if (!groups.has(sig)) groups.set(sig, { vids: [], rows });
    groups.get(sig)!.vids.push(vid);
  }
  const total = vids.reduce((n, v) => n + form.slotCount(v), 0);
  const missing = vids.filter((v) => form.slotCount(v) === 0);

  return (
    <SummaryCard
      title={mode === "create" || options.editSchedule ? "Class times" : "New class times"}
      changed={options.editSchedule ? form.timesChanged : mode === "edit"}
      onEdit={onEdit}
    >
      <div className="space-y-3">
        <p className="m-0 text-xs text-gray-500">
          <b className="text-[#2A1650]">{total}</b> bookable slot{total === 1 ? "" : "s"} for{" "}
          {vids.length} subject{vids.length === 1 ? "" : "s"}
        </p>
        {missing.length > 0 && (
          <p className="m-0 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
            No times yet for: {missing.map((v) => form.variantLabel.get(v)).join(", ")}
          </p>
        )}
        {[...groups.values()]
          .filter((g) => g.rows.some((r) => r.days.length > 0))
          .map((g) => (
            <ScheduleSummary key={g.vids.join(",")} form={form} vids={g.vids} rows={g.rows} />
          ))}
        {timeRows.some((r) => vids.every((v) => rowDays(r, form.scheduleKey(v)).length === 0)) && (
          <p className="m-0 text-xs text-gray-400">
            Times with no days ticked are not created:{" "}
            {timeRows
              .filter((r) => vids.every((v) => rowDays(r, form.scheduleKey(v)).length === 0))
              .map((r) => formatTimeAMPM(r.time))
              .join(", ")}
          </p>
        )}
      </div>
    </SummaryCard>
  );
}

/** One weekly schedule shared by some subjects: chips, plain-English lines, dot grid */
function ScheduleSummary({
  form,
  vids,
  rows,
}: {
  form: FacultyForm;
  vids: string[];
  rows: { time: string; days: Weekday[] }[];
}) {
  const usedRows = rows.filter((r) => r.days.length > 0);

  /* one chip per subject + syllabus, with its classes: "Mathematics · State · 8th, 9th, 10th" */
  const chips = new Map<string, { subject: string; syllabus: string; classes: string[] }>();
  for (const grp of form.subjectGroups) {
    for (const sv of grp.selectedVariants) {
      if (!vids.includes(sv._id)) continue;
      const key = `${sv.subjectName}__${grp.syllabusId}`;
      if (!chips.has(key)) chips.set(key, { subject: sv.subjectName, syllabus: form.syllabusName(grp.syllabusId), classes: [] });
      chips.get(key)!.classes.push(form.className(grp.classId));
    }
  }

  return (
    <div className="rounded-xl border border-[#E4DDF2] bg-white p-3">
      <div className="flex flex-wrap gap-1.5 mb-2">
        {[...chips.entries()].map(([k, c]) => (
          <span key={k} className="px-2 py-0.5 rounded-full bg-[#F4F1FA] text-[11px] font-semibold text-[#6D35D9]">
            {c.subject} · {c.syllabus} · {c.classes.join(", ")}
          </span>
        ))}
      </div>
      <ul className="m-0 mb-2 pl-0 list-none space-y-0.5">
        {describeSchedule(usedRows).map((line) => (
          <li key={line} className="text-sm font-semibold text-[#2A1650]">{line}</li>
        ))}
      </ul>
      {/* dot grid: times × days */}
      <div className="overflow-x-auto">
        <table className="border-collapse text-[11px]">
          <thead>
            <tr>
              <th />
              {WEEKDAYS.map((d) => (
                <th key={d} className="w-8 pb-1 font-semibold text-gray-400 uppercase">{DAY_SHORT[d].slice(0, 2)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {usedRows.map((r) => (
              <tr key={r.time}>
                <td className="pr-3 py-0.5 text-gray-500 whitespace-nowrap">{formatTimeAMPM(r.time)}</td>
                {WEEKDAYS.map((d) => (
                  <td key={d} className="text-center py-0.5">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full ${r.days.includes(d) ? "bg-[#6D35D9]" : "bg-[#EDE6FB]"}`}
                      aria-label={r.days.includes(d) ? `${DAY_LONG[d]} ${formatTimeAMPM(r.time)}` : undefined}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
