/**
 * A tutor who verified their number by OTP can save and submit the form for this long.
 * After that, the OTP must be entered again (this also protects a saved draft).
 */
export const PHONE_PROOF_WINDOW_MS = 12 * 60 * 60 * 1000;

/** True when the phone was verified by OTP recently enough to act on its draft. */
export function hasRecentPhoneProof(verification: { isVerified: boolean; verifiedAt: Date | null } | null): boolean {
  if (!verification?.isVerified || !verification.verifiedAt) return false;
  return Date.now() - verification.verifiedAt.getTime() < PHONE_PROOF_WINDOW_MS;
}
