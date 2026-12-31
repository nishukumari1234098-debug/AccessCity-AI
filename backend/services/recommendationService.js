const createRecommendation = (title, action, priority, source) => ({
  title,
  action,
  priority,
  source,
});

const generateRecommendations = (report, analysis) => {
  const recommendations = [];

  if (!report || !analysis) return recommendations;

  // ACCESSIBILITY RECOMMENDATIONS
  if (report.type === "accessibility") {
    const issues = analysis.accessibilityIssues || [];

    for (const issue of issues) {
      const category = (issue.category || "").toLowerCase();
      const description = issue.description || "An accessibility issue was detected.";

      if (
        category.includes("blocked") ||
        category.includes("pathway")
      ) {
        recommendations.push(
          createRecommendation(
            "Clear the pedestrian pathway",
            "Remove or relocate obstacles so pedestrians and wheelchair users can pass safely.",
            issue.severity === "high" ? "high" : "medium",
            description
          )
        );
      } else if (
        category.includes("uneven") ||
        category.includes("broken") ||
        category.includes("footpath")
      ) {
        recommendations.push(
          createRecommendation(
            "Repair the footpath",
            "Inspect the damaged surface and repair uneven or broken sections to improve safe movement.",
            issue.severity === "high" ? "high" : "medium",
            description
          )
        );
      } else if (
        category.includes("obstacle")
      ) {
        recommendations.push(
          createRecommendation(
            "Relocate the visible obstacle",
            "Review the obstacle and move it away from the pedestrian walking area where possible.",
            issue.severity === "high" ? "high" : "medium",
            description
          )
        );
      } else if (
        category.includes("ramp")
      ) {
        recommendations.push(
          createRecommendation(
            "Review accessible ramp provision",
            "Ask the responsible authority to inspect whether a suitable accessible ramp is needed at this location.",
            "medium",
            description
          )
        );
      } else {
        recommendations.push(
          createRecommendation(
            "Inspect the reported accessibility issue",
            "Arrange a site inspection and identify an appropriate accessibility improvement.",
            issue.severity === "high" ? "high" : "medium",
            description
          )
        );
      }
    }
  }

  // NOISE RECOMMENDATIONS
  if (report.type === "noise") {
    const categories = analysis.noiseCategories || [];

    for (const categoryValue of categories) {
      const category = categoryValue.toLowerCase();

      if (category.includes("horn")) {
        recommendations.push(
          createRecommendation(
            "Review unnecessary vehicle honking",
            "Consider appropriate traffic management and awareness measures to reduce unnecessary honking.",
            "medium",
            "Vehicle horns detected in the audio."
          )
        );
      } else if (category.includes("traffic")) {
        recommendations.push(
          createRecommendation(
            "Review traffic-related noise",
            "Assess traffic flow and consider suitable noise-reduction measures for nearby public spaces.",
            "medium",
            "Traffic sounds detected in the audio."
          )
        );
      } else if (
        category.includes("construction") ||
        category.includes("machinery")
      ) {
        recommendations.push(
          createRecommendation(
            "Review construction or machinery activity",
            "Check whether equipment maintenance and suitable operating practices can reduce unnecessary noise.",
            "medium",
            "Construction or machinery sounds detected in the audio."
          )
        );
      } else if (category.includes("crowd")) {
        recommendations.push(
          createRecommendation(
            "Review public-space noise management",
            "Assess the location and consider suitable arrangements to manage crowd-related noise.",
            "low",
            "Crowd sounds detected in the audio."
          )
        );
      } else {
        recommendations.push(
          createRecommendation(
            "Review the reported noise source",
            "Arrange a site assessment to understand the sound source and identify appropriate measures.",
            "low",
            `${categoryValue} detected in the audio.`
          )
        );
      }
    }
  }

  // Include suggestions generated directly by AI.
  for (const suggestion of analysis.suggestions || []) {
    if (typeof suggestion !== "string" || !suggestion.trim()) continue;

    recommendations.push(
      createRecommendation(
        "Additional AI suggestion",
        suggestion.trim(),
        "low",
        "AI analysis"
      )
    );
  }

  // Remove duplicate actions.
  const uniqueRecommendations = [];
  const seen = new Set();

  for (const recommendation of recommendations) {
    const key = recommendation.action.toLowerCase();

    if (!seen.has(key)) {
      seen.add(key);
      uniqueRecommendations.push(recommendation);
    }
  }

  return uniqueRecommendations;
};

export default generateRecommendations;
