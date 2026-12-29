/**
 * Run: npx tsx --test src/modules/faculty/use-cases/faculty.account.test.ts
 * Tutor login rules with in-memory fakes (no database needed).
 */
import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import { FacultyAccountService } from "../services/faculty.account.service.js";
import { SetFacultyPasswordUseCase } from "./set.faculty.password.use-case.js";
import { FacultyLoginUseCase } from "./faculty.login.use-case.js";
import { GetMyFacultyProfileUseCase } from "./get.my.faculty.profile.use-case.js";
import { Faculty } from "../entities/faculty.entity.js";
import { User } from "../../user/entities/user.entity.js";
import { hashOneTimeToken } from "../../../core/utils/one.time.token.js";

const EMAIL = "tutor@example.com";

/** In-memory user store with the same lookups the real repository offers */
const makeUsers = (seed: User[] = []) => {
  const rows = [...seed];
  const repo: any = {
    findByEmail: async (email: string) => rows.find((u) => u.email === email.toLowerCase()) ?? null,
    findById: async (id: string) => rows.find((u) => u.id === id) ?? null,
    create: async (u: User) => {
      const saved = new User({ ...u, id: new Types.ObjectId().toString() });
      rows.push(saved);
      return saved;
    },
    save: async (u: User) => {
      const i = rows.findIndex((x) => x.id === u.id);
      rows[i] = u;
      return u;
    },
    findByPasswordSetTokenHash: async (hash: string, now: Date) =>
      rows.find(
        (u) =>
          u.passwordSetTokenHash === hash &&
          u.role === "faculty" &&
          !!u.passwordSetTokenExpiresAt &&
          u.passwordSetTokenExpiresAt > now,
      ) ?? null,
  };
  return { repo, rows };
};

const makeFaculties = (list: Faculty[]) => ({
  findById: async (id: string) => list.find((f) => f.id === id) ?? null,
});

const hashing = {
  hash: async (p: string) => `hashed:${p}`,
  compare: async (p: string, h: string) => h === `hashed:${p}`,
};

const tokens = {
  signAccessToken: async (p: { id: string; role: string }) => `access:${p.id}:${p.role}`,
  signRefreshToken: async (p: { id: string }) => `refresh:${p.id}`,
};

const makeFaculty = (over: Record<string, unknown> = {}) =>
  new Faculty({
    id: new Types.ObjectId().toString(),
    name: "Anjali Menon",
    qualifications: ["M.Sc Maths"],
    description: "Teaches maths for SSLC students.",
    demoClass: "",
    image: { url: "https://res.cloudinary.com/x/y.jpg", publicId: "y" },
    subjectOffering: [],
    chapterSlots: [],
    isDeleted: false,
    isFeatured: false,
    contactEmail: EMAIL,
    contactPhone: "+919876543210",
    ...over,
  } as any);

const tokenFrom = (url: string) => url.split("/set-password/")[1]!;

test("approval creates a tutor login linked to the profile, with a link that is stored hashed", async () => {
  const { repo, rows } = makeUsers();
  const faculty = makeFaculty();
  const url = await new FacultyAccountService(repo, makeFaculties([]) as any).createSetPasswordLink(faculty);

  assert.match(url, /\/set-password\/[0-9a-f]{64}$/);
  const user = rows.find((u) => u.email === EMAIL)!;
  assert.equal(user.role, "faculty");
  assert.equal(user.facultyId, faculty.id);
  assert.equal(user.password, null);
  assert.equal(user.passwordSetTokenHash, hashOneTimeToken(tokenFrom(url)));
  assert.notEqual(user.passwordSetTokenHash, tokenFrom(url), "raw token must not be stored");
});

test("approval is refused when the contact email already belongs to another account", async () => {
  const student = new User({
    id: new Types.ObjectId().toString(),
    name: "Student",
    email: EMAIL,
    role: "user",
    tokenVersion: 0,
  });
  const { repo } = makeUsers([student]);
  await assert.rejects(
    () => new FacultyAccountService(repo, makeFaculties([]) as any).createSetPasswordLink(makeFaculty()),
    /already used by another faculty application/,
  );
});

test("approval relinks a login left behind by a removed faculty record (orphan)", async () => {
  const orphan = new User({
    id: new Types.ObjectId().toString(),
    name: "Old",
    email: EMAIL,
    role: "faculty",
    tokenVersion: 0,
    facultyId: new Types.ObjectId().toString(),
  });
  const { repo, rows } = makeUsers([orphan]);
  const faculty = makeFaculty();
  await new FacultyAccountService(repo, makeFaculties([faculty]) as any).createSetPasswordLink(faculty);

  const user = rows.find((u) => u.email === EMAIL)!;
  assert.equal(user.id, orphan.id, "the same login is reused, not duplicated");
  assert.equal(user.facultyId, faculty.id);
});

test("approval is refused when the login belongs to another live faculty", async () => {
  const otherFaculty = makeFaculty({ id: new Types.ObjectId().toString() });
  const login = new User({
    id: new Types.ObjectId().toString(),
    name: "Other",
    email: EMAIL,
    role: "faculty",
    tokenVersion: 0,
    facultyId: otherFaculty.id,
  });
  const { repo } = makeUsers([login]);
  await assert.rejects(
    () => new FacultyAccountService(repo, makeFaculties([otherFaculty]) as any).createSetPasswordLink(makeFaculty()),
    /already used by another faculty application|already has another account/,
  );
});

test("set password works once, then the link is dead", async () => {
  const { repo, rows } = makeUsers();
  const faculty = makeFaculty();
  const url = await new FacultyAccountService(repo, makeFaculties([]) as any).createSetPasswordLink(faculty);
  const useCase = new SetFacultyPasswordUseCase(repo, makeFaculties([faculty]) as any, hashing as any);

  await useCase.execute(tokenFrom(url), "maths2026");
  const user = rows.find((u) => u.email === EMAIL)!;
  assert.equal(user.password, "hashed:maths2026");
  assert.equal(user.passwordSetTokenHash, null);

  await assert.rejects(() => useCase.execute(tokenFrom(url), "another1"), /invalid or has expired/);
});

test("an expired set-password link is refused", async () => {
  const { repo } = makeUsers();
  const faculty = makeFaculty();
  const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000);
  const url = await new FacultyAccountService(repo, makeFaculties([]) as any).createSetPasswordLink(faculty, yesterday);
  const useCase = new SetFacultyPasswordUseCase(repo, makeFaculties([faculty]) as any, hashing as any);
  await assert.rejects(() => useCase.execute(tokenFrom(url), "maths2026"), /invalid or has expired/);
});

test("login: only a faculty account with the right password gets tokens", async () => {
  const faculty = makeFaculty();
  const login = new User({
    id: new Types.ObjectId().toString(),
    name: "Anjali",
    email: EMAIL,
    role: "faculty",
    password: "hashed:maths2026",
    tokenVersion: 0,
    facultyId: faculty.id,
  });
  const student = new User({
    id: new Types.ObjectId().toString(),
    name: "Student",
    email: "student@example.com",
    role: "user",
    password: "hashed:maths2026",
    tokenVersion: 0,
  });
  const { repo } = makeUsers([login, student]);
  const useCase = new FacultyLoginUseCase(repo, makeFaculties([faculty]) as any, hashing as any, tokens as any);

  const ok = await useCase.execute(EMAIL, "maths2026");
  assert.equal(ok.accessToken, `access:${login.id}:faculty`);
  assert.equal(ok.userData.user.role, "faculty");

  await assert.rejects(() => useCase.execute(EMAIL, "wrong-pass"), /Email or password is incorrect/);
  await assert.rejects(() => useCase.execute("student@example.com", "maths2026"), /Email or password is incorrect/);
});

test("login: a blocked (deleted) profile is refused even with the right password", async () => {
  const faculty = makeFaculty({ isDeleted: true });
  const login = new User({
    id: new Types.ObjectId().toString(),
    name: "Anjali",
    email: EMAIL,
    role: "faculty",
    password: "hashed:maths2026",
    tokenVersion: 0,
    facultyId: faculty.id,
  });
  const { repo } = makeUsers([login]);
  const useCase = new FacultyLoginUseCase(repo, makeFaculties([faculty]) as any, hashing as any, tokens as any);
  await assert.rejects(() => useCase.execute(EMAIL, "maths2026"), /Access denied/);
});

test("my profile: returns only the tutor's own view, and refuses a blocked profile", async () => {
  const faculty = makeFaculty();
  const login = new User({
    id: new Types.ObjectId().toString(),
    name: "Anjali",
    email: EMAIL,
    role: "faculty",
    tokenVersion: 0,
    facultyId: faculty.id,
  });
  const { repo } = makeUsers([login]);
  const slot = { id: "s1", variantId: "v1", day: "mon", time: "17:00", isAvailable: true, poolLimit: 5 };
  const offering = { id: "v1", price: 300, subject: { id: "a", name: "Maths" }, class: { id: "b", name: "10" }, syllabus: { id: "c", name: "State" } };
  const details = {
    execute: async () => ({ subjectOffering: [offering], slots: [{ ...slot, pool: [{ id: "student-1" }] }], chapterSlots: [] }),
  };
  const variants: any = { findAllWithPopulatedSUbject: async () => [] };
  const view = await new GetMyFacultyProfileUseCase(repo, makeFaculties([faculty]) as any, details as any, variants).execute(login.id!);
  assert.equal(view.name, "Anjali Menon");
  assert.equal(view.contactEmail, EMAIL, "the tutor sees their own contact details");
  assert.equal(view.slots[0]!.booked, 1);
  assert.equal(JSON.stringify(view).includes("student-1"), false, "student identities are never sent");

  const blocked = makeFaculty({ id: faculty.id, isDeleted: true });
  await assert.rejects(
    () => new GetMyFacultyProfileUseCase(repo, makeFaculties([blocked]) as any, details as any, variants).execute(login.id!),
    /Access denied/,
  );
});
