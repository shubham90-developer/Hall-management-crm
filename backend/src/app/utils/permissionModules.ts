// Single source of truth for what a permission grid covers.
// Add a key here whenever you add a module you want RBAC on.
export const PERMISSION_MODULES = [
  "bookings",
  "enquiry",
  "invoice",
  "menuList",
  "menuCategory",
  "chatMenu",
  "chatCategory",
  "sweetMenu",
  "startersMenu",
  "startersCategory",
  "otherMenu",
  "otherList",
  "buffetName",
  "hallType",
  "functionType",
  "termsConditions",
  "grosaryList",
  "vegitablesList",
  "crockeryList",
  "externalItems",
  "dairy",
  "gst",
  "staff",
] as const;

export type PermissionModule = (typeof PERMISSION_MODULES)[number];
export type PermissionAction = "create" | "read" | "update" | "delete";

export const EMPTY_PERMISSIONS = () =>
  PERMISSION_MODULES.reduce(
    (acc, mod) => {
      acc[mod] = { create: false, read: false, update: false, delete: false };
      return acc;
    },
    {} as Record<PermissionModule, Record<PermissionAction, boolean>>,
  );
