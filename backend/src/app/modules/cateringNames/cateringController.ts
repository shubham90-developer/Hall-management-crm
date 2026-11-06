import { NextFunction, Request, Response } from "express";
import { CateringCompany } from "./cateringModel";
import { appError } from "../../errors/appError";
import { cateringCompanySchema } from "./cateringValidation";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createCateringCompany = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Validate the input
    const validatedData = cateringCompanySchema.parse({
      cateringCompanyName: req.body.cateringCompanyName,
    });

    // check same catering company name (case-insensitive)
    const existingCateringCompany = await CateringCompany.findOne({
      cateringCompanyName: new RegExp(
        `^${escapeRegex(validatedData.cateringCompanyName)}$`,
        "i",
      ),
    });

    if (existingCateringCompany) {
      next(new appError("Catering Company already exists", 400));
      return;
    }

    // create a catering company
    const cateringCompany = new CateringCompany(validatedData);
    await cateringCompany.save();

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: "Catering Company created successfully",
      data: cateringCompany,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCateringCompany = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cateringCompanies = await CateringCompany.find().sort({
      createdAt: 1,
    });

    return res.status(200).json({
      success: true,
      statusCode: 200,
      message:
        cateringCompanies.length === 0
          ? "No Catering Companies found"
          : "Catering Companies retrieved successfully",
      data: cateringCompanies,
    });
  } catch (error) {
    next(error);
  }
};

export const cateringCompanyById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cateringCompany = await CateringCompany.findOne({
      _id: req.params.id,
    });

    if (!cateringCompany) {
      next(new appError("Catering Company not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Catering Company retrieved successfully",
      data: cateringCompany,
    });

    return;
  } catch (error) {
    next(error);
  }
};

export const cateringCompanyUpdateById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cateringCompanyId = req.params.id;

    const validateData = cateringCompanySchema.parse({
      cateringCompanyName: req.body.cateringCompanyName,
    });

    // same name must not belong to another record
    const duplicate = await CateringCompany.findOne({
      _id: { $ne: cateringCompanyId },
      cateringCompanyName: new RegExp(
        `^${escapeRegex(validateData.cateringCompanyName)}$`,
        "i",
      ),
    });

    if (duplicate) {
      next(new appError("Catering Company already exists", 400));
      return;
    }

    const updateCateringCompany = await CateringCompany.findOneAndUpdate(
      { _id: cateringCompanyId },
      validateData,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updateCateringCompany) {
      next(new appError("Catering Company not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Catering Company updated successfully",
      data: updateCateringCompany,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const cateringCompanyDeleteById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cateringCompany = await CateringCompany.findOneAndDelete({
      _id: req.params.id,
    });

    if (!cateringCompany) {
      next(new appError("Catering Company not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Catering Company deleted successfully",
      data: cateringCompany,
    });
    return;
  } catch (error) {
    next(error);
  }
};
