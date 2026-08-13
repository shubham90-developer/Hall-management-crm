import { Router } from "express";
import {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  getInvoiceByBooking, // ← add
  updateInvoice,
  cancelInvoice,
  deleteInvoice,
} from "./invoice.controller";
import { protect } from "../../middlewares/authMiddleware";
const router = Router();

router.post("/", createInvoice);
router.get("/", getAllInvoices);
router.get("/booking/:bookingId", getInvoiceByBooking);
router.get("/:id", getInvoiceById);
router.patch("/:id", updateInvoice);
router.patch("/:id/cancel", cancelInvoice);
router.delete("/:id", deleteInvoice);

export const invoiceRouter = router;
