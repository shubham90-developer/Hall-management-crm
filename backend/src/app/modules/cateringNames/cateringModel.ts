import mongoose, { Schema } from "mongoose";
import {
  ICateringCompany,
  ICateringCompanyModel,
  ICateringInvoiceNoSettings,
} from "./cateringInterface";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Same shape as the user's invoiceNoSettings. NOTE: no default on the field
// below, so existing companies simply have no invoiceNoSettings and keep using
// the global counter until someone sets one.
const InvoiceNoSettingsSchema = new Schema<ICateringInvoiceNoSettings>(
  {
    prefix: { type: String, default: "INV", trim: true },
    separator: { type: String, default: "-" },
    includeMonth: { type: Boolean, default: true },
    suffix: { type: String, default: "" },
    lastSeq: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const cateringCompanySchema = new Schema<
  ICateringCompany,
  ICateringCompanyModel
>(
  {
    cateringCompanyName: {
      type: String,
      required: true,
      trim: true,
    },

    // --- NEW optional fields ---
    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, default: "" },
    gstNo: { type: String, trim: true, default: "" },
    hsnNo: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    gstPercent: { type: Number, min: 0 },
    gstType: {
      type: String,
      enum: ["Regular", "Composition"],
      default: "Regular",
    },
    invoiceNoSettings: { type: InvoiceNoSettingsSchema },
    // ---------------------------

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret: any) {
        ret.createdAt = new Date(ret.createdAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });
        ret.updatedAt = new Date(ret.updatedAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });
      },
    },
  },
);

// Per-company invoice number. Atomic $inc so two invoices created at the same
// moment can never receive the same number. Returns null when the company
// has no own numbering configured (caller falls back to the global counter).
cateringCompanySchema.statics.generateInvoiceNo = async function (
  companyId: string,
): Promise<string | null> {
  const updated = await this.findOneAndUpdate(
    { _id: companyId, invoiceNoSettings: { $exists: true, $ne: null } },
    { $inc: { "invoiceNoSettings.lastSeq": 1 } },
    { new: true },
  );
  if (!updated || !updated.invoiceNoSettings) return null;

  const s = updated.invoiceNoSettings as ICateringInvoiceNoSettings;
  const month = MONTH_NAMES[new Date().getMonth()];

  return [
    s.prefix,
    s.includeMonth ? month : null,
    String(s.lastSeq),
    s.suffix || null,
  ]
    .filter(Boolean)
    .join(s.separator);
};

export const CateringCompany = mongoose.model<
  ICateringCompany,
  ICateringCompanyModel
>("CateringCompany", cateringCompanySchema);
