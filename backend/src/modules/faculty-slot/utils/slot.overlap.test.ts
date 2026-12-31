import assert from "node:assert/strict";
import { test } from "node:test";
import { overlaps, slotsToReopen, type DaySlot } from "./slot.overlap.js";

const slot = (id: string, clock: string, over: Partial<DaySlot> = {}): DaySlot => ({
  id,
  variantId: id,
  day: "mon",
  time: new Date(`2026-01-01T${clock}:00Z`),
  isAvailable: false,
  ...over,
});

test("classes overlap only on the same day and less than an hour apart", () => {
  const maths = slot("maths", "11:00");
  assert.equal(overlaps(maths, slot("p", "11:00")), true);
  assert.equal(overlaps(maths, slot("p", "11:59")), true);
  assert.equal(overlaps(maths, slot("p", "10:01")), true);
  assert.equal(overlaps(maths, slot("p", "12:00")), false);
  assert.equal(overlaps(maths, slot("p", "10:00")), false);
  assert.equal(overlaps(maths, slot("p", "11:00", { day: "tue" })), false);
  // the date a slot was saved with does not matter
  assert.equal(overlaps(maths, slot("p", "11:30", { time: new Date("2020-05-05T11:30:00Z") })), true);
});

test("a cancelled class opens again with the ones it had closed", () => {
  const maths = slot("maths", "11:00");
  const all = [maths, slot("physics", "11:00"), slot("chem", "11:30"), slot("bio", "13:00")];
  assert.deepEqual(slotsToReopen(maths, all, []), ["maths", "physics", "chem"]);
});

test("times another confirmed booking needs stay closed", () => {
  const maths = slot("maths", "11:00");
  const bio = slot("bio", "12:00");
  const all = [maths, slot("physics", "11:00"), slot("chem", "11:30"), bio];
  assert.deepEqual(slotsToReopen(maths, all, [bio]), ["maths", "physics"]);
  // other students of the same group class are still confirmed
  assert.deepEqual(slotsToReopen(maths, all, [maths]), []);
});

test("a subject never gets two open classes less than an hour apart", () => {
  const maths = slot("maths", "11:00");
  const all = [
    maths,
    slot("physics-1130", "11:30", { variantId: "physics" }),
    slot("physics-1200", "12:00", { variantId: "physics", isAvailable: true }),
  ];
  assert.deepEqual(slotsToReopen(maths, all, []), ["maths"]);
});
