import express from "express";
import { upload } from "../../config/cloudinary";
import {
  createMenuList,
  deleteMenuListById,
  getAllMenuList,
  getMenuListById,
  updateMenuListById,
} from "./menuList.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("menuList", "create"),
  upload.single("menuImage"),
  createMenuList,
);

router.get("/", protect, checkPermission("menuList", "read"), getAllMenuList);

router.get(
  "/:id",
  protect,
  checkPermission("menuList", "read"),
  getMenuListById,
);

router.put(
  "/:id",
  protect,
  checkPermission("menuList", "update"),
  upload.single("menuImage"),
  updateMenuListById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("menuList", "delete"),
  deleteMenuListById,
);

export const menuListRouter = router;
