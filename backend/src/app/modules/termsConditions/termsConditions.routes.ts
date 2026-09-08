import express from "express";
import {
  createTermsConditions,
  deleteTermsConditionsById,
  getAllTermsConditions,
  getTermsConditionsById,
  updateTermsConditionsById,
} from "./termsConditions.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("termsConditions", "create"),
  createTermsConditions,
);

router.get(
  "/",
  protect,
  checkPermission("termsConditions", "read"),
  getAllTermsConditions,
);

router.get(
  "/:id",
  protect,
  checkPermission("termsConditions", "read"),
  getTermsConditionsById,
);

router.put(
  "/:id",
  protect,
  checkPermission("termsConditions", "update"),
  updateTermsConditionsById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("termsConditions", "delete"),
  deleteTermsConditionsById,
);

export const termsConditionsRouter = router;
