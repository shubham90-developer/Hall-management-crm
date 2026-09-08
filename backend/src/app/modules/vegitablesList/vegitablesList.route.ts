import express from "express";
import {
  createVegitablesList,
  deleteVegitablesList,
  getAllVegitablesList,
  getVegitablesListById,
  updateVegitablesList,
} from "./vegitablesList.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("vegitablesList", "create"),
  createVegitablesList,
);

router.get(
  "/",
  protect,

  getAllVegitablesList,
);

router.get(
  "/:id",
  protect,

  getVegitablesListById,
);

router.put(
  "/:id",
  protect,
  checkPermission("vegitablesList", "update"),
  updateVegitablesList,
);

router.delete(
  "/:id",
  protect,
  checkPermission("vegitablesList", "delete"),
  deleteVegitablesList,
);

export const vegitablesListRouter = router;
