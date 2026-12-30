import { feeProblem } from "../../faculty-form/utils/faculty.rules";

export type PickedClass = { /** variant id */ id: string; name: string };

/** Step 1 of adding subjects: one card, a subject with its classes and fees */
export type Pick = {
  key: number;
  syllabusId: string;
  syllabus: string;
  subjectName: string;
  classes: PickedClass[];
  /** one fee for every class, or one fee per class */
  sameFee: boolean;
  fee: string;
  /** variant id → fee, used when sameFee is off */
  fees: Record<string, string>;
};

/** One subject in one class: what gets its own fee and its own week */
export type NewItem = { id: string; label: string; fee: string };

/** An empty card. "+ Add another subject" keeps the syllabus and fee of the card above. */
export const emptyPick = (key: number, from?: Pick): Pick => ({
  key,
  syllabusId: from?.syllabusId ?? "",
  syllabus: from?.syllabus ?? "",
  subjectName: "",
  classes: [],
  sameFee: true,
  fee: from?.fee ?? "",
  fees: {},
});

/** With a single class there is only one fee, so the choice does not matter */
export const usesOneFee = (pick: Pick) => pick.sameFee || pick.classes.length < 2;

/** The fee typed for one class. A class without its own fee starts at the common one. */
export const feeOf = (pick: Pick, id: string) => (usesOneFee(pick) ? pick.fee : (pick.fees[id] ?? pick.fee));

export const itemsOf = (picks: Pick[]): NewItem[] =>
  picks.flatMap((p) =>
    p.classes.map((c) => ({ id: c.id, label: `${p.subjectName} · ${c.name} · ${p.syllabus}`, fee: feeOf(p, c.id) })),
  );

const cardProblem = (pick: Pick): string | null => {
  if (!pick.syllabusId) return "choose a syllabus";
  if (!pick.subjectName) return "choose a subject";
  if (pick.classes.length === 0) return "choose at least one class";
  if (usesOneFee(pick)) return feeProblem(Number(pick.fee));
  for (const c of pick.classes) {
    const problem = feeProblem(Number(feeOf(pick, c.id)));
    if (problem) return `${c.name}: ${problem}`;
  }
  return null;
};

/** The first thing to fix in the cards, or null */
export const picksProblem = (picks: Pick[]): string | null => {
  for (const [i, pick] of picks.entries()) {
    const problem = cardProblem(pick);
    if (problem) return `${pick.subjectName || `Subject ${i + 1}`}: ${problem}`;
  }
  return null;
};
