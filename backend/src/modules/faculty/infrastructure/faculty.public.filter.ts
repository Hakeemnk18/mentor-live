/**
 * Faculty review status. Only "approved" profiles are visible on the website and bookable.
 *
 * Existing faculty were created before this field existed, so a missing `status` counts as
 * approved. That is why the public filter excludes pending and rejected instead of requiring
 * `status: "approved"`: no data migration is needed to keep today's faculty live.
 */
export const FACULTY_STATUS = {
  /** Saved but not finished. Only the admin sees it. */
  DRAFT: "draft",
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export type FacultyStatus = (typeof FACULTY_STATUS)[keyof typeof FACULTY_STATUS];

/** Statuses that are never shown on the website or in the admin Faculty table. */
export const HIDDEN_STATUSES: FacultyStatus[] = [FACULTY_STATUS.DRAFT, FACULTY_STATUS.PENDING, FACULTY_STATUS.REJECTED];

/**
 * Only approved faculty (pending and rejected excluded). Used by the admin Faculty table,
 * so sign-up requests appear only on the "Faculty requests" tab until they are accepted.
 * Deleted (inactive) faculty are still listed; the table shows them as inactive.
 */
export function approvedStatusFilter(): Record<string, unknown> {
  return { status: { $nin: HIDDEN_STATUSES } };
}

/**
 * Filter for every public (non-admin) faculty read and every booking check.
 * Use it instead of writing `isDeleted: false` by hand, so a pending or rejected faculty
 * can never leak into a public response or be booked.
 *
 *   FacultyModel.find(publicFacultyFilter({ _id: id }))
 */
export function publicFacultyFilter(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...extra,
    isDeleted: false,
    status: { $nin: HIDDEN_STATUSES },
  };
}
