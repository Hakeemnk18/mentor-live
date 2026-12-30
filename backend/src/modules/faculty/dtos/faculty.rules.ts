import { z } from "zod";

/**
 * Content rules for a faculty profile. One place for the public sign-up, admin create, admin edit,
 * drafts and the tutor's own edit. The form has the same rules in
 * frontend/src/features/faculty-form/utils/faculty.rules.ts: change both together.
 */
export const NAME_MAX = 100;
export const QUALIFICATIONS_MAX = 10;
export const FEE_MIN = 50;
export const FEE_MAX = 5000;

/** Letters of any language (with vowel signs), spaces and . ' ’ - . The two joiners are used in Malayalam. */
const NAME_CHARS = /^\p{L}(?:[\p{L}\p{M} .'’-]|\u200C|\u200D)*$/u;
const LETTER = /\p{L}/gu;
const WORD = /\p{L}(?:[\p{L}\p{M}]|\u200C|\u200D)+/gu;

const count = (value: string, re: RegExp) => value.match(re)?.length ?? 0;

/*
 * Two levels, both return the message to show or null:
 * - "wrong" = the value itself is bad. Checked on every save, drafts included. Empty is fine.
 * - "problem" = wrong, missing or too short. Checked on Next and on submit.
 */

export const nameWrong = (value: string): string | null => {
  const v = value.trim();
  if (!v) return null;
  if (v.length > NAME_MAX) return `Name must be ${NAME_MAX} characters or less`;
  if (!NAME_CHARS.test(v) || /[.'’-]{2,}/.test(v)) {
    return "Name can only have letters, spaces, dots, hyphens and apostrophes";
  }
  return null;
};

export const nameProblem = (value: string): string | null => {
  if (!value.trim()) return "Name is required";
  return nameWrong(value) ?? (count(value, LETTER) < 2 ? "Name must have at least 2 letters" : null);
};

export const qualificationsWrong = (items: string[]): string | null => {
  if (items.length > QUALIFICATIONS_MAX) return `Add at most ${QUALIFICATIONS_MAX} qualifications`;
  for (const item of items.map((q) => q.trim())) {
    if (item.length > 100) return "Each qualification must be 100 characters or less";
    if (item && count(item, LETTER) === 0) return `“${item}” is not a valid qualification`;
  }
  return null;
};

export const qualificationsProblem = (items: string[]): string | null => {
  if (items.length === 0) return "Add at least one qualification";
  return (
    qualificationsWrong(items) ??
    (items.some((q) => q.trim().length < 2) ? "Each qualification must be at least 2 characters" : null)
  );
};

export const descriptionProblem = (value: string): string | null => {
  const v = value.trim();
  if (v.length < 10) return "Description must be at least 10 characters";
  if (v.length > 500) return "Description must be 500 characters or less";
  return count(v, WORD) < 2 ? "Describe the teaching experience in words" : null;
};

/** 0 means "not filled yet", so a draft may hold it. */
export const feeWrong = (fee: number): string | null => (fee === 0 ? null : feeProblem(fee));

export const feeProblem = (fee: number): string | null =>
  Number.isInteger(fee) && fee >= FEE_MIN && fee <= FEE_MAX
    ? null
    : `Fee per hour must be a whole number from ₹${FEE_MIN} to ₹${FEE_MAX}`;

/* ── The same rules as zod checks ── */

const rule =
  <T>(check: (value: T) => string | null) =>
  (value: T, ctx: z.RefinementCtx) => {
    const message = check(value);
    if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, message });
  };

/** Full rules: submit, admin create, admin edit, tutor edit. */
export const FacultyNameSchema = z.string().trim().superRefine(rule(nameProblem));
export const FacultyQualificationsSchema = z.array(z.string().trim()).superRefine(rule(qualificationsProblem));
export const FacultyDescriptionSchema = z.string().trim().superRefine(rule(descriptionProblem));
export const FacultyFeeSchema = z.number().superRefine(rule(feeProblem));

/** A link shown on the public site. Only web links: "javascript:" also counts as a URL. */
export const WebLinkSchema = z
  .string()
  .trim()
  .max(300)
  .url()
  .regex(/^https?:\/\//i, "Enter a link that starts with https://");

/** A photo sent by a tutor must be one that was uploaded through our form. */
export const UploadedPhotoUrlSchema = z
  .string()
  .trim()
  .max(500)
  .regex(/^https:\/\/res\.cloudinary\.com\//, "Upload the photo again");

/** Draft rules: anything may be missing or unfinished, but a filled value must not be wrong. */
export const DraftNameSchema = z.string().trim().superRefine(rule(nameWrong));
export const DraftQualificationsSchema = z.array(z.string().trim()).superRefine(rule(qualificationsWrong));
export const DraftFeeSchema = z.number().superRefine(rule(feeWrong));
