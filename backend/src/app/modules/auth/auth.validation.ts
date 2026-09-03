import { z } from "zod";

export const RegisterValidation = z.object({
  username: z.string().min(3).max(30).trim(),
  email: z.string().email().trim(),
  password: z.string().min(6),
  role: z.enum(["admin", "manager"]).optional().default("admin"),
});

export const LoginValidation = z.object({
  email: z.string("Email is required").email("Invalid email").trim(),
  password: z.string("Password is required"),
});

export const ChangePasswordValidation = z.object({
  username: z.string("Username is required").trim(),
  newPassword: z.string("New password is required").min(6),
});

const NumberSettingsValidation = z.object({
  prefix: z.string().trim().max(10).optional(),
  separator: z.string().trim().max(5).optional(),
  includeMonth: z.boolean().optional(),
  includeYear: z.boolean().optional(),
  yearFormat: z.enum(["YY", "YYYY"]).optional(),
  counterDigits: z.number().int().min(1).max(10).optional(),
  resetCounter: z.enum(["never", "monthly", "yearly"]).optional(),
});

export const UpdateNumberSettingsValidation = z.object({
  bookingNoSettings: NumberSettingsValidation.optional(),
  invoiceNoSettings: NumberSettingsValidation.optional(),
});

export const UpdateCompanyDetailsValidation = z.object({
  companyName: z.string().optional(),
  companyPhone: z.string().optional(),
  companyEmail: z.string().optional(),
  companyAddress: z.string().optional(),
  companyGst: z.string().optional(),
  cateringGst: z.string().optional(),
  cateringCompanyName: z.string().optional(),
  cateringPhone: z.string().optional(),
  cateringEmail: z.string().optional(),
  cateringAddress: z.string().optional(),
  companyHsn: z.string().optional(),
  cateringHsn: z.string().optional(),
});
