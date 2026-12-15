import { Router } from "express";
import { createDepartment, getDepartments, updateDepartment } from "../controllers/departmentController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();
router.get("/", protect, getDepartments);
router.post("/", protect, authorize("admin"), createDepartment);
router.patch("/:id", protect, authorize("admin"), updateDepartment);
export default router;