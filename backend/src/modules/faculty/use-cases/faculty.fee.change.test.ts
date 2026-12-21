/**
 * Run: npx tsx --test src/modules/faculty/use-cases/faculty.fee.change.test.ts
 * Tutor fee changes: tutor asks, admin decides. In-memory fakes, no database.
 */
import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import { Faculty } from "../entities/faculty.entity.js";
import { User } from "../../user/entities/user.entity.js";
import { UpdateMyFacultyUseCase } from "./update.my.faculty.use-case.js";
import { ReviewFeeChangeUseCase } from "./review.fee.change.use-case.js";
import { MyFacultyUpdateSchema } from "../dtos/my.faculty.dto.js";

const MATHS = new Types.ObjectId().toString();
const PHYSICS = new Types.ObjectId().toString();
const EMAIL = "tutor@example.com";

const makeFaculty = (over: Record<string, unknown> = {}) =>
  new Faculty({
    id: new Types.ObjectId().toString(),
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
    ...over,
  } as any);

/** Shared fake store: one faculty, one login linked to it */
const makeStore = (faculty: Faculty) => {
  const login = new User({
    id: new Types.ObjectId().toString(),
    name: "Anjali",
    email: EMAIL,
    role: "faculty",
    tokenVersion: 0,
    facultyId: faculty.id,
  });
  let current = faculty;
  const users: any = { findById: async (id: string) => (id === login.id ? login : null) };
  const faculties: any = {
    findById: async (id: string) => (id === current.id ? current : null),
    save: async (f: Faculty) => {
      current = f;
      return f;
    },
  };
  return { login, users, faculties, get current() { return current; } };
};

const body = (prices: { [id: string]: number }) => ({
  qualifications: ["M.Sc Maths", "B.Ed"],
  description: "Updated description for the tutor profile.",
  demoClass: "",
  subjects: Object.entries(prices).map(([variantId, price]) => ({ variantId, price })),
});

test("a fee change is stored as pending and the live fees stay the same", async () => {
  const store = makeStore(makeFaculty());
  await new UpdateMyFacultyUseCase(store.users, store.faculties).execute(
    store.login.id!,
    body({ [MATHS]: 350, [PHYSICS]: 400 }) as any,
  );
  const saved = store.current;
  assert.deepEqual(saved.pendingFees!.prices, [{ variantId: MATHS, price: 350 }], "only the changed fee is pending");
  assert.equal(saved.subjectOffering.find((s) => s.variantId === MATHS)!.price, 300, "live fee unchanged");
});

test("text changes apply at once, even when a fee change is pending", async () => {
  const store = makeStore(makeFaculty());
  await new UpdateMyFacultyUseCase(store.users, store.faculties).execute(
    store.login.id!,
    body({ [MATHS]: 350, [PHYSICS]: 400 }) as any,
  );
  assert.equal(store.current.description, "Updated description for the tutor profile.");
  assert.deepEqual(store.current.qualifications, ["M.Sc Maths", "B.Ed"]);
});

test("sending the live fees again clears the pending change", async () => {
  const store = makeStore(makeFaculty());
  const useCase = new UpdateMyFacultyUseCase(store.users, store.faculties);
  await useCase.execute(store.login.id!, body({ [MATHS]: 350, [PHYSICS]: 400 }) as any);
  await useCase.execute(store.login.id!, body({ [MATHS]: 300, [PHYSICS]: 400 }) as any);
  assert.equal(store.current.pendingFees, null);
});

test("adding or removing a subject is refused for now", async () => {
  const store = makeStore(makeFaculty());
  const useCase = new UpdateMyFacultyUseCase(store.users, store.faculties);
  const extra = new Types.ObjectId().toString();
  await assert.rejects(
    () => useCase.execute(store.login.id!, body({ [MATHS]: 300, [extra]: 200 }) as any),
    /contact us/,
  );
  await assert.rejects(
    () => useCase.execute(store.login.id!, body({ [MATHS]: 300 }) as any),
    /contact us/,
  );
});

test("admin approval makes the pending fee live and clears it", () => {
  const f = makeFaculty().requestFeeChange([{ variantId: MATHS, price: 350 }], new Date());
  const approved = f.approveFeeChange();
  assert.equal(approved.subjectOffering.find((s) => s.variantId === MATHS)!.price, 350);
  assert.equal(approved.subjectOffering.find((s) => s.variantId === PHYSICS)!.price, 400);
  assert.equal(approved.pendingFees, null);
});

test("admin rejection keeps the live fee and stores the reason for the tutor", () => {
  const f = makeFaculty().requestFeeChange([{ variantId: MATHS, price: 350 }], new Date());
  const rejected = f.rejectFeeChange("Please keep the fee at 300 for now");
  assert.equal(rejected.subjectOffering.find((s) => s.variantId === MATHS)!.price, 300);
  assert.equal(rejected.pendingFees, null);
  assert.equal(rejected.feeChangeRejectionReason, "Please keep the fee at 300 for now");
});

test("reviewing with nothing pending is refused", () => {
  assert.throws(() => makeFaculty().approveFeeChange(), /no fee change waiting/);
});

test("rejection emails the tutor with the reason", async () => {
  const sent: { to: string; text: string }[] = [];
  const email: any = { send: async (m: { to: string; text: string }) => void sent.push(m) };
  const pending = makeFaculty().requestFeeChange([{ variantId: MATHS, price: 350 }], new Date());
  const store = makeStore(pending);
  await new ReviewFeeChangeUseCase(store.faculties, email).reject(pending.id!, "Fee too high for this syllabus");
  assert.equal(sent.length, 1);
  assert.equal(sent[0]!.to, EMAIL);
  assert.match(sent[0]!.text, /Fee too high for this syllabus/);
});

test("the tutor body schema accepts an empty demo class and rejects a bad fee", () => {
  const ok = MyFacultyUpdateSchema.parse(body({ [MATHS]: 300 }));
  assert.equal(ok.demoClass, "");
  assert.throws(() => MyFacultyUpdateSchema.parse(body({ [MATHS]: 0 })));
});
