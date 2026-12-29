import type { ISubjectVariantRepository } from "../../subject-variant/repositories/subject.variant.repository.interface.js";

/** Subject, class and syllabus names of one subject variant */
export interface SubjectOfferingLabel {
  /** the subject variant id */
  id: string;
  subject: { id: string; name: string };
  class: { id: string; name: string };
  syllabus: { id: string; name: string };
}

/** Names for variants that are not on the live profile yet (a tutor asked to add them) */
export const loadSubjectLabels = async (
  variants: ISubjectVariantRepository,
  ids: string[],
): Promise<Map<string, SubjectOfferingLabel>> => {
  if (ids.length === 0) return new Map();
  const found = await variants.findAllWithPopulatedSUbject({ _id: { $in: ids } });
  return new Map(
    found.map((v) => [
      String(v.id),
      {
        id: String(v.id),
        subject: { id: String(v.subject.id), name: v.subject.name },
        class: { id: String(v.class.id), name: v.class.name },
        syllabus: { id: String(v.syllabus.id), name: v.syllabus.name },
      },
    ]),
  );
};
