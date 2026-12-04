import mongoose from "mongoose";
import  { env } from './env.js'
import { FacultySlotModel } from "../modules/faculty-slot/infrastructure/faculty.slot.schema.js";

/**
 * Keep collection indexes in line with the schemas. Needed once after slots got a `day`:
 * drops the old unique {facultyId, variantId, time} index (it would block the same time on
 * a second day) and creates the day-based ones. Safe to run on every start (no-op when in sync).
 */
const syncIndexes = async () => {
    try {
        const dropped = await FacultySlotModel.syncIndexes();
        if (dropped.length > 0) console.log("🔧 FacultySlot indexes updated, dropped:", dropped.join(", "));
    } catch (error) {
        console.log("error syncing FacultySlot indexes ", error)
    }
}


export const connectDB = async () => {

    try {
        await mongoose.connect(env.MONGO_URI)
        console.log("✅ MongoDB connected");
        await syncIndexes();
    } catch (error) {
        console.log("error in connect db config ",error)
    }
    
}