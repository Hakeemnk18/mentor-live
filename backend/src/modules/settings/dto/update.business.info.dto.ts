import { z } from "zod";

const digitCount = (value: string) => value.replace(/\D/g, "").length;

export const UpdateBusinessInfoSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(60, "Business name must be 60 characters or less"),

  /** Kept as typed (spaces allowed) because it is shown on the site */
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]+$/, "Use only digits, spaces, dashes and a leading +")
    .refine((v) => digitCount(v) >= 10 && digitCount(v) <= 15, "Phone number must have 10 to 15 digits")
    .transform((v) => v.replace(/\s+/g, " ")),

  /** Stored as digits only, with the country code (e.g. 918848011309) */
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]+$/, "Use only digits, spaces, dashes and a leading +")
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 11 && v.length <= 15, "Add the country code, e.g. 91 98765 43210"),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(100, "Email must be 100 characters or less")
    .email("Enter a valid email address"),

  address: z
    .string()
    .trim()
    .max(200, "Address must be 200 characters or less")
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
});

export type UpdateBusinessInfoRequestDto = z.infer<typeof UpdateBusinessInfoSchema>;
