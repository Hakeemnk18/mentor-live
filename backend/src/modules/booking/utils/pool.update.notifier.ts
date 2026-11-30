import { Types } from "mongoose";
import { FacultySlotModel } from "../../faculty-slot/infrastructure/faculty.slot.schema.js";
import { FacultyModel } from "../../faculty/infrastructure/faculty.schema.js";
import { SubjectVariantModel } from "../../subject-variant/infrastructure/subject.variant.schema.js";
import { SubjectModel } from "../../subject/infrastructure/subject.schema.js";
import { ClassModel } from "../../class/infrastructure/class.schema.js";
import { SyllabusModel } from "../../syllabus/infrastructure/syllabus.schema.js";
import { ChapterModel } from "../../chapter/infrastructure/chapter.schema.js";
import { StudentModel } from "../../student/infrastructure/student.schema.js";
import type { INotificationService, PoolUpdate } from "../../../core/ports/notification.service.interface.js";

type PoolJoin =
  | { mode: "slot"; slotId: string; newStudentId: string }
  | { mode: "chapter"; facultyId: string; chapterId: string; newStudentId: string };

type PoolInfo = {
  pool: string[];
  poolLimit: number;
  tutorName: string;
  topic: string;
  time: Date | null;
  price: number; // full fee, shared by everyone in the pool
};

/** Current pool (members of the current round), tutor, topic and fee for a subject slot pool. */
async function slotPool(slotId: string): Promise<PoolInfo | null> {
  const slot = await FacultySlotModel.findById(slotId).select("facultyId variantId time pool poolLimit").lean();
  if (!slot) return null;

  const [faculty, variant] = await Promise.all([
    FacultyModel.findById(slot.facultyId).select("name subjectOffering").lean(),
    SubjectVariantModel.findById(slot.variantId).select("subject class syllabus").lean(),
  ]);
  if (!faculty || !variant) return null;

  const [subject, cls, syllabus] = await Promise.all([
    SubjectModel.findById(variant.subject).select("name").lean(),
    ClassModel.findById(variant.class).select("name").lean(),
    SyllabusModel.findById(variant.syllabus).select("name").lean(),
  ]);

  const offering = faculty.subjectOffering.find((o) => String(o.variantId) === String(slot.variantId));
  return {
    pool: slot.pool.map(String),
    poolLimit: slot.poolLimit ?? 5,
    tutorName: faculty.name,
    topic: [subject?.name, cls?.name, syllabus?.name].filter(Boolean).join(" · "),
    time: slot.time ?? null,
    price: offering?.price ?? 0,
  };
}

/** Current pool, tutor, topic and fee for a chapter pool. */
async function chapterPool(facultyId: string, chapterId: string): Promise<PoolInfo | null> {
  const [faculty, chapter] = await Promise.all([
    FacultyModel.findById(facultyId)
      .select({ name: 1, chapterSlots: { $elemMatch: { chapter: new Types.ObjectId(chapterId) } } })
      .lean(),
    ChapterModel.findById(chapterId).select("name price").lean(),
  ]);
  const chapterSlot = faculty?.chapterSlots?.[0];
  if (!faculty || !chapterSlot || !chapter) return null;

  return {
    pool: chapterSlot.pool.map(String),
    poolLimit: chapterSlot.poolLimit ?? 5,
    tutorName: faculty.name,
    topic: chapter.name,
    time: null,
    price: chapter.price ?? 0,
  };
}

/** Same rounding as the fee tiers on the tutor page. */
const perStudent = (price: number, count: number) => Math.round(price / Math.max(count, 1));

/**
 * After a student joins a pool:
 * - the pool is now full → everyone in it gets "pool full, final fee"
 * - otherwise           → the students who were already in it get "new student joined, fee dropped"
 * Never throws: a failed message must not affect the booking.
 */
export async function notifyPoolJoined(join: PoolJoin, notifier: INotificationService): Promise<void> {
  try {
    const info = join.mode === "slot" ? await slotPool(join.slotId) : await chapterPool(join.facultyId, join.chapterId);
    if (!info || !info.pool.includes(join.newStudentId)) return;

    const count = info.pool.length;
    const isFull = count >= info.poolLimit;
    const recipientIds = isFull ? info.pool : info.pool.filter((id) => id !== join.newStudentId);
    if (recipientIds.length === 0) return; // first student in the pool: nobody to tell yet

    const students = await StudentModel.find({ _id: { $in: recipientIds } }).select("name phoneNumber").lean();

    const base: Omit<PoolUpdate, "to"> = {
      kind: isFull ? "full" : "joined",
      tutorName: info.tutorName,
      topic: info.topic,
      time: info.time,
      poolCount: count,
      poolLimit: info.poolLimit,
      pricePerStudent: perStudent(info.price, count),
      previousPricePerStudent: perStudent(info.price, count - 1),
    };

    const results = await Promise.allSettled(
      students
        .filter((s) => s.phoneNumber)
        .map((s) => notifier.sendPoolUpdate({ ...base, to: { name: s.name, phoneNumber: s.phoneNumber } })),
    );
    results.forEach((r) => {
      if (r.status === "rejected") console.error("[PoolUpdate] Failed to send:", r.reason);
    });
  } catch (err) {
    console.error("[PoolUpdate] Failed to prepare pool update:", err);
  }
}
