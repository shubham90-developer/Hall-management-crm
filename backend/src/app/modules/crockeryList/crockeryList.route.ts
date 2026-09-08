import express from "express";
import {
  createCrockeryList,
  deleteCrockeryList,
  getAllCrockeryList,
  getCrockeryListById,
  updateCrockeryList,
} from "./crockeryList.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("crockeryList", "create"),
  createCrockeryList,
);

router.get(
  "/",
  protect,

  getAllCrockeryList,
);

router.get(
  "/:id",
  protect,

  getCrockeryListById,
);

router.put(
  "/:id",
  protect,
  checkPermission("crockeryList", "update"),
  updateCrockeryList,
);

router.delete(
  "/:id",
  protect,
  checkPermission("crockeryList", "delete"),
  deleteCrockeryList,
);

export const crockeryListRouter = router;
