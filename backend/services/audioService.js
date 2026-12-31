import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const analyseNoiseAudio = async (audioData, mimeType) => {
  const prompt = `
You are an audio analysis assistant for AccessCity AI.

Analyse this short public-space audio recording.

Identify audible categories from:
- traffic
- vehicle_horns
- construction
- machinery
- crowd
- other

Return ONLY valid JSON:
{
  "categories": ["traffic", "vehicle_horns"],
  "summary": "Short description of audible sounds",
  "noiseLevel": "moderate",
  "confidence": 0.85,
  "suggestions": ["A practical suggestion for addressing the reported noise"]
}

Rules:
- noiseLevel must be low, moderate, high or uncertain.
- confidence must be between 0 and 1.
- Include only categories supported by the audio.
- If audio is unclear, use uncertain and explain this in summary.
- Do not identify or transcribe individual speakers.
- Do not provide exact decibel measurements.
- Do not claim this is a calibrated noise measurement.
- Suggestions should be practical and based on the detected sound.
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{
      role: "user",
      parts: [
        { text: prompt },
        { inlineData: { mimeType, data: audioData } },
      ],
    }],
  });

  if (!response.text) {
    throw new Error("AI returned an empty audio analysis");
  }

  const cleanText = response.text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(cleanText);
};

export default analyseNoiseAudio;
