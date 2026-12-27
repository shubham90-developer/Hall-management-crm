import { z } from "zod";

const objectId = (field: string) =>
  z
    .string(`${field} is required`)
    .regex(/^[a-fA-F0-9]{24}$/, `Invalid ${field} ID`);

const emptyToUndefined = (val: unknown) => (val === "" ? undefined : val);

const paymentDetailsSchema = z.object({
  chequeBankName: z.string().optional(),
  chequeNo: z.string().optional(),
  chequeDate: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
  chequeBranch: z.string().optional(),
  upiId: z.string().optional(),
  upiDate: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
  screenshotUrl: z.string().optional(),
});
const timeToMinutes = z.union([
  z.number(),
  z
    .string()
    .min(1)
    .transform((val) => {
      const parts = val.trim().split(" ");
      const timePart = parts[0];
      const meridiem = parts[1]?.toUpperCase();

      let [hours, minutes] = timePart.split(":").map(Number);

      if (isNaN(hours) || isNaN(minutes)) {
        throw new Error("Invalid time format. Use HH:MM or HH:MM AM/PM");
      }

      if (meridiem === "PM" && hours !== 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;

      return hours * 60 + minutes;
    }),
]);

// ── Step 1: Basic Booking ─────────────────────────────────────────────────────
export const BasicBookingValidation = z.object({
  enquiry: objectId("Enquiry"),
  address: z.string("Address is required").min(1, "Address cannot be empty"),
  gstNo: z.string().optional().nullable(),
  hsnNo: z.string().optional().default(""),
  bookingDate: z
    .string()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  functionDate: z.coerce.date(),
  functionEndDate: z.coerce.date().nullable().optional(),
  functionType: objectId("Function Type"),
  // optional; "" / null from an unselected dropdown means "none"
  cateringCompany: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    objectId("Catering Company").optional(),
  ),
  bookingType: z.enum(["Booking", "Parcel"]).default("Booking"),
  hall: objectId("Hall").optional(),
  hallType: z.enum(["Ac", "Non-Ac"]).optional(),
  startTime: timeToMinutes.optional(),
  endTime: timeToMinutes.optional(),
  advance: z.number().min(0, "Advance cannot be negative").default(0),
  paymentDetails: paymentDetailsSchema.optional(),
  paymentMethod: z.string("Payment Method is required").min(1),
  status: z
    .enum(["Confirmed", "Pencil", "Cancelled", "NB"])
    .default("Confirmed"),
});

// ── Step 2: Menu Booking ──────────────────────────────────────────────────────
export const MenuBookingValidation = z.object({
  Muhurat: z.string().optional().nullable(),
  guests: z.number().min(0).default(0).optional(),
  seatingArrangement: z.string().optional().nullable(),
  menu_note: z.string().optional().default(""),
  menu: z
    .array(
      z.object({
        menuId: objectId("Menu"),
        note: z.string().optional().default(""),
      }),
    )
    .default([]),
  sweets: z.array(objectId("Sweet")).default([]),
  additional: z.array(objectId("Additional")).default([]),
  externalItems: z.array(objectId("External")).default([]),
  starters: z.array(objectId("Starters")).default([]),
  chatMenu: z.array(objectId("ChatMenu")).default([]),
  menuType: z.enum(["buffet", "starters", "chatmenu", "customize"]).optional(),
  selectedBuffetId: objectId("BuffetName").optional().nullable(),
  mealTime: z.string().optional().nullable(),
  other: z
    .array(
      z.object({
        id: objectId("Other"),
        startTime: z.string().optional().default(""),
        endTime: z.string().optional().default(""),
        qty: z.number().optional().default(1),
      }),
    )
    .default([]),
});

// ── Step 3: Pricing Booking ───────────────────────────────────────────────────
export const PricingBookingValidation = z.object({
  totalAmount: z.number().min(0).default(0),
  additionalAmount: z.number().min(0).default(0),
  specialMenuAmount: z.number().min(0).default(0),
  subtotalamount: z.number().min(0).default(0),
  gst: z.number().min(0).default(0),

  grandTotal: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  finalAmount: z.number().min(0).default(0),
  pendingAmount: z.number().min(0).default(0),

  hallAmount: z.number().min(0),
  cgst: z.number().min(0),
  sgst: z.number().min(0),
  hallFinalAmount: z.number().min(0),
  taxType: z.enum(["Exclusive", "Inclusive"]).default("Exclusive"),
  hallAmountMethod: z.string().default("Cash"),
  hallPaymentDetails: paymentDetailsSchema.optional(),
});

export const HallPaymentValidation = z.object({
  amount: z.number().positive("Amount must be greater than 0"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  paymentDetails: paymentDetailsSchema.optional(),
});

export const CateringPaymentValidation = z.object({
  amount: z.number().positive("Amount must be greater than 0"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  paymentDetails: paymentDetailsSchema.optional(),
});

export const CrockeryBookingValidation = z.object({
  noOfBuffets: z.number().min(0).optional(),
  crockeryList: z
    .array(
      z.object({
        name: z.string(),
        unit: z.string().optional(),
        currentQty: z.number(),
        additionalQty: z.number(),
      }),
    )
    .optional(),
});
// ── Full Validation (all steps combined) ──────────────────────────────────────
export const BookingValidation = BasicBookingValidation.merge(
  MenuBookingValidation,
).merge(PricingBookingValidation);

// ── Partial Updates ───────────────────────────────────────────────────────────
export const BasicBookingUpdateValidation =
  BasicBookingValidation.partial().extend({
    bookingType: z.enum(["Booking", "Parcel"]).optional(),
  });
export const MenuBookingUpdateValidation = MenuBookingValidation.partial();
export const PricingBookingUpdateValidation =
  PricingBookingValidation.partial();
export const BookingUpdateValidation = BookingValidation.partial();

// ── Types ─────────────────────────────────────────────────────────────────────
export type BookingInput = z.infer<typeof BookingValidation>;
export type BookingUpdateInput = z.infer<typeof BookingUpdateValidation>;
export type BasicBookingInput = z.infer<typeof BasicBookingValidation>;
export type MenuBookingInput = z.infer<typeof MenuBookingValidation>;
export type PricingBookingInput = z.infer<typeof PricingBookingValidation>;
