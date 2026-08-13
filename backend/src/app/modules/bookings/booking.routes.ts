import { Router } from "express";
import {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBooking,
  cancelBooking,
  deleteBooking,
  getUpcomingExternalBookings,
  getDayRequirements,
  uploadPaymentScreenshot,
  uploadHallPaymentScreenshot,
  addHallPayment,
  deleteHallPayment,
} from "./booking.controler";
import { upload } from "../../config/cloudinary";
import { protect } from "../../middlewares/authMiddleware";
const router = Router();

router.post("/", protect, createBooking);
router.get("/", getAllBookings);
router.get("/upcoming-external", getUpcomingExternalBookings);
router.get("/day-requirements", getDayRequirements);
router.delete("/:id/hall-payment/:paymentId", deleteHallPayment);
router.patch(
  "/:id/payment-screenshot",
  upload.single("screenshot"),
  uploadPaymentScreenshot,
);

router.patch(
  "/:id/hall-payment-screenshot",
  upload.single("screenshot"),
  uploadHallPaymentScreenshot,
);
router.post("/:id/hall-payment", addHallPayment);
router.get("/:id", getBookingById);
router.patch("/:id", updateBooking);
router.patch("/:id/cancel", cancelBooking);
router.delete("/:id", deleteBooking);

export const bookingRouter = router;
