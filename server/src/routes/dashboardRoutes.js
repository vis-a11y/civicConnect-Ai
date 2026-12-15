import { Router } from "express";
import {
  getPublicMetrics,
  dashboard,
  getAdminMetrics,
  getDepartmentPerformance,
  manualOverrideRoute
} from "../controllers/dashboardController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();
router.get("/public", getPublicMetrics);
router.get("/", protect, dashboard);
router.get("/admin/metrics", protect, authorize("admin"), getAdminMetrics);
router.get("/admin/performance", protect, authorize("admin"), getDepartmentPerformance);
router.post("/admin/override", protect, authorize("admin"), manualOverrideRoute);
export default router;
