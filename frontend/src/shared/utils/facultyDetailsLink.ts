/** The context a tutor's details page needs. Only public catalogue ids, never personal data. */
export type FacultyDetailsContext = {
  chapterId?: string;
  syllabusId?: string;
  classId?: string;
  variantId?: string;
  /** Set when arriving from a friend's pool invite link */
  joinSlotId?: string;
};

/**
 * Builds /faculty/:id?classId=…&syllabusId=…&variantId=…
 * Empty values are left out of the URL.
 */
export const buildFacultyDetailsPath = (facultyId: string, context: FacultyDetailsContext = {}) => {
  const query = new URLSearchParams();
  (Object.keys(context) as (keyof FacultyDetailsContext)[]).forEach((key) => {
    const value = context[key];
    if (value) query.set(key, value);
  });
  const qs = query.toString();
  return `/faculty/${encodeURIComponent(facultyId)}${qs ? `?${qs}` : ""}`;
};
