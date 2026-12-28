/**
 * Run: npx tsx --test src/modules/faculty/infrastructure/faculty.public.filter.test.ts
 *
 * Checks the public filter with a small matcher (no database needed), and checks that the
 * Faculty entity agrees with it for every status.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FACULTY_STATUS, approvedStatusFilter, publicFacultyFilter } from "./faculty.public.filter.js";
import { Faculty } from "../entities/faculty.entity.js";

type Doc = Record<string, unknown>;

/* Minimal evaluator for the operators the filter uses: equality and $nin. */
function matches(doc: Doc, filter: Record<string, any>): boolean {
  return Object.entries(filter).every(([key, cond]) => {
    const value = doc[key];
    if (cond && typeof cond === "object" && "$nin" in cond) {
      return !(cond.$nin as unknown[]).includes(value);
    }
    return value === cond;
  });
}

const base = { name: "Test tutor", isDeleted: false };

test("public filter shows approved faculty", () => {
  assert.equal(matches({ ...base, status: "approved" }, publicFacultyFilter()), true);
});

test("public filter shows existing faculty with no status field (created before the feature)", () => {
  assert.equal(matches({ ...base }, publicFacultyFilter()), true);
});

test("public filter hides pending faculty", () => {
  assert.equal(matches({ ...base, status: FACULTY_STATUS.PENDING }, publicFacultyFilter()), false);
});

test("public filter hides rejected faculty", () => {
  assert.equal(matches({ ...base, status: FACULTY_STATUS.REJECTED }, publicFacultyFilter()), false);
});

test("public filter hides deleted (blocked) faculty even when approved", () => {
  assert.equal(matches({ ...base, isDeleted: true, status: "approved" }, publicFacultyFilter()), false);
});

test("extra conditions are kept alongside the public rules", () => {
  const filter = publicFacultyFilter({ _id: "abc", isFeatured: true });
  assert.equal(filter._id, "abc");
  assert.equal(filter.isFeatured, true);
  assert.equal(filter.isDeleted, false);
  assert.deepEqual(filter.status, { $nin: ["draft", "pending", "rejected"] });
});

test("public filter hides draft faculty", () => {
  assert.equal(matches({ ...base, status: FACULTY_STATUS.DRAFT }, publicFacultyFilter()), false);
});

test("Faculty.isPublic() agrees with the public filter for every status", () => {
  const cases: Array<{ status?: "draft" | "pending" | "approved" | "rejected"; isDeleted: boolean }> = [
    { status: "approved", isDeleted: false },
    { status: "draft", isDeleted: false },
    { status: "pending", isDeleted: false },
    { status: "rejected", isDeleted: false },
    { status: "approved", isDeleted: true },
    { isDeleted: false }, // no status: legacy faculty
  ];

  for (const c of cases) {
    const entity = new Faculty({
      id: "1",
      name: "Test",
      qualifications: [],
      description: "d",
      demoClass: "x",
      image: { url: "u", publicId: "p" },
      subjectOffering: [],
      chapterSlots: [],
      isFeatured: false,
      ...c,
    } as any);

    const doc: Doc = { isDeleted: c.isDeleted, status: entity.status };
    assert.equal(entity.isPublic(), matches(doc, publicFacultyFilter()), JSON.stringify(c));
  }
});

test("admin table filter shows approved and legacy faculty, not pending or rejected", () => {
  const f = approvedStatusFilter();
  assert.equal(matches({ status: "approved" }, f), true);
  assert.equal(matches({}, f), true);
  assert.equal(matches({ status: "pending" }, f), false);
  assert.equal(matches({ status: "rejected" }, f), false);
  assert.equal(matches({ status: "draft" }, f), false);
});
