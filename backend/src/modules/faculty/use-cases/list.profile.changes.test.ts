/**
 * Run: npx tsx --test src/modules/faculty/use-cases/list.profile.changes.test.ts
 */
import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ListProfileChangesUseCase } from "./list.profile.changes.use-case.js";

test("admin sees kept, added and removed times; a removed subject loses all of its times", async () => {
  const faculty = {
    id: "f1",
    name: "Abdul",
    subjectOffering: [{ variantId: "maths", price: 300 }, { variantId: "physics", price: 400 }],
    pendingChange: {
      prices: [],
      addedSubjects: [],
      removedVariantIds: ["physics"],
      addedSlots: [{ variantId: "maths", day: "wed", time: new Date("2026-01-01T09:00:00Z") }],
      removedSlots: [{ variantId: "maths", day: "mon", time: new Date("2026-01-01T17:00:00Z") }],
      submittedAt: new Date(),
    },
  };
  const slot = (variantId: string, day: string, time: string) => ({ variantId, day, time });
  const faculties: any = { findPendingProfileChanges: async () => [faculty] };
  const variants: any = { findAllWithPopulatedSUbject: async () => [] };
  const slots: any = {
    findAllByFaculty: async () => [
      slot("maths", "mon", "17:00"),
      slot("maths", "tue", "17:00"),
      slot("physics", "fri", "10:00"),
    ],
  };

  const [request] = await new ListProfileChangesUseCase(faculties, variants, slots).execute();
  const line = (id: string) => request!.lines.find((l) => l.variantId === id)!;

  assert.deepEqual(line("maths").keptSlots.map((s) => s.day), ["tue"]);
  assert.deepEqual(line("maths").addedSlots.map((s) => s.day), ["wed"]);
  assert.deepEqual(line("maths").removedSlots.map((s) => s.day), ["mon"]);
  assert.deepEqual(line("physics").keptSlots, []);
  assert.deepEqual(line("physics").removedSlots.map((s) => s.day), ["fri"]);
  assert.equal(line("physics").newPrice, null);
});
