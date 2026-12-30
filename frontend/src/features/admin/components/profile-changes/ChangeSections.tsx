import type { ReactNode } from "react";
import type { ProfileChangeLine } from "../../../../api/faculty.api";
import WeekChangeGrid from "../../../../shared/components/WeekChangeGrid";
import { isFeeChange, isNewSubject, isRemovedSubject, isTimeChange, lineLabel, scheduleText } from "./change.utils";

/** Everything one tutor wants changed, grouped by kind of change */
export default function ChangeSections({ lines }: { lines: ProfileChangeLine[] }) {
  return (
    <div className="space-y-5">
      <RemovalWarning lines={lines.filter(isRemovedSubject)} />
      <Section title="New subjects" lines={lines.filter(isNewSubject)}>
        {(l) => <SubjectChange line={l} aside={<span className="text-[#1E7A4B]">₹{l.newPrice}/hr</span>} />}
      </Section>
      <Section title="Subjects to remove" lines={lines.filter(isRemovedSubject)}>
        {(l) => <SubjectChange line={l} aside={<span className="text-[#C8372D]">Was ₹{l.oldPrice}/hr</span>} />}
      </Section>
      <Section title="Fee changes" lines={lines.filter(isFeeChange)}>
        {(l) => <FeeChange line={l} />}
      </Section>
      <Section title="Class time changes" lines={lines.filter(isTimeChange)}>
        {(l) => <SubjectChange line={l} />}
      </Section>
    </div>
  );
}

/** Said first, so a removal is never approved without being noticed */
function RemovalWarning({ lines }: { lines: ProfileChangeLine[] }) {
  if (lines.length === 0) return null;
  return (
    <p className="m-0 rounded-xl border border-[#FFCBC4] bg-[#FFE3DF] px-3 py-2 text-sm text-[#C8372D]">
      Approving also <b>removes</b>: {lines.map(lineLabel).join(", ")}
    </p>
  );
}

function Section({
  title,
  lines,
  children,
}: {
  title: string;
  lines: ProfileChangeLine[];
  children: (line: ProfileChangeLine) => ReactNode;
}) {
  if (lines.length === 0) return null;
  return (
    <section className="space-y-2">
      <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</h3>
      {lines.map((l) => (
        <div key={l.variantId} className="rounded-xl border border-[#EFE9FA] p-3 sm:p-4 space-y-3">
          {children(l)}
        </div>
      ))}
    </section>
  );
}

function Heading({ line, aside }: { line: ProfileChangeLine; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="m-0 text-sm font-semibold text-[#2A1650]">{lineLabel(line)}</p>
      {aside && <p className="m-0 text-sm font-semibold">{aside}</p>}
    </div>
  );
}

/** One subject: the sentence first, then the week */
function SubjectChange({ line, aside }: { line: ProfileChangeLine; aside?: ReactNode }) {
  const { keptSlots, addedSlots, removedSlots } = line;
  return (
    <>
      <Heading line={line} aside={aside} />
      {scheduleText(addedSlots).map((text) => (
        <p key={text} className="m-0 text-xs text-[#1E7A4B]">Adds: {text}</p>
      ))}
      {scheduleText(removedSlots).map((text) => (
        <p key={text} className="m-0 text-xs text-[#C8372D]">Removes: {text}</p>
      ))}
      {keptSlots.length + addedSlots.length + removedSlots.length > 0 && (
        <WeekChangeGrid kept={keptSlots} added={addedSlots} removed={removedSlots} />
      )}
    </>
  );
}

function FeeChange({ line }: { line: ProfileChangeLine }) {
  const difference = (line.newPrice ?? 0) - (line.oldPrice ?? 0);
  return (
    <Heading
      line={line}
      aside={
        <span className="text-[#655B7E]">
          ₹{line.oldPrice} → <span className="text-[#2A1650]">₹{line.newPrice}</span>
          <span className="ml-2 text-xs font-medium">({difference > 0 ? "+" : "−"}₹{Math.abs(difference)})</span>
        </span>
      }
    />
  );
}
