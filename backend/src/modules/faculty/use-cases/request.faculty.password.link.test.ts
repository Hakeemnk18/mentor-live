import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { RequestFacultyPasswordLinkUseCase } from "./request.faculty.password.link.use-case.js";

const NOW = new Date("2026-06-01T10:00:00Z");
const tutor = { role: "faculty", isBlocked: false, facultyId: "f1", email: "a@b.com", passwordSetTokenExpiresAt: null };
const profile = { name: "Anjali", contactEmail: "a@b.com", isPublic: () => true };

async function sent(user: object | null, faculty: object | null = profile): Promise<number> {
  const mails: unknown[] = [];
  const useCase = new RequestFacultyPasswordLinkUseCase(
    { findByEmail: async () => user } as never,
    { findById: async () => faculty } as never,
    { createSetPasswordLink: async () => "https://site/set-password/x" } as never,
    { send: async (m: unknown) => void mails.push(m) } as never,
  );
  await useCase.execute("a@b.com", NOW);
  return mails.length;
}

test("an approved tutor gets one link", async () => {
  assert.equal(await sent(tutor), 1);
});

test("nobody else gets a link", async () => {
  assert.equal(await sent(null), 0);
  assert.equal(await sent({ ...tutor, role: "admin" }), 0);
  assert.equal(await sent({ ...tutor, role: "user" }), 0);
  assert.equal(await sent({ ...tutor, isBlocked: true }), 0);
  assert.equal(await sent(tutor, { ...profile, isPublic: () => false }), 0);
  assert.equal(await sent(tutor, { ...profile, contactEmail: "other@b.com" }), 0);
});

test("no second link within the cooldown", async () => {
  const justSent = new Date(NOW.getTime() + 24 * 60 * 60 * 1000 - 30_000);
  assert.equal(await sent({ ...tutor, passwordSetTokenExpiresAt: justSent }), 0);
});
