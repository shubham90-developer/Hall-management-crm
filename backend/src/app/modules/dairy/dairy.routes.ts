import express from "express";
import {
  createDairyList,
  deleteDairyList,
  getAllDairyList,
  getDairyListById,
  updateDairyList,
} from "./dairy.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("dairyList", "create"),
  createDairyList,
);

router.get("/", protect, getAllDairyList);

router.get(
  "/:id",
  protect,

  getDairyListById,
);

router.put(
  "/:id",
  protect,
  checkPermission("dairyList", "update"),
  updateDairyList,
);

router.delete(
  "/:id",
  protect,
  checkPermission("dairyList", "delete"),
  deleteDairyList,
);

export const dairyListRouter = router;
