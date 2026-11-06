import express from "express";
import {
  createCateringCompany,
  cateringCompanyById,
  cateringCompanyDeleteById,
  cateringCompanyUpdateById,
  getAllCateringCompany,
} from "./cateringController";
import { protect } from "../../middlewares/authMiddleware";
import { checkPermission } from "../../middlewares/checkPermission";

const router = express.Router();

router.post(
  "/",
  protect,

  createCateringCompany,
);

router.get("/", protect, getAllCateringCompany);

router.get("/:id", protect, cateringCompanyById);

router.put(
  "/:id",
  protect,

  cateringCompanyUpdateById,
);

router.delete(
  "/:id",
  protect,

  cateringCompanyDeleteById,
);

export const cateringCompanyRouter = router;
