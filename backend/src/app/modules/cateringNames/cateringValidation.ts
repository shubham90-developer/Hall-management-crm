import z from "zod";

const nameRule = z
  .string()
  .trim()
  .min(2, "Catering company name must be at least 2 characters long");

// "" from an empty form input is treated as "not provided"
const emptyToUndefined = (val: unknown) => (val === "" ? undefined : val);

const invoiceNoSettingsSchema = z.object({
  prefix: z.string().trim().min(1, "Invoice prefix is required"),
  separator: z.string().optional(),
  includeMonth: z.boolean().optional(),
  suffix: z.string().optional(),
  // Only send lastSeq when the counter is being set on purpose, otherwise a
  // stale value from the edit form could overwrite a counter that has moved.
  lastSeq: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(0).optional(),
  ),
});

// New optional company details (all optional => old requests still validate)
const detailsShape = {
  phone: z.string().trim().optional(),
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Invalid email address",
    )
    .optional(),
  gstNo: z.string().trim().optional(),
  hsnNo: z.string().trim().optional(),
  address: z.string().trim().optional(),
  gstPercent: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0).max(100).optional(),
  ),
  gstType: z.enum(["Regular", "Composition"]).optional(),
  invoiceNoSettings: invoiceNoSettingsSchema.optional(),
};

export const cateringCompanySchema = z.object({
  cateringCompanyName: nameRule,
  ...detailsShape,
});

export const cateringCompanyUpdateValidation = z.object({
  cateringCompanyName: nameRule.optional(),
  ...detailsShape,
});
