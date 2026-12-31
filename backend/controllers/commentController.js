import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Report from "../models/Report.js";
import Notification from "../models/Notification.js";

// Check who can access a report
const canAccessReport = (report, user) => {
  const isAdmin = user.role === "admin";

  const isOwner =
    report.userId.toString() === user._id.toString();

  const isAssignedAuthority =
    user.role === "authority" &&
    report.assignedTo?.toString() === user._id.toString();

  return isAdmin || isOwner || isAssignedAuthority;
};

// GET COMMENTS
export const getReportComments = async (req, res) => {
  try {
    const { reportId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const report = await Report.findById(reportId);

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    if (!canAccessReport(report, req.user)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const comments = await Comment.find({ reportId })
      .populate("userId", "name role")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// ADD COMMENT
export const addReportComment = async (req, res) => {
  try {
    const { reportId } = req.params;
    const message = req.body.message?.trim();

    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    if (!message) {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    if (message.length > 1000) {
      return res.status(400).json({
        message: "Comment cannot exceed 1000 characters",
      });
    }

    const report = await Report.findById(reportId);

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    if (!canAccessReport(report, req.user)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const comment = await Comment.create({
      reportId,
      userId: req.user._id,
      message,
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate("userId", "name role");

    const recipients = [
      report.userId,
      report.assignedTo,
    ].filter(
      (recipient) =>
        recipient &&
        recipient.toString() !== req.user._id.toString()
    );

    const uniqueRecipients = [
      ...new Map(
        recipients.map((recipient) => [
          recipient.toString(),
          recipient,
        ])
      ).values(),
    ];

    if (uniqueRecipients.length > 0) {
      await Notification.insertMany(
        uniqueRecipients.map((userId) => ({
          userId,
          title: "New report comment",
          message: `${req.user.name} commented on the report "${report.title}".`,
          reportId: report._id,
        }))
      ).catch((notificationError) => {
        console.error("Comment notification error:", notificationError.message);
      });
    }

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment: populatedComment,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// DELETE COMMENT
export const deleteReportComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: "Invalid comment ID" });
    }

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const isCommentOwner =
      comment.userId.toString() === req.user._id.toString();

    const isAdmin = req.user.role === "admin";

    if (!isCommentOwner && !isAdmin) {
      return res.status(403).json({
        message: "You cannot delete this comment",
      });
    }

    await comment.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
