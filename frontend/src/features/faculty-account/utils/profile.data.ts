import type { MyFacultyProfile, MyFacultySubject, SlotChange } from "../../../api/faculty.api";
import type { FacultyModalData } from "../../../shared/types/faculty.types";

const slotId = (s: SlotChange) => `${s.variantId}|${s.day}|${s.time}`;

/** "Mathematics · 10th · State" */
export const subjectLabel = (s: MyFacultySubject) => `${s.subject.name} · ${s.class.name} · ${s.syllabus.name}`;

/** Live subjects and the ones waiting to be added (for labels and lists) */
export const allSubjects = (profile: MyFacultyProfile): MyFacultySubject[] => [
  ...profile.subjectOffering,
  ...(profile.pendingChange?.addedSubjects ?? []),
];

/**
 * The values the edit form starts from: the live profile with the waiting change applied,
 * so saving again keeps what was already asked for.
 */
export const toFormData = (profile: MyFacultyProfile): FacultyModalData => {
  const pending = profile.pendingChange;
  const newFee = new Map((pending?.prices ?? []).map((p) => [p.variantId, p.price]));
  const removedSubjects = new Set(pending?.removedVariantIds ?? []);
  const removedSlots = new Set((pending?.removedSlots ?? []).map(slotId));

  return {
    name: profile.name,
    qualifications: profile.qualifications,
    description: profile.description,
    demoClass: profile.demoClass,
    image: profile.image ?? undefined,
    subjectOffering: allSubjects(profile)
      .filter((s) => !removedSubjects.has(s.id))
      .map((s) => ({ ...s, price: newFee.get(s.id) ?? s.price })),
    slots: [
      ...profile.slots.filter((s) => !removedSlots.has(slotId(s))),
      ...(pending?.addedSlots ?? []).map((s) => ({ ...s, isAvailable: true })),
    ],
  };
};
