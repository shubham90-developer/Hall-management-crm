import { z } from "zod";
import { PERMISSION_MODULE_KEYS } from "./role.constants";

const modulePermissionValidation = z.object({
  create: z.boolean().optional().default(false),
  read: z.boolean().optional().default(false),
  update: z.boolean().optional().default(false),
  delete: z.boolean().optional().default(false),
});

// permissions is an object keyed by module, e.g. { booking: {create:true,...} }
// Only known module keys are accepted; anything else is stripped.
const permissionsValidation = z
  .record(z.string(), modulePermissionValidation)
  .optional()
  .default({})
  .transform((val) => {
    const clean: Record<string, unknown> = {};
    for (const key of Object.keys(val)) {
      if ((PERMISSION_MODULE_KEYS as string[]).includes(key)) {
        clean[key] = val[key];
      }
    }
    return clean;
  });

export const createRoleValidation = z.object({
  employeeName: z.string().min(2).trim(),
  roleName: z.string().min(2).trim(),
  email: z.string().email().trim(),
  password: z.string().min(6),
  permissions: permissionsValidation,
  status: z.enum(["active", "inactive"]).optional().default("active"),
});

export const updateRoleValidation = z.object({
  employeeName: z.string().min(2).trim().optional(),
  roleName: z.string().min(2).trim().optional(),
  email: z.string().email().trim().optional(),
  password: z.string().min(6).optional(), // if omitted, password stays unchanged
  permissions: permissionsValidation.optional(),
  status: z.enum(["active", "inactive"]).optional(),
});
