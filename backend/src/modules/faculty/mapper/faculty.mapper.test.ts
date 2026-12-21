/**
 * Run: npx tsx --test src/modules/faculty/mapper/faculty.mapper.test.ts
 * Guards against review and contact fields being dropped on save or load (no database needed).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import { Faculty } from "../entities/faculty.entity.js";
import { FacultyMapper } from "./faculty.mapper.js";

const reviewer = new Types.ObjectId().toString();
const previous = new Types.ObjectId().toString();
const at = new Date("2026-12-21T10:00:00Z");

test("review, contact and previous-request fields survive save and load", () => {
  const entity = new Faculty({
    id: null,
    name: "Test tutor",
    qualifications: ["B.Ed"],
    description: "A short description",
    demoClass: "https://example.com/demo",
    image: { url: "u", publicId: "p" },
    subjectOffering: [],
    chapterSlots: [],
    isDeleted: false,
    isFeatured: false,
    status: "rejected",
    submittedAt: at,
    reviewedAt: at,
    reviewedBy: reviewer,
    rejectionReason: "Photo is not clear",
    contactEmail: "tutor@example.com",
    contactPhone: "+919876543210",
    previousRequestId: previous,
  });

  const persisted = FacultyMapper.toPersistence(entity);
  assert.equal(persisted.status, "rejected");
  assert.equal(persisted.rejectionReason, "Photo is not clear");
  assert.equal(persisted.contactEmail, "tutor@example.com");

  // simulate loading the saved document back from MongoDB
  const loaded = FacultyMapper.toDomain({
    ...persisted,
    _id: new Types.ObjectId(),
    reviewedBy: new Types.ObjectId(reviewer),
    previousRequestId: new Types.ObjectId(previous),
  });
  assert.ok(loaded);
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.rejectionReason, "Photo is not clear");
  assert.equal(loaded.reviewedBy, reviewer);
  assert.equal(loaded.reviewedAt?.getTime(), at.getTime());
  assert.equal(loaded.contactPhone, "+919876543210");
  assert.equal(loaded.previousRequestId, previous);
});

test("a document saved before the feature loads as approved with empty review fields", () => {
  const loaded = FacultyMapper.toDomain({
    _id: new Types.ObjectId(),
    name: "Old tutor",
    qualifications: [],
    description: "d",
    demoClass: "x",
    image: { url: "u", publicId: "p" },
    subjectOffering: [],
    chapterSlots: [],
    isDeleted: false,
    isFeatured: false,
  });
  assert.ok(loaded);
  assert.equal(loaded.status, "approved");
  assert.equal(loaded.rejectionReason, null);
  assert.equal(loaded.reviewedBy, null);
});
