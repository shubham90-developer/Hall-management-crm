import express from "express";
import {
  createMenucategory,
  deleteMenuCategoryById,
  getAllMenuCategory,
  getMenuCategoryById,
  updateMenuCategoryById,
} from "./menuCategory.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("menuCategory", "create"),
  createMenucategory,
);

router.get(
  "/",
  protect,
  checkPermission("menuCategory", "read"),
  getAllMenuCategory,
);

router.get(
  "/:id",
  protect,
  checkPermission("menuCategory", "read"),
  getMenuCategoryById,
);

router.put(
  "/:id",
  protect,
  checkPermission("menuCategory", "update"),
  updateMenuCategoryById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("menuCategory", "delete"),
  deleteMenuCategoryById,
);

export const menuCategoryRouter = router;
