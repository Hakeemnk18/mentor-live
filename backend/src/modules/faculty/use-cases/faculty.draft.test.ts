/**
 * Run: npx tsx --test src/modules/faculty/use-cases/faculty.draft.test.ts
 *
 * Draft flow with in-memory fakes (no database): save rules, re-apply on the same record,
 * full rules on submit, booking guard, and the phone proof window.
 */
import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ZodError } from "zod";
import { SaveFacultyDraftUseCase } from "./save.faculty.draft.use-case.js";
import { SubmitFacultyDraftUseCase } from "./submit.faculty.draft.use-case.js";
import { PHONE_PROOF_WINDOW_MS } from "../utils/phone.proof.js";

const PHONE = "+919876543210";
const EMAIL = "tutor@example.com";
const FACULTY_ID = "64b000000000000000000001";
const VARIANT_ID = "64b000000000000000000002";

const freshVerification = () => ({ isVerified: true, verifiedAt: new Date() });
const staleVerification = () => ({ isVerified: true, verifiedAt: new Date(Date.now() - PHONE_PROOF_WINDOW_MS - 1000) });

const completeData = () => ({
  name: "Anjali Rao",
  qualifications: ["MSc Maths"],
  description: "Teaches maths to school students for ten years.",
  demoClass: "",
  image: { url: "https://res.cloudinary.com/demo/a.jpg", publicId: "tutors/a" },
  subjects: [{ variantId: VARIANT_ID, price: 500 }],
  subjectSlots: [{ variantId: VARIANT_ID, times: [{ day: "mon", time: "2000-01-01T10:00:00.000Z" }] }],
});

function fakes(opts: { verification?: unknown; record?: any; bookings?: boolean } = {}) {
  const calls = { created: [] as any[], updated: [] as any[], deleted: [] as string[], slots: [] as any[] };
  const facultyRepo: any = {
    findDraftRecordByPhone: async () => opts.record ?? null,
    findDraftRecordById: async () => opts.record ?? null,
    createDraftRecord: async (fields: any) => {
      calls.created.push(fields);
      return FACULTY_ID;
    },
    updateRecordFields: async (id: string, set: any, unset?: string[]) => {
      calls.updated.push({ id, set, unset });
    },
    findOtherLiveByName: async () => null,
    findRecordsWithContact: async () => [],
  };
  const phoneRepo: any = {
    findByPhoneNumber: async () => (opts.verification === undefined ? freshVerification() : opts.verification),
  };
  const variantRepo: any = { findById: async () => ({ isDeleted: false }) };
  const chapterRepo: any = { findById: async () => ({ isDeleted: false }) };
  const slotRepo: any = {
    hasBookingsForFaculty: async () => opts.bookings ?? false,
    deleteAllByFaculty: async (id: string) => calls.deleted.push(id),
    createMany: async (slots: any[]) => calls.slots.push(...slots),
  };
  const accountService: any = {};
  return {
    calls,
    save: new SaveFacultyDraftUseCase(facultyRepo, phoneRepo),
    submit: new SubmitFacultyDraftUseCase(facultyRepo, slotRepo, variantRepo, chapterRepo, phoneRepo, accountService),
  };
}

test("save without a recent OTP check is refused", async () => {
  const { save } = fakes({ verification: staleVerification() });
  await assert.rejects(
    () => save.savePublic({ phoneNumber: PHONE, contactEmail: EMAIL, step: 1, data: {} }),
    /verify your mobile number again/,
  );
});

test("a draft save accepts an incomplete form (no full validation)", async () => {
  const { save, calls } = fakes();
  const id = await save.savePublic({ phoneNumber: PHONE, contactEmail: EMAIL, step: 1, data: { name: "A" } });
  assert.equal(id, FACULTY_ID);
  assert.equal(calls.created.length, 1);
  assert.equal(calls.created[0].status, undefined); // status is set by the repository as "draft"
  assert.equal(calls.created[0].contactPhone, PHONE);
  assert.equal(calls.slots.length, 0, "a draft must not build class times");
});

test("re-apply after rejection edits the same record and never creates a second one", async () => {
  const rejected = {
    id: FACULTY_ID,
    status: "rejected",
    contactEmail: EMAIL,
    contactPhone: PHONE,
    rejectionReason: "Photo is not clear",
    rejectionHistory: [],
    reviewedAt: new Date(),
  };
  const { save, calls } = fakes({ record: rejected });
  const id = await save.savePublic({ phoneNumber: PHONE, step: 2, data: { name: "Anjali" } });

  assert.equal(id, FACULTY_ID);
  assert.equal(calls.created.length, 0, "no second document");
  assert.equal(calls.updated[0].set.status, "draft");
  assert.equal(calls.updated[0].set.rejectionHistory[0].reason, "Photo is not clear");
});

test("a pending application blocks a new draft for the same phone", async () => {
  const { save } = fakes({ record: { id: FACULTY_ID, status: "pending", rejectionHistory: [] } });
  await assert.rejects(
    () => save.savePublic({ phoneNumber: PHONE, step: 1, data: {} }),
    /waiting for review/,
  );
});

test("submit runs the full rules and reports missing fields", async () => {
  const { submit } = fakes({ record: { id: FACULTY_ID, status: "draft", contactEmail: EMAIL, contactPhone: PHONE, draftData: { name: "A" } } });
  await assert.rejects(() => submit.submitPublic(PHONE), ZodError);
});

test("submit makes the record pending, rebuilds class times on the same record", async () => {
  const record = { id: FACULTY_ID, status: "draft", contactEmail: EMAIL, contactPhone: PHONE, draftData: completeData(), rejectionHistory: [] };
  const { submit, calls } = fakes({ record });
  const id = await submit.submitPublic(PHONE);

  assert.equal(id, FACULTY_ID);
  assert.equal(calls.updated.length, 1);
  assert.equal(calls.updated[0].id, FACULTY_ID);
  assert.equal(calls.updated[0].set.status, "pending");
  assert.deepEqual(calls.updated[0].unset, [], "the form is kept in case the request is rejected");
  assert.deepEqual(calls.deleted, [FACULTY_ID]);
  assert.equal(calls.slots.length, 1);
  assert.equal(calls.slots[0].facultyId, FACULTY_ID);
  assert.equal(calls.created.length, 0);
});

test("submit is refused when the faculty has bookings, and class times are kept", async () => {
  const record = { id: FACULTY_ID, status: "draft", contactEmail: EMAIL, contactPhone: PHONE, draftData: completeData(), rejectionHistory: [] };
  const { submit, calls } = fakes({ record, bookings: true });
  await assert.rejects(() => submit.submitPublic(PHONE), /bookings/);
  assert.equal(calls.deleted.length, 0);
  assert.equal(calls.updated.length, 0);
});

test("submit with a stale OTP check is refused", async () => {
  const record = { id: FACULTY_ID, status: "draft", contactEmail: EMAIL, contactPhone: PHONE, draftData: completeData() };
  const { submit } = fakes({ record, verification: staleVerification() });
  await assert.rejects(() => submit.submitPublic(PHONE), /verify your mobile number again/);
});

test("a verified number creates one empty draft (phone only)", async () => {
  const { save, calls } = fakes({ record: null });
  await save.ensurePublicDraft(PHONE);
  assert.equal(calls.created.length, 1);
  assert.equal(calls.created[0].contactPhone, PHONE);
  assert.equal(calls.created[0].contactEmail, undefined);
});

test("a phone-only draft takes its email on the first save", async () => {
  const stub = { id: FACULTY_ID, status: "draft", contactEmail: null, contactPhone: PHONE, draftStep: 0, draftData: null, rejectionHistory: [] };
  const { save, calls } = fakes({ record: stub });
  await save.savePublic({ phoneNumber: PHONE, contactEmail: EMAIL, step: 1, data: { name: "A" } });
  assert.equal(calls.updated[0].set.contactEmail, EMAIL);
  assert.equal(calls.created.length, 0);
});

test("verifying a number never changes the email of a pending or approved record", async () => {
  for (const status of ["pending", "approved"]) {
    const { save, calls } = fakes({ record: { id: FACULTY_ID, status, contactEmail: EMAIL, contactPhone: PHONE } });
    await save.ensurePublicDraft(PHONE, "someone.else@example.com");
    assert.equal(calls.updated.length, 0, status);
  }
});
