import { Router } from "express";
import {
  createRole,
  getAllRoles,
  getRoleById,
  updateRole,
  deleteRole,
} from "./role.controller";
import { protect } from "../../middlewares/authMiddleware";
import { onlyAdmin } from "../../middlewares/onlyAdmin";

const router = Router();

// Only the admin manages staff logins/roles — every route here needs both.
router.post("/", protect, onlyAdmin, createRole);
router.get("/", protect, onlyAdmin, getAllRoles);
router.get("/:id", protect, onlyAdmin, getRoleById);
router.patch("/:id", protect, onlyAdmin, updateRole);
router.delete("/:id", protect, onlyAdmin, deleteRole);

export const roleRouter = router;
