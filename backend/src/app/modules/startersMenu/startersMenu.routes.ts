import express from "express";
import { upload } from "../../config/cloudinary";
import {
  createStartersMenu,
  deleteStartersMenuById,
  getAllStartersMenu,
  getStartersMenuById,
  updateStartersMenuById,
} from "./startersCategory.controller";

const router = express.Router();

// create

router.post("/", upload.single("itemImage"), createStartersMenu);

// get all

router.get("/", getAllStartersMenu);

// get by id

router.get("/:id", getStartersMenuById);

// update

router.put("/:id", upload.single("itemImage"), updateStartersMenuById);

// delete

router.delete("/:id", deleteStartersMenuById);

export const startersMenuRouter = router;
