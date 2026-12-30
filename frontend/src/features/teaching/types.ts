import type { SlotTone } from "../../shared/components/schedule/WeekSlots";
import type { Weekday } from "../../shared/utils/day.utils";

/** One class a week: a day and a start time ("HH:mm") */
export type ClassTime = { day: Weekday; time: string };

export type TeachingSlot = ClassTime & {
  variantId: string;
  tone: SlotTone;
  /** "2/5" for a time students are waiting on */
  note?: string;
};

export type TeachingSubject = {
  /** variant id */
  id: string;
  /** "Mathematics · 10th · State" */
  label: string;
  price: number;
  /** "new" and "removing" are waiting for admin approval */
  status: "live" | "new" | "removing";
  /** a fee waiting for approval */
  nextPrice?: number;
  /** class times waiting for approval */
  timesWaiting?: boolean;
  slots: TeachingSlot[];
};

/** A subject to add, with its own fee and its own week */
export type NewSubject = { variantId: string; price: number; times: ClassTime[] };
