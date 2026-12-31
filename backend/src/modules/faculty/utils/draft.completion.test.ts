import { test } from "node:test";
import assert from "node:assert/strict";
import { draftCompletionPercent } from "./draft.completion.js";

test("an empty record is 0%", () => {
  assert.equal(draftCompletionPercent(null), 0);
  assert.equal(draftCompletionPercent({}), 0);
});

test("a verified phone alone is 1 of 9 steps (11%)", () => {
  assert.equal(draftCompletionPercent({ contactPhone: "+919846285614" }), 11);
});

test("a fully filled draft is 100%", () => {
  assert.equal(
    draftCompletionPercent({
      contactPhone: "+919846285614",
      contactEmail: "a@b.com",
      name: "Asha Menon",
      qualifications: ["MSc Maths"],
      description: "Teaches maths for classes 6 to 10.",
      demoClass: "https://youtu.be/x",
      image: { url: "https://cdn/x.png" },
      subjectOffering: [{ variantId: "v1", price: 500 }],
      hasClassTimes: true,
    }),
    100,
  );
});

test("phone, email and name count (3 of 9 = 33%)", () => {
  assert.equal(
    draftCompletionPercent({ contactPhone: "+919846285614", contactEmail: "a@b.com", name: "Asha Menon" }),
    33,
  );
});

test("a draft with no class times does not count that step", () => {
  assert.equal(draftCompletionPercent({ hasClassTimes: false }), 0);
});
