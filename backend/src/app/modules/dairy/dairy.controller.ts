import { NextFunction, Request, Response } from "express";

import { appError } from "../../errors/appError";
import { DairyList } from "./dairy.model";
import { dairyListSchema, dairyListUpdateValidation } from "./dairy.validation";

export const createDairyList = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { dairyName } = req.body;

    // existing
    const existingDairy = await DairyList.findOne({ dairyName });

    if (existingDairy) {
      next(new appError("Dairy item already exist", 400));
      return;
    }

    // validation
    const validate = await dairyListSchema.parse({
      dairyName,
    });

    // create

    const createDairyList = await new DairyList(validate);

    await createDairyList.save();

    res.json({
      success: true,
      statusCode: 200,
      message: "Dairy list created successfully",
      data: createDairyList,
    });

    return;
  } catch (error) {
    next(error);
  }
};

export const getAllDairyList = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const dairyList = await DairyList.find().sort({
      createdAt: 1,
    });

    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Dairy List retrieved successfully",
      data: dairyList, // returns [] when empty
    });
  } catch (error) {
    next(error);
  }
};

export const getDairyListById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const DairyListById = await DairyList.findOne({
      _id: req.params.id,
    });

    if (!DairyListById) {
      next(new appError("Dairy List not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Dairy List retrieved successfully",
      data: DairyListById,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const updateDairyList = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const DairyById = req.params.id;

    const validateData = await dairyListUpdateValidation.parse(req.body);

    const updateDairyList = await DairyList.findOneAndUpdate(
      {
        _id: DairyById,
      },
      validateData,
      { new: true, runValidators: true },
    );

    if (!updateDairyList) {
      next(new appError("Dairy List not found", 404));
      return;
    }

    await updateDairyList.save();

    res.json({
      success: true,
      statusCode: 200,
      message: "Dairy List updated successfully",
      data: updateDairyList,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const deleteDairyList = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const dairyList = await DairyList.findOneAndDelete({
      _id: req.params.id,
    });

    if (!dairyList) {
      next(new appError("Dairy List not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Dairy List deleted successfully",
      data: dairyList,
    });
    return;
  } catch (error) {
    next(error);
  }
};
