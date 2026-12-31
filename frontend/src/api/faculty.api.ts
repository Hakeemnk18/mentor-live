import { timeStringToISOSlot } from "../features/faculty-form/utils/schedule.utils";
import axiosInstance from "./axios.instance";
import type { SubjectOffering, SubjectSlotGroup } from "../shared/types/faculty.types";
import type { Weekday } from "../shared/utils/day.utils";
import type { FacultyModalData, FacultyRequestRow, FacultyRequestStatus } from "../shared/types/faculty.types";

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

/**
 * Proves this browser typed the OTP. Kept in memory only: after a reload the tutor verifies again.
 */
let signupToken = "";
export const signupHeaders = () => ({ "x-signup-token": signupToken });

/** Checks the code. On success the server saves the phone and the email on the tutor's draft. */
export const verifyFacultyApplicationCode = async (phoneNumber: string, otp: string, email: string) => {
  const res = await axiosInstance.post("/faculties/applications/code/verify", { phoneNumber, otp, email });
  signupToken = res.data?.signupToken ?? "";
  return res.data;
};

/** Saves the profile as a pending request. An admin accepts or rejects it later. */
export const submitFacultyApplication = async (
  payload: Record<string, unknown>
): Promise<{ id: string }> => {
  const res = await axiosInstance.post("/faculties/applications", payload, { headers: signupHeaders() });
  return res.data;
};

/** A saved record as the server returns it. `data` is null when the record is pending or approved. */
export type FacultyDraftLoad = {
  found: boolean;
  id?: string;
  status?: FacultyRequestStatus;
  contactEmail?: string | null;
  contactPhone?: string | null;
  step?: number | null;
  data?: FacultyModalData | null;
  rejectionReason?: string | null;
};

/** Public: after the OTP, load the saved draft for this phone (if any). */
export const loadFacultyDraft = async (phoneNumber: string): Promise<FacultyDraftLoad> => {
  const res = await axiosInstance.get("/faculties/applications/draft", { params: { phoneNumber }, headers: signupHeaders() });
  return res.data;
};

/** Public: save the form as a draft (Save button, or Next in the background). */
export const saveFacultyDraft = async (body: {
  phoneNumber: string;
  contactEmail?: string;
  step: number;
  data: Record<string, unknown>;
}): Promise<{ id: string }> => {
  const res = await axiosInstance.put("/faculties/applications/draft", body, { headers: signupHeaders() });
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
      classId?: string;
      syllabusId?: string;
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

/** Emails a password link. The answer is the same whether or not the email has an account. */
export const requestFacultyPasswordLink = async (email: string): Promise<string> => {
  const res = await axiosInstance.post("/faculties/account/request-link", { email });
  return res.data.message;
};

export const checkFacultyPasswordLink = async (token: string): Promise<boolean> => {
  const res = await axiosInstance.post("/faculties/account/check-link", { token });
  return !!res.data.valid;
};

export const setFacultyPassword = async (token: string, password: string) => {
  const res = await axiosInstance.post("/faculties/account/set-password", { token, password });
  return res.data;
};

/** A subject the tutor teaches (or asked to teach) with its fee per hour */
export type MyFacultySubject = SubjectOffering;

export type SlotChange = { variantId: string; day: Weekday; time: string };

export type MySlot = SlotChange & {
  id: string;
  /** false = booked or blocked */
  isAvailable: boolean;
  /** students waiting */
  booked: number;
  poolLimit: number;
};

export type MyChapterClass = { id: string; name: string; isAvailable: boolean; booked: number; poolLimit: number };

export type MyPendingChange = {
  submittedAt: string;
  prices: { variantId: string; price: number }[];
  addedSubjects: MyFacultySubject[];
  removedVariantIds: string[];
  addedSlots: SlotChange[];
  removedSlots: SlotChange[];
};

export type MyFacultyProfile = {
  id: string;
  name: string;
  status: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: { url: string; publicId: string } | null;
  contactEmail: string | null;
  contactPhone: string | null;
  subjectOffering: MyFacultySubject[];
  slots: MySlot[];
  chapterClasses: MyChapterClass[];
  pendingChange: MyPendingChange | null;
  changeRejectionReason: string | null;
};

/** The logged-in tutor's own profile */
export const getMyFacultyProfile = async (): Promise<MyFacultyProfile> => {
  const res = await axiosInstance.get("/faculties/me");
  return res.data.data;
};

/** Details, or subjects with their times. What is left out stays as it is. */
export type MyFacultyUpdatePayload = {
  qualifications?: string[];
  description?: string;
  demoClass?: string;
  image?: { url: string; publicId: string };
  /** Every subject the tutor wants to teach, with its fee */
  subjects?: { variantId: string; price: number }[];
  /** The whole open weekly timetable the tutor wants */
  subjectSlots?: SubjectSlotGroup[];
};

/** Saves the tutor's edits. Text and photo go live; subject, fee and time changes wait for admin. */
export const updateMyFacultyProfile = async (payload: MyFacultyUpdatePayload): Promise<string> => {
  const res = await axiosInstance.put("/faculties/me", payload);
  return res.data.message as string;
};

/* ---------- Tutor changes (admin queue) ---------- */

export type ProfileChangeLine = {
  variantId: string;
  subjectName: string;
  className: string;
  syllabusName: string;
  /** null = the subject is being added */
  oldPrice: number | null;
  /** null = the subject is being removed */
  newPrice: number | null;
  /** times that stay as they are */
  keptSlots: SlotChange[];
  addedSlots: SlotChange[];
  removedSlots: SlotChange[];
};

export type ProfileChangeRequest = {
  facultyId: string;
  name: string;
  submittedAt: string;
  lines: ProfileChangeLine[];
};

export const getProfileChanges = async (): Promise<ProfileChangeRequest[]> => {
  const res = await axiosInstance.get("/faculties/profile-changes");
  return res.data.data ?? [];
};

/** `submittedAt` is the version on screen: the server refuses if the tutor changed the request since. */
export const approveProfileChange = async (facultyId: string, submittedAt: string) => {
  const res = await axiosInstance.patch(`/faculties/profile-changes/${facultyId}/approve`, { submittedAt });
  return res.data;
};

export const rejectProfileChange = async (facultyId: string, submittedAt: string, reason: string) => {
  const res = await axiosInstance.patch(`/faculties/profile-changes/${facultyId}/reject`, { submittedAt, reason });
  return res.data;
};
