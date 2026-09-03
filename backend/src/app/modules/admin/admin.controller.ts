import { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import { AdminModel } from "./admin.model";
import { adminLoginSchema } from "./admin.validation";
import { appError } from "../../errors/appError";
import { generateToken } from "../../config/generateToken";

export const adminLogin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = adminLoginSchema.parse(req.body);

    const admin = await AdminModel.findOne({ email }).select("+password");
    if (!admin) return next(new appError("Invalid email or password", 401));

    if (admin.status !== "active")
      return next(new appError("Account is inactive", 403));

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return next(new appError("Invalid email or password", 401));

    const token = generateToken({
      userId: admin._id,
      email: admin.email,
      role: admin.role,
      status: admin.status,
    });

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Login successful",
      token,
      data: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};
