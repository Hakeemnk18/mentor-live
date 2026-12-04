import type { ClientSession } from "mongoose";
import type { Weekday } from "../../../core/shared/type/weekday.type.js";

export interface FacultySlotProps {
  id: string | null;
  facultyId: string;
  variantId: string;
  day: Weekday;
  time: Date;
  isAvailable: boolean;
  pool: string[];
  poolLimit: number;
  poolCycle: number;
}

export interface FacultySlotCreationProps {
  facultyId: string;
  variantId: string;
  day: Weekday;
  time: Date;
  poolLimit?: number;
}

/** Shape returned to the admin panel for one slot */
export interface FacultySlotAdminView {
  id: string;
  variantId: string;
  day: Weekday;
  time: string;          // HH:mm
  isAvailable: boolean;
  pool: { id: string }[];
  poolLimit: number;
}

/** Student-facing slot picker — includes live pool info */
export interface AvailableSlotView {
  id: string;
  day: Weekday;
  time: Date;
  variantId: string;
  poolCount: number;
  poolLimit: number;
}
