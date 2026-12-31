
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  FileText,
  Accessibility,
  Volume2,
  MapPin,
  CalendarDays,
  RefreshCw,
  Plus,
  AlertCircle,
  LoaderCircle,
  Eye,
} from "lucide-react";
import api from "../services/api";
import "./MyReports.css";

function MyReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/reports?mine=true");
      setReports(response.data.reports || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your reports."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesSearch =
        report.title?.toLowerCase().includes(search.toLowerCase()) ||
        report.description?.toLowerCase().includes(search.toLowerCase());

      const matchesType = type === "all" || report.type === type;
      const matchesStatus = status === "all" || report.status === status;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [reports, search, type, status]);

  const getDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const counts = {
    total: reports.length,
    pending: reports.filter((r) => r.status === "pending").length,
    resolved: reports.filter((r) => r.status === "resolved").length,
  };

  return (
    <div className="my-reports-page">
      <section className="my-reports-hero">
        <div>
          <span className="my-reports-eyebrow">YOUR CONTRIBUTION</span>
          <h1>My Reports</h1>
          <p>Track the issues you have reported and follow their progress.</p>
        </div>

        <Link to="/create-report" className="my-reports-create">
          <Plus size={19} />
          Create Report
        </Link>
      </section>

      <section className="my-reports-stats">
        <div className="my-reports-stat">
          <FileText size={23} />
          <div>
            <span>Total Reports</span>
            <strong>{counts.total}</strong>
          </div>
        </div>

        <div className="my-reports-stat pending-stat">
          <AlertCircle size={23} />
          <div>
            <span>Pending</span>
            <strong>{counts.pending}</strong>
          </div>
        </div>

        <div className="my-reports-stat resolved-stat">
          <Accessibility size={23} />
          <div>
            <span>Resolved</span>
            <strong>{counts.resolved}</strong>
          </div>
        </div>
      </section>

      <section className="my-reports-content">
        <div className="my-reports-toolbar">
          <div>
            <h2>Submitted Reports</h2>
            <p>{filteredReports.length} reports found</p>
          </div>

          <button
            className="my-reports-refresh"
            onClick={fetchReports}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <div className="my-reports-filters">
          <div className="my-reports-search">
            <Search size={19} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reports..."
            />
          </div>

          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All Categories</option>
            <option value="accessibility">Accessibility</option>
            <option value="noise">Noise</option>
          </select>

          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="assigned">Assigned</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="my-reports-state">
            <LoaderCircle className="my-reports-spinner" size={35} />
            <p>Loading your reports...</p>
          </div>
        ) : error ? (
          <div className="my-reports-state my-reports-error">
            <AlertCircle size={35} />
            <p>{error}</p>
            <button onClick={fetchReports}>Try again</button>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="my-reports-state">
            <FileText size={43} />
            <h3>No reports found</h3>
            <p>
              {reports.length === 0
                ? "You have not submitted any reports yet."
                : "Try changing your search or filters."}
            </p>
            {reports.length === 0 && (
              <Link to="/create-report">
                <Plus size={17} /> Create your first report
              </Link>
            )}
          </div>
        ) : (
          <div className="my-reports-list">
            {filteredReports.map((report) => (
              <article className="my-report-card" key={report._id}>
                <div className={`my-report-type-icon ${report.type}`}>
                  {report.type === "noise" ? (
                    <Volume2 size={25} />
                  ) : (
                    <Accessibility size={25} />
                  )}
                </div>

                <div className="my-report-main">
                  <div className="my-report-heading">
                    <div>
                      <span className="my-report-category">
                        {report.type === "noise" ? "Noise Report" : "Accessibility Report"}
                      </span>
                      <h3>{report.title}</h3>
                    </div>

                    <span className={`my-report-status ${report.status || "pending"}`}>
                      {report.status || "pending"}
                    </span>
                  </div>

                  <p className="my-report-description">
                    {report.description || "No description provided."}
                  </p>

                  <div className="my-report-meta">
                    <span>
                      <CalendarDays size={15} />
                      {getDate(report.createdAt)}
                    </span>

                    <span>
                      <MapPin size={15} />
                      {report.location?.coordinates
                        ? `${report.location.coordinates[1].toFixed(4)}, ${report.location.coordinates[0].toFixed(4)}`
                        : "Location unavailable"}
                    </span>
                  </div>

                  <div className="my-report-actions">
                    <Link
                      to={`/reports/${report._id}`}
                      className="my-report-details-link"
                    >
                      <Eye size={16} />
                      View Details
                    </Link>

                    {report.media?.length > 0 && (
                      <a
                        href={report.media[0]}
                        target="_blank"
                        rel="noreferrer"
                        className="my-report-image-link"
                      >
                        <Eye size={16} />
                        View Evidence
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default MyReports;
