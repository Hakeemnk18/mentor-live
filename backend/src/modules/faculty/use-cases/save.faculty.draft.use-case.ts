import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import type { FacultyDraftData } from "../dtos/faculty.draft.dto.js";
import { toMinutes } from "../../../core/utils/validate.time.slot.js";
import { toRecordFields } from "../utils/draft.fields.js";
import { hasRecentPhoneProof } from "../utils/phone.proof.js";
import { throwIfDuplicateContact } from "../utils/duplicate.error.js";
import { findContactClash, throwIfContactClash } from "../utils/contact.clash.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trims and lower-cases an email; empty means "no email". */
const normalizeEmail = (value?: string | null): string | null => value?.trim().toLowerCase() || null;

type SaveInput = {
  step: number;
  data: FacultyDraftData;
};

type AdminSaveInput = SaveInput & {
  id?: string | undefined;
  contactEmail?: string | undefined;
  contactPhone?: string | undefined;
};

/**
 * Saves the multi-step form into one faculty record, in the same fields a live faculty uses.
 * Nothing is checked for completeness here; the full rules run when the draft is submitted.
 */
@injectable()
export class SaveFacultyDraftUseCase {
  constructor(
    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    @inject("IPhoneVerificationRepository")
    private readonly _phoneVerificationRepo: IPhoneVerificationRepository,

    @inject("IFacultySlotRepository")
    private readonly _facultySlotRepository: IFacultySlotRepository,
  ) {}

  /** Replaces the record's class times with the ones in the form. Not sent = not touched. */
  private async saveClassTimes(facultyId: string, data: FacultyDraftData): Promise<void> {
    if (data.subjectSlots === undefined) return;
    // one slot per subject, day and time, and only for subjects that are still chosen
    const chosen = data.subjects ? new Set(data.subjects.map((s) => s.variantId)) : null;
    const slots = new Map(
      data.subjectSlots
        .filter((g) => !chosen || chosen.has(g.variantId))
        .flatMap((g) =>
          g.times.map(
            (t) =>
              [
                `${g.variantId}|${t.day}|${toMinutes(t.time)}`,
                { facultyId, variantId: g.variantId, day: t.day, time: t.time },
              ] as const,
          ),
        ),
    );
    await this._facultySlotRepository.deleteAllByFaculty(facultyId);
    if (slots.size > 0) await this._facultySlotRepository.createMany([...slots.values()]);
  }

  /** A record with bookings keeps its class times. Checked before anything is written. */
  private async assertNoBookings(facultyId: string): Promise<void> {
    if (await this._facultySlotRepository.hasBookingsForFaculty(facultyId)) {
      throw new CustomError(ResponseMessages.FACULTY_HAS_BOOKINGS, HttpStatusCode.CONFLICT);
    }
  }

  /**
   * The one rule for phone and email: each must be free, or already belong to the record being saved.
   * Only faculty records are checked (inactive ones too). Login accounts are not part of this.
   */
  async assertContactAvailable(contact: { phone: string | null; email: string | null; ownId: string | null }): Promise<void> {
    const found = await this._facultyRepository.findRecordsWithContact(contact.phone, contact.email);
    throwIfContactClash(findContactClash(found, contact.phone, contact.email, contact.ownId));
  }

  /** Public sign-up: checked before a code is sent. The phone's own record is allowed to keep its phone. */
  async checkPublicContact(phoneNumber: string, contactEmail?: string): Promise<void> {
    const own = await this._facultyRepository.findDraftRecordByPhone(phoneNumber);
    await this.assertContactAvailable({
      phone: phoneNumber,
      email: normalizeEmail(contactEmail),
      ownId: own?.id ?? null,
    });
  }

  /**
   * Called when a number passes the OTP. Creates a draft holding the phone and the contact email,
   * so the admin sees both as soon as the number is verified. If the phone already has a record,
   * a new email replaces the old one, as long as the new email is free. A pending or approved record
   * is never changed from here: its email is where the login link goes.
   */
  async ensurePublicDraft(phoneNumber: string, contactEmail?: string): Promise<void> {
    const email = normalizeEmail(contactEmail);
    const existing = await this._facultyRepository.findDraftRecordByPhone(phoneNumber);
    await this.assertContactAvailable({ phone: phoneNumber, email, ownId: existing?.id ?? null });

    if (existing) {
      const editable = existing.status === "draft" || existing.status === "rejected";
      if (editable && email && email !== existing.contactEmail) {
        await this._facultyRepository.updateRecordFields(existing.id, { contactEmail: email });
      }
      return;
    }
    try {
      await this._facultyRepository.createDraftRecord({
        name: "",
        contactPhone: phoneNumber,
        ...(email ? { contactEmail: email } : {}),
        draftStep: 0,
      });
    } catch (error) {
      throwIfDuplicateContact(error);
      throw error;
    }
  }

  /**
   * Public tutor. The phone must have an OTP check made recently. The record is found by the phone.
   * A rejected record is edited in place and stays rejected until it is sent again, so the admin
   * keeps seeing it with its reason and the draft cleanup never removes it.
   */
  async savePublic(input: SaveInput & { phoneNumber: string; contactEmail?: string | undefined }): Promise<string> {
    const verification = await this._phoneVerificationRepo.findByPhoneNumber(input.phoneNumber);
    if (!hasRecentPhoneProof(verification)) {
      throw new CustomError(ResponseMessages.PHONE_PROOF_EXPIRED, HttpStatusCode.FORBIDDEN);
    }

    const existing = await this._facultyRepository.findDraftRecordByPhone(input.phoneNumber);

    if (existing) {
      if (existing.status === "pending") {
        throw new CustomError(ResponseMessages.FACULTY_APPLICATION_ALREADY_PENDING, HttpStatusCode.CONFLICT);
      }
      if (existing.status === "approved") {
        throw new CustomError(ResponseMessages.FACULTY_PHONE_IN_USE, HttpStatusCode.CONFLICT);
      }

      const set: Record<string, unknown> = { draftStep: input.step, ...toRecordFields(input.data) };

      // a changed email replaces the old one, as long as the new email is not used by another record
      const email = normalizeEmail(input.contactEmail);
      if (email && email !== existing.contactEmail) {
        if (!EMAIL_RE.test(email)) {
          throw new CustomError(ResponseMessages.FACULTY_EMAIL_INVALID, HttpStatusCode.BAD_REQUEST);
        }
        await this.assertContactAvailable({ phone: input.phoneNumber, email, ownId: existing.id });
        set.contactEmail = email;
      }

      await this.assertNoBookings(existing.id);
      try {
        await this._facultyRepository.updateRecordFields(existing.id, set);
      } catch (error) {
        throwIfDuplicateContact(error);
        throw error;
      }
      await this.saveClassTimes(existing.id, input.data);
      return existing.id;
    }

    // first save for this phone: the email is needed to create the record
    const email = normalizeEmail(input.contactEmail) ?? "";
    if (!EMAIL_RE.test(email)) {
      throw new CustomError(ResponseMessages.FACULTY_EMAIL_INVALID, HttpStatusCode.BAD_REQUEST);
    }
    await this.assertContactAvailable({ phone: input.phoneNumber, email, ownId: null });

    try {
      const id = await this._facultyRepository.createDraftRecord({
        name: "",
        ...toRecordFields(input.data),
        contactEmail: email,
        contactPhone: input.phoneNumber,
        draftStep: input.step,
      });
      await this.saveClassTimes(id, input.data);
      return id;
    } catch (error) {
      throwIfDuplicateContact(error);
      throw error;
    }
  }

  /**
   * Admin. No OTP. Creates the draft the first time (contact details optional while drafting),
   * then updates the same draft. Only drafts can be changed this way.
   */
  async saveAdmin(input: AdminSaveInput): Promise<string> {
    if (input.id) {
      const record = await this._facultyRepository.findDraftRecordById(input.id);
      if (!record) throw new CustomError(ResponseMessages.FACULTY_DRAFT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
      if (record.status !== "draft") throw new CustomError(ResponseMessages.FACULTY_NOT_DRAFT, HttpStatusCode.BAD_REQUEST);
      await this.assertContactAvailable({
        phone: input.contactPhone || record.contactPhone,
        email: normalizeEmail(input.contactEmail) ?? record.contactEmail,
        ownId: input.id,
      });

      const set: Record<string, unknown> = { draftStep: input.step, ...toRecordFields(input.data) };
      if (input.contactEmail) set.contactEmail = input.contactEmail;
      if (input.contactPhone) set.contactPhone = input.contactPhone;

      await this.assertNoBookings(input.id);
      try {
        await this._facultyRepository.updateRecordFields(input.id, set);
      } catch (error) {
        throwIfDuplicateContact(error);
        throw error;
      }
      await this.saveClassTimes(input.id, input.data);
      return input.id;
    }

    await this.assertContactAvailable({
      phone: input.contactPhone || null,
      email: normalizeEmail(input.contactEmail),
      ownId: null,
    });

    // only fields with a value are stored, so empty contact details do not clash in the unique index
    const fields: Record<string, unknown> = {
      name: "",
      ...toRecordFields(input.data),
      draftStep: input.step,
    };
    if (input.contactEmail) fields.contactEmail = input.contactEmail;
    if (input.contactPhone) fields.contactPhone = input.contactPhone;

    try {
      const id = await this._facultyRepository.createDraftRecord(fields);
      await this.saveClassTimes(id, input.data);
      return id;
    } catch (error) {
      throwIfDuplicateContact(error);
      throw error;
    }
  }
}
