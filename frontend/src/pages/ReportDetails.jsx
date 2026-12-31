import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  Image as ImageIcon,
  Accessibility,
  Volume2,
  Sparkles,
  AlertCircle,
  LoaderCircle,
  MessageCircle,
  Send,
  Trash2,
  UserCircle,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./ReportDetails.css";

function ReportDetails() {
  const { id } = useParams();
  const { user } = useAuth();

  const [report, setReport] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [comments, setComments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);

  const isPrivileged = ["admin", "authority"].includes(user?.role);

  const loadComments = async () => {
    try {
      setCommentsLoading(true);
      const response = await api.get(`/comments/report/${id}`);
      setComments(response.data.comments || []);
    } catch (error) {
      setCommentError(
        error.response?.data?.message || "Unable to load comments."
      );
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    const loadDetails = async () => {
      try {
        setLoading(true);

        const reportResponse = await api.get(`/reports/${id}`);
        setReport(reportResponse.data.report);

        try {
          const analysisResponse = await api.get(`/ai/report/${id}`);
          setAnalysis(analysisResponse.data.analysis);
          setRecommendations(analysisResponse.data.recommendations || []);
        } catch {
          setAnalysis(null);
          setRecommendations([]);
        }
      } catch (err) {
        setCommentError("");
        setReport(null);
        setErrorState(
          err.response?.data?.message || "Unable to load report."
        );
      } finally {
        setLoading(false);
      }
    };

    loadDetails();
    loadComments();
  }, [id]);

  const [pageError, setErrorState] = useState("");

  const handleAddComment = async (event) => {
    event.preventDefault();

    if (!message.trim()) {
      setCommentError("Please write a comment first.");
      return;
    }

    try {
      setCommentLoading(true);
      setCommentError("");

      const response = await api.post(`/comments/report/${id}`, {
        message: message.trim(),
      });

      setComments((previous) => [...previous, response.data.comment]);
      setMessage("");
    } catch (error) {
      setCommentError(
        error.response?.data?.message || "Unable to add comment."
      );
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    const confirmed = window.confirm("Delete this comment?");

    if (!confirmed) return;

    try {
      await api.delete(`/comments/${commentId}`);

      setComments((previous) =>
        previous.filter((comment) => comment._id !== commentId)
      );
    } catch (error) {
      setCommentError(
        error.response?.data?.message || "Unable to delete comment."
      );
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  if (loading) {
    return (
      <div className="report-details-message">
        <LoaderCircle className="spin-icon" size={25} />
        <p>Loading report details...</p>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="report-details-message error">
        <AlertCircle size={25} />
        <p>{pageError}</p>
        <Link to="/reports">Back to My Reports</Link>
      </div>
    );
  }

  if (!report) return null;

  const coordinates = report.location?.coordinates || [];
  const isAccessibility = report.type === "accessibility";

  return (
    <div className="report-details-page">
      <Link to="/reports" className="details-back-link">
        <ArrowLeft size={18} /> Back to My Reports
      </Link>

      <div className="details-heading">
        <div>
          <span className={`details-type ${report.type}`}>
            {isAccessibility ? (
              <Accessibility size={15} />
            ) : (
              <Volume2 size={15} />
            )}
            {report.type}
          </span>

          <h1>{report.title}</h1>
          <p>Submitted by {report.userId?.name || "User"}</p>
        </div>

        <span className={`details-status ${report.status}`}>
          {report.status}
        </span>
      </div>

      <div className="details-grid">
        <section className="details-card">
          <h2>Report Information</h2>

          <div className="details-info-row">
            <CalendarDays size={18} />
            <span>{formatDate(report.createdAt)}</span>
          </div>

          <div className="details-info-row">
            <MapPin size={18} />
            <span>
              {coordinates.length === 2
                ? `Longitude: ${coordinates[0]}, Latitude: ${coordinates[1]}`
                : "Location unavailable"}
            </span>
          </div>

          <h3>Description</h3>
          <p className="details-description">
            {report.description || "No description provided."}
          </p>

          <h3>Evidence</h3>

          {report.media?.length > 0 ? (
            <div className="details-images">
              {report.media.map((url, index) => (
                <a href={url} target="_blank" rel="noreferrer" key={url}>
                  <img src={url} alt={`Report evidence ${index + 1}`} />
                </a>
              ))}
            </div>
          ) : (
            <div className="details-no-image">
              <ImageIcon size={22} />
              No image evidence uploaded.
            </div>
          )}
        </section>

        <section className="details-card ai-details-card">
          <div className="ai-details-heading">
            <div>
              <span className="ai-small-label">
                <Sparkles size={15} /> AI POWERED
              </span>
              <h2>AI Analysis</h2>
            </div>
          </div>

          {!analysis ? (
            <div className="details-no-analysis">
              <AlertCircle size={25} />
              <h3>Analysis not available</h3>
              <p>No saved AI analysis was found for this report.</p>
            </div>
          ) : (
            <>
              <div className="ai-summary">
                <h3>Summary</h3>
                <p>{analysis.summary || "No summary available."}</p>
              </div>

              {isAccessibility && (
                <div className="ai-result-section">
                  <h3>Accessibility Issues</h3>

                  {analysis.accessibilityIssues?.length ? (
                    analysis.accessibilityIssues.map((issue, index) => (
                      <div className="ai-issue-item" key={index}>
                        <strong>{issue.category || "Issue"}</strong>
                        <p>{issue.description}</p>
                        {issue.severity && (
                          <small>Severity: {issue.severity}</small>
                        )}
                      </div>
                    ))
                  ) : (
                    <p>No issues were returned by the analysis.</p>
                  )}
                </div>
              )}

              {!isAccessibility && (
                <div className="ai-result-section">
                  <h3>Detected Noise Categories</h3>

                  <div className="ai-category-list">
                    {analysis.noiseCategories?.length
                      ? analysis.noiseCategories.map((category) => (
                          <span key={category}>
                            {category.replaceAll("_", " ")}
                          </span>
                        ))
                      : <p>No categories detected.</p>}
                  </div>

                  <h3>Estimated Noise Level</h3>
                  <span
                    className={`noise-level ${
                      analysis.noiseLevel || "uncertain"
                    }`}
                  >
                    {analysis.noiseLevel || "uncertain"}
                  </span>

                  {analysis.visualContext?.length > 0 && (
                    <>
                      <h3>Visual Context</h3>
                      <ul>
                        {analysis.visualContext.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}

              {analysis.suggestions?.length > 0 && (
                <div className="ai-result-section">
                  <h3>Original AI Suggestions</h3>
                  <ul>
                    {analysis.suggestions.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="ai-result-section recommendations-section">
                <h3>Recommended Actions</h3>
                <p className="recommendations-intro">
                  Practical steps based on the available report and AI findings.
                </p>

                {recommendations.length > 0 ? (
                  <div className="recommendations-list">
                    {recommendations.map((item, index) => (
                      <article className="recommendation-item" key={index}>
                        <div className="recommendation-top">
                          <strong>{item.title}</strong>
                          <span className={`recommendation-priority ${item.priority}`}>
                            {item.priority} priority
                          </span>
                        </div>

                        <p>{item.action}</p>

                        <small>Based on: {item.source}</small>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="recommendations-empty">
                    No specific recommendations are available for this analysis.
                    A manual review may help identify suitable next steps.
                  </p>
                )}
              </div>

              <p className="ai-details-disclaimer">
                AI output is an automated suggestion and may not always be
                accurate. Please review it before taking action.
              </p>
            </>
          )}
        </section>
      </div>

      {/* REPORT DISCUSSION */}
      <section className="details-card discussion-card">
        <div className="discussion-heading">
          <div>
            <span className="discussion-label">
              <MessageCircle size={16} /> COMMUNITY DISCUSSION
            </span>
            <h2>Comments & Feedback</h2>
            <p>
              Discuss this report and share useful feedback.
            </p>
          </div>

          <span className="discussion-count">
            {comments.length} Comments
          </span>
        </div>

        <form className="comment-form" onSubmit={handleAddComment}>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write your comment or feedback..."
            maxLength={1000}
            rows={3}
          />

          <div className="comment-form-footer">
            <span>{message.length}/1000 characters</span>

            <button type="submit" disabled={commentLoading || !message.trim()}>
              {commentLoading ? (
                <LoaderCircle className="spin-icon" size={16} />
              ) : (
                <Send size={16} />
              )}
              {commentLoading ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </form>

        {commentError && (
          <p className="comment-error">
            <AlertCircle size={15} />
            {commentError}
          </p>
        )}

        <div className="comments-list">
          {commentsLoading ? (
            <div className="comments-empty">
              <LoaderCircle className="spin-icon" size={22} />
              Loading comments...
            </div>
          ) : comments.length === 0 ? (
            <div className="comments-empty">
              <MessageCircle size={27} />
              <strong>No comments yet</strong>
              <span>Be the first to share feedback on this report.</span>
            </div>
          ) : (
            comments.map((comment) => {
              const commentUserId =
                comment.userId?._id?.toString() || comment.userId?.toString();

              const canDelete =
                commentUserId === user?._id?.toString() || isPrivileged;

              return (
                <article className="comment-item" key={comment._id}>
                  <div className="comment-avatar">
                    <UserCircle size={23} />
                  </div>

                  <div className="comment-body">
                    <div className="comment-top">
                      <div>
                        <strong>{comment.userId?.name || "User"}</strong>
                        <span className="comment-role">
                          {comment.userId?.role || "citizen"}
                        </span>
                      </div>

                      <small>{formatDate(comment.createdAt)}</small>
                    </div>

                    <p>{comment.message}</p>
                  </div>

                  {canDelete && (
                    <button
                      className="comment-delete"
                      onClick={() => handleDeleteComment(comment._id)}
                      title="Delete comment"
                      aria-label="Delete comment"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

export default ReportDetails;
