import express from "express";
import {
  createDairyList,
  deleteDairyList,
  getAllDairyList,
  getDairyListById,
  updateDairyList,
} from "./dairy.controller";

const router = express.Router();

// create
router.post("/", createDairyList);

// get
router.get("/", getAllDairyList);

// get by id
router.get("/:id", getDairyListById);

// update
router.put("/:id", updateDairyList);

// delete
router.delete("/:id", deleteDairyList);

export const dairyListRouter = router;
