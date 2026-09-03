import express from "express";
import { adminLogin } from "./admin.controller";

const router = express.Router();

router.post("/login", adminLogin);

export const adminRouter = router;
