import { NextFunction, Request, Response } from "express";
import { CateringCompany } from "./cateringModel";
import { appError } from "../../errors/appError";
import {
  cateringCompanySchema,
  cateringCompanyUpdateValidation,
} from "./cateringValidation";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// An invoice prefix may only belong to one catering company, otherwise two
// companies would produce interleaved / clashing invoice numbers.
const prefixTaken = async (prefix: string, excludeId?: string) => {
  const filter: any = {
    "invoiceNoSettings.prefix": new RegExp(`^${escapeRegex(prefix)}$`, "i"),
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return CateringCompany.exists(filter);
};

export const createCateringCompany = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Validate the input
    const validatedData = cateringCompanySchema.parse(req.body);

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

    if (
      validatedData.invoiceNoSettings &&
      (await prefixTaken(validatedData.invoiceNoSettings.prefix))
    ) {
      next(
        new appError(
          "This invoice prefix is already used by another catering company",
          400,
        ),
      );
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
    const cateringCompanyId = req.params.id as string;

    const validateData = cateringCompanyUpdateValidation.parse(req.body);

    const existing = await CateringCompany.findById(cateringCompanyId);
    if (!existing) {
      next(new appError("Catering Company not found", 404));
      return;
    }

    // same name must not belong to another record
    if (validateData.cateringCompanyName) {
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
    }

    const { invoiceNoSettings, ...plain } = validateData;

    // only touch fields that were actually sent
    const $set: Record<string, any> = {};
    Object.entries(plain).forEach(([key, value]) => {
      if (value !== undefined) $set[key] = value;
    });

    if (invoiceNoSettings) {
      if (await prefixTaken(invoiceNoSettings.prefix, cateringCompanyId)) {
        next(
          new appError(
            "This invoice prefix is already used by another catering company",
            400,
          ),
        );
        return;
      }

      if (!existing.invoiceNoSettings) {
        // first time: create the whole block with defaults
        $set.invoiceNoSettings = {
          prefix: invoiceNoSettings.prefix,
          separator: invoiceNoSettings.separator ?? "-",
          includeMonth: invoiceNoSettings.includeMonth ?? true,
          suffix: invoiceNoSettings.suffix ?? "",
          lastSeq: invoiceNoSettings.lastSeq ?? 0,
        };
      } else {
        // dot-notation so lastSeq is never reset unless explicitly sent
        Object.entries(invoiceNoSettings).forEach(([key, value]) => {
          if (value !== undefined) $set[`invoiceNoSettings.${key}`] = value;
        });
      }
    }

    const updateCateringCompany = await CateringCompany.findOneAndUpdate(
      { _id: cateringCompanyId },
      { $set },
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
