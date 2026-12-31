/**
 * Run: npx tsx --test src/modules/faculty/use-cases/faculty.profile.change.test.ts
 * Tutor profile changes: tutor asks, admin decides. In-memory fakes, no database.
 */
import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import { Faculty } from "../entities/faculty.entity.js";
import { User } from "../../user/entities/user.entity.js";
import { UpdateMyFacultyUseCase } from "./update.my.faculty.use-case.js";
import { ReviewProfileChangeUseCase } from "./review.profile.change.use-case.js";
import { MyFacultyUpdateSchema } from "../dtos/my.faculty.dto.js";

const id = () => new Types.ObjectId().toString();
const MATHS = id();
const PHYSICS = id();
const CHEMISTRY = id();
const EMAIL = "tutor@example.com";

const makeSlot = (variantId: string, day: string, time: string, over: Record<string, unknown> = {}) => ({
  id: id(),
  variantId,
  day,
  time,
  isAvailable: true,
  pool: [] as { id: string }[],
  poolLimit: 5,
  ...over,
});

const makeFaculty = () =>
  new Faculty({
    id: id(),
    name: "Anjali Menon",
    qualifications: ["M.Sc Maths"],
    description: "Teaches maths for SSLC students.",
    demoClass: "",
    image: { url: "https://res.cloudinary.com/x/y.jpg", publicId: "y" },
    subjectOffering: [
      { variantId: MATHS, price: 300 },
      { variantId: PHYSICS, price: 400 },
    ],
    chapterSlots: [],
    isDeleted: false,
    isFeatured: false,
    contactEmail: EMAIL,
    contactPhone: "+919876543210",
  });

/** One faculty with a login, a timetable and an outbox */
const makeStore = (slots = [makeSlot(MATHS, "mon", "17:00"), makeSlot(PHYSICS, "tue", "18:00")]) => {
  let current = makeFaculty();
  const login = new User({
    id: id(),
    name: "Anjali",
    email: EMAIL,
    role: "faculty",
    tokenVersion: 0,
    facultyId: current.id,
  });
  const log = { retired: [] as string[], reopened: [] as string[], created: [] as any[], mail: [] as any[] };
  const users: any = { findById: async (x: string) => (x === login.id ? login : null) };
  const faculties: any = {
    findById: async (x: string) => (x === current.id ? current : null),
    save: async (f: Faculty) => (current = f),
  };
  const slotRepo: any = {
    findAllByFaculty: async () => slots,
    retireSlots: async (ids: string[]) => void log.retired.push(...ids),
    openUnlessBooked: async (x: string) => void log.reopened.push(x),
    createMany: async (s: any[]) => void log.created.push(...s),
  };
  const variants: any = { findById: async () => ({ isDeleted: false }) };
  const email: any = { send: async (m: unknown) => void log.mail.push(m) };

  const update = new UpdateMyFacultyUseCase(users, faculties, slotRepo, variants);
  return {
    slots,
    log,
    save: (dto: unknown) => update.execute(login.id!, MyFacultyUpdateSchema.parse(dto)),
    review: new ReviewProfileChangeUseCase(faculties, slotRepo, email),
    /** what the admin has on screen */
    get seenAt() {
      return current.pendingChange?.submittedAt ?? new Date();
    },
    get current() {
      return current;
    },
  };
};

type Times = [string, string][];
const body = (subjects: Record<string, { price: number; times: Times }>) => ({
  qualifications: ["M.Sc Maths", "B.Ed"],
  description: "Updated description for the tutor profile.",
  demoClass: "",
  subjects: Object.entries(subjects).map(([variantId, s]) => ({ variantId, price: s.price })),
  subjectSlots: Object.entries(subjects).map(([variantId, s]) => ({
    variantId,
    times: s.times.map(([day, clock]) => ({ day, time: `2026-01-01T${clock}:00.000Z` })),
  })),
});
const maths = { price: 300, times: [["mon", "17:00"]] as Times };
const physics = { price: 400, times: [["tue", "18:00"]] as Times };

test("text changes apply at once and need no approval when nothing else changes", async () => {
  const store = makeStore();
  const result = await store.save(body({ [MATHS]: maths, [PHYSICS]: physics }));
  assert.equal(result.needsApproval, false);
  assert.equal(store.current.pendingChange, null);
  assert.equal(store.current.description, "Updated description for the tutor profile.");
});

test("fee, subject and time changes wait; the live profile and slots stay the same", async () => {
  const store = makeStore();
  const result = await store.save(
    body({
      [MATHS]: { price: 350, times: [["wed", "09:00"]] },
      [CHEMISTRY]: { price: 500, times: [["fri", "10:00"]] },
    }),
  );
  const change = store.current.pendingChange!;
  assert.equal(result.needsApproval, true);
  assert.deepEqual(change.prices.map((p) => p.price), [350]);
  assert.deepEqual(change.addedSubjects.map((s) => s.variantId), [CHEMISTRY]);
  assert.deepEqual(change.removedVariantIds, [PHYSICS]);
  assert.equal(change.addedSlots.length, 2);
  assert.equal(change.removedSlots.length, 1);
  assert.equal(store.current.subjectOffering.find((s) => s.variantId === MATHS)!.price, 300);
  assert.equal(store.log.created.length + store.log.retired.length, 0);
});

test("sending the live values again withdraws the request", async () => {
  const store = makeStore();
  await store.save(body({ [MATHS]: { ...maths, price: 350 }, [PHYSICS]: physics }));
  await store.save(body({ [MATHS]: maths, [PHYSICS]: physics }));
  assert.equal(store.current.pendingChange, null);
});

test("approval makes the change live: fees, subjects and slots", async () => {
  const store = makeStore();
  await store.save(
    body({ [MATHS]: { price: 350, times: [["wed", "09:00"]] }, [CHEMISTRY]: { price: 500, times: [["fri", "10:00"]] } }),
  );
  await store.review.approve(store.current.id!, store.seenAt);
  assert.deepEqual(store.current.subjectOffering, [
    { variantId: MATHS, price: 350 },
    { variantId: CHEMISTRY, price: 500 },
  ]);
  assert.equal(store.current.pendingChange, null);
  assert.deepEqual(store.log.retired.sort(), store.slots.map((s) => s.id).sort());
  assert.deepEqual(store.log.created.map((s) => s.day).sort(), ["fri", "wed"]);
  assert.equal(store.log.mail.length, 1);
});

test("a time or subject with students waiting cannot be removed", async () => {
  const store = makeStore([
    makeSlot(MATHS, "mon", "17:00", { pool: [{ id: id() }] }),
    makeSlot(PHYSICS, "tue", "18:00"),
  ]);
  await assert.rejects(
    () => store.save(body({ [MATHS]: { price: 300, times: [["wed", "09:00"]] }, [PHYSICS]: physics })),
    /students in it/,
  );
  await assert.rejects(() => store.save(body({ [PHYSICS]: physics })), /students waiting/);
});

test("approval is refused if a student booked after the request was sent", async () => {
  const store = makeStore();
  await store.save(body({ [MATHS]: { price: 300, times: [["wed", "09:00"]] }, [PHYSICS]: physics }));
  store.slots[0]!.pool.push({ id: id() });
  await assert.rejects(() => store.review.approve(store.current.id!, store.seenAt), /students in it/);
  assert.notEqual(store.current.pendingChange, null, "the request stays in the queue");
  assert.equal(store.log.retired.length + store.log.created.length, 0);
});

test("a booked or blocked time is left alone and cannot be added again", async () => {
  const closed = makeSlot(MATHS, "sat", "11:00", { isAvailable: false });
  const store = makeStore([closed, makeSlot(MATHS, "mon", "17:00"), makeSlot(PHYSICS, "tue", "18:00")]);
  await store.save(body({ [MATHS]: maths, [PHYSICS]: physics }));
  assert.equal(store.current.pendingChange, null, "leaving it out is not a removal");
  await assert.rejects(
    () => store.save(body({ [MATHS]: { price: 300, times: [["mon", "17:00"], ["sat", "11:00"]] }, [PHYSICS]: physics })),
    /already booked or blocked/,
  );
});

test("classes of one subject must be an hour apart, and every new subject needs a time", async () => {
  const store = makeStore();
  await assert.rejects(
    () => store.save(body({ [MATHS]: { price: 300, times: [["mon", "17:00"], ["mon", "17:30"]] }, [PHYSICS]: physics })),
    /Slot times are not valid/,
  );
  await assert.rejects(
    () => store.save(body({ [MATHS]: maths, [PHYSICS]: physics, [CHEMISTRY]: { price: 500, times: [] } })),
    /class time/,
  );
});

test("rejection keeps the live profile and emails the reason", async () => {
  const store = makeStore();
  await store.save(body({ [MATHS]: { ...maths, price: 900 }, [PHYSICS]: physics }));
  await store.review.reject(store.current.id!, "Fee too high for this syllabus", store.seenAt);
  assert.equal(store.current.subjectOffering[0]!.price, 300);
  assert.equal(store.current.pendingChange, null);
  assert.equal(store.current.changeRejectionReason, "Fee too high for this syllabus");
  assert.match(store.log.mail[0].text, /Fee too high for this syllabus/);
});

test("reviewing with nothing pending is refused", async () => {
  const store = makeStore();
  await assert.rejects(() => store.review.approve(store.current.id!, store.seenAt), /no change waiting/);
});

test("the tutor body schema rejects a bad fee and a repeated subject", () => {
  assert.throws(() => MyFacultyUpdateSchema.parse(body({ [MATHS]: { ...maths, price: 0 } })));
  const twice = body({ [MATHS]: maths });
  twice.subjects.push(twice.subjects[0]!);
  assert.throws(() => MyFacultyUpdateSchema.parse(twice), /listed twice/);
});

test("a decision is refused when the tutor changed the request after the admin opened it", async () => {
  const store = makeStore();
  await store.save(body({ [MATHS]: { ...maths, price: 350 }, [PHYSICS]: physics }));
  const seenAt = new Date(store.seenAt.getTime() - 1000);
  await assert.rejects(() => store.review.approve(store.current.id!, seenAt), /review it again/);
  await assert.rejects(() => store.review.reject(store.current.id!, "Fee too high", seenAt), /review it again/);
  assert.equal(store.current.subjectOffering[0]!.price, 300);
  assert.notEqual(store.current.pendingChange, null);
});

test("saving only text keeps the waiting request, and saving only subjects keeps the text", async () => {
  const store = makeStore();
  const { subjects, subjectSlots } = body({ [MATHS]: { ...maths, price: 350 }, [PHYSICS]: physics });
  await store.save({ subjects, subjectSlots });
  assert.equal(store.current.description, "Teaches maths for SSLC students.");
  const waiting = store.current.pendingChange;
  await store.save({ description: "A new text about the tutor.", qualifications: ["B.Ed"], demoClass: "" });
  assert.equal(store.current.description, "A new text about the tutor.");
  assert.deepEqual(store.current.pendingChange, waiting);
});

test("the tutor body schema refuses script links, outside photos and subjects without times", () => {
  const { subjects } = body({ [MATHS]: maths });
  assert.throws(() => MyFacultyUpdateSchema.parse({ demoClass: "javascript:alert(1)" }));
  assert.throws(() => MyFacultyUpdateSchema.parse({ image: { url: "https://evil.example/x.jpg", publicId: "x" } }));
  assert.throws(() => MyFacultyUpdateSchema.parse({ subjects }), /together/);
});
