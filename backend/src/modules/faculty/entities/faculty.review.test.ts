/**
 * Run: npx tsx --test src/modules/faculty/entities/faculty.review.test.ts
 * Checks the approve / reject rules on the Faculty entity (no database needed).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Faculty } from "./faculty.entity.js";

const make = (status?: "pending" | "approved" | "rejected") =>
  new Faculty({
    id: "f1",
    name: "Test tutor",
    qualifications: ["B.Sc"],
    description: "A short description",
    demoClass: "",
    image: { url: "u", publicId: "p" },
    subjectOffering: [],
    chapterSlots: [],
    isDeleted: false,
    isFeatured: false,
    ...(status ? { status } : {}),
  });

const at = new Date("2026-12-21T10:00:00Z");

test("approving a pending request makes it public and records the reviewer", () => {
  const approved = make("pending").approve("admin1", at);
  assert.equal(approved.status, "approved");
  assert.equal(approved.isPublic(), true);
  assert.equal(approved.reviewedBy, "admin1");
  assert.equal(approved.reviewedAt?.getTime(), at.getTime());
  assert.equal(approved.rejectionReason, null);
});

test("rejecting a pending request keeps it hidden and stores the reason", () => {
  const rejected = make("pending").reject("admin1", "Photo is not clear", at);
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.isPublic(), false);
  assert.equal(rejected.rejectionReason, "Photo is not clear");
  assert.equal(rejected.reviewedBy, "admin1");
});

test("an approved request cannot be approved or rejected again", () => {
  const approved = make("approved");
  assert.throws(() => approved.approve("admin1", at), /already been reviewed/);
  assert.throws(() => approved.reject("admin1", "reason", at), /already been reviewed/);
});

test("a rejected request cannot be reviewed again here (the tutor must re-apply)", () => {
  const rejected = make("rejected");
  assert.throws(() => rejected.approve("admin1", at), /already been reviewed/);
  assert.throws(() => rejected.reject("admin1", "reason", at), /already been reviewed/);
});

test("review does not change the faculty's own details", () => {
  const pending = make("pending");
  const approved = pending.approve("admin1", at);
  assert.equal(approved.name, pending.name);
  assert.deepEqual(approved.qualifications, pending.qualifications);
});
