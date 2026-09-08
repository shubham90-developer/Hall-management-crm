import express from "express";
import {
  createGrosaryList,
  deleteGrosaryList,
  getAllGrosaryList,
  getGrosaryListById,
  updateGrosaryList,
} from "./grosaryList.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("grosaryList", "create"),
  createGrosaryList,
);

router.get(
  "/",
  protect,
  checkPermission("grosaryList", "read"),
  getAllGrosaryList,
);

router.get(
  "/:id",
  protect,
  checkPermission("grosaryList", "read"),
  getGrosaryListById,
);

router.put(
  "/:id",
  protect,
  checkPermission("grosaryList", "update"),
  updateGrosaryList,
);

router.delete(
  "/:id",
  protect,
  checkPermission("grosaryList", "delete"),
  deleteGrosaryList,
);

export const grosaryListRouter = router;
