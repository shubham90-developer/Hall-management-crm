import express from "express";
import { upload } from "../../config/cloudinary";
import {
  CreateChatMenu,
  deleteChatMenu,
  getAllChatMenu,
  getChatMenuById,
  updateChatMenu,
} from "./chatMenu.controller";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("chatMenu", "create"),
  upload.single("itemImage"),
  CreateChatMenu,
);

router.get("/", protect, checkPermission("chatMenu", "read"), getAllChatMenu);

router.get(
  "/:id",
  protect,
  checkPermission("chatMenu", "read"),
  getChatMenuById,
);

router.put(
  "/:id",
  protect,
  checkPermission("chatMenu", "update"),
  upload.single("itemImage"),
  updateChatMenu,
);

router.delete(
  "/:id",
  protect,
  checkPermission("chatMenu", "delete"),
  deleteChatMenu,
);

export const chatMenuRouter = router;
