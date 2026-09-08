import { Router } from "express";
import {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  getInvoiceByBooking,
  updateInvoice,
  cancelInvoice,
  deleteInvoice,
} from "./invoice.controller";
import { protect } from "../../middlewares/authMiddleware";
import { checkPermission } from "../../middlewares/checkPermission"; // ← added
const router = Router();

router.post("/", protect, checkPermission("invoice", "create"), createInvoice);
router.get("/", protect, checkPermission("invoice", "read"), getAllInvoices);
router.get(
  "/booking/:bookingId",
  protect,
  checkPermission("invoice", "read"),
  getInvoiceByBooking,
);
router.get("/:id", protect, checkPermission("invoice", "read"), getInvoiceById);
router.patch(
  "/:id",
  protect,
  checkPermission("invoice", "update"),
  updateInvoice,
);
router.patch(
  "/:id/cancel",
  protect,
  checkPermission("invoice", "update"),
  cancelInvoice,
);
router.delete(
  "/:id",
  protect,
  checkPermission("invoice", "delete"),
  deleteInvoice,
);

export const invoiceRouter = router;
