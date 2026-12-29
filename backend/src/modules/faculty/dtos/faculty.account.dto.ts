import { z } from "zod";

/** New password: 8–72 characters (72 is the bcrypt limit), at least one letter and one digit. */
export const SetFacultyPasswordSchema = z.object({
  token: z.string().trim().min(32).max(200),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters")
    .regex(/[A-Za-z]/, "Password must include a letter")
    .regex(/\d/, "Password must include a number"),
});

export const RequestPasswordLinkSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(100),
});

export const CheckPasswordLinkSchema = SetFacultyPasswordSchema.pick({ token: true });

export type SetFacultyPasswordDto = z.infer<typeof SetFacultyPasswordSchema>;
