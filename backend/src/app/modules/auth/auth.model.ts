import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export interface INumberSettings {
  prefix: string;
  separator: string;
  includeMonth: boolean;
  includeYear: boolean;
  yearFormat: "YY" | "YYYY";
  counterDigits: number;
  resetCounter: "never" | "monthly" | "yearly";
  lastSeq: number;
  lastPeriodKey: string;
}

export interface IUserDocument extends Document {
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  companyGst: string;
  cateringGst: string;
  cateringCompanyName: string;
  cateringPhone: string;
  cateringEmail: string;
  cateringAddress: string;
  companyHsn: string;
  cateringHsn: string;
  username: string;
  email: string;
  password: string;
  logo: string;
  secondaryLogo: string;
  role: "admin" | "manager";
  bookingNoSettings: INumberSettings;
  invoiceNoSettings: INumberSettings;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IUserModel extends mongoose.Model<IUserDocument> {
  generateNumber(
    adminId: string,
    field: "bookingNoSettings" | "invoiceNoSettings",
  ): Promise<string>;
}

const NumberSettingsSchema = new Schema<INumberSettings>(
  {
    prefix: { type: String, default: "B" },
    separator: { type: String, default: "" },
    includeMonth: { type: Boolean, default: true },
    includeYear: { type: Boolean, default: true },
    yearFormat: { type: String, enum: ["YY", "YYYY"], default: "YY" },
    counterDigits: { type: Number, default: 4 },
    resetCounter: {
      type: String,
      enum: ["never", "monthly", "yearly"],
      default: "monthly",
    },
    lastSeq: { type: Number, default: 0 },
    lastPeriodKey: { type: String, default: "" },
  },
  { _id: false },
);

const UserSchema = new Schema<IUserDocument>(
  {
    companyName: { type: String, default: "" },
    companyPhone: { type: String, default: "" },
    companyEmail: { type: String, default: "" },
    companyAddress: { type: String, default: "" },
    companyGst: { type: String, default: "" },
    cateringGst: { type: String, default: "" },
    cateringCompanyName: { type: String, default: "" },
    cateringPhone: { type: String, default: "" },
    cateringEmail: { type: String, default: "" },
    cateringAddress: { type: String, default: "" },
    companyHsn: { type: String, default: "" },
    cateringHsn: { type: String, default: "" },
    username: { type: String, required: true, unique: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    role: { type: String, enum: ["admin", "manager"], default: "admin" },
    password: { type: String, required: true, select: false },
    logo: { type: String, default: "" },
    secondaryLogo: { type: String, default: "" },
    bookingNoSettings: {
      type: NumberSettingsSchema,
      default: () => ({ prefix: "B", separator: "" }),
    },
    invoiceNoSettings: {
      type: NumberSettingsSchema,
      default: () => ({ prefix: "INV", separator: "-" }),
    },
  },
  { timestamps: true },
);

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

UserSchema.methods.comparePassword = function (
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Shared generator for both booking numbers and invoice numbers
UserSchema.statics.generateNumber = async function (
  adminId: string,
  field: "bookingNoSettings" | "invoiceNoSettings",
): Promise<string> {
  const now = new Date();
  const user = await this.findById(adminId);
  if (!user) throw new Error("User not found for number generation");

  const s = user[field] as INumberSettings;
  const periodKey =
    s.resetCounter === "monthly"
      ? `${now.getFullYear()}-${now.getMonth() + 1}`
      : s.resetCounter === "yearly"
        ? `${now.getFullYear()}`
        : "all";

  const updated =
    s.lastPeriodKey === periodKey
      ? await this.findByIdAndUpdate(
          adminId,
          { $inc: { [`${field}.lastSeq`]: 1 } },
          { new: true },
        )
      : await this.findByIdAndUpdate(
          adminId,
          {
            $set: {
              [`${field}.lastSeq`]: 1,
              [`${field}.lastPeriodKey`]: periodKey,
            },
          },
          { new: true },
        );

  const settings = updated![field] as INumberSettings;
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const year =
    settings.yearFormat === "YY"
      ? String(now.getFullYear()).slice(-2)
      : String(now.getFullYear());

  return [
    settings.prefix,
    settings.includeMonth ? month : null,
    String(settings.lastSeq).padStart(settings.counterDigits, "0"),
    settings.includeYear ? year : null,
  ]
    .filter(Boolean)
    .join(settings.separator);
};

const User = mongoose.model<IUserDocument, IUserModel>("User", UserSchema);
export default User;
