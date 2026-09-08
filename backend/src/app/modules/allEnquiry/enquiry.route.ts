import express from "express";
import {
  createEnquiry,
  deleteEnquiriesById,
  getAllEnquiry,
  getEnquiryById,
  searchEnquiry,
  updateEnquiriesById,
} from "./enquiry.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

// create
router.post("/", protect, checkPermission("enquiry", "create"), createEnquiry);

// get all
router.get("/", protect, checkPermission("enquiry", "read"), getAllEnquiry);

// search (MUST COME BEFORE :id)
router.get(
  "/search",
  protect,
  checkPermission("enquiry", "read"),
  searchEnquiry,
);

// get by id
router.get("/:id", protect, checkPermission("enquiry", "read"), getEnquiryById);

// update
router.put(
  "/:id",
  protect,
  checkPermission("enquiry", "update"),
  updateEnquiriesById,
);

// delete
router.delete(
  "/:id",
  protect,
  checkPermission("enquiry", "delete"),
  deleteEnquiriesById,
);

export const enquiryRouter = router;
