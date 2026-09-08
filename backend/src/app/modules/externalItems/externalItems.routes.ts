import express from "express";
import {
  createExternalItems,
  externalItemsById,
  externalItemsDeleteById,
  externalItemsUpdateById,
  getAllExternalItems,
} from "./externalItems.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("externalItems", "create"),
  createExternalItems,
);

router.get(
  "/",
  protect,
  checkPermission("externalItems", "read"),
  getAllExternalItems,
);

router.get(
  "/:id",
  protect,
  checkPermission("externalItems", "read"),
  externalItemsById,
);

router.put(
  "/:id",
  protect,
  checkPermission("externalItems", "update"),
  externalItemsUpdateById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("externalItems", "delete"),
  externalItemsDeleteById,
);

export const externalItemsRouter = router;
