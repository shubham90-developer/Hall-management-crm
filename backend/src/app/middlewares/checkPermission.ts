import { NextFunction, Request, Response } from "express";
import { appError } from "../errors/appError";
import { Role } from "../modules/role/role.model";
import {
  PermissionAction,
  PermissionModuleKey,
} from "../modules/role/role.constants";

export const checkPermission = (
  moduleKey: PermissionModuleKey,
  action: PermissionAction,
) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        next(new appError("Authentication required", 401));
        return;
      }

      // The tenant/company owner always has full access.
      if (req.user.role === "admin") {
        next();
        return;
      }

      // Anyone else must be a staff login created via the Role module.
      const role = await Role.findById(req.user.roleId);
      if (!role || role.status !== "active") {
        next(new appError("Account is inactive or role no longer exists", 403));
        return;
      }

      const allowed = role.permissions?.[moduleKey]?.[action];
      if (!allowed) {
        next(
          new appError(
            `You do not have permission to ${action} ${moduleKey}`,
            403,
          ),
        );
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
