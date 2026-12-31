import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const cleanJson = (text) =>
  text.replace(/```json/g, "").replace(/```/g, "").trim();

const analyseAccessibilityImage = async (imageData, mimeType) => {
  const prompt = `
You are an AI assistant for an urban accessibility platform.
Analyse the provided public-space image.

Identify only visible accessibility problems:
- Blocked pedestrian pathways
- Broken or uneven footpaths
- Visible obstacles
- Missing visible ramps only when enough context is present

Return ONLY valid JSON:
{
  "issues": [
    {
      "category": "blocked_pathway",
      "description": "Description of visible problem",
      "severity": "low",
      "confidence": 0.85
    }
  ],
  "suggestions": ["Suggested improvement"],
  "summary": "Short summary of the image"
}

Rules:
- Severity must be low, medium or high.
- Confidence must be between 0 and 1.
- Do not invent problems.
- If no clear problem is visible, return an empty issues array.
- Mention uncertainty if the image is unclear.
- Do not claim a ramp is missing without enough visual context.
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{
      role: "user",
      parts: [
        { text: prompt },
        { inlineData: { mimeType, data: imageData } },
      ],
    }],
  });

  if (!response.text) throw new Error("AI returned an empty response");
  return JSON.parse(cleanJson(response.text));
};

// Noise photo analysis: identifies visible context, NOT actual sound.
export const analyseNoiseImage = async (imageData, mimeType) => {
  const prompt = `
You are analysing a photo submitted with a public-space noise report.

Describe only visible context that may be relevant to a noise concern:
- Traffic or vehicles
- Construction activity
- Machinery
- Crowd or public activity
- Other visible context

Return ONLY valid JSON:
{
  "visualContext": ["Visible traffic on the road"],
  "summary": "Short description of visible context"
}

Rules:
- Do not claim that a sound is audible from a photo.
- Do not estimate noise level or decibels from an image.
- Do not invent objects or activities.
- If the image is unclear, state that in the summary.
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{
      role: "user",
      parts: [
        { text: prompt },
        { inlineData: { mimeType, data: imageData } },
      ],
    }],
  });

  if (!response.text) throw new Error("AI returned an empty image analysis");
  return JSON.parse(cleanJson(response.text));
};

export default analyseAccessibilityImage;
