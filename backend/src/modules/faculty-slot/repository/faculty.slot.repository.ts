import { Types } from "mongoose";
import type { ClientSession } from "mongoose";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import { FacultySlot } from "../entities/faculty.slot.entity.js";
import { FacultySlotModel } from "../infrastructure/faculty.slot.schema.js";
import { FacultySlotMapper } from "../mapper/faculty.slot.mapper.js";
import type { IFacultySlotRepository } from "./faculty.slot.repository.interface.js";
import type {
  AvailableSlotView,
  FacultySlotAdminView,
  FacultySlotCreationProps,
} from "../types/faculty.slot.type.js";
import { dayOrder, type Weekday } from "../../../core/shared/type/weekday.type.js";
import { sameClockTime, toMinutes } from "../../../core/utils/validate.time.slot.js";
import { overlaps, slotsToReopen, type DaySlot } from "../utils/slot.overlap.js";
import { BookingModel } from "../../booking/infrastructure/booking.schema.js";

/** Mon → Sun, then by time of day (Mongo would sort day names alphabetically). */
const byDayThenTime = (a: { day?: string; time: Date }, b: { day?: string; time: Date }) =>
  dayOrder(a.day) - dayOrder(b.day) || toMinutes(a.time) - toMinutes(b.time);

type ClosedSlot = DaySlot & { facultyId: string; poolCycle: number };

const toDaySlot = (doc: any): ClosedSlot => ({
  id: doc._id.toString(),
  facultyId: doc.facultyId.toString(),
  variantId: doc.variantId.toString(),
  day: doc.day,
  time: doc.time,
  isAvailable: doc.isAvailable,
  poolCycle: doc.poolCycle ?? 1,
});

/** The closed slots a confirmed booking is using now. Finished group rounds do not count. */
const bookedSlots = async (slots: ClosedSlot[], session?: ClientSession): Promise<ClosedSlot[]> => {
  const closed = slots.filter((s) => !s.isAvailable);
  if (closed.length === 0) return [];
  const bookings = await BookingModel.find({
    slotId: { $in: closed.map((s) => new Types.ObjectId(s.id)) },
    status: "confirmed",
    isDeleted: false,
  })
    .select("slotId mode type poolCycle")
    .session(session ?? null)
    .lean();
  return closed.filter((s) =>
    bookings.some(
      (b) =>
        (b.slotId ?? []).some((id) => id.toString() === s.id) &&
        // a chapter booking's round belongs to the chapter, not to this slot
        (b.mode === "chapter" || b.type !== "pooling" || (b.poolCycle ?? 1) === s.poolCycle),
    ),
  );
};

export class FacultySlotRepository implements IFacultySlotRepository {
  /* ─── Creation ─────────────────────────────────────────────────────── */

  async createMany(slots: FacultySlotCreationProps[]): Promise<void> {
    if (slots.length === 0) return;
    // a time that a confirmed booking of any subject already uses starts closed
    const closed = await FacultySlotModel.find({
      facultyId: { $in: [...new Set(slots.map((s) => s.facultyId))].map((id) => new Types.ObjectId(id)) },
      isAvailable: false,
    }).lean();
    const booked = await bookedSlots(closed.map(toDaySlot));

    const docs = slots.map((s) => ({
      facultyId: new Types.ObjectId(s.facultyId),
      variantId: new Types.ObjectId(s.variantId),
      day: s.day,
      time: s.time,
      isAvailable: !booked.some((b) => b.facultyId === s.facultyId && overlaps(b, s)),
      pool: [],
      poolLimit: s.poolLimit ?? 5,
    }));

    await FacultySlotModel.insertMany(docs, { ordered: false });
  }

  async retireSlots(slotIds: string[]): Promise<void> {
    if (slotIds.length === 0) return;
    const ids = slotIds.map((id) => new Types.ObjectId(id));
    const booked = await BookingModel.distinct("slotId", { slotId: { $in: ids } });
    await FacultySlotModel.updateMany({ _id: { $in: booked } }, { $set: { isAvailable: false } });
    const bookedIds = new Set(booked.map(String));
    await FacultySlotModel.deleteMany({ _id: { $in: ids.filter((id) => !bookedIds.has(String(id))) } });
  }

  /* ─── Fetching ──────────────────────────────────────────────────────── */

  async findById(slotId: string): Promise<FacultySlot | null> {
    const doc = await FacultySlotModel.findById(slotId).lean();
    return FacultySlotMapper.toDomain(doc);
  }

  async findByFacultyAndVariant(
    facultyId: string,
    variantId: string,
  ): Promise<FacultySlot[]> {
    const docs = await FacultySlotModel.find({
      facultyId: new Types.ObjectId(facultyId),
      variantId: new Types.ObjectId(variantId),
    }).lean();

    return [...docs]
      .sort(byDayThenTime)
      .map(FacultySlotMapper.toDomain)
      .filter((s): s is FacultySlot => s !== null);
  }

  async findAllByFaculty(facultyId: string): Promise<FacultySlotAdminView[]> {
    const docs = await FacultySlotModel.find({
      facultyId: new Types.ObjectId(facultyId),
    })
      .populate({ path: "pool", select: "_id" })
      .lean();

    return [...docs]
      .sort((a: any, b: any) => String(a.variantId).localeCompare(String(b.variantId)) || byDayThenTime(a, b))
      .map(FacultySlotMapper.toAdminView);
  }

  async getAvailableByFacultyAndVariant(
    facultyId: string,
    variantId: string,
  ): Promise<AvailableSlotView[]> {
    const docs = await FacultySlotModel.find({
      facultyId: new Types.ObjectId(facultyId),
      variantId: new Types.ObjectId(variantId),
      isAvailable: true,
    })
      .select("_id day time variantId pool poolLimit")
      .lean();

    return [...docs].sort(byDayThenTime).map((d: any) => ({
      id: d._id.toString(),
      day: d.day,
      time: d.time,
      variantId: d.variantId.toString(),
      poolCount: Array.isArray(d.pool) ? d.pool.length : 0,
      poolLimit: d.poolLimit ?? 5,
    }));
  }

  async getAllAvailableByFaculty(facultyId: string): Promise<AvailableSlotView[]> {
    const docs = await FacultySlotModel.find({
      facultyId: new Types.ObjectId(facultyId),
      isAvailable: true,
    })
      .select("_id day time variantId pool poolLimit")
      .lean();

    return [...docs].sort(byDayThenTime).map((d: any) => ({
      id: d._id.toString(),
      day: d.day,
      time: d.time,
      variantId: d.variantId.toString(),
      poolCount: Array.isArray(d.pool) ? d.pool.length : 0,
      poolLimit: d.poolLimit ?? 5,
    }));
  }

  /* ─── Availability management ───────────────────────────────────────── */

  async setAvailability(slotId: string, isAvailable: boolean): Promise<void> {
    /*
     * Re-enabling a slot starts a fresh pooling round: bump poolCycle so
     * new bookings are tied to this round and don't get grouped together
     * with bookings from the previous (already consumed) round.
     */
    const update: any = { $set: { isAvailable } };
    if (isAvailable) {
      update.$inc = { poolCycle: 1 };
    }

    const result = await FacultySlotModel.updateOne(
      { _id: new Types.ObjectId(slotId) },
      update,
    );

    if (result.matchedCount === 0) {
      throw new CustomError(
        ResponseMessages.SLOT_NOT_FOUND,
        HttpStatusCode.NOT_FOUND,
      );
    }
  }

  async openUnlessBooked(slotId: string): Promise<void> {
    const slot = await FacultySlotModel.findById(slotId).lean();
    if (!slot) throw new CustomError(ResponseMessages.SLOT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
    const sameDay = await FacultySlotModel.find({ facultyId: slot.facultyId, day: slot.day }).lean();
    const booked = await bookedSlots(sameDay.map(toDaySlot));
    if (!booked.some((b) => overlaps(b, slot))) await this.setAvailability(slotId, true);
  }

  async closeOverlapping(
    booked: { facultyId: string; day: Weekday; time: Date },
    session: ClientSession,
  ): Promise<string[]> {
    const open = await FacultySlotModel.find({
      facultyId: new Types.ObjectId(booked.facultyId),
      day: booked.day,
      isAvailable: true,
    })
      .session(session)
      .lean();
    const ids = open.filter((s) => overlaps(s, booked)).map((s) => s._id);
    if (ids.length === 0) return [];

    // the waiting bookings of these slots expire, so their pools are emptied too
    await FacultySlotModel.updateMany(
      { _id: { $in: ids } },
      { $set: { isAvailable: false, pool: [] } },
      { session },
    );
    return ids.map(String);
  }

  async releaseSlot(slotId: string, session: ClientSession): Promise<void> {
    const slot = await FacultySlotModel.findById(slotId).session(session).lean();
    if (!slot) throw new CustomError(ResponseMessages.SLOT_NOT_FOUND, HttpStatusCode.NOT_FOUND);

    const docs = await FacultySlotModel.find({ facultyId: slot.facultyId, day: slot.day }).session(session).lean();
    const sameDay = docs.map(toDaySlot);
    const ids = slotsToReopen(toDaySlot(slot), sameDay, await bookedSlots(sameDay, session));
    if (ids.length === 0) return;

    // a new round, so new bookings are not grouped with the ones of the last round
    await FacultySlotModel.updateMany(
      { _id: { $in: ids.map((id) => new Types.ObjectId(id)) } },
      { $set: { isAvailable: true }, $inc: { poolCycle: 1 } },
      { session },
    );
  }

  async crossDisable(
    facultyId: string,
    day: Weekday,
    time: Date,
    excludeSlotId: string,
  ): Promise<string[]> {
    /* Find all other slots of this faculty on the same day at the same time (other subjects) */
    const siblings = await FacultySlotModel.find({
      facultyId: new Types.ObjectId(facultyId),
      day,
      ...sameClockTime(time),
      _id: { $ne: new Types.ObjectId(excludeSlotId) },
      isAvailable: true,
    })
      .select("_id")
      .lean();

    if (siblings.length === 0) return [];

    const siblingIds = siblings.map((s: any) => s._id);

    await FacultySlotModel.updateMany(
      { _id: { $in: siblingIds } },
      { $set: { isAvailable: false } },
    );

    return siblingIds.map((id: any) => id.toString());
  }

  async crossEnable(
    facultyId: string,
    day: Weekday,
    time: Date,
    excludeSlotId: string,
  ): Promise<void> {
    await FacultySlotModel.updateMany(
      {
        facultyId: new Types.ObjectId(facultyId),
        day,
        ...sameClockTime(time),
        _id: { $ne: new Types.ObjectId(excludeSlotId) },
      },
      { $set: { isAvailable: true } },
    );
  }

  /* ─── Pool management ───────────────────────────────────────────────── */

  async addToPool(slotId: string, studentId: string, session?: ClientSession): Promise<void> {
    /*
     * Atomic: only push if slot is available AND pool has room.
     * $expr compares sizes within the same document.
     */
    const result = await FacultySlotModel.updateOne(
      {
        _id: new Types.ObjectId(slotId),
        isAvailable: true,
        $expr: { $lt: [{ $size: "$pool" }, "$poolLimit"] },
      },
      {
        $addToSet: { pool: new Types.ObjectId(studentId) },
      },
      { ...(session ? { session } : {}) },
    );

    if (result.matchedCount === 0) {
      throw new CustomError(
        ResponseMessages.SLOT_NOT_FOUND,
        HttpStatusCode.BAD_REQUEST,
      );
    }
  }

  async removeFromPool(
    slotId: string,
    studentId: string,
    session: ClientSession,
  ): Promise<void> {
    await FacultySlotModel.updateOne(
      { _id: new Types.ObjectId(slotId) },
      { $pull: { pool: new Types.ObjectId(studentId) } },
      { session },
    );
  }

  /* ─── Consume / Re-open ─────────────────────────────────────────────── */

  async consumeSlot(
    slotId: string,
    session: ClientSession,
  ): Promise<{ day: Weekday; time: Date; facultyId: string }> {
    const doc = await FacultySlotModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(slotId),
        isAvailable: true,
      },
      { $set: { isAvailable: false, pool: [] } },
      { new: false, session },     // return OLD doc to read time + facultyId
    ).lean() as any;

    if (!doc) {
      throw new CustomError(
        ResponseMessages.SLOT_NOT_FOUND,
        HttpStatusCode.NOT_FOUND,
      );
    }

    return {
      day: doc.day,
      time: doc.time,
      facultyId: doc.facultyId.toString(),
    };
  }

  /* ─── Variant sync helpers ──────────────────────────────────────────── */

  async hasActivePooledSlots(
    facultyId: string,
    variantIds: string[],
  ): Promise<boolean> {
    if (variantIds.length === 0) return false;
    const count = await FacultySlotModel.countDocuments({
      facultyId: new Types.ObjectId(facultyId),
      variantId: { $in: variantIds.map((id) => new Types.ObjectId(id)) },
      "pool.0": { $exists: true }, // pool array is non-empty
    });
    return count > 0;
  }

  /** True when any booking uses this faculty or one of its slots. Slots are not replaced then. */
  async hasBookingsForFaculty(facultyId: string): Promise<boolean> {
    const slotIds = await FacultySlotModel.find({ facultyId: new Types.ObjectId(facultyId) }).distinct("_id");
    const booking = await BookingModel.exists({
      $or: [{ facultyId: new Types.ObjectId(facultyId) }, { slotId: { $in: slotIds } }],
    });
    return booking !== null;
  }

  /** Removes every slot of a faculty. Only called after hasBookingsForFaculty() returned false. */
  async deleteAllByFaculty(facultyId: string): Promise<void> {
    await FacultySlotModel.deleteMany({ facultyId: new Types.ObjectId(facultyId) });
  }

  async deleteByFacultyAndVariants(
    facultyId: string,
    variantIds: string[],
  ): Promise<void> {
    if (variantIds.length === 0) return;
    await FacultySlotModel.deleteMany({
      facultyId: new Types.ObjectId(facultyId),
      variantId: { $in: variantIds.map((id) => new Types.ObjectId(id)) },
    });
  }
}
