import express from "express";
import {
  createBuffetName,
  deleteBuffetNameById,
  getAllBuffetNames,
  getBuffetNameById,
  updateBuffetNameById,
} from "./buffetName.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("buffetName", "create"),
  createBuffetName,
);

router.get(
  "/",
  protect,

  getAllBuffetNames,
);

router.get(
  "/:id",
  protect,

  getBuffetNameById,
);

router.put(
  "/:id",
  protect,
  checkPermission("buffetName", "update"),
  updateBuffetNameById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("buffetName", "delete"),
  deleteBuffetNameById,
);

export const buffetNameRouter = router;
