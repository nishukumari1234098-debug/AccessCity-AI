import mongoose from "mongoose";
import analyseAccessibilityImage, {
  analyseNoiseImage,
} from "../services/visionService.js";
import analyseNoiseAudio from "../services/audioService.js";
import Report from "../models/Report.js";
import AIAnalysis from "../models/AIAnalysis.js";
import generateRecommendations from "../services/recommendationService.js";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const decodeBase64 = (data, prefixPattern) => {
  if (typeof data !== "string") {
    throw new Error("Invalid file data");
  }

  const cleanData = data.replace(prefixPattern, "");

  if (
    !cleanData ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(cleanData) ||
    cleanData.length % 4 !== 0
  ) {
    throw new Error("Invalid file data");
  }

  const buffer = Buffer.from(cleanData, "base64");

  if (!buffer.length || buffer.length > MAX_FILE_SIZE) {
    throw new Error("File must be smaller than 5 MB");
  }

  return cleanData;
};

const saveAIAnalysis = async (reportId, userId, analysisType, result) => {
  if (!mongoose.Types.ObjectId.isValid(reportId)) {
    throw new Error("Valid reportId is required");
  }

  const report = await Report.findOne({
    _id: reportId,
    userId,
    type: analysisType,
  });

  if (!report) {
    throw new Error("Report not found or not allowed");
  }

  return AIAnalysis.create({
    reportId,
    analysisType,
    accessibilityIssues: result.issues || [],
    noiseCategories: result.categories || [],
    noiseLevel: result.noiseLevel || "uncertain",
    confidence: result.confidence,
    summary: result.summary || "",
    suggestions: result.suggestions || [],
    visualContext: result.visualContext || [],
  });
};

// ACCESSIBILITY IMAGE ANALYSIS
export const analyseAccessibility = async (req, res) => {
  try {
    const { reportId, imageData, mimeType } = req.body;

    if (!reportId || !imageData || !mimeType) {
      return res.status(400).json({
        message: "Report ID, image data and mime type are required",
      });
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(mimeType)) {
      return res.status(400).json({
        message: "Only JPEG, PNG and WebP images are allowed",
      });
    }

    const cleanImageData = decodeBase64(
      imageData,
      /^data:image\/[a-zA-Z0-9.+-]+;base64,/
    );

    const result = await analyseAccessibilityImage(
      cleanImageData,
      mimeType
    );

    const savedAnalysis = await saveAIAnalysis(
      reportId,
      req.user._id,
      "accessibility",
      result
    );

    const report = await Report.findById(reportId);
    const recommendations = generateRecommendations(report, savedAnalysis);

    return res.status(200).json({
      success: true,
      message: "Accessibility analysis completed and saved",
      result,
      savedAnalysis,
      recommendations,
    });
  } catch (error) {
    console.error("Accessibility Analysis Error:", error.message);

    return res.status(500).json({
      message: error.message || "Unable to analyse image right now",
    });
  }
};

// NOISE AUDIO + OPTIONAL IMAGE ANALYSIS
export const analyseNoise = async (req, res) => {
  try {
    const { reportId, audioData, mimeType, imageData, imageMimeType } =
      req.body;

    if (!reportId || !audioData || !mimeType) {
      return res.status(400).json({
        message: "Report ID, audio data and mime type are required",
      });
    }

    const allowedAudioTypes = [
      "audio/wav",
      "audio/mpeg",
      "audio/ogg",
      "audio/aac",
      "audio/flac",
    ];

    if (!allowedAudioTypes.includes(mimeType)) {
      return res.status(400).json({
        message: "Unsupported audio format",
      });
    }

    const cleanAudioData = decodeBase64(
      audioData,
      /^data:audio\/[a-zA-Z0-9.+-]+;base64,/
    );

    const audioResult = await analyseNoiseAudio(
      cleanAudioData,
      mimeType
    );

    let visualResult = {
      visualContext: [],
      summary: "",
    };

    // Photo is optional for noise reports.
    if (imageData) {
      const allowedImageTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!allowedImageTypes.includes(imageMimeType)) {
        return res.status(400).json({
          message: "Noise photo must be JPEG, PNG or WebP",
        });
      }

      const cleanImageData = decodeBase64(
        imageData,
        /^data:image\/[a-zA-Z0-9.+-]+;base64,/
      );

      visualResult = await analyseNoiseImage(
        cleanImageData,
        imageMimeType
      );
    }

    const result = {
      ...audioResult,
      visualContext: visualResult.visualContext || [],
      visualSummary: visualResult.summary || "",
    };

    const savedAnalysis = await saveAIAnalysis(
      reportId,
      req.user._id,
      "noise",
      result
    );

    const report = await Report.findById(reportId);
    const recommendations = generateRecommendations(report, savedAnalysis);

    return res.status(200).json({
      success: true,
      message: "Noise analysis completed and saved",
      result,
      savedAnalysis,
      recommendations,
    });
  } catch (error) {
    console.error("Noise Analysis Error:", error.message);

    return res.status(500).json({
      message: error.message || "Unable to analyse audio right now",
    });
  }
};

// GET SAVED AI ANALYSIS FOR A REPORT
export const getReportAIAnalysis = async (req, res) => {
  try {
    const { reportId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const report = await Report.findById(reportId);

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    const isPrivileged = ["admin", "authority"].includes(req.user.role);
    const isOwner = report.userId.toString() === req.user._id.toString();

    if (!isOwner && !isPrivileged) {
      return res.status(403).json({
        message: "You are not allowed to view this report",
      });
    }

    const analysis = await AIAnalysis.findOne({ reportId })
      .sort({ createdAt: -1 });

    const recommendations = analysis
      ? generateRecommendations(report, analysis)
      : [];

    return res.status(200).json({
      success: true,
      analysis: analysis || null,
      recommendations,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Unable to fetch AI analysis",
    });
  }
};
