import mongoose, { Schema } from "mongoose";
import bcrypt from "bcryptjs";
import { IRole } from "./role.interface";
import { PERMISSION_ACTIONS } from "./role.constants";

const ModulePermissionSchema = new Schema(
  {
    create: { type: Boolean, default: false },
    read: { type: Boolean, default: false },
    update: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
  },
  { _id: false },
);

const RoleSchema: Schema = new Schema(
  {
    employeeName: { type: String, required: true, trim: true },
    roleName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: { type: String, required: true, select: false },
    // Map<moduleKey, {create, read, update, delete}> — Mixed keeps it
    // flexible if PERMISSION_MODULES grows without a migration.
    permissions: { type: Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (_doc, ret: any) {
        delete ret.password;
      },
    },
  },
);

RoleSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password as string, 10);
  next();
});

RoleSchema.methods.comparePassword = function (
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Guard against garbage keys/values ever reaching the DB, even if
// validation is skipped somewhere (e.g. a direct findByIdAndUpdate).
RoleSchema.pre("validate", function (next) {
  const perms = (this as any).permissions || {};
  for (const key of Object.keys(perms)) {
    const entry = perms[key] || {};
    perms[key] = PERMISSION_ACTIONS.reduce(
      (acc, action) => ({ ...acc, [action]: Boolean(entry[action]) }),
      {},
    );
  }
  next();
});

export const Role = mongoose.model<IRole>("Role", RoleSchema);
