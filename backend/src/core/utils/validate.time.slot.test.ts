/**
 * Run: npx tsx --test src/core/utils/validate.time.slot.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { sameClockTime } from "./validate.time.slot.js";

test("a 5 PM slot matches other 5 PM slots saved on any date, and no other time", () => {
  const first = sameClockTime(new Date("2026-12-01T17:00:00Z"));
  assert.deepEqual(first, sameClockTime(new Date("2026-12-15T17:00:00Z")));
  assert.notDeepEqual(first, sameClockTime(new Date("2026-12-01T17:30:00Z")));
  assert.deepEqual(first.$expr.$and, [{ $eq: [{ $hour: "$time" }, 17] }, { $eq: [{ $minute: "$time" }, 0] }]);
});
