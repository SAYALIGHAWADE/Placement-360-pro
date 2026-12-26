import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
    getCodolioStatus,
    saveCodolioProfile,
    disconnectCodolioProfile
} from "../controllers/codolioIntegrationController.js";

const router = express.Router();

router.get("/status", protect, authorize("student"), getCodolioStatus);
router.put("/profile", protect, authorize("student"), saveCodolioProfile);
router.delete("/profile", protect, authorize("student"), disconnectCodolioProfile);

export default router;
