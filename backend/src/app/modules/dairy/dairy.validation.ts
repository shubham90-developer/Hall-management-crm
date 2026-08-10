import z from "zod";

export const dairyListSchema = z.object({
  dairyName: z.string().min(2, "Dairy name is required").trim(),
});

export const dairyListUpdateValidation = z.object({
  dairyName: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .optional(),
});
