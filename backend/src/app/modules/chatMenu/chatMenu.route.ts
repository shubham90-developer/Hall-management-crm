import express from "express";
import { upload } from "../../config/cloudinary";
import {
  CreateChatMenu,
  deleteChatMenu,
  getAllChatMenu,
  getChatMenuById,
  updateChatMenu,
} from "./chatMenu.controller";

const router = express.Router();

// create

router.post("/", upload.single("itemImage"), CreateChatMenu);

// get all

router.get("/", getAllChatMenu);

// get by id

router.get("/:id", getChatMenuById);

// update

router.put("/:id", upload.single("itemImage"), updateChatMenu);

// delete

router.delete("/:id", deleteChatMenu);

export const chatMenuRouter = router;
