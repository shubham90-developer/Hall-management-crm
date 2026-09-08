import express from "express";
import { upload } from "../../config/cloudinary";
import {
  createStartersMenu,
  deleteStartersMenuById,
  getAllStartersMenu,
  getStartersMenuById,
  updateStartersMenuById,
} from "./startersCategory.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("startersMenu", "create"),
  upload.single("itemImage"),
  createStartersMenu,
);

router.get(
  "/",
  protect,
  checkPermission("startersMenu", "read"),
  getAllStartersMenu,
);

router.get(
  "/:id",
  protect,
  checkPermission("startersMenu", "read"),
  getStartersMenuById,
);

router.put(
  "/:id",
  protect,
  checkPermission("startersMenu", "update"),
  upload.single("itemImage"),
  updateStartersMenuById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("startersMenu", "delete"),
  deleteStartersMenuById,
);

export const startersMenuRouter = router;
