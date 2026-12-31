import express from "express";
import protect from "../middleware/authMiddleware.js";

import {
  getReportComments,
  addReportComment,
  deleteReportComment,
} from "../controllers/commentController.js";

const router = express.Router();

router.get("/report/:reportId", protect, getReportComments);
router.post("/report/:reportId", protect, addReportComment);
router.delete("/:commentId", protect, deleteReportComment);

export default router;
