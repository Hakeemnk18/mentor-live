/** What we already know about the demo a student wants. Only public catalogue ids, never personal data. */
export type DemoContext = {
  syllabusId?: string;
  classId?: string;
  /** SubjectVariant _id */
  variantId?: string;
  /** Set when the demo is asked for with one tutor */
  facultyId?: string;
};

/**
 * Builds /book-demo?facultyId=…&classId=… so the form opens with those choices already made.
 * Empty values are left out of the URL.
 */
export const buildBookDemoPath = (context: DemoContext = {}) => {
  const query = new URLSearchParams();
  (Object.keys(context) as (keyof DemoContext)[]).forEach((key) => {
    const value = context[key];
    if (value) query.set(key, value);
  });
  const qs = query.toString();
  return `/book-demo${qs ? `?${qs}` : ""}`;
};
