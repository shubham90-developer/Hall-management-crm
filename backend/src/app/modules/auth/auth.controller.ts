import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "./auth.model";
import { Role } from "../role/role.model";
import { appError } from "../../errors/appError";
import { cloudinary } from "../../config/cloudinary";
import {
  RegisterValidation,
  LoginValidation,
  ChangePasswordValidation,
  UpdateNumberSettingsValidation,
  UpdateCompanyDetailsValidation,
} from "./auth.validation";
import { IUserPayload } from "./auth.interface";

const generateToken = (
  id: string,
  username: string,
  email: string,
  role: string,
  roleId?: string,
): string => {
  return jwt.sign(
    { id, username, email, role, roleId },
    process.env.JWT_SECRET as string,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" } as jwt.SignOptions,
  );
};

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { username, email, password, role } = RegisterValidation.parse(
      req.body,
    );

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      next(
        new appError("User with this email or username already exists", 400),
      );
      return;
    }

    const newUser = new User({ username, email, password, role });
    await newUser.save();

    const token = generateToken(
      newUser._id.toString(),
      newUser.username,
      newUser.email,
      newUser.role,
    );

    res.json({
      success: true,
      statusCode: 201,
      message: "User registered successfully",
      data: { user: newUser, token },
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = LoginValidation.parse(req.body);

    // 1) Try the tenant/admin User collection first (unchanged behaviour).
    const user = await User.findOne({ email }).select("+password");
    if (user) {
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        next(new appError("Invalid email or password", 401));
        return;
      }

      const token = generateToken(
        user._id.toString(),
        user.username,
        user.email,
        user.role,
      );
      const safeUser = await User.findById(user._id);

      res.json({
        success: true,
        statusCode: 200,
        message: "Login successful",
        data: { user: safeUser, token },
      });
      return;
    }

    // 2) Fall back to a staff login created via the Role module.
    const roleAccount = await Role.findOne({ email }).select("+password");
    if (!roleAccount) {
      next(new appError("Invalid email or password", 401));
      return;
    }

    if (roleAccount.status !== "active") {
      next(new appError("This account has been deactivated", 403));
      return;
    }

    const isRoleMatch = await roleAccount.comparePassword(password);
    if (!isRoleMatch) {
      next(new appError("Invalid email or password", 401));
      return;
    }

    const token = generateToken(
      roleAccount._id.toString(),
      roleAccount.employeeName,
      roleAccount.email,
      "manager", // staff logins are never "admin"
      roleAccount._id.toString(),
    );

    res.json({
      success: true,
      statusCode: 200,
      message: "Login successful",
      data: {
        // Shaped like IUser on the frontend, plus role-specific fields,
        // so the existing login flow/UI doesn't need special-casing.
        user: {
          _id: roleAccount._id,
          username: roleAccount.employeeName,
          email: roleAccount.email,
          role: "manager",
          roleName: roleAccount.roleName,
          permissions: roleAccount.permissions,
          createdAt: (roleAccount as any).createdAt,
          updatedAt: (roleAccount as any).updatedAt,
        },
        token,
      },
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const payload = req.user as IUserPayload;

    // Staff login → read from the Role collection.
    if (payload.roleId) {
      const roleAccount = await Role.findById(payload.roleId);
      if (!roleAccount) {
        next(new appError("Account not found", 404));
        return;
      }
      res.json({
        success: true,
        statusCode: 200,
        message: "User retrieved successfully",
        data: {
          _id: roleAccount._id,
          username: roleAccount.employeeName,
          email: roleAccount.email,
          role: "manager",
          roleName: roleAccount.roleName,
          permissions: roleAccount.permissions,
        },
      });
      return;
    }

    // Regular admin/tenant User.
    const user = await User.findById(payload.id);
    if (!user) {
      next(new appError("User not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "User retrieved successfully",
      data: user,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { username, newPassword } = ChangePasswordValidation.parse(req.body);

    const user = await User.findOne({ username }).select("+password");
    if (!user) {
      next(new appError("User not found", 404));
      return;
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      statusCode: 200,
      message: "Password changed successfully",
      data: null,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const updateLogo = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.file) {
      next(new appError("Logo image is required", 400));
      return;
    }

    const user = await User.findByIdAndUpdate(
      (req.user as IUserPayload).id,
      { logo: req.file.path },
      { new: true },
    );

    if (!user) {
      next(new appError("User not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Logo updated successfully",
      data: user,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const updateSecondaryLogo = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.file) {
      next(new appError("Logo image is required", 400));
      return;
    }
    const user = await User.findByIdAndUpdate(
      (req.user as IUserPayload).id,
      { secondaryLogo: req.file.path },
      { new: true },
    );
    if (!user) {
      next(new appError("User not found", 404));
      return;
    }
    res.json({
      success: true,
      statusCode: 200,
      message: "Secondary logo updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const updateNumberSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { bookingNoSettings, invoiceNoSettings } =
      UpdateNumberSettingsValidation.parse(req.body);

    const update: Record<string, unknown> = {};
    if (bookingNoSettings) {
      Object.entries(bookingNoSettings).forEach(([key, value]) => {
        update[`bookingNoSettings.${key}`] = value;
      });
    }
    if (invoiceNoSettings) {
      Object.entries(invoiceNoSettings).forEach(([key, value]) => {
        update[`invoiceNoSettings.${key}`] = value;
      });
    }

    const user = await User.findByIdAndUpdate(
      (req.user as IUserPayload).id,
      { $set: update },
      { new: true, runValidators: true },
    );

    if (!user) {
      next(new appError("User not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Number format settings updated successfully",
      data: {
        bookingNoSettings: user.bookingNoSettings,
        invoiceNoSettings: user.invoiceNoSettings,
      },
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const updateCompanyDetails = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = UpdateCompanyDetailsValidation.parse(req.body);
    const user = await User.findByIdAndUpdate(
      (req.user as IUserPayload).id,
      validatedData,
      { new: true },
    );
    if (!user) {
      next(new appError("User not found", 404));
      return;
    }
    res.json({
      success: true,
      statusCode: 200,
      message: "Company details updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
