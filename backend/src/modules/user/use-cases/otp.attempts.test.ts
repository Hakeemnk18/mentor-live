/**
 * Run: npx tsx --test src/modules/user/use-cases/otp.attempts.test.ts
 * Wrong OTP tries block the code, not the phone number. In-memory fakes, no database.
 */
import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import { SendOtpUseCase } from "./send.otp.use-case.js";
import { VerifyOtpUseCase } from "./verify.otp.use-case.js";
import type { PhoneVerification } from "../../phone-verification/entities/phone.verification.entity.js";

const phoneNumber = "+919876543210";
const RIGHT = "123456";

test("a blocked code refuses even the right OTP, and a new code works again", async () => {
  let stored: PhoneVerification | null = null;
  const repo: any = {
    findByPhoneNumber: async () => stored,
    create: async (v: PhoneVerification) => (stored = v),
    save: async (v: PhoneVerification) => (stored = v),
  };
  const otp: any = { generateOtp: async () => ({ otp: RIGHT, hashedOtp: await bcrypt.hash(RIGHT, 4) }), sendOtp: async () => undefined };
  const send = new SendOtpUseCase(otp, repo);
  const verify = new VerifyOtpUseCase(repo);

  await send.execute({ phoneNumber });
  for (let i = 0; i < 5; i++) await assert.rejects(() => verify.execute({ phoneNumber, otp: "000000" }));
  await assert.rejects(() => verify.execute({ phoneNumber, otp: RIGHT }), /Maximum OTP attempts/);

  await send.execute({ phoneNumber });
  await verify.execute({ phoneNumber, otp: RIGHT });
  assert.equal(stored!.isVerified, true);
});
