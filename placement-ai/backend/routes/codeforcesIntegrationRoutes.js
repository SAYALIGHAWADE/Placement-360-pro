import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
    getCodeforcesStatus,
    syncCodeforcesProfile,
    disconnectCodeforcesProfile
} from "../controllers/codeforcesIntegrationController.js";

const router = express.Router();
router.get("/status", protect, authorize("student"), getCodeforcesStatus);
router.put("/profile", protect, authorize("student"), syncCodeforcesProfile);
router.delete("/profile", protect, authorize("student"), disconnectCodeforcesProfile);
export default router;
