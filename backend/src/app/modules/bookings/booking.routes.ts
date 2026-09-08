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
import { checkPermission } from "../../middlewares/checkPermission"; // ← added
const router = Router();

// ← every route now goes through protect + checkPermission("booking", <action>)
router.post("/", protect, checkPermission("booking", "create"), createBooking);
router.get("/", protect, checkPermission("booking", "read"), getAllBookings);
router.get(
  "/upcoming-external",
  protect,
  checkPermission("booking", "read"),
  getUpcomingExternalBookings,
);
router.get(
  "/day-requirements",
  protect,
  checkPermission("booking", "read"),
  getDayRequirements,
);
router.delete(
  "/:id/hall-payment/:paymentId",
  protect,
  checkPermission("booking", "delete"),
  deleteHallPayment,
);
router.patch(
  "/:id/payment-screenshot",
  protect,
  checkPermission("booking", "update"),
  upload.single("screenshot"),
  uploadPaymentScreenshot,
);

router.patch(
  "/:id/hall-payment-screenshot",
  protect,
  checkPermission("booking", "update"),
  upload.single("screenshot"),
  uploadHallPaymentScreenshot,
);
router.post(
  "/:id/hall-payment",
  protect,
  checkPermission("booking", "update"),
  addHallPayment,
);
router.get("/:id", protect, checkPermission("booking", "read"), getBookingById);
router.patch(
  "/:id",
  protect,
  checkPermission("booking", "update"),
  updateBooking,
);
router.patch(
  "/:id/cancel",
  protect,
  checkPermission("booking", "update"),
  cancelBooking,
);
router.delete(
  "/:id",
  protect,
  checkPermission("booking", "delete"),
  deleteBooking,
);

export const bookingRouter = router;
