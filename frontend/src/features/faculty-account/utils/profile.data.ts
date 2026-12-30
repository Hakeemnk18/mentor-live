/**
 * The server takes the tutor's whole wanted list (subjects, fees, class times) and works out what
 * needs approval. Each button changes one part of that list, so the rest is never touched.
 */
import type { MyFacultyProfile, MyFacultySubject, MySlot, SlotChange } from "../../../api/faculty.api";
import type { NewSubject, TeachingSlot, TeachingSubject, ClassTime } from "../../teaching/types";

export type ProfileDraft = { subjects: { variantId: string; price: number }[]; slots: SlotChange[] };

const slotId = (s: SlotChange) => `${s.variantId}|${s.day}|${s.time}`;
const toChange = ({ variantId, day, time }: SlotChange): SlotChange => ({ variantId, day, time });

/** "Mathematics · 10th · State" */
export const subjectLabel = (s: MyFacultySubject) => `${s.subject.name} · ${s.class.name} · ${s.syllabus.name}`;

/** Live subjects and the ones waiting to be added */
const allSubjects = (profile: MyFacultyProfile) => [
  ...profile.subjectOffering,
  ...(profile.pendingChange?.addedSubjects ?? []),
];

/** The live profile with the waiting change applied */
export const draftOf = (profile: MyFacultyProfile): ProfileDraft => {
  const pending = profile.pendingChange;
  const newFee = new Map((pending?.prices ?? []).map((p) => [p.variantId, p.price]));
  const removed = new Set(pending?.removedVariantIds ?? []);
  const removedSlots = new Set((pending?.removedSlots ?? []).map(slotId));
  const subjects = allSubjects(profile)
    .filter((s) => !removed.has(s.id))
    .map((s) => ({ variantId: s.id, price: newFee.get(s.id) ?? s.price }));
  const kept = new Set(subjects.map((s) => s.variantId));

  return {
    subjects,
    slots: [
      // blocked or full times are not part of the list
      ...profile.slots.filter((s) => s.isAvailable && !removedSlots.has(slotId(s))),
      ...(pending?.addedSlots ?? []),
    ]
      .filter((s) => kept.has(s.variantId))
      .map(toChange),
  };
};

export const addSubjects = (draft: ProfileDraft, added: NewSubject[]): ProfileDraft => ({
  subjects: [...draft.subjects, ...added.map(({ variantId, price }) => ({ variantId, price }))],
  slots: [...draft.slots, ...added.flatMap(({ variantId, times }) => times.map((t) => ({ variantId, ...t })))],
});

export const setFee = (draft: ProfileDraft, id: string, price: number): ProfileDraft => ({
  ...draft,
  subjects: draft.subjects.map((s) => (s.variantId === id ? { ...s, price } : s)),
});

export const removeSubject = (draft: ProfileDraft, id: string): ProfileDraft => ({
  subjects: draft.subjects.filter((s) => s.variantId !== id),
  slots: draft.slots.filter((s) => s.variantId !== id),
});

/** The new week of one subject. Times students are waiting on stay. */
export const setTimes = (draft: ProfileDraft, profile: MyFacultyProfile, id: string, times: ClassTime[]): ProfileDraft => {
  const booked = profile.slots.filter((s) => s.variantId === id && s.isAvailable && s.booked > 0).map(toChange);
  return {
    ...draft,
    slots: [...draft.slots.filter((s) => s.variantId !== id), ...booked, ...times.map((t) => ({ variantId: id, ...t }))],
  };
};

/** Takes back whatever is waiting for this subject: it goes back to what is live */
export const undoChanges = (draft: ProfileDraft, profile: MyFacultyProfile, id: string): ProfileDraft => {
  const live = profile.subjectOffering.find((s) => s.id === id);
  const rest = removeSubject(draft, id);
  if (!live) return rest;
  return {
    subjects: [...rest.subjects, { variantId: id, price: live.price }],
    slots: [...rest.slots, ...profile.slots.filter((s) => s.variantId === id && s.isAvailable).map(toChange)],
  };
};

const toneOf = (s: MySlot): TeachingSlot["tone"] => (!s.isAvailable ? "blocked" : s.booked > 0 ? "booked" : "open");

/** What the subject list shows */
export const teachingSubjects = (profile: MyFacultyProfile): TeachingSubject[] => {
  const pending = profile.pendingChange;
  const newFee = new Map((pending?.prices ?? []).map((p) => [p.variantId, p.price]));
  const removed = new Set(pending?.removedVariantIds ?? []);
  const added = new Set((pending?.addedSubjects ?? []).map((s) => s.id));
  const removedSlots = new Set((pending?.removedSlots ?? []).map(slotId));

  return allSubjects(profile).map((s) => {
    const mine = (t: SlotChange) => t.variantId === s.id;
    const live = profile.slots.filter(mine).map((t): TeachingSlot => ({
      ...toChange(t),
      tone: removed.has(s.id) || removedSlots.has(slotId(t)) ? "removing" : toneOf(t),
      note: t.booked > 0 ? `${t.booked}/${t.poolLimit}` : undefined,
    }));
    const waiting = (pending?.addedSlots ?? []).filter(mine).map((t): TeachingSlot => ({ ...t, tone: "added" }));

    return {
      id: s.id,
      label: subjectLabel(s),
      price: s.price,
      status: added.has(s.id) ? "new" : removed.has(s.id) ? "removing" : "live",
      nextPrice: newFee.get(s.id),
      timesWaiting: waiting.length > 0 || (pending?.removedSlots ?? []).some(mine),
      slots: [...live, ...waiting],
    };
  });
};
