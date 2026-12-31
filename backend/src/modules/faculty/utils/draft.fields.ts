import type { FacultySlotAdminView } from "../../faculty-slot/types/faculty.slot.type.js";
import type { FacultyDraftData } from "../dtos/faculty.draft.dto.js";
import type { DraftRecord, FacultyFullAdminView } from "../types/faculty.type.js";

/**
 * Form values → the record's own fields. A draft uses the same fields as a live faculty; only the
 * full rules are left out. A value that was not sent is not touched. Class times are separate slots.
 */
export function toRecordFields(data: FacultyDraftData): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  if (data.name !== undefined) fields.name = data.name;
  if (data.qualifications !== undefined) fields.qualifications = data.qualifications;
  if (data.description !== undefined) fields.description = data.description;
  if (data.demoClass !== undefined) fields.demoClass = data.demoClass;
  if (data.image) fields.image = data.image;
  if (data.isFeatured !== undefined) fields.isFeatured = data.isFeatured;
  if (data.subjects !== undefined) {
    // 0 = the fee is not filled in yet; submit refuses it
    fields.subjectOffering = data.subjects.map((s) => ({ variantId: s.variantId, price: s.price ?? 0 }));
  }
  if (data.chapterSlots !== undefined) {
    fields.chapterSlots = data.chapterSlots.map((s) => ({
      chapter: s.chapter,
      isAvailable: true,
      pool: [],
      poolLimit: 5,
      poolCycle: 1,
    }));
  }
  return fields;
}

/** The saved record in the shape the submit rules check. */
export function toSubmitInput(record: DraftRecord, slots: Pick<FacultySlotAdminView, "variantId" | "day" | "time">[]) {
  const times = new Map<string, { day: string; time: string }[]>();
  for (const s of slots) {
    // slot times are stored as UTC digits, the date part has no meaning
    times.set(s.variantId, [...(times.get(s.variantId) ?? []), { day: s.day, time: `2000-01-01T${s.time}:00.000Z` }]);
  }
  return {
    name: record.name,
    qualifications: record.qualifications,
    description: record.description,
    demoClass: record.demoClass,
    image: record.image ?? undefined,
    isFeatured: record.isFeatured,
    subjects: record.subjects,
    subjectSlots: [...times].map(([variantId, list]) => ({ variantId, times: list })),
    chapterSlots: record.chapterIds.map((chapter) => ({ chapter })),
  };
}

/** What the form needs to open a saved record again. Booking data (pools, ids) is left out. */
export function toFormValues(view: FacultyFullAdminView) {
  return {
    name: view.name ?? "",
    qualifications: view.qualifications ?? [],
    description: view.description ?? "",
    demoClass: view.demoClass ?? "",
    isFeatured: view.isFeatured,
    ...(view.image?.url ? { image: { url: view.image.url, publicId: view.image.publicId } } : {}),
    subjectOffering: view.subjectOffering,
    slots: view.slots.map((s) => ({ variantId: s.variantId, day: s.day, time: s.time })),
    chapterSlots: view.chapterSlots.map((c) => ({ chapter: c.chapter, isAvailable: true })),
  };
}
