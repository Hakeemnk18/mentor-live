/**
 * One-time move of the old nested `draftData` into the faculty record's own fields.
 * Also removes `previousRequestId`, which nothing uses any more.
 *
 *   npx tsx src/scripts/migrate.draft.data.ts           lists the changes, writes nothing
 *   npx tsx src/scripts/migrate.draft.data.ts --apply   writes them
 *
 * On the server (after the build): node dist/scripts/migrate.draft.data.js
 * Run it with the old backend stopped, before the new one starts. Safe to run again.
 *
 * It uses plain collections, not the models, so listing really writes nothing (models create indexes).
 */
import mongoose, { Types } from "mongoose";
import { pathToFileURL } from "node:url";
import { env } from "../config/env.js";
import { WEEKDAYS } from "../core/shared/type/weekday.type.js";

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{24}$/i.test(v);
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Key the old form used when every subject shared one schedule */
const ALL_SUBJECTS = "__all__";

/** Class times of an old draft: the sent ones, else the ones ticked in the form. */
function oldClassTimes(data: any, variantIds: string[]) {
  const times = new Map<string, { variantId: string; day: string; time: Date }>();
  const add = (variantId: string, day: string, time: Date) => {
    if (!variantIds.includes(variantId) || !(WEEKDAYS as readonly string[]).includes(day) || isNaN(time.getTime())) return;
    times.set(`${variantId}|${day}|${time.toISOString().slice(11, 16)}`, { variantId, day, time });
  };
  for (const group of data.subjectSlots ?? []) {
    for (const t of group.times ?? []) add(group.variantId, t.day, new Date(t.time));
  }
  if (times.size === 0) {
    const form = data.formState ?? {};
    for (const row of form.timeRows ?? []) {
      for (const variantId of variantIds) {
        const days = row.days?.[form.sameSchedule === false ? variantId : ALL_SUBJECTS] ?? [];
        for (const day of days) add(variantId, day, new Date(`2000-01-01T${row.time}:00.000Z`));
      }
    }
  }
  return [...times.values()];
}

/** What changes for one record. Only filled-in draft values are moved, so a blank never erases a real one. */
export function planRecord(doc: any) {
  const set: Record<string, unknown> = {};
  const notes: string[] = [];
  let slots: ReturnType<typeof oldClassTimes> = [];
  const isDraft = doc.status === "draft";
  const data = doc.draftData;

  if (isDraft && data) {
    if (text(data.name)) set.name = text(data.name);
    if (text(data.description)) set.description = text(data.description);
    if (text(data.demoClass)) set.demoClass = text(data.demoClass);
    if (Array.isArray(data.qualifications) && data.qualifications.length > 0) set.qualifications = data.qualifications;
    if (text(data.image?.url)) set.image = { url: data.image.url, publicId: data.image.publicId ?? "" };
    if (typeof data.isFeatured === "boolean") set.isFeatured = data.isFeatured;

    const subjects = (data.subjects ?? []).filter((s: any) => isId(s?.variantId));
    if (subjects.length > 0) {
      set.subjectOffering = subjects.map((s: any) => ({
        _id: new Types.ObjectId(),
        variantId: new Types.ObjectId(s.variantId as string),
        price: s.price ?? 0,
      }));
      slots = oldClassTimes(data, subjects.map((s: any) => s.variantId));
    }
    const chapters = (data.chapterSlots ?? []).filter((c: any) => isId(c?.chapter));
    if (chapters.length > 0) {
      set.chapterSlots = chapters.map((c: any) => ({
        _id: new Types.ObjectId(),
        chapter: new Types.ObjectId(c.chapter as string),
        isAvailable: true,
        pool: [],
        poolLimit: 5,
        poolCycle: 1,
      }));
    }
  }

  // Submitted and rejected before, then turned back into a draft by the old save: it is a rejected request
  if (isDraft && doc.submittedAt && doc.rejectionReason) {
    set.status = "rejected";
    notes.push("back to rejected");
    // the old save already copied this reason to the history; sending it again adds it there
    const history = doc.rejectionHistory ?? [];
    if (history.at(-1)?.reason === doc.rejectionReason) set.rejectionHistory = history.slice(0, -1);
    if (!text(set.name) && !text(doc.name)) notes.push("NAME IS MISSING, the tutor must type it again");
  }

  const fields = Object.keys(set).filter((k) => k !== "status" && k !== "rejectionHistory");
  if (fields.length > 0) notes.push(`moves ${fields.join(", ")}`);
  if (slots.length > 0) notes.push(`${slots.length} class time(s)`);
  if ("draftData" in doc) notes.push("removes draftData");
  return { set, slots, notes };
}

export async function migrate(db: mongoose.mongo.Db, apply: boolean): Promise<number> {
  const faculties = db.collection("faculties");
  const slotsOf = db.collection("facultyslots");
  const docs = await faculties
    .find({ $or: [{ draftData: { $exists: true } }, { status: "draft", rejectionReason: { $exists: true } }] })
    .toArray();

  let changed = 0;
  for (const doc of docs) {
    const { set, slots, notes } = planRecord(doc);
    if (notes.length === 0) continue;
    changed++;
    console.log(`${doc._id}  ${doc.status}  ${doc.name || "(no name)"}: ${notes.join("; ")}`);
    if (!apply) continue;

    // class times first: if this stops halfway, draftData is still there and the script can run again
    if (slots.length > 0) {
      const now = new Date();
      await slotsOf.deleteMany({ facultyId: doc._id });
      await slotsOf.insertMany(
        slots.map((s) => ({
          facultyId: doc._id,
          variantId: new Types.ObjectId(s.variantId),
          day: s.day,
          time: s.time,
          isAvailable: true,
          pool: [],
          poolLimit: 5,
          poolCycle: 1,
          createdAt: now,
          updatedAt: now,
        })),
      );
    }
    await faculties.updateOne(
      { _id: doc._id },
      { ...(Object.keys(set).length > 0 ? { $set: set } : {}), $unset: { draftData: "" } },
    );
  }
  const hasOldLink = { previousRequestId: { $exists: true } };
  console.log(`previousRequestId: on ${await faculties.countDocuments(hasOldLink)} record(s), removed on --apply`);
  if (apply) await faculties.updateMany(hasOldLink, { $unset: { previousRequestId: "" } });

  console.log(apply ? `Done. ${changed} record(s) changed.` : `${changed} record(s) would change. Nothing was written.`);
  return changed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mongoose.connect(env.MONGO_URI);
  try {
    await migrate(mongoose.connection.db!, process.argv.includes("--apply"));
  } finally {
    await mongoose.disconnect();
  }
}
