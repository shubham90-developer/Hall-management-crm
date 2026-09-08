import express from "express";
import {
  createFunctionType,
  functionTypeById,
  functionTypeDeleteById,
  functionTypeUpdateById,
  getAllFunctionType,
} from "./functionType.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("functionType", "create"),
  createFunctionType,
);

router.get(
  "/",
  protect,
  checkPermission("functionType", "read"),
  getAllFunctionType,
);

router.get(
  "/:id",
  protect,
  checkPermission("functionType", "read"),
  functionTypeById,
);

router.put(
  "/:id",
  protect,
  checkPermission("functionType", "update"),
  functionTypeUpdateById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("functionType", "delete"),
  functionTypeDeleteById,
);

export const functionTypeRouter = router;
