import express from "express";
import {
  createChatCategory,
  deleteChatCategoryById,
  getAllChatCategory,
  getChatCategoryById,
  updateChatCategoryById,
} from "./chat.controlle";
import { protect } from "../../middlewares/authMiddleware"; // ← added
import { checkPermission } from "../../middlewares/checkPermission"; // ← added

const router = express.Router();

router.post(
  "/",
  protect,
  checkPermission("chatCategory", "create"),
  createChatCategory,
);

router.get(
  "/",
  protect,
  checkPermission("chatCategory", "read"),
  getAllChatCategory,
);

router.get(
  "/:id",
  protect,
  checkPermission("chatCategory", "read"),
  getChatCategoryById,
);

router.put(
  "/:id",
  protect,
  checkPermission("chatCategory", "update"),
  updateChatCategoryById,
);

router.delete(
  "/:id",
  protect,
  checkPermission("chatCategory", "delete"),
  deleteChatCategoryById,
);

export const chatCategoryRouter = router;
