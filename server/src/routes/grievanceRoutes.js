import { Router } from "express";
import {
  createGrievance,
  getMyGrievances,
  getGrievance,
  getAllGrievances,
  updateStatus,
  assignGrievance,
  trackGrievance,
  addComment,
  rateGrievance
} from "../controllers/grievanceController.js";
import { protect, authorize } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = Router();
const STAFF_ROLES = ["admin", "department", "ngo", "police", "hospital", "municipal"];

router.get("/track/:id", trackGrievance);
router.post("/", protect, authorize("citizen"), upload.array("images", 5), createGrievance);
router.get("/mine", protect, authorize("citizen"), getMyGrievances);
router.get("/", protect, authorize(...STAFF_ROLES), getAllGrievances);
router.get("/:id", protect, getGrievance);
router.patch("/:id/status", protect, authorize(...STAFF_ROLES), upload.single("resolutionImage"), updateStatus);
router.patch("/:id/assign", protect, authorize(...STAFF_ROLES), assignGrievance);
router.post("/:id/comments", protect, addComment);
router.post("/:id/rate", protect, authorize("citizen"), rateGrievance);

export default router;
