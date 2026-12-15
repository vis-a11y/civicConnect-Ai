import { Router } from "express";
import {
  getNotifications,
  markRead,
  markAllRead,
  deleteNotification
} from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.get("/", protect, getNotifications);
router.patch("/read-all", protect, markAllRead);
router.put("/read-all", protect, markAllRead);
router.patch("/:id/read", protect, markRead);
router.put("/:id/read", protect, markRead);
router.delete("/:id", protect, deleteNotification);
export default router;
