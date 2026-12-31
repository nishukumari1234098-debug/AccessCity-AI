import { useState } from "react";
import {
  MapPin,
  UploadCloud,
  Image as ImageIcon,
  Accessibility,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  X,
  Send,
  Music2,
  Activity,
} from "lucide-react";

import api from "../services/api";
import "./CreateReport.css";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const audioTypes = [
  "audio/wav",
  "audio/mpeg",
  "audio/ogg",
  "audio/aac",
  "audio/flac",
];

const imageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function convertToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.split(",")[1]);
    };

    reader.onerror = () =>
      reject(new Error("Could not read selected file."));

    reader.readAsDataURL(file);
  });
}

function CreateReport() {
  const [formData, setFormData] = useState({
    type: "accessibility",
    title: "",
    description: "",
    latitude: "",
    longitude: "",
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [audio, setAudio] = useState(null);
  const [audioPreview, setAudioPreview] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [analysisType, setAnalysisType] = useState("");

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const clearImage = () => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(null);
    setPreview("");
  };

  const clearAudio = () => {
    if (audioPreview) URL.revokeObjectURL(audioPreview);
    setAudio(null);
    setAudioPreview("");
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!imageTypes.includes(file.type)) {
      setMessage("Please select a JPEG, PNG or WebP image.");
      setMessageType("error");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("Image must be smaller than 5 MB.");
      setMessageType("error");
      e.target.value = "";
      return;
    }

    clearImage();
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setMessage("");
    setAnalysis(null);
  };

  const handleAudioChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!audioTypes.includes(file.type)) {
      setMessage("Please select a supported WAV, MP3, OGG, AAC or FLAC audio file.");
      setMessageType("error");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("Audio must be smaller than 5 MB.");
      setMessageType("error");
      e.target.value = "";
      return;
    }

    clearAudio();
    setAudio(file);
    setAudioPreview(URL.createObjectURL(file));
    setMessage("");
    setAnalysis(null);
  };

  const handleTypeChange = (type) => {
    setFormData((previous) => ({ ...previous, type }));
    setMessage("");
    setAnalysis(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setAnalysis(null);
    setRecommendations([]);

    if (formData.type === "accessibility" && !image) {
      setMessage("Please upload an evidence image for accessibility analysis.");
      setMessageType("error");
      return;
    }

    if (formData.type === "noise" && !audio) {
      setMessage("Please upload an audio recording for noise analysis.");
      setMessageType("error");
      return;
    }

    if (!formData.title.trim() || !formData.description.trim()) {
      setMessage("Please enter the issue title and description.");
      setMessageType("error");
      return;
    }

    const latitude = Number(formData.latitude);
    const longitude = Number(formData.longitude);

    if (
      formData.latitude.trim() === "" ||
      formData.longitude.trim() === "" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setMessage("Please enter valid latitude and longitude coordinates.");
      setMessageType("error");
      return;
    }

    try {
      setLoading(true);

      // STEP 1: Upload photo if one was selected.
      let imageUrl = "";

      if (image) {
        setStage("Uploading evidence image...");

        const uploadData = new FormData();
        uploadData.append("image", image);

        const uploadResponse = await api.post(
          "/reports/upload",
          uploadData
        );

        imageUrl = uploadResponse.data.imageUrl;

        if (!imageUrl) {
          throw new Error("Image URL was not returned by server.");
        }
      }

      // STEP 2: Save report.
      setStage("Saving your report...");

      const reportResponse = await api.post("/reports", {
        type: formData.type,
        title: formData.title.trim(),
        description: formData.description.trim(),
        coordinates: [longitude, latitude],
        media: imageUrl ? [imageUrl] : [],
      });

      const reportData =
        reportResponse.data.report ||
        reportResponse.data.data?.report ||
        reportResponse.data.data ||
        reportResponse.data;

      const reportId =
        reportData?._id ||
        reportData?.report?._id ||
        reportResponse.data.reportId;

      if (!reportId) {
        throw new Error("Report was saved but its ID was not returned.");
      }

      // STEP 3: Run the correct AI analysis.
      if (formData.type === "accessibility") {
        setStage("Gemini AI is analysing accessibility...");

        const imageData = await convertToBase64(image);

        const aiResponse = await api.post("/ai/accessibility", {
          reportId,
          imageData,
          mimeType: image.type,
        });

        setAnalysis(aiResponse.data.result);
        setRecommendations(aiResponse.data.recommendations || []);
        setAnalysisType("accessibility");
      } else {
        setStage("Gemini AI is analysing audio and photo context...");

        const audioData = await convertToBase64(audio);

        let imageData = null;

        if (image) {
          imageData = await convertToBase64(image);
        }

        const aiResponse = await api.post("/ai/noise", {
          reportId,
          audioData,
          mimeType: audio.type,
          imageData,
          imageMimeType: image?.type || "",
        });

        setAnalysis(aiResponse.data.result);
        setRecommendations(aiResponse.data.recommendations || []);
        setAnalysisType("noise");
      }

      setMessage("Report submitted and AI analysis completed successfully!");
      setMessageType("success");

      // Reset form after successful submission.
      setFormData({
        type: "accessibility",
        title: "",
        description: "",
        latitude: "",
        longitude: "",
      });

      clearImage();
      clearAudio();
      e.target.reset();
    } catch (error) {
      console.error("Report Submission Error:", error);

      if (error.response?.data?.message) {
        setMessage(error.response.data.message);
      } else {
        setMessage(
          error.message || "Something went wrong while submitting the report."
        );
      }

      setMessageType("error");
    } finally {
      setLoading(false);
      setStage("");
    }
  };

  return (
    <div className="create-report-page">
      <section className="create-report-hero">
        <div className="create-report-hero-content">
          <div className="create-report-badge">
            <Sparkles size={16} />
            Citizen Powered AI Platform
          </div>

          <h1>
            Make Your City
            <span>Better for Everyone.</span>
          </h1>

          <p>
            Report accessibility barriers and noise problems.
            Help create safer, peaceful and inclusive public spaces.
          </p>

          <div className="create-report-hero-features">
            <span><Accessibility size={18} /> Accessibility</span>
            <span><Volume2 size={18} /> Noise Monitoring</span>
            <span><Sparkles size={18} /> AI Powered Analysis</span>
          </div>
        </div>

        <div className="create-report-hero-decoration">
          <Accessibility size={190} />
        </div>
      </section>

      <main className="create-report-main">
        <div className="create-report-grid">
          <section className="report-form-card">
            <div className="report-form-heading">
              <p className="report-form-eyebrow">CITIZEN REPORT</p>
              <h2>Report an Issue</h2>
              <p>Tell us what is happening in your area.</p>
            </div>

            <form onSubmit={handleSubmit} className="report-form">
              <div className="report-form-group">
                <label className="report-field-label">
                  What would you like to report?
                </label>

                <div className="report-type-grid">
                  <button
                    type="button"
                    onClick={() => handleTypeChange("accessibility")}
                    className={`report-type-option ${
                      formData.type === "accessibility" ? "selected" : ""
                    }`}
                  >
                    <Accessibility size={27} />
                    <span className="report-type-title">Accessibility</span>
                    <span className="report-type-description">
                      Ramps, footpaths and barriers
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTypeChange("noise")}
                    className={`report-type-option ${
                      formData.type === "noise" ? "selected" : ""
                    }`}
                  >
                    <Volume2 size={27} />
                    <span className="report-type-title">Noise</span>
                    <span className="report-type-description">
                      Traffic, construction and sounds
                    </span>
                  </button>
                </div>
              </div>

              <div className="report-form-group">
                <label className="report-field-label">Issue Title</label>
                <input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder={
                    formData.type === "noise"
                      ? "Example: Loud traffic near residential area"
                      : "Example: Footpath blocked near market"
                  }
                  required
                  className="report-input"
                />
              </div>

              <div className="report-form-group">
                <label className="report-field-label">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Explain the issue and how it affects people..."
                  rows={4}
                  required
                  className="report-textarea"
                />
              </div>

              <div className="report-form-group">
                <label className="report-field-label report-location-label">
                  <MapPin size={18} />
                  Issue Location
                </label>

                <div className="report-coordinate-grid">
                  <input
                    type="number"
                    step="any"
                    name="latitude"
                    value={formData.latitude}
                    onChange={handleChange}
                    placeholder="Latitude"
                    required
                    className="report-input"
                  />

                  <input
                    type="number"
                    step="any"
                    name="longitude"
                    value={formData.longitude}
                    onChange={handleChange}
                    placeholder="Longitude"
                    required
                    className="report-input"
                  />
                </div>

                <p className="report-field-help">
                  Enter the latitude and longitude of the reported location.
                </p>
              </div>

              {/* IMAGE UPLOAD */}
              <div className="report-form-group">
                <label className="report-field-label">
                  Evidence Photo
                  {formData.type === "noise" ? " (Optional)" : " (Required)"}
                </label>

                <p className="report-field-help">
                  {formData.type === "noise"
                    ? "A photo can help AI describe visible surroundings. It cannot measure sound."
                    : "Upload a photo showing the accessibility issue."}
                </p>

                {!preview ? (
                  <label className="report-upload-area">
                    <UploadCloud size={37} />
                    <span className="report-upload-title">
                      Click to upload an image
                    </span>
                    <span className="report-upload-help">
                      JPEG, PNG or WebP · Maximum 5 MB
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                    />
                  </label>
                ) : (
                  <div className="report-image-preview">
                    <img src={preview} alt="Selected evidence" />
                    <button
                      type="button"
                      onClick={clearImage}
                      className="report-remove-image"
                      aria-label="Remove selected image"
                    >
                      <X size={18} />
                    </button>
                    <div className="report-image-name">
                      <ImageIcon size={18} />
                      <span>{image?.name}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* AUDIO UPLOAD FOR NOISE */}
              {formData.type === "noise" && (
                <div className="report-form-group">
                  <label className="report-field-label">
                    Audio Evidence (Required)
                  </label>

                  <p className="report-field-help">
                    Upload a short recording of the noise you want to report.
                  </p>

                  {!audio ? (
                    <label className="report-upload-area report-audio-upload">
                      <Music2 size={37} />
                      <span className="report-upload-title">
                        Click to upload audio
                      </span>
                      <span className="report-upload-help">
                        WAV, MP3, OGG, AAC or FLAC · Maximum 5 MB
                      </span>
                      <input
                        type="file"
                        accept=".wav,.mp3,.ogg,.aac,.flac,audio/wav,audio/mpeg,audio/ogg,audio/aac,audio/flac"
                        onChange={handleAudioChange}
                      />
                    </label>
                  ) : (
                    <div className="report-audio-preview">
                      <div className="report-audio-file">
                        <div className="report-audio-icon">
                          <Volume2 size={22} />
                        </div>
                        <div className="report-audio-details">
                          <strong>{audio.name}</strong>
                          <span>
                            {(audio.size / (1024 * 1024)).toFixed(2)} MB
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={clearAudio}
                          className="report-remove-audio"
                          aria-label="Remove audio"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      <audio controls src={audioPreview}>
                        Your browser does not support audio playback.
                      </audio>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="report-submit-button"
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      className="report-submit-spinner"
                      size={20}
                    />
                    {stage || "Processing..."}
                  </>
                ) : (
                  <>
                    <Send size={19} />
                    Submit Report
                  </>
                )}
              </button>

              {message && (
                <div className={`report-message ${messageType}`}>
                  {messageType === "success" ? (
                    <CheckCircle2 size={20} />
                  ) : (
                    <AlertCircle size={20} />
                  )}
                  <span>{message}</span>
                </div>
              )}
            </form>
          </section>

          <aside className="report-information">
            <div className="report-ai-card">
              <div className="report-ai-icon">
                <Sparkles size={29} />
              </div>

              <h3>AI Powered Analysis</h3>

              <p>
                AccessCity AI analyses accessibility photos and noise
                recordings to identify problems and provide useful suggestions.
              </p>

              <div className="report-ai-steps">
                <strong>How it works</strong>
                <p>
                  Submit evidence → AI analysis → Helpful suggestions.
                </p>
              </div>
            </div>

            <div className="report-why-card">
              <h3>Why report an issue?</h3>

              <div className="report-benefit-list">
                <div className="report-benefit">
                  <Accessibility size={21} />
                  <p>Help identify barriers affecting people with disabilities.</p>
                </div>

                <div className="report-benefit">
                  <Volume2 size={21} />
                  <p>Help communities identify noise-related problems.</p>
                </div>

                <div className="report-benefit">
                  <MapPin size={21} />
                  <p>Help locate problems in public spaces.</p>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* AI RESULT */}
        {analysis && (
          <section className="report-analysis-card">
            <div className="report-analysis-heading">
              <div className="report-analysis-icon">
                <Sparkles size={25} />
              </div>

              <div>
                <h2>AI Analysis Result</h2>
                <p>
                  Gemini AI {analysisType === "noise" ? "audio analysis" : "image analysis"}
                </p>
              </div>
            </div>

            <p className="report-analysis-summary">
              {analysis.summary || "Analysis completed."}
            </p>

            {analysisType === "noise" && (
              <>
                <div className="report-noise-stats">
                  <div className="report-noise-stat">
                    <span>Estimated noise level</span>
                    <strong className={`noise-level-${analysis.noiseLevel || "uncertain"}`}>
                      {analysis.noiseLevel || "Uncertain"}
                    </strong>
                  </div>

                  <div className="report-noise-stat">
                    <span>AI confidence</span>
                    <strong>
                      {typeof analysis.confidence === "number"
                        ? `${Math.round(analysis.confidence * 100)}%`
                        : "Not available"}
                    </strong>
                  </div>
                </div>

                {analysis.categories?.length > 0 && (
                  <div className="report-analysis-section">
                    <h3>Detected Sound Categories</h3>
                    <div className="report-noise-tags">
                      {analysis.categories.map((category, index) => (
                        <span key={index}>
                          <Volume2 size={15} />
                          {category.replaceAll("_", " ")}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.visualContext?.length > 0 && (
                  <div className="report-analysis-section">
                    <h3>Visible Context from Photo</h3>
                    <ul className="report-suggestions">
                      {analysis.visualContext.map((item, index) => (
                        <li key={index}>
                          <ImageIcon size={18} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.visualSummary && (
                  <div className="report-analysis-section">
                    <h3>Photo Summary</h3>
                    <p className="report-analysis-summary">
                      {analysis.visualSummary}
                    </p>
                  </div>
                )}
              </>
            )}

            {analysisType === "accessibility" &&
              analysis.issues?.length > 0 && (
                <div className="report-analysis-section">
                  <h3>Identified Accessibility Issues</h3>

                  <div className="report-analysis-issues">
                    {analysis.issues.map((issue, index) => (
                      <div className="report-analysis-issue" key={index}>
                        <p className="report-analysis-issue-title">
                          {issue.category || "Accessibility issue"}
                        </p>
                        <p>{issue.description}</p>
                        <span>
                          Severity: {issue.severity || "Not specified"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {analysis.suggestions?.length > 0 && (
              <div className="report-analysis-section">
                <h3>AI Suggestions</h3>

                <ul className="report-suggestions">
                  {analysis.suggestions.map((suggestion, index) => (
                    <li key={index}>
                      <CheckCircle2 size={18} />
                      <span>{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {recommendations.length > 0 && (
              <div className="report-analysis-section recommendations-section">
                <h3>Recommended Actions</h3>
                <p className="recommendations-intro">
                  Suggested actions based on the detected issue.
                  These recommendations should be reviewed by the responsible authority.
                </p>

                <div className="recommendations-list">
                  {recommendations.map((item, index) => (
                    <div className="recommendation-item" key={index}>
                      <div className="recommendation-top">
                        <strong>{item.title}</strong>
                        <span className={`recommendation-priority ${item.priority}`}>
                          {item.priority} priority
                        </span>
                      </div>
                      <p>{item.action}</p>
                      <small>Source: {item.source}</small>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysisType === "noise" && (
              <p className="report-analysis-disclaimer">
                AI sound classification is an estimate, not a calibrated
                decibel measurement or official noise assessment.
              </p>
            )}
          </section>
        )}
      </main>

      <footer className="create-report-footer">
        AccessCity AI · Making Every Public Space Accessible,
        Peaceful and Inclusive.
      </footer>
    </div>
  );
}

export default CreateReport;
