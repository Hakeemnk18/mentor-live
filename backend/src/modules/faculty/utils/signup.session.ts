import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request } from "express";
import { PHONE_PROOF_WINDOW_MS } from "./phone.proof.js";

/**
 * Proof that THIS browser typed the OTP for a phone. A verified flag on the phone alone is not enough:
 * anyone who knows the number could then read, change or submit the tutor's draft.
 * The token is "<expiry>.<signature>" and is sent back in the x-signup-token header.
 */
export const SIGNUP_TOKEN_HEADER = "x-signup-token";

const sign = (phoneNumber: string, expiresAt: number): string => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error("JWT_ACCESS_SECRET is not set");
  // the prefix keeps this signature useless for anything else signed with the same secret
  return createHmac("sha256", secret).update(`faculty-signup:${phoneNumber}:${expiresAt}`).digest("hex");
};

export const createSignupToken = (phoneNumber: string, now: number = Date.now()): string => {
  const expiresAt = now + PHONE_PROOF_WINDOW_MS;
  return `${expiresAt}.${sign(phoneNumber, expiresAt)}`;
};

export const isSignupTokenValid = (token: unknown, phoneNumber: string, now: number = Date.now()): boolean => {
  if (typeof token !== "string") return false;
  const [expiry, signature] = token.split(".");
  const expiresAt = Number(expiry);
  if (!signature || !Number.isInteger(expiresAt) || expiresAt <= now) return false;
  const expected = Buffer.from(sign(phoneNumber, expiresAt));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
};

export const hasSignupSession = (req: Request, phoneNumber: string): boolean =>
  isSignupTokenValid(req.headers[SIGNUP_TOKEN_HEADER], phoneNumber);
