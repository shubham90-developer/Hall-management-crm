import express from "express";

import {
  createHallType,
  deleteHallTypeById,
  getAllHallType,
  getHallTypeById,
  updateHallTypeById,
} from "./hallType.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

// Create a new category
router.post(
  "/",
  protect,
  checkPermission("hallType", "create"),
  createHallType,
);

// Get all categories
router.get("/", protect, checkPermission("hallType", "read"), getAllHallType);

// Get a single category by ID
router.get(
  "/:id",
  protect,
  checkPermission("hallType", "read"),
  getHallTypeById,
);

// Update a category by ID
router.put(
  "/:id",
  protect,
  checkPermission("hallType", "update"),
  updateHallTypeById,
);

// Delete a category by ID
router.delete(
  "/:id",
  protect,
  checkPermission("hallType", "delete"),
  deleteHallTypeById,
);

export const hallTypeRouter = router;
