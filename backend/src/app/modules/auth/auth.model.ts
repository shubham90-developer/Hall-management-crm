import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export interface INumberSettings {
  prefix: string;
  separator: string;
  includeMonth: boolean;
  suffix: string;
  lastSeq: number;
}

export interface IUserDocument extends Document {
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  roleId?: mongoose.Types.ObjectId;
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
    suffix: { type: String, default: "" },
    lastSeq: { type: Number, default: 0 },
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
    roleId: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      default: null,
    },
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

// Shared generator for both booking numbers and invoice numbers.
// Counter increases continuously by 1 on every call — it never
// auto-resets. It only changes when someone edits lastSeq directly
// via the number-settings update endpoint.
UserSchema.statics.generateNumber = async function (
  adminId: string,
  field: "bookingNoSettings" | "invoiceNoSettings",
): Promise<string> {
  const now = new Date();

  const updated = await this.findByIdAndUpdate(
    adminId,
    { $inc: { [`${field}.lastSeq`]: 1 } },
    { new: true },
  );
  if (!updated) throw new Error("User not found for number generation");

  const settings = updated[field] as INumberSettings;
  const month = MONTH_NAMES[now.getMonth()];

  return [
    settings.prefix,
    settings.includeMonth ? month : null,
    String(settings.lastSeq),
    settings.suffix || null,
  ]
    .filter(Boolean)
    .join(settings.separator);
};

const User = mongoose.model<IUserDocument, IUserModel>("User", UserSchema);
export default User;
