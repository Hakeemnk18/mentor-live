import { z } from "zod";

/** Query for the admin "Faculty requests" tab. */
export const FacultyRequestsQuerySchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "all"]).default("pending"),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type FacultyRequestsQueryDto = z.infer<typeof FacultyRequestsQuerySchema>;

/** Body for rejecting a request. The reason is emailed to the tutor, so it must say what to fix. */
export const RejectFacultyRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please give a reason (at least 5 characters)")
    .max(500, "Reason must be 500 characters or less"),
});

export type RejectFacultyRequestDto = z.infer<typeof RejectFacultyRequestSchema>;
