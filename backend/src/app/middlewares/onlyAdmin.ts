import { NextFunction, Request, Response } from "express";
import { appError } from "../errors/appError";

// Use after `protect`. Only the tenant/company owner (role: "admin" in the
// JWT) may manage roles & staff logins — staff accounts (Role logins) can
// never create/edit other roles, regardless of their module permissions.
export const onlyAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    next(new appError("Only an admin can perform this action", 403));
    return;
  }
  next();
};
