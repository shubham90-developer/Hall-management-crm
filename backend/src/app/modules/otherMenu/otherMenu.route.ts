import express from "express";
import {
  createOtherMenu,
  deleteOtherMenuById,
  getAllOtherMenu,
  getOtherMenuById,
  updateOtherMenuById,
} from "./otherMenu.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("otherMenu", "create"),
  createOtherMenu,
);

router.get("/", protect, checkPermission("otherMenu", "read"), getAllOtherMenu);

router.get(
  "/:id",
  protect,
  checkPermission("otherMenu", "read"),
  getOtherMenuById,
);

router.put(
  "/:id",
  protect,
  checkPermission("otherMenu", "update"),
  updateOtherMenuById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("otherMenu", "delete"),
  deleteOtherMenuById,
);

export const otherMenuRouter = router;
