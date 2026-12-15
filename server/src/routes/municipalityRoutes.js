import express from "express";
import { getMunicipalities, createMunicipality, updateMunicipality } from "../controllers/municipalityController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.route("/")
  .get(getMunicipalities)
  .post(protect, authorize("admin"), createMunicipality);

router.route("/:id")
  .patch(protect, authorize("admin"), updateMunicipality);

export default router;
