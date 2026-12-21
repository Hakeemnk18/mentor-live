import type { FacultyFormOptions, StepKey } from "./types";

/** Key in TimeRow.days used when every subject shares one schedule */
export const ALL_SUBJECTS = "__all__";

/** fields = which validate() error keys belong to the step (same keys, same rules) */
export const STEP_META: Record<StepKey, { title: string; hint: string; fields: string[] }> = {
  profile: { title: "Profile", hint: "Who is this teacher?", fields: ["name", "qualifications", "description", "demoClass"] },
  photo: { title: "Photo", hint: "Shown on their card and profile page", fields: ["image"] },
  subjects: { title: "Subjects & fees", hint: "What they teach and the fee per hour", fields: ["subjects"] },
  times: { title: "Class times", hint: "Times students can book them", fields: ["slots"] },
  chapters: { title: "Chapter classes", hint: "Optional — book a single chapter", fields: [] },
  contact: { title: "Contact", hint: "Email and a phone code to confirm it's you", fields: ["contactEmail", "contactPhone", "contactVerify"] },
  summary: { title: "Summary", hint: "Check everything before sending", fields: [] },
};

/** Admin: every section, as before */
export const ADMIN_FORM_OPTIONS: FacultyFormOptions = { demoClass: true, featured: true, chapters: true, contact: false };

/** Public sign-up: no demo class, no home-page switch, no chapter step; asks email + verified phone */
export const PUBLIC_FORM_OPTIONS: FacultyFormOptions = { demoClass: false, featured: false, chapters: false, contact: true };
