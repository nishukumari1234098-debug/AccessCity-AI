import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

import {
  getAdminAnalytics,
  getAdminUsers,
  updateUserRole,
  getAuthorities,
  assignReport,
} from "../controllers/adminController.js";

const router = express.Router();

router.get(
  "/analytics",
  protect,
  allowRoles("admin", "authority"),
  getAdminAnalytics
);

// Authority members available for report assignment.
router.get(
  "/authorities",
  protect,
  allowRoles("admin"),
  getAuthorities
);

// Assign a report to an authority member.
router.patch(
  "/reports/:id/assign",
  protect,
  allowRoles("admin"),
  assignReport
);

// Only administrators can manage user accounts and roles.
router.get(
  "/users",
  protect,
  allowRoles("admin"),
  getAdminUsers
);

router.patch(
  "/users/:id/role",
  protect,
  allowRoles("admin"),
  updateUserRole
);

export default router;
