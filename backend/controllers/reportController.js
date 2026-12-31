import Report from "../models/Report.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import { Readable } from "node:stream";

// Notification errors should not break report operations.
const saveNotifications = async (notifications) => {
  try {
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (error) {
    console.error("Notification Error:", error.message);
  }
};

// 1. CREATE REPORT
export const createReport = async (req, res) => {
  try {
    const { type, title, description, coordinates, media } = req.body;

    if (!type || !title || !coordinates) {
      return res.status(400).json({
        message: "Type, title and coordinates are required",
      });
    }

    if (!["accessibility", "noise"].includes(type)) {
      return res.status(400).json({
        message: "Invalid report type",
      });
    }

    if (
      !Array.isArray(coordinates) ||
      coordinates.length !== 2 ||
      !coordinates.every(Number.isFinite)
    ) {
      return res.status(400).json({
        message: "Coordinates must be [longitude, latitude]",
      });
    }

    const [longitude, latitude] = coordinates;

    if (
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      return res.status(400).json({
        message: "Invalid location coordinates",
      });
    }

    const report = await Report.create({
      userId: req.user._id,
      type,
      title: title.trim(),
      description,
      location: {
        type: "Point",
        coordinates,
      },
      media: Array.isArray(media) ? media : [],
    });

    const admins = await User.find({
      role: { $in: ["admin", "authority"] },
      _id: { $ne: req.user._id },
    }).select("_id");

    const notifications = [
      {
        userId: req.user._id,
        title: "Report submitted",
        message: `Your ${type} report "${title}" was submitted successfully.`,
        reportId: report._id,
      },
      ...admins.map((admin) => ({
        userId: admin._id,
        title: "New report received",
        message: `A new ${type} report "${title}" has been submitted.`,
        reportId: report._id,
      })),
    ];

    await saveNotifications(notifications);

    return res.status(201).json({
      message: "Report submitted successfully",
      report,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// 2. GET ALL REPORTS
export const getReports = async (req, res) => {
  try {
    const filter = {};

    if (req.query.type) filter.type = req.query.type;
    if (req.query.status) filter.status = req.query.status;

    if (req.query.mine === "true") {
      filter.userId = req.user._id;
    }

    // Authorities can access only reports assigned to them.
    if (req.user.role === "authority") {
      filter.assignedTo = req.user._id;
    }

    const reports = await Report.find(filter)
      .populate("userId", "name")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: reports.length,
      reports,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// 3. GET SINGLE REPORT
export const getSingleReport = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const report = await Report.findById(id)
      .populate("userId", "name")
      .populate("assignedTo", "name email");

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    const ownerId = report.userId?._id?.toString();
    const isOwner = ownerId === req.user._id.toString();

    const isAssignedAuthority =
      report.assignedTo?._id?.toString() === req.user._id.toString();

    const canViewReport =
      req.user.role === "admin" ||
      isOwner ||
      (req.user.role === "authority" && isAssignedAuthority);

    if (!canViewReport) {
      return res.status(403).json({
        message: "You are not allowed to view this report",
      });
    }

    return res.status(200).json({ report });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// 4. UPDATE REPORT STATUS
export const updateReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const allowedStatuses = [
      "pending",
      "verified",
      "assigned",
      "resolved",
      "rejected",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid report status" });
    }

    const report = await Report.findById(id);

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    if (
      req.user.role === "authority" &&
      report.assignedTo?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "This report is not assigned to you.",
      });
    }

    const previousStatus = report.status;
    report.status = status;
    await report.save();

    if (previousStatus !== status) {
      await saveNotifications([
        {
          userId: report.userId,
          title: "Report status updated",
          message: `Your report "${report.title}" status changed from ${previousStatus} to ${status}.`,
          reportId: report._id,
        },
      ]);
    }

    return res.status(200).json({
      message: "Report status updated successfully",
      report,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// 5. UPLOAD REPORT IMAGE
export const uploadReportImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select an image",
      });
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "accesscity/reports",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary Error:", error.message);

          return res.status(500).json({
            message: "Image upload failed",
          });
        }

        return res.status(200).json({
          success: true,
          message: "Image uploaded successfully",
          imageUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    Readable.from(req.file.buffer).pipe(uploadStream);
  } catch (error) {
    console.error("Image Upload Error:", error.message);

    return res.status(500).json({
      message: "Unable to upload image",
    });
  }
};
