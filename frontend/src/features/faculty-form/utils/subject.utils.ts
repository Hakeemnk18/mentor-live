import { getSubjectVariants } from "../../../api/chapter.api";
import type { SubjectGroup, SubjectVariant } from "../../../shared/types/faculty.types";
import type { SubjectBlock, SubjectCatalog } from "../types";

let blockCounter = 0;

/** A new subject block; "+ Add another subject" copies the syllabus, classes and fee of the one above */
export const makeEmptyBlock = (from?: SubjectBlock): SubjectBlock => ({
  id: ++blockCounter,
  syllabusId: from?.syllabusId ?? "",
  subjectName: "",
  classIds: from ? [...from.classIds] : [],
  fee: from?.fee ?? 0,
  customFees: false,
  fees: {},
  known: {},
});

/** Every class's subjects for one syllabus (one request per class, in parallel) */
export const fetchSyllabusCatalog = async (
  syllabusId: string,
  classList: { _id: string }[]
): Promise<Record<string, SubjectVariant[]>> => {
  const entries = await Promise.all(
    classList.map(async (c) => {
      try {
        const raw = await getSubjectVariants({ syllabusId, classId: c._id });
        return [c._id, raw.map((v) => ({ _id: v._id, subjectName: v.subjectName }))] as const;
      } catch {
        return [c._id, [] as SubjectVariant[]] as const;
      }
    })
  );
  return Object.fromEntries(entries);
};

/** The variant for one class of a block (saved one first, else from the catalog) */
export const blockVariantId = (b: SubjectBlock, classId: string, catalog: SubjectCatalog): string | undefined =>
  b.known[classId] ?? catalog[b.syllabusId]?.[classId]?.find((v) => v.subjectName === b.subjectName)?._id;

/** Fee for one class of a block */
export const blockFee = (b: SubjectBlock, classId: string) => (b.customFees ? b.fees[classId] ?? b.fee : b.fee);

/**
 * Subject blocks (screen) → subject groups (data): syllabus + class → subjects + fees.
 * The payload sent to the API is built from these groups.
 */
export const buildSubjectGroups = (blocks: SubjectBlock[], catalog: SubjectCatalog): SubjectGroup[] => {
  const map = new Map<string, SubjectGroup>();
  let gid = 0;
  for (const b of blocks) {
    if (!b.syllabusId || !b.subjectName) continue;
    for (const classId of b.classIds) {
      const vid = blockVariantId(b, classId, catalog);
      if (!vid) continue;
      const key = `${b.syllabusId}__${classId}`;
      if (!map.has(key)) {
        map.set(key, {
          id: ++gid,
          syllabusId: b.syllabusId,
          classId,
          variants: catalog[b.syllabusId]?.[classId] ?? [],
          selected: [],
          selectedVariants: [],
          prices: {},
          slotTimes: {},
        });
      }
      const g = map.get(key)!;
      if (g.selected.includes(vid)) continue; // same subject + class twice: keep the first
      g.selected.push(vid);
      g.selectedVariants.push({ _id: vid, subjectName: b.subjectName });
      g.prices[vid] = blockFee(b, classId);
    }
  }
  return [...map.values()];
};
