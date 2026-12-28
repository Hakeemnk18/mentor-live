import { timeStringToISOSlot } from "../features/faculty-form/utils/schedule.utils";
import axiosInstance from "./axios.instance";
import type { FacultyRequestRow, FacultyRequestStatus } from "../shared/types/faculty.types";

import type {
  CreateFacultyPayload,
  UpdateFacultyPayload,
  FacultyListParams,
  FacultyListItem,
  FacultyByChapterParams,
  FeaturedFaculty,
} from "../shared/types/faculty.types";

export const getFaculties = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  classId?: string;
  syllabusId?: string;
  subjectId?: string;
  isDeleted?: boolean;
}) => {
  const res = await axiosInstance.get("/faculties", { params });
  return res.data;
};

export const getFacultiesList = async (
  params: FacultyListParams
): Promise<{ data: FacultyListItem[] }> => {
  const res = await axiosInstance.get("/faculties/list", {
    params: { type: "class", ...params },
  });
  return res.data;
};

/**
 * Fetch the dedicated featured-faculty list for the landing page.
 * Returns at most 8 active faculty marked as `isFeatured`.
 */
export const getFeaturedFaculty = async (): Promise<FeaturedFaculty[]> => {
  const res = await axiosInstance.get("/faculties/featured");
  return res.data.data ?? [];
};

export const getFacultiesByChapter = async (
  params: FacultyByChapterParams
): Promise<{ data: FacultyListItem[] }> => {
  const res = await axiosInstance.get("/faculties/list", {
    params: { type: "chapter", ...params },
  });
  return res.data;
};

export const createFaculty = async (payload: CreateFacultyPayload) => {
  const res = await axiosInstance.post("/faculties", payload);
  return res.data;
};

/* ---------- Public tutor sign-up (no login) ---------- */

/**
 * Sends a 6-digit code. `alreadyVerified` = this phone passed the code check before, no code is sent.
 * The server refuses an email that already has a login (409), before any code is sent.
 */
export const sendFacultyApplicationCode = async (
  phoneNumber: string,
  email: string
): Promise<{ alreadyVerified: boolean }> => {
  const res = await axiosInstance.post("/faculties/applications/code", { phoneNumber, email });
  return { alreadyVerified: !!res.data?.alreadyVerified };
};

/** Checks the code. On success the server saves the phone and the email on the tutor's draft. */
export const verifyFacultyApplicationCode = async (phoneNumber: string, otp: string, email: string) => {
  const res = await axiosInstance.post("/faculties/applications/code/verify", { phoneNumber, otp, email });
  return res.data;
};

/** Saves the profile as a pending request. An admin accepts or rejects it later. */
export const submitFacultyApplication = async (
  payload: Record<string, unknown>
): Promise<{ id: string }> => {
  const res = await axiosInstance.post("/faculties/applications", payload);
  return res.data;
};

/** A saved draft as the server returns it. `data` is null when the record is no longer a draft. */
export type FacultyDraftLoad = {
  found: boolean;
  id?: string;
  status?: FacultyRequestStatus;
  contactEmail?: string | null;
  contactPhone?: string | null;
  step?: number | null;
  data?: Record<string, unknown> | null;
  rejectionReason?: string | null;
};

/** Public: after the OTP, load the saved draft for this phone (if any). */
export const loadFacultyDraft = async (phoneNumber: string): Promise<FacultyDraftLoad> => {
  const res = await axiosInstance.get("/faculties/applications/draft", { params: { phoneNumber } });
  return res.data;
};

/** Public: save the form as a draft (Save button, or Next in the background). */
export const saveFacultyDraft = async (body: {
  phoneNumber: string;
  contactEmail?: string;
  step: number;
  data: Record<string, unknown>;
}): Promise<{ id: string }> => {
  const res = await axiosInstance.put("/faculties/applications/draft", body);
  return res.data;
};

/** Admin: save a draft. No id creates one; with an id it updates that draft. Returns the id. */
export const saveAdminFacultyDraft = async (
  body: {
    id?: string;
    contactEmail?: string;
    contactPhone?: string;
    step: number;
    data: Record<string, unknown>;
  },
): Promise<{ id: string }> => {
  const res = body.id
    ? await axiosInstance.put(`/faculties/drafts/${body.id}`, body)
    : await axiosInstance.post("/faculties/drafts", body);
  return res.data;
};

/** Admin: submit a draft (full rules). Status becomes approved. */
export const submitAdminFacultyDraft = async (
  id: string,
  createLogin: boolean,
): Promise<{ id: string; setPasswordUrl: string | null }> => {
  const res = await axiosInstance.post(`/faculties/drafts/${id}/submit`, { createLogin });
  return res.data;
};

export const updateFaculty = async (
  id: string,
  payload: UpdateFacultyPayload
) => {
  const res = await axiosInstance.put(`/faculties/${id}`, payload);
  return res.data;
};

/** Admin: open public sign-up requests for the "Faculty requests" page. */
export const getFacultyRequests = async (params: {
  page: number;
  limit: number;
}): Promise<{ data: FacultyRequestRow[]; total: number }> => {
  const res = await axiosInstance.get("/faculties/requests", { params });
  return res.data;
};

export const approveFacultyRequest = async (id: string) => {
  const res = await axiosInstance.patch(`/faculties/requests/${id}/approve`);
  return res.data;
};

export const rejectFacultyRequest = async (id: string, reason: string) => {
  const res = await axiosInstance.patch(`/faculties/requests/${id}/reject`, { reason });
  return res.data;
};

export const getFacultyById = async (id: string) => {
  const res = await axiosInstance.get(`/faculties/${id}`);
  return res.data.data;
};

/**
 * Fetch faculty profile + first available slot for a subject variant.
 * Used on the user-facing faculty details page (slot mode).
 * variantId is REQUIRED after the per-variant slot refactor.
 */
export const getFacultyBySlot = async (
  facultyId: string,
  variantId: string,
  slotId?: string
) => {
  const res = await axiosInstance.get(`/faculties/${facultyId}/slot`, {
    params: { variantId, ...(slotId ? { slotId } : {}) },
  });
  return res.data.data;
};

/**
 * Public faculty profile — always loadable without a slot or chapter context.
 * Returns basic info + subject offerings filtered by classId+syllabusId.
 */
export const getFacultyPublicProfile = async (
  facultyId: string,
  params: { classId?: string; syllabusId?: string } = {}
) => {
  const res = await axiosInstance.get(`/faculties/${facultyId}/public-profile`, { params });
  return res.data.data as {
    id: string;
    name: string;
    qualifications: string[];
    description: string;
    demoClass: string;
    image: string;
    subjectOffering: {
      variantId: string;
      subjectName: string;
      className: string;
      syllabusName: string;
      price: number;
    }[];
  };
};

/** Fetch faculty details for a specific chapter */
export const getFacultyByChapter = async (
  facultyId: string,
  chapterId: string
) => {
  const res = await axiosInstance.get(`/faculties/${facultyId}/chapter`, {
    params: { chapterId },
  });
  return res.data.data;
};

/**
 * Fetch only available time slots for a faculty + subject variant.
 * variantId is REQUIRED — the backend returns slots scoped to that variant.
 */
export const getFacultyAvailableSlots = async (
  facultyId: string,
  variantId?: string
): Promise<{ id: string; day: string; time: string; variantId: string; poolCount: number; poolLimit: number }[]> => {
  const res = await axiosInstance.get(
    `/faculties/${facultyId}/available-slots`,
    { params: { variantId } }
  );
  return res.data.data ?? [];
};

/** Fetch slot details (pool info, etc.) for a specific slot */
export const getFacultySlotDetails = async (
  facultyId: string,
  slotId: string
) => {
  const res = await axiosInstance.get(`/faculties/${facultyId}/slot-details`, {
    params: { slotId },
  });
  return res.data.data;
};

/**
 * Add one time of day on one or more days for a SPECIFIC subject variant.
 * Each day becomes its own slot (e.g. Fri 5 PM and Sat 5 PM).
 */
export const addFacultySlotIST = async (
  facultyId: string,
  payload: { time: string; days: string[]; variantId: string }
) => {
  const res = await axiosInstance.post(`/faculties/${facultyId}/slots`, {
    variantId: payload.variantId,
    slots: payload.days.map((day) => ({ day, ...timeStringToISOSlot(payload.time) })),
  });
  return res.data;
};

export const setFacultySlotAvailability = async (
  facultyId: string,
  slotId: string,
  isAvailable: boolean
) => {
  const res = await axiosInstance.patch(
    `/faculties/${facultyId}/slots/${slotId}`,
    { isAvailable }
  );
  return res.data;
};

/** @deprecated use setFacultySlotAvailability */
export const removeFacultySlot = (facultyId: string, slotId: string) =>
  setFacultySlotAvailability(facultyId, slotId, false);

export const addFacultyChapterSlot = async (
  facultyId: string,
  payload: { chapter: string }
) => {
  const res = await axiosInstance.post(
    `/faculties/${facultyId}/chapterSlots`,
    { chapterSlots: [{ chapter: payload.chapter }] }
  );
  return res.data;
};

/** Add several chapters to a faculty in one request (the endpoint accepts a list). */
export const addFacultyChapterSlots = async (facultyId: string, chapterIds: string[]) => {
  const res = await axiosInstance.post(`/faculties/${facultyId}/chapterSlots`, {
    chapterSlots: chapterIds.map((chapter) => ({ chapter })),
  });
  return res.data;
};

export const setFacultyChapterSlotAvailability = async (
  facultyId: string,
  slotId: string,
  isAvailable: boolean
) => {
  const res = await axiosInstance.patch(
    `/faculties/${facultyId}/chapter-slots/${slotId}`,
    { isAvailable }
  );
  return res.data;
};

/** @deprecated use setFacultyChapterSlotAvailability */
export const removeFacultyChapterSlot = (
  facultyId: string,
  slotId: string
) => setFacultyChapterSlotAvailability(facultyId, slotId, false);

/** Make a faculty inactive (hidden from the website) / active again */
export const blockFaculty = async (id: string): Promise<void> => {
  await axiosInstance.patch(`/faculties/${id}/block`);
};
export const unblockFaculty = async (id: string): Promise<void> => {
  await axiosInstance.patch(`/faculties/${id}/unblock`);
};

/* ---------- Tutor login (approved tutors only) ---------- */

export const loginFaculty = async (email: string, password: string) => {
  const res = await axiosInstance.post("/faculties/account/login", { email, password });
  return res.data;
};

export const setFacultyPassword = async (token: string, password: string) => {
  const res = await axiosInstance.post("/faculties/account/set-password", { token, password });
  return res.data;
};

export type MyFacultySubject = {
  variantId: string;
  subjectName: string;
  className: string;
  syllabusName: string;
  /** live fee */
  price: number;
};

export type MyFacultyProfile = {
  id: string;
  name: string;
  status: string;
  rejectionReason: string | null;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: { url: string; publicId: string } | null;
  subjects: MyFacultySubject[];
  /** fee changes waiting for admin: variantId → new fee */
  pendingFees: { variantId: string; price: number }[];
  pendingSince: string | null;
  feeChangeRejectionReason: string | null;
};

/** The logged-in tutor's own profile */
export const getMyFacultyProfile = async (): Promise<MyFacultyProfile> => {
  const res = await axiosInstance.get("/faculties/me");
  return res.data.data;
};

export type MyFacultyUpdatePayload = {
  qualifications: string[];
  description: string;
  demoClass: string;
  image?: { url: string; publicId: string };
  /** Every subject the tutor teaches, with the fee they want */
  subjects: { variantId: string; price: number }[];
};

/** Saves the tutor's edits. Text and photo go live; changed fees wait for admin. */
export const updateMyFacultyProfile = async (payload: MyFacultyUpdatePayload): Promise<string> => {
  const res = await axiosInstance.put("/faculties/me", payload);
  return res.data.message as string;
};

/* ---------- Fee changes (admin queue) ---------- */

export type FeeChangeLine = {
  variantId: string;
  subjectName: string;
  className: string;
  syllabusName: string;
  oldPrice: number;
  newPrice: number;
};

export type FeeChangeRequest = {
  facultyId: string;
  name: string;
  submittedAt: string;
  lines: FeeChangeLine[];
};

export const getFeeChanges = async (): Promise<FeeChangeRequest[]> => {
  const res = await axiosInstance.get("/faculties/fee-changes");
  return res.data.data ?? [];
};

export const approveFeeChange = async (facultyId: string) => {
  const res = await axiosInstance.patch(`/faculties/fee-changes/${facultyId}/approve`);
  return res.data;
};

export const rejectFeeChange = async (facultyId: string, reason: string) => {
  const res = await axiosInstance.patch(`/faculties/fee-changes/${facultyId}/reject`, { reason });
  return res.data;
};
