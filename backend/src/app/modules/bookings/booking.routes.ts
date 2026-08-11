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
} from "./booking.controler";
import { upload } from "../../config/cloudinary";
const router = Router();

router.post("/", createBooking);
router.get("/", getAllBookings);
router.get("/upcoming-external", getUpcomingExternalBookings);
router.get("/day-requirements", getDayRequirements);
router.patch(
  "/:id/payment-screenshot",
  upload.single("screenshot"),
  uploadPaymentScreenshot,
);
router.get("/:id", getBookingById);
router.patch("/:id", updateBooking);
router.patch("/:id/cancel", cancelBooking);
router.delete("/:id", deleteBooking);

export const bookingRouter = router;
