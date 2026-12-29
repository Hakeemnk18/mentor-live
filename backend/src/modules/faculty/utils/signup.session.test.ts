import { test } from "node:test";
import assert from "node:assert/strict";
import { createSignupToken, isSignupTokenValid } from "./signup.session.js";
import { PHONE_PROOF_WINDOW_MS } from "./phone.proof.js";

process.env.JWT_ACCESS_SECRET = "test-secret";
const PHONE = "+919876543210";

test("sign-up token works only for its own phone, until it expires", () => {
  const token = createSignupToken(PHONE, 1000);
  assert.ok(isSignupTokenValid(token, PHONE, 2000));
  assert.ok(!isSignupTokenValid(token, "+919876543211", 2000));
  assert.ok(!isSignupTokenValid(token, PHONE, 1000 + PHONE_PROOF_WINDOW_MS));
});

test("sign-up token cannot be forged or stretched", () => {
  const [expiry, signature] = createSignupToken(PHONE, 1000).split(".");
  for (const bad of [undefined, "", "abc", `${Number(expiry) + 1}.${signature}`, `${expiry}.${"0".repeat(64)}`]) {
    assert.ok(!isSignupTokenValid(bad, PHONE, 2000), String(bad));
  }
});
