// Single source of truth for every module that can be permission-gated.
// key   -> used in the permissions object + in checkPermission("<key>", action)
// label -> shown in the frontend role/permission grid
export const PERMISSION_MODULES = [
  { key: "enquiry", label: "Enquiry" },
  { key: "booking", label: "Bookings" },
  { key: "termsConditions", label: "Terms & Conditions" },
  { key: "functionType", label: "Function Type" },
  { key: "hallType", label: "Hall Type" },
  { key: "buffetName", label: "Buffet Name" },
  { key: "menuCategory", label: "Menu Category" },
  { key: "menuList", label: "Menu List" },
  { key: "chatMenu", label: "Chat Menu" },
  { key: "chatCategory", label: "Chat Menu Category" },
  { key: "crockeryList", label: "Crockery List" },
  { key: "grosaryList", label: "Grocery List" },
  { key: "vegitablesList", label: "Vegetables List" },
  { key: "otherList", label: "Other List" },
  { key: "startersCategory", label: "Starters Menu Category" },
  { key: "startersMenu", label: "Starters Menu" },
  { key: "sweetMenu", label: "Sweet Menu" },
  { key: "otherMenu", label: "Other Menu" },
  { key: "externalItems", label: "External List" },
  { key: "gst", label: "GST" },
  { key: "invoice", label: "Invoice" },
  { key: "dairyList", label: "Dairy List" },
  { key: "role", label: "Roles & Permissions" },
  { key: "calendar", label: "Calendar" },
  { key: "enquiry", label: "Enquiry" },
  { key: "role", label: "Roles & Permissions" },
  { key: "settings", label: "Settings" },
] as const;

export type PermissionModuleKey = (typeof PERMISSION_MODULES)[number]["key"];

export const PERMISSION_ACTIONS = [
  "create",
  "read",
  "update",
  "delete",
] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const PERMISSION_MODULE_KEYS = PERMISSION_MODULES.map((m) => m.key);
