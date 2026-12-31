import express from "express";
import {
  analyseAccessibility,
  analyseNoise,
  getReportAIAnalysis,
} from "../controllers/aiController.js";
import protect from "../middleware/authMiddleware.js";
import { aiLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();

router.get("/report/:reportId", protect, getReportAIAnalysis);
router.post("/accessibility", protect, aiLimiter, analyseAccessibility);
router.post("/noise", protect, aiLimiter, analyseNoise);

export default router;
