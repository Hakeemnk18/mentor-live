/**
 * Run: npx tsx --test src/modules/faculty/use-cases/submit.faculty.application.test.ts
 * Checks the public sign-up rules with in-memory fakes (no database needed).
 */
import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import { SubmitFacultyApplicationUseCase } from "./submit.faculty.application.use-case.js";
import { FacultyApplicationSchema } from "../dtos/faculty.application.dto.js";
import { Faculty } from "../entities/faculty.entity.js";
import { PhoneVerification } from "../../phone-verification/entities/phone.verification.entity.js";

const PHONE = "+919876543210";
const variantId = new Types.ObjectId().toString();

/** A valid public application body (before schema parsing). */
const body = () => ({
  name: "Anjali Menon",
  qualifications: ["M.Sc Maths"],
  description: "Teaches maths for SSLC students with clear examples.",
  demoClass: "https://example.com/demo",
  image: { url: "https://res.cloudinary.com/x/y.jpg", publicId: "y" },
  subjects: [{ variantId, price: 300 }],
  subjectSlots: [{ variantId, times: [{ day: "mon", time: "2026-01-05T10:00:00Z" }] }],
  contactEmail: "Anjali@Example.com",
  contactPhone: PHONE,
});

const faculty = (over: Partial<ConstructorParameters<typeof Faculty>[0]> = {}) =>
  new Faculty({
    id: new Types.ObjectId().toString(),
    name: "Old tutor",
    qualifications: [],
    description: "d",
    demoClass: "x",
    image: { url: "u", publicId: "p" },
    subjectOffering: [],
    chapterSlots: [],
    isDeleted: false,
    isFeatured: false,
    contactPhone: PHONE,
    ...over,
  } as any);

test("the public schema drops admin-only fields and normalises the email", () => {
  const parsed = FacultyApplicationSchema.parse({ ...body(), isFeatured: true, status: "approved" });
  assert.equal((parsed as any).isFeatured, undefined);
  assert.equal((parsed as any).status, undefined);
  assert.equal(parsed.contactEmail, "anjali@example.com");
});

test("the public schema does not ask for a demo class (saved as empty)", () => {
  const { demoClass: _drop, ...noDemo } = body();
  const parsed = FacultyApplicationSchema.parse(noDemo);
  assert.equal(parsed.demoClass, "");
});

test("the public schema rejects a phone that is not in +country format", () => {
  assert.throws(() => FacultyApplicationSchema.parse({ ...body(), contactPhone: "9876543210" }));
});

test("the public schema rejects the same subject twice", () => {
  assert.throws(() =>
    FacultyApplicationSchema.parse({ ...body(), subjects: [{ variantId, price: 1 }, { variantId, price: 2 }] }),
  );
});

/* ─── submit rules, with fakes ─── */

type Fakes = {
  verified: boolean;
  openApplication?: Faculty | null;
  previous?: Faculty | null;

};

const makeUseCase = (fakes: Fakes) => {
  const createCalls: any[] = [];
  const createUseCase = {
    execute: async (_dto: unknown, options: unknown) => {
      createCalls.push(options);
      return "new-id";
    },
  };
  const facultyRepo = {
    findPendingApplicationByPhone: async () => fakes.openApplication ?? null,
    findById: async () => fakes.previous ?? null,
  };
  const phoneRepo = {
    findByPhoneNumber: async () =>
      fakes.verified
        ? new PhoneVerification({ id: "p", phoneNumber: PHONE, isVerified: true })
        : null,
  };
  const useCase = new SubmitFacultyApplicationUseCase(createUseCase as any, facultyRepo as any, phoneRepo as any);
  return { useCase, createCalls };
};

const parsed = () => FacultyApplicationSchema.parse(body());

test("submit is refused when the phone has not passed the code check", async () => {
  const { useCase } = makeUseCase({ verified: false });
  await assert.rejects(() => useCase.execute(parsed()), /phone/i);
});

test("submit saves a pending request with the contact details", async () => {
  const { useCase, createCalls } = makeUseCase({ verified: true });
  const id = await useCase.execute(parsed());
  assert.equal(id, "new-id");
  assert.equal(createCalls[0].status, "pending");
  assert.equal(createCalls[0].contactPhone, PHONE);
  assert.equal(createCalls[0].contactEmail, "anjali@example.com");
});

test("a second open application from the same phone is refused", async () => {
  const { useCase } = makeUseCase({ verified: true, openApplication: faculty({ status: "pending" }) });
  await assert.rejects(() => useCase.execute(parsed()), /already have an application/);
});

test("re-applying needs a rejected request from the same phone", async () => {
  const rejected = faculty({ status: "rejected" });
  const ok = makeUseCase({ verified: true, previous: rejected });
  const withLink = FacultyApplicationSchema.parse({ ...body(), previousRequestId: rejected.id });
  await ok.useCase.execute(withLink);
  assert.equal(ok.createCalls[0].previousRequestId, rejected.id);

  const approvedBefore = makeUseCase({ verified: true, previous: faculty({ status: "approved" }) });
  await assert.rejects(() => approvedBefore.useCase.execute(withLink), /cannot be re-submitted/);

  const otherPhone = makeUseCase({ verified: true, previous: faculty({ status: "rejected", contactPhone: "+919000000001" }) });
  await assert.rejects(() => otherPhone.useCase.execute(withLink), /cannot be re-submitted/);
});
