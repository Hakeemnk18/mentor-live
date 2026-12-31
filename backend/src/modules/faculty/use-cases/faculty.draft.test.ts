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
import { PublicDraftSaveSchema } from "../dtos/faculty.draft.dto.js";

const PHONE = "+919876543210";
const EMAIL = "tutor@example.com";
const FACULTY_ID = "64b000000000000000000001";
const VARIANT_ID = "64b000000000000000000002";

const freshVerification = () => ({ isVerified: true, verifiedAt: new Date() });
const staleVerification = () => ({ isVerified: true, verifiedAt: new Date(Date.now() - PHONE_PROOF_WINDOW_MS - 1000) });

/** A saved record, as the repository returns it. The class times are separate (see fakes). */
const savedRecord = (extra: Record<string, unknown> = {}) => ({
  id: FACULTY_ID,
  status: "draft",
  contactEmail: EMAIL,
  contactPhone: PHONE,
  name: "Anjali Rao",
  qualifications: ["MSc Maths"],
  description: "Teaches maths to school students for ten years.",
  demoClass: "",
  image: { url: "https://res.cloudinary.com/demo/a.jpg", publicId: "tutors/a" },
  isFeatured: false,
  subjects: [{ variantId: VARIANT_ID, price: 500 }],
  chapterIds: [],
  draftStep: 0,
  rejectionHistory: [],
  rejectionReason: null,
  reviewedAt: null,
  ...extra,
});

const at = (hhmm: string) => new Date(`2000-01-01T${hhmm}:00.000Z`);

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
    findAllByFaculty: async () => [{ variantId: VARIANT_ID, day: "mon", time: "10:00" }],
  };
  const accountService: any = {};
  return {
    calls,
    save: new SaveFacultyDraftUseCase(facultyRepo, phoneRepo, slotRepo),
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
  assert.equal(calls.created[0].name, "A", "values go into the record's own fields");
  assert.equal("draftData" in calls.created[0], false);
  assert.equal(calls.slots.length, 0);
});

test("editing a rejected request stays on the same record, still rejected, and touches only what was sent", async () => {
  const { save, calls } = fakes({ record: savedRecord({ status: "rejected", rejectionReason: "Photo is not clear" }) });
  const id = await save.savePublic({ phoneNumber: PHONE, step: 2, data: { name: "Anjali" } });

  assert.equal(id, FACULTY_ID);
  assert.equal(calls.created.length, 0, "no second document");
  assert.deepEqual(calls.updated[0].set, { draftStep: 2, name: "Anjali" });
  assert.equal(calls.deleted.length, 0, "class times were not sent, so they stay");
});

test("sending a rejected request again makes it pending and keeps the old reason in the history", async () => {
  const reviewedAt = new Date("2026-12-01");
  const { submit, calls } = fakes({ record: savedRecord({ status: "rejected", rejectionReason: "Photo is not clear", reviewedAt }) });
  await submit.submitPublic(PHONE);

  assert.equal(calls.created.length, 0);
  assert.equal(calls.updated[0].set.status, "pending");
  assert.deepEqual(calls.updated[0].set.rejectionHistory, [{ reason: "Photo is not clear", at: reviewedAt }]);
  assert.deepEqual(calls.updated[0].unset, ["rejectionReason", "reviewedAt", "reviewedBy"]);
});

test("class times are replaced on save: no doubles, and only for chosen subjects", async () => {
  const { save, calls } = fakes({ record: savedRecord() });
  await save.savePublic({
    phoneNumber: PHONE,
    step: 4,
    data: {
      subjects: [{ variantId: VARIANT_ID, price: 500 }],
      subjectSlots: [
        { variantId: VARIANT_ID, times: [{ day: "mon", time: at("10:00") }, { day: "mon", time: at("10:00") }] },
        { variantId: "64b000000000000000000009", times: [{ day: "tue", time: at("10:00") }] },
      ],
    },
  });
  assert.deepEqual(calls.deleted, [FACULTY_ID]);
  assert.equal(calls.slots.length, 1);
  assert.equal(calls.slots[0].day, "mon");
});

test("a public save cannot set the home-page flag or an outside photo", () => {
  const body = { phoneNumber: PHONE, step: 1, data: { isFeatured: true } as Record<string, unknown> };
  assert.equal("isFeatured" in PublicDraftSaveSchema.parse(body).data, false);
  const outside = { ...body, data: { image: { url: "https://example.com/a.jpg", publicId: "a" } } };
  assert.equal(PublicDraftSaveSchema.safeParse(outside).success, false);
});

test("a pending application blocks a new draft for the same phone", async () => {
  const { save } = fakes({ record: { id: FACULTY_ID, status: "pending", rejectionHistory: [] } });
  await assert.rejects(
    () => save.savePublic({ phoneNumber: PHONE, step: 1, data: {} }),
    /waiting for review/,
  );
});

test("submit runs the full rules and reports missing fields", async () => {
  const { submit } = fakes({ record: savedRecord({ name: "A", qualifications: [], image: null }) });
  await assert.rejects(() => submit.submitPublic(PHONE), ZodError);
});

test("submit only changes the status of the same record; class times stay", async () => {
  const { submit, calls } = fakes({ record: savedRecord() });
  const id = await submit.submitPublic(PHONE);

  assert.equal(id, FACULTY_ID);
  assert.equal(calls.updated.length, 1);
  assert.equal(calls.updated[0].id, FACULTY_ID);
  assert.equal(calls.updated[0].set.status, "pending");
  assert.equal(calls.deleted.length, 0);
  assert.equal(calls.created.length, 0);
});

test("a save is refused when the faculty has bookings, and nothing is changed", async () => {
  const { save, calls } = fakes({ record: savedRecord(), bookings: true });
  await assert.rejects(() => save.savePublic({ phoneNumber: PHONE, step: 4, data: { subjectSlots: [] } }), /bookings/);
  assert.equal(calls.deleted.length, 0);
  assert.equal(calls.updated.length, 0);
});

test("submit with a stale OTP check is refused", async () => {
  const { submit } = fakes({ record: savedRecord(), verification: staleVerification() });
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
  const { save, calls } = fakes({ record: savedRecord({ contactEmail: null }) });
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
