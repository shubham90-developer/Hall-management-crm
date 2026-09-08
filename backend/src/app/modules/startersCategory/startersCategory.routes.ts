import express from "express";
import {
  createStartersCategory,
  deleteStartersCategoryById,
  getAllStartersCategory,
  getStartersCategoryById,
  updateStartersCategoryById,
} from "./startersCategory.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("startersCategory", "create"),
  createStartersCategory,
);

router.get(
  "/",
  protect,

  getAllStartersCategory,
);

router.get(
  "/:id",
  protect,

  getStartersCategoryById,
);

router.put(
  "/:id",
  protect,
  checkPermission("startersCategory", "update"),
  updateStartersCategoryById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("startersCategory", "delete"),
  deleteStartersCategoryById,
);

export const startersCategoryRouter = router;
