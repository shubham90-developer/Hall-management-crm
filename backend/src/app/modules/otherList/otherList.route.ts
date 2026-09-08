import express from "express";
import {
  createOtherList,
  deleteOtherList,
  getAllOtherList,
  getOtherListById,
  updateOtherList,
} from "./otherList.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("otherList", "create"),
  createOtherList,
);

router.get("/", protect, checkPermission("otherList", "read"), getAllOtherList);

router.get(
  "/:id",
  protect,
  checkPermission("otherList", "read"),
  getOtherListById,
);

router.put(
  "/:id",
  protect,
  checkPermission("otherList", "update"),
  updateOtherList,
);

router.delete(
  "/:id",
  protect,
  checkPermission("otherList", "delete"),
  deleteOtherList,
);

export const otherListRouter = router;
