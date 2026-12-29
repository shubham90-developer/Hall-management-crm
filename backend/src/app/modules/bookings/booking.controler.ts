import { NextFunction, Request, Response } from "express";
import Booking from "./booking.model";
import { appError } from "../../errors/appError";
import {
  BasicBookingValidation,
  BasicBookingUpdateValidation,
  MenuBookingValidation,
  PricingBookingValidation,
  CrockeryBookingValidation,
  HallPaymentValidation,
  CateringPaymentValidation,
} from "./booking.validation";

import { HallType } from "../hallType/hallType.model";
import { Counter } from "./booking.model";
import { Enquiry } from "../allEnquiry/enquiry.model";
import User from "../auth/auth.model";
import { IUserPayload } from "../auth/auth.interface";
const NOTIFY_ITEMS = ["ढोकळा", "सुरळीवाडी", "मोदक", "मसाला पान"];

const assertValidDateRange = (from: Date, to?: Date | null) => {
  if (to && to < from) {
    throw new appError("Function end date cannot be before function date", 400);
  }
};

const checkHallConflict = async (
  hall: string,
  functionDate: Date,
  functionEndDate: Date | null | undefined,
  startTime: number,
  endTime: number,
  excludeBookingId?: string,
) => {
  const hallData = await HallType.findById(hall);
  if (!hallData) throw new appError("Hall not found", 404);

  // Dates are stored as UTC midnight (YYYY-MM-DD), so compare in UTC.
  // A booking occupies every day from functionDate to functionEndDate
  // (or just functionDate when there is no end date).
  const rangeStart = new Date(functionDate);
  rangeStart.setUTCHours(0, 0, 0, 0);
  const rangeEnd = new Date(functionEndDate ?? functionDate);
  rangeEnd.setUTCHours(23, 59, 59, 999);

  const baseQuery: any = {
    // existing booking starts on/before our last day ...
    functionDate: { $lte: rangeEnd },
    // ... and ends on/after our first day
    $or: [
      { functionEndDate: { $gte: rangeStart } },
      { functionEndDate: null, functionDate: { $gte: rangeStart } },
    ],
    status: { $ne: "Cancelled" },
    ...(excludeBookingId && { _id: { $ne: excludeBookingId } }),
  };

  if (hallData.isFullHall) {
    const anyBooking = await Booking.findOne({
      ...baseQuery,
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });
    if (anyBooking)
      throw new appError(
        "Full Hall cannot be booked as another booking exists on the selected date(s)",
        400,
      );
  }

  const fullHall = await HallType.findOne({ isFullHall: true });
  if (fullHall) {
    const fullHallBooked = await Booking.findOne({
      ...baseQuery,
      hall: fullHall._id,
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });
    if (fullHallBooked)
      throw new appError(
        "No hall can be booked as Full Hall is already booked on the selected date(s)",
        400,
      );
  }

  const sameHallBooked = await Booking.findOne({
    ...baseQuery,
    hall,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  });
  if (sameHallBooked)
    throw new appError(
      "This hall is already booked for the selected date(s) and time slot",
      400,
    );

  return hallData;
};

const calculatePricing = (
  totalAmount: number,
  additionalAmount: number,
  specialMenuAmount: number,
  gst: number,

  discount: number,
  advance: number,
) => {
  const subtotalamount = totalAmount + additionalAmount + specialMenuAmount;
  const grandTotal = subtotalamount + gst;
  const finalAmount = grandTotal - discount;
  const pendingAmount = finalAmount - advance;

  return { subtotalamount, grandTotal, finalAmount, pendingAmount };
};

export const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { hall, startTime, endTime, bookingType, ...rest } =
      BasicBookingValidation.parse(req.body);

    let bookingNo: string;

    if (bookingType === "Parcel") {
      // Parcel: no hall/time required, skip conflict check, own number sequence
      const counter = await Counter.findOneAndUpdate(
        { name: "parcelNo" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true },
      );
      bookingNo = `P${String(counter!.seq).padStart(4, "0")}`;
    } else {
      // Booking: unchanged existing behaviour
      if (!hall || startTime === undefined || endTime === undefined) {
        next(
          new appError(
            "Hall, start time and end time are required for a Booking",
            400,
          ),
        );
        return;
      }
      assertValidDateRange(rest.functionDate, rest.functionEndDate);
      await checkHallConflict(
        hall,
        rest.functionDate,
        rest.functionEndDate,
        startTime,
        endTime,
      );
      bookingNo = await User.generateNumber(
        (req.user as IUserPayload).id,
        "bookingNoSettings",
      );
    }

    const newBooking = new Booking({
      ...rest,
      hall: bookingType === "Parcel" ? undefined : hall,
      startTime: bookingType === "Parcel" ? undefined : startTime,
      endTime: bookingType === "Parcel" ? undefined : endTime,
      bookingType,
      bookingNo,
    });
    await newBooking.save();

    // 🔄 Sync address to linked Enquiry, if address was submitted
    if (rest.address && newBooking.enquiry) {
      await Enquiry.findByIdAndUpdate(newBooking.enquiry, {
        address: rest.address,
      });
    }

    res.json({
      success: true,
      statusCode: 201,
      message: "Booking created successfully",
      data: newBooking,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const getAllBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { bookingType } = req.query;
    const filter = bookingType ? { bookingType } : {};

    const allBookings = await Booking.find(filter)
      .populate({
        path: "enquiry",
        populate: { path: "functionName", model: "FunctionType" },
      })
      .populate("functionType")
      .populate("hall")
      .populate({
        path: "menu.menuId",
        model: "MenuList",
        populate: [
          { path: "crocekryName.item", model: "CrockeryList" },
          { path: "grosaryName.item", model: "GrosaryList" },
          { path: "vegitablesName.item", model: "VegitableList" },
        ],
      })
      .populate({
        path: "sweets",
        populate: { path: "buffetName", model: "BuffetName" },
      })
      .populate({
        path: "additional",
        populate: { path: "buffetName", model: "BuffetName" },
      })
      .populate("starters")
      .populate("chatMenu")
      .populate({ path: "other.id", model: "OtherList" })
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      statusCode: 200,
      message: "Bookings retrieved successfully",
      data: allBookings,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const getBookingById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const booking = await Booking.findById(req.params.id as string)
      .populate({
        path: "enquiry",
        populate: { path: "functionName", model: "FunctionType" },
      })
      .populate("functionType")
      .populate("hall")
      .populate({
        path: "menu.menuId",
        model: "MenuList",
        populate: [
          { path: "buffetName", model: "BuffetName" },
          { path: "categoryName", model: "MenuCategory" },
          { path: "crocekryName.item", model: "CrockeryList" },
          { path: "grosaryName.item", model: "GrosaryList" },
          { path: "vegitablesName.item", model: "VegitableList" },
        ],
      })
      .populate({
        path: "sweets",
        populate: { path: "buffetName", model: "BuffetName" },
      })
      .populate({
        path: "additional",
        populate: { path: "buffetName", model: "BuffetName" },
      })
      .populate("starters")
      .populate("chatMenu")
      .populate({ path: "other.id", model: "OtherList" });

    if (!booking) {
      next(new appError("Booking not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Booking retrieved successfully",
      data: booking,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const updateBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookingId = req.params.id as string;
    const step = req.query.step as string;

    const existingBooking = await Booking.findById(bookingId);
    if (!existingBooking) {
      next(new appError("Booking not found", 404));
      return;
    }

    let validateData: any;

    if (step === "basic") {
      validateData = BasicBookingUpdateValidation.parse(req.body);

      const effectiveType =
        validateData.bookingType ?? existingBooking.bookingType ?? "Booking";

      const effectiveStatus = validateData.status ?? existingBooking.status;
      const effectiveFunctionDate =
        validateData.functionDate ?? existingBooking.functionDate;
      const effectiveFunctionEndDate =
        validateData.functionEndDate !== undefined
          ? validateData.functionEndDate
          : existingBooking.functionEndDate;
      assertValidDateRange(effectiveFunctionDate, effectiveFunctionEndDate);

      // a cancelled booking no longer holds the hall, so don't block cancelling
      if (effectiveType === "Booking" && effectiveStatus !== "Cancelled") {
        const hall = validateData.hall ?? existingBooking.hall?.toString();
        const functionDate = effectiveFunctionDate;
        const startTime = validateData.startTime ?? existingBooking.startTime;
        const endTime = validateData.endTime ?? existingBooking.endTime;

        await checkHallConflict(
          hall as string,
          functionDate as Date,
          effectiveFunctionEndDate,
          startTime as number,
          endTime as number,
          bookingId,
        );
      }

      if (
        validateData.address &&
        validateData.address !== existingBooking.address &&
        existingBooking.enquiry
      ) {
        await Enquiry.findByIdAndUpdate(existingBooking.enquiry, {
          address: validateData.address,
        });
      }
    } else if (step === "menu") {
      validateData = MenuBookingValidation.partial().parse(req.body);
    } else if (step === "pricing") {
      const parsedPricing = PricingBookingValidation.partial().parse(req.body);

      const {
        totalAmount = 0,
        additionalAmount = 0,
        specialMenuAmount = 0,
        gst = 0,
        discount = 0,
      } = parsedPricing;

      const advance = Number(existingBooking.advance || 0);

      const { subtotalamount, grandTotal, finalAmount, pendingAmount } =
        calculatePricing(
          totalAmount,
          additionalAmount,
          specialMenuAmount,
          gst,
          discount,
          advance,
        );

      const isNB = existingBooking.status === "NB";
      const hallAmount = Number(
        parsedPricing.hallAmount ?? existingBooking.hallAmount ?? 0,
      );
      const cgst = isNB
        ? 0
        : Number(parsedPricing.cgst ?? existingBooking.cgst ?? 0);
      const sgst = isNB
        ? 0
        : Number(parsedPricing.sgst ?? existingBooking.sgst ?? 0);
      const hallFinalAmount =
        Math.round((hallAmount + cgst + sgst) * 100) / 100;

      validateData = {
        ...parsedPricing,
        subtotalamount,
        grandTotal,
        finalAmount,
        pendingAmount,
        hallAmount,
        cgst,
        sgst,
        hallFinalAmount,
      };
    } else if (step === "crockery") {
      validateData = CrockeryBookingValidation.parse(req.body);
    } else {
      next(
        new appError(
          "Invalid step. Use: basic | menu | pricing | crockery",
          400,
        ),
      );
      return;
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      { $set: validateData },
      { new: true, runValidators: true },
    )
      .populate({
        path: "enquiry",
        populate: { path: "functionName", model: "FunctionType" },
      })
      .populate("functionType")
      .populate("hall")
      .populate({
        path: "menu.menuId",
        model: "MenuList",
        populate: [
          { path: "buffetName", model: "BuffetName" },
          { path: "categoryName", model: "MenuCategory" },
          { path: "crocekryName.item", model: "CrockeryList" },
          { path: "grosaryName.item", model: "GrosaryList" },
          { path: "vegitablesName.item", model: "VegitableList" },
        ],
      })
      .populate({
        path: "sweets",
        populate: { path: "buffetName", model: "BuffetName" },
      })
      .populate({
        path: "additional",
        populate: { path: "buffetName", model: "BuffetName" },
      })
      .populate("starters")
      .populate("chatMenu")
      .populate({ path: "other.id", model: "OtherList" });

    if (!updatedBooking) {
      next(new appError("Booking not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Booking updated successfully",
      data: updatedBooking,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const booking = await Booking.findById(req.params.id as string);
    if (!booking) {
      next(new appError("Booking not found", 404));
      return;
    }

    if (booking.status === "Cancelled") {
      next(new appError("Booking is already cancelled", 400));
      return;
    }

    booking.status = "Cancelled";
    await booking.save();

    res.json({
      success: true,
      statusCode: 200,
      message: "Booking cancelled successfully",
      data: booking,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const deleteBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const deletedBooking = await Booking.findByIdAndDelete(
      req.params.id as string,
    );
    if (!deletedBooking) {
      next(new appError("Booking not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Booking deleted successfully",
      data: deletedBooking,
    });
    return;
  } catch (error) {
    next(error);
  }
};

export const getUpcomingExternalBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const now = new Date();
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const bookings = await Booking.find({
      bookingDate: { $gte: now, $lte: threeDaysLater },
      status: { $ne: "Cancelled" },
    })
      .populate("enquiry")
      .populate("menu.menuId", "itemName")
      .populate("sweets", "itemName")
      .populate("additional", "itemName")
      .sort({ bookingDate: 1 });

    const matchedBookings = bookings
      .map((booking) => {
        const allItems = [
          ...(booking.menu as any[]),
          ...(booking.sweets as any[]),
          ...(booking.additional as any[]),
        ];

        const matchedItems = allItems
          .map((item) => (item?.menuId?.itemName ?? item?.itemName)?.trim())
          .filter((name) => name && NOTIFY_ITEMS.includes(name));

        return matchedItems.length > 0
          ? { ...booking.toObject(), matchedItems }
          : null;
      })
      .filter(Boolean);

    res.status(200).json({
      success: true,
      statusCode: 200,
      message:
        matchedBookings.length === 0
          ? "No upcoming bookings with selected special items"
          : "Upcoming bookings retrieved successfully",
      data: matchedBookings,
    });
  } catch (error) {
    next(error);
  }
};

export const getDayRequirements = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { functionDate, fromDate, toDate } = req.query;

    let start: Date;
    let end: Date;
    let isRangeMode = false;

    if (fromDate && toDate) {
      // Range mode
      isRangeMode = true;
      start = new Date(fromDate as string);
      start.setHours(0, 0, 0, 0);
      end = new Date(toDate as string);
      end.setHours(23, 59, 59, 999);
    } else if (functionDate) {
      // Existing single-day mode — unchanged behavior
      start = new Date(functionDate as string);
      start.setHours(0, 0, 0, 0);
      end = new Date(start);
      end.setHours(23, 59, 59, 999);
    } else {
      return next(
        new appError("functionDate or fromDate/toDate is required", 400),
      );
    }

    // 1. Get all bookings within [start, end]
    const bookings = await Booking.find({
      functionDate: { $gte: start, $lte: end },
      status: { $ne: "Cancelled" },
    }).populate({
      path: "menu.menuId",
      model: "MenuList",
      populate: [
        { path: "crocekryName.item", model: "CrockeryList" },
        { path: "grosaryName.item", model: "GrosaryList" },
        { path: "vegitablesName.item", model: "VegitableList" },
        { path: "dairyName.item", model: "DairyList" },
      ],
    });

    const grosaryMap: Record<
      string,
      { name: string; qty: number; unit: string }
    > = {};
    const crockeryMap: Record<
      string,
      { name: string; qty: number; unit: string }
    > = {};
    const vegMap: Record<string, { name: string; qty: number; unit: string }> =
      {};
    const dairyMap: Record<
      string,
      { name: string; qty: number; unit: string }
    > = {};

    // "50kg" -> 50, "200pcs" -> 200, "" -> 0
    const parseQtyNumber = (val: string) => {
      const match = String(val ?? "").match(/[\d.]+/);
      return match ? parseFloat(match[0]) : 0;
    };

    // "50kg" -> "kg", "200 pcs" -> "pcs"
    const parseUnit = (val: string) => {
      const match = String(val ?? "").match(/[a-zA-Z]+/);
      return match ? match[0] : "";
    };

    // Maps every unit variant to one canonical "base unit" per measurement family,
    // so quantities in different units (kg vs g, l vs ml) can be summed correctly.
    const UNIT_CONVERSIONS: Record<string, { base: string; factor: number }> = {
      kg: { base: "g", factor: 1000 },
      g: { base: "g", factor: 1 },
      l: { base: "ml", factor: 1000 },
      ml: { base: "ml", factor: 1 },
      pcs: { base: "pcs", factor: 1 },
    };

    // Converts a parsed qty+unit pair into its base-unit equivalent.
    // Unknown units (not in the table) are passed through unchanged as a safe fallback.
    const toBaseUnit = (qty: number, unit: string) => {
      const conv = UNIT_CONVERSIONS[unit.toLowerCase()];
      if (!conv) return { baseQty: qty, baseUnit: unit };
      return { baseQty: qty * conv.factor, baseUnit: conv.base };
    };

    const addToMap = (
      map: any,
      name: string,
      qtyStr: string,
      menuBaseGuests: number,
      guests: number,
    ) => {
      if (!name) return;
      const entryQty = parseQtyNumber(qtyStr);
      const unit = parseUnit(qtyStr);
      const rate = menuBaseGuests > 0 ? entryQty / menuBaseGuests : 0;
      const required = Number((rate * guests).toFixed(2));

      const { baseQty: normQty, baseUnit } = toBaseUnit(required, unit);
      const key = `${name}__${baseUnit}`;

      if (!map[key]) map[key] = { name, qty: 0, unit: baseUnit };
      map[key].qty += normQty;
    };

    for (const booking of bookings as any[]) {
      const guests = Number(booking.guests) || 0;

      for (const menuItem of booking.menu || []) {
        const item = (menuItem as any).menuId;
        const baseQty = Number(item?.qty) || 0;

        (item?.crocekryName || []).forEach((c: any) =>
          addToMap(crockeryMap, c.item?.crocekryName, c.qty, baseQty, guests),
        );
        (item?.grosaryName || []).forEach((g: any) =>
          addToMap(grosaryMap, g.item?.grosaryName, g.qty, baseQty, guests),
        );
        (item?.vegitablesName || []).forEach((v: any) =>
          addToMap(vegMap, v.item?.vegitablesName, v.qty, baseQty, guests),
        );
        (item?.dairyName || []).forEach((d: any) =>
          addToMap(dairyMap, d.item?.dairyName, d.qty, baseQty, guests),
        );
      }
    }

    const formatForDisplay = (item: {
      name: string;
      qty: number;
      unit: string;
    }) => {
      if (item.unit === "g" && item.qty >= 1000) {
        return {
          name: item.name,
          qty: Number((item.qty / 1000).toFixed(2)),
          unit: "kg",
        };
      }
      if (item.unit === "ml" && item.qty >= 1000) {
        return {
          name: item.name,
          qty: Number((item.qty / 1000).toFixed(2)),
          unit: "l",
        };
      }
      return {
        name: item.name,
        qty: Number(item.qty.toFixed(2)),
        unit: item.unit,
      };
    };

    res.json({
      success: true,
      statusCode: 200,
      message: "Day requirements calculated successfully",
      data: {
        functionDate: start,
        ...(isRangeMode && { fromDate: start, toDate: end }),
        bookingsCount: bookings.length,
        crockery: Object.values(crockeryMap)
          .map(formatForDisplay)
          .sort((a, b) => a.name.localeCompare(b.name)),
        grocery: Object.values(grosaryMap)
          .map(formatForDisplay)
          .sort((a, b) => a.name.localeCompare(b.name)),
        vegetables: Object.values(vegMap)
          .map(formatForDisplay)
          .sort((a, b) => a.name.localeCompare(b.name)),
        dairy: Object.values(dairyMap)
          .map(formatForDisplay)
          .sort((a, b) => a.name.localeCompare(b.name)),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const uploadPaymentScreenshot = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookingId = req.params.id as string;

    if (!req.file) {
      next(new appError("No screenshot file provided", 400));
      return;
    }

    const screenshotUrl = (req.file as any).path;

    const updated = await Booking.findByIdAndUpdate(
      bookingId,
      { $set: { "paymentDetails.screenshotUrl": screenshotUrl } },
      { new: true },
    );

    if (!updated) {
      next(new appError("Booking not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Payment screenshot uploaded",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const uploadHallPaymentScreenshot = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookingId = req.params.id as string;

    if (!req.file) {
      next(new appError("No screenshot file provided", 400));
      return;
    }

    const screenshotUrl = (req.file as any).path;

    const updated = await Booking.findByIdAndUpdate(
      bookingId,
      { $set: { "hallPaymentDetails.screenshotUrl": screenshotUrl } },
      { new: true },
    );

    if (!updated) {
      next(new appError("Booking not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Hall payment screenshot uploaded",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const addHallPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookingId = req.params.id as string;
    const { amount, paymentMethod, paymentDetails } =
      HallPaymentValidation.parse(req.body);

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      next(new appError("Booking not found", 404));
      return;
    }

    const alreadyPaid = Number(booking.hallAmountPaid || 0);
    const totalDue = Number(booking.hallFinalAmount || 0);
    const pending = totalDue - alreadyPaid;

    if (amount > pending) {
      next(
        new appError(`Amount exceeds pending hall amount (₹${pending})`, 400),
      );
      return;
    }

    const counter = await Counter.findOneAndUpdate(
      { name: "hallReceipt" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );
    const receiptNo = `HR-${String(counter!.seq).padStart(4, "0")}`;

    const payment = {
      receiptNo,
      amount,
      paymentMethod,
      paymentDetails,
      paidOn: new Date(),
    };

    booking.hallPayments.push(payment as any);
    booking.hallAmountPaid = alreadyPaid + amount;
    await booking.save();

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: "Payment recorded successfully",
      data: {
        booking,
        payment: booking.hallPayments[booking.hallPayments.length - 1],
      },
    });
  } catch (error) {
    next(error);
  }
};
export const deleteHallPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id, paymentId } = req.params;

    const booking = await Booking.findById(id);
    if (!booking) {
      next(new appError("Booking not found", 404));
      return;
    }

    const exists = booking.hallPayments.some(
      (p: any) => p._id.toString() === paymentId,
    );
    if (!exists) {
      next(new appError("Payment record not found", 404));
      return;
    }

    booking.hallPayments = booking.hallPayments.filter(
      (p: any) => p._id.toString() !== paymentId,
    ) as any;

    booking.hallAmountPaid = booking.hallPayments.reduce(
      (sum: number, p: any) => sum + Number(p.amount || 0),
      0,
    );

    await booking.save();

    res.json({
      success: true,
      statusCode: 200,
      message: "Payment deleted successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

export const uploadCateringPaymentScreenshot = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookingId = req.params.id as string;

    if (!req.file) {
      next(new appError("No screenshot file provided", 400));
      return;
    }

    const screenshotUrl = (req.file as any).path;

    const updated = await Booking.findByIdAndUpdate(
      bookingId,
      { $set: { "cateringPaymentDetails.screenshotUrl": screenshotUrl } },
      { new: true },
    );

    if (!updated) {
      next(new appError("Booking not found", 404));
      return;
    }

    res.json({
      success: true,
      statusCode: 200,
      message: "Catering payment screenshot uploaded",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const addCateringPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookingId = req.params.id as string;
    const { amount, paymentMethod, paymentDetails } =
      CateringPaymentValidation.parse(req.body);

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      next(new appError("Booking not found", 404));
      return;
    }

    const alreadyPaid = Number(booking.cateringAmountPaid || 0);
    const advance = Number(booking.advance || 0);
    const totalDue = Number(booking.finalAmount || 0);

    const pending = totalDue - advance - alreadyPaid;

    if (amount > pending) {
      next(
        new appError(
          `Amount exceeds pending catering amount (₹${pending})`,
          400,
        ),
      );
      return;
    }

    const counter = await Counter.findOneAndUpdate(
      { name: "cateringReceipt" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );
    const receiptNo = `CR-${String(counter!.seq).padStart(4, "0")}`;

    const payment = {
      receiptNo,
      amount,
      paymentMethod,
      paymentDetails,
      paidOn: new Date(),
    };

    booking.cateringPayments.push(payment as any);
    booking.cateringAmountPaid = alreadyPaid + amount;
    await booking.save();

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: "Payment recorded successfully",
      data: {
        booking,
        payment: booking.cateringPayments[booking.cateringPayments.length - 1],
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCateringPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id, paymentId } = req.params;

    const booking = await Booking.findById(id);
    if (!booking) {
      next(new appError("Booking not found", 404));
      return;
    }

    const exists = booking.cateringPayments.some(
      (p: any) => p._id.toString() === paymentId,
    );
    if (!exists) {
      next(new appError("Payment record not found", 404));
      return;
    }

    booking.cateringPayments = booking.cateringPayments.filter(
      (p: any) => p._id.toString() !== paymentId,
    ) as any;

    booking.cateringAmountPaid = booking.cateringPayments.reduce(
      (sum: number, p: any) => sum + Number(p.amount || 0),
      0,
    );

    await booking.save();

    res.json({
      success: true,
      statusCode: 200,
      message: "Payment deleted successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};
