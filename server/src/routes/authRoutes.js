import { Router } from "express";
import {
  register,
  login,
  me,
  updateProfile,
  changePassword,
  getAllUsers,
  updateUserRole,
  updateUserByAdmin
} from "../controllers/authController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, me);
router.get("/profile", protect, me);
router.patch("/profile", protect, updateProfile);
router.patch("/password", protect, changePassword);
router.get("/users", protect, authorize("admin"), getAllUsers);
router.patch("/users/:id", protect, authorize("admin"), updateUserByAdmin);
router.patch("/users/:id/role", protect, authorize("admin"), updateUserRole);
export default router;
