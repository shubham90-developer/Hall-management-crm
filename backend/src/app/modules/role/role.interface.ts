import { Document } from "mongoose";
import { PermissionModuleKey } from "./role.constants";

export type IModulePermission = {
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
};

export type IPermissions = Partial<Record<PermissionModuleKey, IModulePermission>>;

export interface IRole extends Document {
  employeeName: string;
  roleName: string; // display name of the role e.g. "Receptionist"
  email: string;
  password: string;
  permissions: IPermissions;
  status: "active" | "inactive";
  createdBy?: string; // admin/User _id that created this staff login
  comparePassword(candidatePassword: string): Promise<boolean>;
}
