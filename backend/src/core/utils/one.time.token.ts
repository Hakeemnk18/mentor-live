import { createHash, randomBytes } from "node:crypto";

/**
 * A long random token for one-time links (for example "set your password").
 * Only the SHA-256 hash is stored, so a leaked database cannot be used to open a link.
 */
export const createOneTimeToken = (): { token: string; hash: string } => {
  const token = randomBytes(32).toString("hex");
  return { token, hash: hashOneTimeToken(token) };
};

export const hashOneTimeToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");
