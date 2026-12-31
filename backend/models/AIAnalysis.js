import mongoose from "mongoose";

const aiAnalysisSchema = new mongoose.Schema(
  {
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Report",
      required: true,
    },

    analysisType: {
      type: String,
      enum: ["accessibility", "noise"],
      required: true,
    },

    accessibilityIssues: [
      {
        category: String,
        description: String,
        severity: String,
        confidence: Number,
      },
    ],

    noiseCategories: [String],

    noiseLevel: {
      type: String,
      enum: ["low", "moderate", "high", "uncertain"],
    },

    confidence: Number,
    summary: String,
    suggestions: [String],
    visualContext: [String],
  },
  { timestamps: true }
);

const AIAnalysis = mongoose.model("AIAnalysis", aiAnalysisSchema);

export default AIAnalysis;