import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";

/** A faculty record that holds a phone or email (any status, inactive included). */
export type ContactRecord = {
  id: string;
  contactPhone: string | null;
  contactEmail: string | null;
};

export type ContactClash = "email" | "phone" | "split";

/**
 * Finds what would clash if `phone` / `email` were saved on the record `ownId`.
 * - "email": the email is on another record.
 * - "phone": the phone is on another record.
 * - "split": the phone and the email are on two different other records.
 * - null: both are free, or they already belong to `ownId`.
 * Only faculty records are looked at. Login accounts are not part of this rule.
 */
export function findContactClash(
  found: ContactRecord[],
  phone: string | null,
  email: string | null,
  ownId: string | null,
): ContactClash | null {
  const others = found.filter((record) => record.id !== ownId);
  const phoneHit = phone ? others.find((record) => record.contactPhone === phone) : undefined;
  const emailHit = email ? others.find((record) => record.contactEmail === email) : undefined;

  if (phoneHit && emailHit && phoneHit.id !== emailHit.id) return "split";
  if (emailHit) return "email";
  if (phoneHit) return "phone";
  return null;
}

/** Throws the matching error when the phone or email clashes with another record. */
export function throwIfContactClash(clash: ContactClash | null): void {
  if (clash === null) return;
  if (clash === "email") {
    throw new CustomError(ResponseMessages.FACULTY_EMAIL_IN_USE, HttpStatusCode.CONFLICT);
  }
  if (clash === "phone") {
    throw new CustomError(ResponseMessages.FACULTY_PHONE_IN_USE, HttpStatusCode.CONFLICT);
  }
  throw new CustomError(ResponseMessages.FACULTY_CONTACT_SPLIT, HttpStatusCode.CONFLICT);
}
