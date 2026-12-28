import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";

/**
 * Turns a database "duplicate key" error (code 11000) into a clear message.
 * The unique index on contactEmail / contactPhone is the last line of defence; the
 * use cases also check first, so this is only hit when two saves race each other.
 */
export function throwIfDuplicateContact(error: unknown): void {
  const e = error as { code?: number; keyPattern?: Record<string, unknown> };
  if (e?.code !== 11000) return;
  if (e.keyPattern && "contactEmail" in e.keyPattern) {
    throw new CustomError(ResponseMessages.FACULTY_EMAIL_IN_USE, HttpStatusCode.CONFLICT);
  }
  throw new CustomError(ResponseMessages.FACULTY_PHONE_IN_USE, HttpStatusCode.CONFLICT);
}
