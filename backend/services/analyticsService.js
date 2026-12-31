import Report from "../models/Report.js";
import User from "../models/User.js";

const getAdminAnalyticsData = async () => {
  const [
    totalReports,
    pendingReports,
    verifiedReports,
    assignedReports,
    resolvedReports,
    rejectedReports,
    totalUsers,
    accessibilityReports,
    noiseReports,
    recentReports,
  ] = await Promise.all([
    Report.countDocuments(),
    Report.countDocuments({ status: "pending" }),
    Report.countDocuments({ status: "verified" }),
    Report.countDocuments({ status: "assigned" }),
    Report.countDocuments({ status: "resolved" }),
    Report.countDocuments({ status: "rejected" }),
    User.countDocuments(),
    Report.countDocuments({ type: "accessibility" }),
    Report.countDocuments({ type: "noise" }),
    Report.find()
      .populate("userId", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  return {
    analytics: {
      totalReports,
      pendingReports,
      verifiedReports,
      assignedReports,
      resolvedReports,
      rejectedReports,
      totalUsers,
      accessibilityReports,
      noiseReports,
    },
    recentReports,
  };
};

export default getAdminAnalyticsData;
