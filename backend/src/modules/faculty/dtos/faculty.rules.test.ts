import { test } from "node:test";
import assert from "node:assert/strict";
import { CreateFacultySchema } from "./create.faculty.dto.js";
import { EditFacultySchema } from "./edit.faculty.dto.js";
import { FacultyApplicationSchema } from "./faculty.application.dto.js";
import { FacultyDraftDataSchema } from "./faculty.draft.dto.js";
import { MyFacultyUpdateSchema } from "./my.faculty.dto.js";

const VARIANT = "64b000000000000000000001";
const valid = {
  name: "Dr. Anjali K.",
  qualifications: ["MSc Maths", "B.Ed"],
  description: "Teaches maths to school students.",
  demoClass: "https://youtu.be/abc",
  image: { url: "https://res.cloudinary.com/demo/a.jpg", publicId: "x" },
  subjects: [{ variantId: VARIANT, price: 500 }],
  subjectSlots: [{ variantId: VARIANT, times: [{ day: "mon", time: "2026-01-01T10:00:00.000Z" }] }],
  contactEmail: "a@b.com",
  contactPhone: "+919876543210",
};
const withFee = (price: number) => ({ subjects: [{ variantId: VARIANT, price }] });

/** Every schema that writes a full profile. The tutor's own edit has no name field. */
const schemas = [
  { label: "admin create", schema: CreateFacultySchema, hasName: true },
  { label: "admin edit", schema: EditFacultySchema, hasName: true },
  { label: "public sign-up", schema: FacultyApplicationSchema, hasName: true },
  { label: "tutor edit", schema: MyFacultyUpdateSchema, hasName: false },
];

for (const { label, schema, hasName } of schemas) {
  const ok = (patch: object) => schema.safeParse({ ...valid, ...patch }).success;

  if (hasName) {
    test(`${label}: name`, () => {
      for (const name of ["Dr. Anjali K.", "Mary-Ann D'Souza", "അഞ്ജലി മേനോൻ", "Li"]) assert.ok(ok({ name }), name);
      for (const name of ["", "A", "*(%^^%*&^*(&(", "&^&896687", "Anjali2", "A--b", "...", "a".repeat(101)]) {
        assert.ok(!ok({ name }), name);
      }
    });
  }

  test(`${label}: qualifications and description`, () => {
    for (const qualifications of [["PG"], ["M.Sc (Maths)"]]) assert.ok(ok({ qualifications }));
    for (const qualifications of [[], [""], ["###"], ["123"], ["M"], Array(11).fill("BEd")]) {
      assert.ok(!ok({ qualifications }), qualifications.join());
    }
    assert.ok(ok({ description: "ഗണിതം പഠിപ്പിക്കുന്ന അധ്യാപിക" }));
    for (const description of ["short", "...............", "1111111111111", "a b c d e f g h"]) {
      assert.ok(!ok({ description }), description);
    }
  });

  test(`${label}: fee is 50 to 5000 in whole rupees`, () => {
    for (const fee of [50, 5000]) assert.ok(ok(withFee(fee)), String(fee));
    for (const fee of [-1, 0, 49, 5001, 99.5]) assert.ok(!ok(withFee(fee)), String(fee));
  });
}

test("draft: missing or unfinished values are saved", () => {
  const drafts = [{}, { name: "" }, { name: "A" }, { qualifications: [] }, { qualifications: ["M"] }, { description: "abc" }, withFee(0)];
  for (const data of drafts) assert.ok(FacultyDraftDataSchema.safeParse(data).success, JSON.stringify(data));
});

test("draft: wrong values are refused", () => {
  const drafts = [{ name: "*(%^^%" }, { qualifications: ["###"] }, withFee(-5), withFee(10), withFee(9999)];
  for (const data of drafts) assert.ok(!FacultyDraftDataSchema.safeParse(data).success, JSON.stringify(data));
});
