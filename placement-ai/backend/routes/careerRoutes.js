import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { searchRoles, searchSkills, getRoleSkills } from "../controllers/careerController.js";
const router = express.Router();
router.use(protect, authorize("student"));
router.get("/roles", searchRoles);
router.get("/skills", searchSkills);
router.get("/roles/:code/skills", getRoleSkills);
export default router;
