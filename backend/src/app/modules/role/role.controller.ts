import { NextFunction, Request, Response } from "express";
import { Role } from "./role.model";
import { createRoleValidation, updateRoleValidation } from "./role.validation";
import { appError } from "../../errors/appError";
import { IUserPayload } from "../auth/auth.interface";

export const createRole = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = createRoleValidation.parse(req.body);

    const existing = await Role.findOne({ email: validatedData.email });
    if (existing) {
      next(new appError("A role/login with this email already exists", 400));
      return;
    }

    const role = new Role({
      ...validatedData,
      createdBy: (req.user as IUserPayload)?.id,
    });
    await role.save();

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: "Role created successfully",
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllRoles = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const roles = await Role.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      statusCode: 200,
      message:
        roles.length === 0 ? "No roles found" : "Roles retrieved successfully",
      data: roles,
    });
  } catch (error) {
    next(error);
  }
};

export const getRoleById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) {
      next(new appError("Role not found", 404));
      return;
    }
    res.json({
      success: true,
      statusCode: 200,
      message: "Role retrieved successfully",
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

export const updateRole = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = updateRoleValidation.parse(req.body);

    const role = await Role.findById(req.params.id).select("+password");
    if (!role) {
      next(new appError("Role not found", 404));
      return;
    }

    Object.assign(role, {
      ...validatedData,
      // merge permissions instead of wiping modules that weren't sent
      permissions: validatedData.permissions
        ? { ...(role.permissions || {}), ...validatedData.permissions }
        : role.permissions,
    });

    await role.save(); // triggers password re-hash only if password was set above

    res.json({
      success: true,
      statusCode: 200,
      message: "Role updated successfully",
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteRole = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const role = await Role.findByIdAndDelete(req.params.id);
    if (!role) {
      next(new appError("Role not found", 404));
      return;
    }
    res.json({
      success: true,
      statusCode: 200,
      message: "Role deleted successfully",
      data: role,
    });
  } catch (error) {
    next(error);
  }
};
