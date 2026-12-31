import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { CreateLeadSchema } from "./create.lead.dto.js";
import { CreateLeadUseCase } from "../use-cases/create.lead.use-case.js";
import { LeadMapper } from "../mapper/lead.mapper.js";
import type { Lead } from "../entities/lead.entity.js";

const ID = "64b000000000000000000001";
const demo = {
  type: "demo",
  name: "Arjun Kumar",
  phone: "+919876543210",
  purpose: "Demo class for Maths",
  syllabusId: ID,
  syllabusName: "CBSE",
  classId: ID,
  className: "10",
  subjectName: "Maths",
};
const badFields = (body: unknown) => {
  const result = CreateLeadSchema.safeParse(body);
  return result.success ? [] : [...new Set(result.error.issues.map((i) => i.path.join(".")))];
};

test("a demo request needs only the class details, a name and a phone number", () => {
  assert.deepEqual(badFields(demo), []);
  assert.deepEqual(badFields({ ...demo, subjectName: null }), []);
});

test("a demo request without a syllabus or class is refused", () => {
  for (const field of ["syllabusId", "syllabusName", "classId", "className"]) {
    assert.deepEqual(badFields({ ...demo, [field]: "" }), [field]);
  }
});

test("a demo request needs a full international phone number", () => {
  assert.deepEqual(badFields({ ...demo, phone: "+971501234567" }), []);
  for (const phone of ["9876543210", "+91 98765 43210", "+91abc543210"]) {
    assert.deepEqual(badFields({ ...demo, phone }), ["phone"]);
  }
});

test("preferred days and times are limited to the choices on the form", () => {
  assert.deepEqual(badFields({ ...demo, preferredDays: "weekend", preferredTime: "evening" }), []);
  assert.deepEqual(badFields({ ...demo, preferredDays: "someday" }), ["preferredDays"]);
  assert.deepEqual(badFields({ ...demo, preferredTime: "midnight" }), ["preferredTime"]);
  assert.deepEqual(badFields({ ...demo, facultyId: "not-an-id" }), ["facultyId"]);
});

test("the enquiry and tutor request forms still work as before", () => {
  const old = { name: "Asha", phone: "98765 43210", email: null, message: null, purpose: "Need a tutor" };
  assert.deepEqual(badFields({ ...old, type: "inquiry", classId: null, syllabusId: null, className: null, syllabusName: null }), []);
  assert.deepEqual(badFields({ ...old, type: "request", classId: ID, syllabusId: ID, className: "10", syllabusName: "CBSE" }), []);
  assert.deepEqual(badFields({ ...old, type: "other" }), ["type"]);
});

test("everything on the demo form is saved, and kept when the status changes", async () => {
  let saved: Lead | undefined;
  const repo = { create: async (lead: Lead) => (saved = lead) };
  const extra = { preferredDays: "weekend", preferredTime: "evening", facultyId: ID, facultyName: "Anjali" };
  await new CreateLeadUseCase(repo as never).execute(CreateLeadSchema.parse({ ...demo, ...extra }));

  const doc = LeadMapper.toPersistence(saved!.updateStatus("contacted"));
  assert.equal(doc.status, "contacted");
  for (const [key, value] of Object.entries({ ...demo, ...extra })) assert.equal(doc[key], value, key);
});
