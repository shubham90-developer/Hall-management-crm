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
  addCateringPayment,
  deleteCateringPayment,
  uploadCateringPaymentScreenshot,
} from "./booking.controler";
import { upload } from "../../config/cloudinary";
import { protect } from "../../middlewares/authMiddleware";
import { checkPermission } from "../../middlewares/checkPermission"; // ← added
const router = Router();

// ← every route now goes through protect + checkPermission("booking", <action>)
router.post("/", protect, checkPermission("booking", "create"), createBooking);
router.get("/", protect, getAllBookings);
router.get(
  "/upcoming-external",
  protect,

  getUpcomingExternalBookings,
);
router.get(
  "/day-requirements",
  protect,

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
router.get("/:id", protect, getBookingById);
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

router.delete(
  "/:id/catering-payment/:paymentId",
  protect,
  checkPermission("booking", "delete"),
  deleteCateringPayment,
);
router.patch(
  "/:id/catering-payment-screenshot",
  protect,
  checkPermission("booking", "update"),
  upload.single("screenshot"),
  uploadCateringPaymentScreenshot,
);
router.post(
  "/:id/catering-payment",
  protect,
  checkPermission("booking", "update"),
  addCateringPayment,
);

export const bookingRouter = router;
