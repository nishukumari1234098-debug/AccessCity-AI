import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Eye,
  RefreshCw,
  FileText,
  Clock,
  CheckCircle,
  Users,
  Accessibility,
  Volume2,
  AlertCircle,
  ShieldCheck,
  Search,
  Download,
  UserCheck,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./AdminDashboard.css";

const statusOptions = [
  "pending",
  "verified",
  "assigned",
  "resolved",
  "rejected",
];

function AdminDashboard() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";
  const isAuthority = user?.role === "authority";

  const [analytics, setAnalytics] = useState(null);
  const [reports, setReports] = useState([]);
  const [authorities, setAuthorities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [assigningId, setAssigningId] = useState(null);

  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const requests = [
        api.get("/admin/analytics"),
        api.get("/reports"),
      ];

      if (isAdmin) {
        requests.push(api.get("/admin/authorities"));
      }

      const responses = await Promise.all(requests);

      setAnalytics(responses[0].data.analytics);
      setReports(responses[1].data.reports || []);

      if (isAdmin) {
        setAuthorities(responses[2].data.authorities || []);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        setError("Please login to access the dashboard.");
      } else if (err.response?.status === 403) {
        setError("You do not have permission to access this dashboard.");
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to load dashboard."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboard();
    }
  }, [user?.role]);

  const updateStatus = async (reportId, newStatus) => {
    try {
      setUpdatingId(reportId);
      setError("");

      await api.patch(`/reports/${reportId}/status`, {
        status: newStatus,
      });

      setReports((previous) =>
        previous.map((report) =>
          report._id === reportId
            ? { ...report, status: newStatus }
            : report
        )
      );

      const response = await api.get("/admin/analytics");
      setAnalytics(response.data.analytics);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update report status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const assignAuthority = async (reportId, authorityId) => {
    if (!authorityId) return;

    try {
      setAssigningId(reportId);
      setError("");

      await api.patch(`/admin/reports/${reportId}/assign`, {
        authorityId,
      });

      await fetchDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to assign report."
      );
    } finally {
      setAssigningId(null);
    }
  };

  const filteredReports = reports.filter((report) => {
    const matchesType =
      typeFilter === "all" || report.type === typeFilter;

    const matchesStatus =
      statusFilter === "all" || report.status === statusFilter;

    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      report.title?.toLowerCase().includes(searchText) ||
      report.description?.toLowerCase().includes(searchText) ||
      report.userId?.name?.toLowerCase().includes(searchText) ||
      report.assignedTo?.name?.toLowerCase().includes(searchText);

    return matchesType && matchesStatus && matchesSearch;
  });

  const exportCSV = () => {
    if (filteredReports.length === 0) {
      setError("There are no reports to export.");
      return;
    }

    const headers = [
      "Report Title",
      "Description",
      "Submitted By",
      "Assigned Authority",
      "Type",
      "Status",
      "Date",
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredReports.map((report) => [
      report.title,
      report.description,
      report.userId?.name || "Unknown User",
      report.assignedTo?.name || "Not assigned",
      report.type,
      report.status,
      new Date(report.createdAt).toLocaleDateString("en-IN"),
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "accesscity-reports.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const statCards = [
    {
      title: "Total Reports",
      value: analytics?.totalReports ?? 0,
      icon: FileText,
      color: "blue",
    },
    {
      title: "Pending Reports",
      value: analytics?.pendingReports ?? 0,
      icon: Clock,
      color: "orange",
    },
    {
      title: "Resolved Reports",
      value: analytics?.resolvedReports ?? 0,
      icon: CheckCircle,
      color: "green",
    },
    {
      title: "Total Users",
      value: analytics?.totalUsers ?? 0,
      icon: Users,
      color: "purple",
    },
  ];

  if (loading) {
    return (
      <div className="admin-loading">
        <RefreshCw size={25} className="admin-spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="admin-error-page">
        <AlertCircle size={35} />
        <h2>Unable to open dashboard</h2>
        <p>{error}</p>
        <button onClick={fetchDashboard}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-heading">
        <div>
          <span className="admin-eyebrow">MANAGEMENT PANEL</span>
          <h1>{isAuthority ? "Authority Dashboard" : "Admin Dashboard"}</h1>
          <p>
            {isAuthority
              ? "Review and manage reports assigned to you."
              : "Monitor community reports and manage their progress."}
          </p>
        </div>

        <div className="admin-heading-icon">
          <ShieldCheck size={25} />
          {isAuthority ? "Authority Panel" : "Admin Control"}
        </div>
      </div>

      {error && (
        <div className="admin-inline-error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      <div className="admin-stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="admin-stat-card" key={card.title}>
              <div className={`admin-stat-icon ${card.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <span>{card.title}</span>
                <strong>{card.value}</strong>
              </div>
            </div>
          );
        })}
      </div>

      <div className="admin-category-grid">
        <div className="admin-category-card">
          <div className="admin-category-icon accessibility">
            <Accessibility size={23} />
          </div>
          <div>
            <span>Accessibility Reports</span>
            <strong>{analytics?.accessibilityReports ?? 0}</strong>
          </div>
        </div>

        <div className="admin-category-card">
          <div className="admin-category-icon noise">
            <Volume2 size={23} />
          </div>
          <div>
            <span>Noise Reports</span>
            <strong>{analytics?.noiseReports ?? 0}</strong>
          </div>
        </div>
      </div>

      <div className="admin-status-overview">
        <div className="admin-section-heading">
          <div>
            <h2>Report Status Overview</h2>
            <p>Current progress of community reports.</p>
          </div>
        </div>

        <div className="admin-status-grid">
          {statusOptions.map((status) => (
            <div className="admin-status-item" key={status}>
              <span className={`status-indicator ${status}`}></span>
              <span className="admin-status-name">{status}</span>
              <strong>
                {analytics?.[`${status}Reports`] ?? 0}
              </strong>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-reports-section">
        <div className="admin-section-heading admin-reports-heading">
          <div>
            <h2>{isAuthority ? "My Assigned Reports" : "Manage Reports"}</h2>
            <p>
              {isAuthority
                ? "Reports assigned to your authority account."
                : "Search, filter, review, assign and update reports."}
            </p>
          </div>

          <div className="admin-heading-actions">
            <button className="admin-export-btn" onClick={exportCSV}>
              <Download size={16} />
              Export CSV
            </button>

            <button className="admin-refresh-btn" onClick={fetchDashboard}>
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        <div className="admin-filter-toolbar">
          <div className="admin-search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search title, description or user..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Types</option>
            <option value="accessibility">Accessibility</option>
            <option value="noise">Noise</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            {statusOptions.map((status) => (
              <option value={status} key={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-results-info">
          Showing {filteredReports.length} of {reports.length} reports
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Report</th>
                <th>Submitted By</th>
                <th>Type</th>
                <th>Date</th>
                <th>Status</th>
                <th>Assigned Authority</th>
                <th>Update Status</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredReports.map((report) => (
                <tr key={report._id}>
                  <td>
                    <div className="admin-report-title">
                      <strong>{report.title}</strong>
                      <span>
                        {report.description || "No description"}
                      </span>
                    </div>
                  </td>

                  <td>{report.userId?.name || "Unknown User"}</td>

                  <td>
                    <span className={`admin-type ${report.type}`}>
                      {report.type}
                    </span>
                  </td>

                  <td>
                    {new Date(report.createdAt).toLocaleDateString("en-IN")}
                  </td>

                  <td>
                    <span className={`admin-status-badge ${report.status}`}>
                      {report.status}
                    </span>
                  </td>

                  <td>
                    {isAdmin ? (
                      <div className="admin-assignment-control">
                        <select
                          value={report.assignedTo?._id || ""}
                          disabled={
                            assigningId === report._id ||
                            ["resolved", "rejected"].includes(report.status)
                          }
                          onChange={(e) =>
                            assignAuthority(report._id, e.target.value)
                          }
                        >
                          <option value="">Select authority</option>

                          {authorities.map((authority) => (
                            <option
                              value={authority._id}
                              key={authority._id}
                            >
                              {authority.name}
                            </option>
                          ))}
                        </select>

                        {assigningId === report._id && (
                          <span className="admin-updating">
                            Assigning...
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="admin-assigned-name">
                        <UserCheck size={14} />
                        {report.assignedTo?.name || "Not assigned"}
                      </span>
                    )}
                  </td>

                  <td>
                    <select
                      value={report.status}
                      disabled={updatingId === report._id}
                      onChange={(e) =>
                        updateStatus(report._id, e.target.value)
                      }
                    >
                      {statusOptions.map((status) => (
                        <option value={status} key={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>

                    {updatingId === report._id && (
                      <span className="admin-updating">Updating...</span>
                    )}
                  </td>

                  <td>
                    <Link
                      to={`/reports/${report._id}`}
                      className="admin-details-link"
                    >
                      <Eye size={15} />
                      View
                    </Link>
                  </td>
                </tr>
              ))}

              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan="8" className="admin-empty">
                    No matching reports found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
