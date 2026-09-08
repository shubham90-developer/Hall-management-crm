export interface IUserPayload {
  id: string;
  username: string;
  email: string;
  role: "admin" | "manager"; // "manager" = staff login created via Role module
  roleId?: string; // set only for staff logins; used by checkPermission
}
