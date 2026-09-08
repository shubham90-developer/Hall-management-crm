import express from "express";
import {
  createSweetMenu,
  deleteSweetMenuById,
  getAllSweetMenu,
  getSweetMenuById,
  updateSweetMenuById,
} from "./sweetMenu.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("sweetMenu", "create"),
  createSweetMenu,
);

router.get("/", protect, checkPermission("sweetMenu", "read"), getAllSweetMenu);

router.get(
  "/:id",
  protect,
  checkPermission("sweetMenu", "read"),
  getSweetMenuById,
);

router.put(
  "/:id",
  protect,
  checkPermission("sweetMenu", "update"),
  updateSweetMenuById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("sweetMenu", "delete"),
  deleteSweetMenuById,
);

export const sweetMenuRouter = router;
