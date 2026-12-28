/**
 * How much of a draft is filled in, as a percentage. Counts the steps a full submit needs,
 * so the admin can see at a glance which drafts are close to being submittable.
 * Phone verification counts too: a draft only exists once its phone is verified.
 */
export const DRAFT_COMPLETION_CHECKS = [
  "phone",
  "email",
  "name",
  "qualifications",
  "description",
  "demoClass",
  "image",
  "subjects",
  "subjectSlots",
] as const;

type CompletionInput = {
  contactPhone?: unknown;
  contactEmail?: unknown;
  name?: unknown;
  qualifications?: unknown;
  description?: unknown;
  demoClass?: unknown;
  image?: unknown;
  subjects?: unknown;
  subjectSlots?: unknown;
};

const filled = (v: unknown) => typeof v === "string" && v.trim().length > 0;

const CHECKS: Record<(typeof DRAFT_COMPLETION_CHECKS)[number], (d: CompletionInput) => boolean> = {
  phone: (d) => filled(d.contactPhone),
  email: (d) => filled(d.contactEmail),
  name: (d) => typeof d.name === "string" && d.name.trim().length >= 2,
  qualifications: (d) => Array.isArray(d.qualifications) && d.qualifications.length >= 1,
  description: (d) => typeof d.description === "string" && d.description.trim().length >= 10,
  demoClass: (d) => filled(d.demoClass),
  image: (d) => !!d.image && typeof d.image === "object" && filled((d.image as { url?: unknown }).url),
  subjects: (d) => Array.isArray(d.subjects) && d.subjects.length >= 1,
  subjectSlots: (d) =>
    Array.isArray(d.subjectSlots) &&
    d.subjectSlots.some((s) => {
      const times = (s as { times?: unknown }).times;
      return Array.isArray(times) && times.length > 0;
    }),
};

/** 0-100. `values` holds the record's phone and email plus the draft fields. */
export function draftCompletionPercent(values: CompletionInput | null | undefined): number {
  const input = values ?? {};
  const done = DRAFT_COMPLETION_CHECKS.filter((key) => CHECKS[key](input)).length;
  return Math.round((done / DRAFT_COMPLETION_CHECKS.length) * 100);
}
