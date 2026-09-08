import express from "express";
import { getGst, updateGst } from "./gst.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.get("/", protect, checkPermission("gst", "read"), getGst);
router.patch("/", protect, checkPermission("gst", "update"), updateGst);

export const gstRouter = router;
