
import express from "express";

import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

import {
  createReport,
  getReports,
  getSingleReport,
  updateReportStatus,
} from "../controllers/reportController.js";
import upload from "../middleware/uploadMiddleware.js";
import { uploadReportImage } from "../controllers/reportController.js";

const router = express.Router();

// Submit new report
router.post("/", protect, createReport);

// Get all reports
router.get("/", protect, getReports);

// Get one report
router.get("/:id", protect, getSingleReport);

// Update report status
router.patch(
  "/:id/status",
  protect,
  allowRoles("admin", "authority"),
  updateReportStatus
);

router.post(
    "/upload",
    protect,
    upload.single("image"),
    uploadReportImage
);


export default router;
