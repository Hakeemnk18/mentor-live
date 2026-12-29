import type { FacultyFormOptions, StepKey } from "./types";

// TEMP-TESTING: prefill the contact step with test values. Values come from VITE_TEST_EMAIL / VITE_TEST_PHONE
// in frontend/.env, and are empty in production builds. Remove this constant and its TEMP-TESTING lines before production.
export const TEST_CONTACT = {
  email: import.meta.env.PROD ? "" : (import.meta.env.VITE_TEST_EMAIL ?? ""),
  // stored as +91 followed by 10 digits, like the real field
  phone: import.meta.env.PROD || !import.meta.env.VITE_TEST_PHONE
    ? ""
    : `+91${String(import.meta.env.VITE_TEST_PHONE).replace(/\D/g, "").slice(-10)}`,
};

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
export const ADMIN_FORM_OPTIONS: FacultyFormOptions = {
  demoClass: true,
  featured: true,
  chapters: true,
  contact: true,
  verifyPhone: false,
};

/** A tutor editing their own profile: name is fixed, chapter classes and home page stay with admin */
export const TUTOR_FORM_OPTIONS: FacultyFormOptions = {
  demoClass: true,
  demoClassOptional: true,
  featured: false,
  chapters: false,
  contact: false,
  verifyPhone: false,
  lockName: true,
  editSchedule: true,
};

/** Public sign-up: no demo class, no home-page switch, no chapter step; asks email + verified phone */
export const PUBLIC_FORM_OPTIONS: FacultyFormOptions = {
  demoClass: false,
  featured: false,
  chapters: false,
  contact: true,
  verifyPhone: true,
};
