import z from "zod";

export const cateringCompanySchema = z.object({
  cateringCompanyName: z
    .string()
    .trim()
    .min(2, "Catering company name must be at least 2 characters long"),
});

export const cateringCompanyUpdateValidation = z.object({
  cateringCompanyName: z
    .string()
    .trim()
    .min(2, "Catering company name must be at least 2 characters long")
    .optional(),
});
