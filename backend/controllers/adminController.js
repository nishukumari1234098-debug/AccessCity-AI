import mongoose from "mongoose";
import Report from "../models/Report.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import getAdminAnalyticsData from "../services/analyticsService.js";

export const getAdminAnalytics = async (req, res) => {
  try {
    const data = await getAdminAnalyticsData();

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL USERS
export const getAdminUsers = async (req, res) => {
  try {
    const search = (req.query.search || "").trim();

    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ],
        }
      : {};

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(200);

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE USER ROLE
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const allowedRoles = ["citizen", "admin", "authority"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role selected.",
      });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own role.",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });

      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "At least one administrator must remain.",
        });
      }
    }

    const previousRole = user.role;

    if (previousRole !== role) {
      user.role = role;
      await user.save();

      await Notification.create({
        userId: user._id,
        title: "Account role updated",
        message: `Your account role has been changed from ${previousRole} to ${role}.`,
      }).catch((error) => {
        console.error("Role notification error:", error.message);
      });
    }

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET AVAILABLE AUTHORITY MEMBERS
export const getAuthorities = async (req, res) => {
  try {
    const authorities = await User.find({ role: "authority" })
      .select("name email")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      authorities,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ASSIGN REPORT TO AUTHORITY
export const assignReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { authorityId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(authorityId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid authority.",
      });
    }

    const authority = await User.findOne({
      _id: authorityId,
      role: "authority",
    }).select("name");

    if (!authority) {
      return res.status(404).json({
        success: false,
        message: "Authority member not found.",
      });
    }

    const report = await Report.findById(id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    if (["resolved", "rejected"].includes(report.status)) {
      return res.status(400).json({
        success: false,
        message: "Completed reports cannot be assigned.",
      });
    }

    const previousAuthority = report.assignedTo?.toString();

    report.assignedTo = authority._id;
    report.status = "assigned";

    await report.save();

    const notifications = [
      {
        userId: authority._id,
        title: "New report assigned",
        message: `The report "${report.title}" has been assigned to you.`,
        reportId: report._id,
      },
    ];

    if (previousAuthority && previousAuthority !== authorityId) {
      notifications.push({
        userId: previousAuthority,
        title: "Report reassigned",
        message: `The report "${report.title}" has been assigned to another authority member.`,
        reportId: report._id,
      });
    }

    notifications.push({
      userId: report.userId,
      title: "Report assigned",
      message: `Your report "${report.title}" has been assigned to an authority member.`,
      reportId: report._id,
    });

    await Notification.insertMany(notifications).catch((error) => {
      console.error("Assignment notification error:", error.message);
    });

    return res.status(200).json({
      success: true,
      message: "Report assigned successfully.",
      report: await Report.findById(report._id)
        .populate("assignedTo", "name email")
        .populate("userId", "name"),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
