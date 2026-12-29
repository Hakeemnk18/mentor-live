import type { ProfileChangeLine, ProfileChangeRequest, SlotChange } from "../../../../api/faculty.api";
import { describeSchedule } from "../../../faculty-form/utils/schedule.utils";

export const isNewSubject = (l: ProfileChangeLine) => l.oldPrice === null;
export const isRemovedSubject = (l: ProfileChangeLine) => l.newPrice === null;
export const isFeeChange = (l: ProfileChangeLine) => l.oldPrice !== null && l.newPrice !== null && l.oldPrice !== l.newPrice;
export const isTimeChange = (l: ProfileChangeLine) =>
  !isNewSubject(l) && !isRemovedSubject(l) && l.addedSlots.length + l.removedSlots.length > 0;

export const lineLabel = (l: ProfileChangeLine) => [l.subjectName, l.className, l.syllabusName].filter(Boolean).join(" · ");

const count = (n: number, one: string, many = `${one}s`) => (n === 0 ? "" : `${n} ${n === 1 ? one : many}`);

/** "1 new subject · 2 fee changes · 42 new class times" */
export const summarize = ({ lines }: ProfileChangeRequest) => {
  const added = lines.reduce((n, l) => n + l.addedSlots.length, 0);
  const removed = lines.filter((l) => !isRemovedSubject(l)).reduce((n, l) => n + l.removedSlots.length, 0);
  return [
    count(lines.filter(isNewSubject).length, "new subject"),
    count(lines.filter(isRemovedSubject).length, "subject removed", "subjects removed"),
    count(lines.filter(isFeeChange).length, "fee change"),
    count(added, "new class time"),
    count(removed, "class time removed", "class times removed"),
  ]
    .filter(Boolean)
    .join(" · ");
};

/** Plain-English weekly lines, e.g. "Every day · 10:00 AM – 4:00 PM (6 classes a day)" */
export const scheduleText = (slots: SlotChange[]) => {
  const byTime = new Map<string, SlotChange[]>();
  slots.forEach((s) => byTime.set(s.time, [...(byTime.get(s.time) ?? []), s]));
  return describeSchedule(
    [...byTime.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([time, list]) => ({ time, days: list.map((s) => s.day) }))
  );
};
