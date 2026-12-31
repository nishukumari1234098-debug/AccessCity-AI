import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Accessibility, Activity, ArrowUpRight, Bell, CheckCircle2,
  Clock3, FileText, MapPin, Plus, ShieldCheck, Volume2,
  AlertCircle, LoaderCircle, Users
} from "lucide-react";
import api from "../services/api";
import "./Dashboard.css";

function Dashboard() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await api.get("/reports");
        setReports(response.data.reports || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load reports.");
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const stats = useMemo(() => [
    {
      label: "Total Reports",
      value: reports.length,
      icon: FileText,
      color: "blue",
      note: "All submitted reports"
    },
    {
      label: "Pending Reports",
      value: reports.filter(r => r.status === "pending").length,
      icon: Clock3,
      color: "orange",
      note: "Waiting for review"
    },
    {
      label: "Resolved Reports",
      value: reports.filter(r => r.status === "resolved").length,
      icon: CheckCircle2,
      color: "green",
      note: "Successfully resolved"
    },
    {
      label: "Under Progress",
      value: reports.filter(r => ["verified", "assigned"].includes(r.status)).length,
      icon: Activity,
      color: "purple",
      note: "Being reviewed or handled"
    }
  ], [reports]);

  const monthlyData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const count = reports.filter(report => {
        if (!report.createdAt) return false;
        const created = new Date(report.createdAt);
        return created.getMonth() === date.getMonth() &&
          created.getFullYear() === date.getFullYear();
      }).length;
      return {
        label: date.toLocaleDateString("en-IN", { month: "short" }),
        count
      };
    });
  }, [reports]);

  const maxCount = Math.max(...monthlyData.map(item => item.count), 1);
  const chartPoints = monthlyData.map((item, index) => {
    const x = 35 + index * 66;
    const y = 155 - (item.count / maxCount) * 115;
    return `${x},${y}`;
  }).join(" ");

  const accessibilityCount = reports.filter(r => r.type === "accessibility").length;
  const noiseCount = reports.filter(r => r.type === "noise").length;
  const totalTypes = accessibilityCount + noiseCount;
  const accessibilityPercent = totalTypes
    ? Math.round((accessibilityCount / totalTypes) * 100)
    : 0;
  const noisePercent = totalTypes ? 100 - accessibilityPercent : 0;

  const statusItems = [
    { label: "Pending", value: reports.filter(r => r.status === "pending").length, color: "orange" },
    { label: "Verified", value: reports.filter(r => r.status === "verified").length, color: "blue" },
    { label: "Assigned", value: reports.filter(r => r.status === "assigned").length, color: "purple" },
    { label: "Resolved", value: reports.filter(r => r.status === "resolved").length, color: "green" },
    { label: "Rejected", value: reports.filter(r => r.status === "rejected").length, color: "red" }
  ];

  const recentReports = [...reports]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  const formatDate = date => date
    ? new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "Date unavailable";

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-kicker">ACCESSCITY AI / OVERVIEW</span>
          <h1>Welcome back, {user.name || "Citizen"} <span>👋</span></h1>
          <p>Here is what is happening in your community today.</p>
        </div>
        <Link to="/create-report" className="dashboard-primary-btn">
          <Plus size={18} /> Create report
        </Link>
      </section>

      {error && <div className="dashboard-error"><AlertCircle size={17} />{error}</div>}

      {loading ? (
        <div className="dashboard-loading">
          <LoaderCircle className="dashboard-spinner" size={28} />
          <span>Loading your dashboard...</span>
        </div>
      ) : (
        <>
          <section className="dashboard-stats-grid">
            {stats.map(item => {
              const Icon = item.icon;
              return (
                <article className="dashboard-stat-card" key={item.label}>
                  <div className="dashboard-stat-heading">
                    <span>{item.label}</span>
                    <div className={`dashboard-stat-icon ${item.color}`}><Icon size={19} /></div>
                  </div>
                  <strong>{item.value.toLocaleString("en-IN")}</strong>
                  <small>{item.note}</small>
                </article>
              );
            })}
          </section>

          <section className="dashboard-analytics-grid">
            <article className="dashboard-panel dashboard-trend-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Report activity</h2>
                  <p>Reports submitted over the last six months</p>
                </div>
                <span className="dashboard-panel-tag">6 months</span>
              </div>

              <div className="dashboard-chart">
                <div className="dashboard-chart-y-labels">
                  <span>{maxCount}</span>
                  <span>{Math.ceil(maxCount * .66)}</span>
                  <span>{Math.ceil(maxCount * .33)}</span>
                  <span>0</span>
                </div>
                <svg viewBox="0 0 400 180" role="img" aria-label="Monthly report activity line chart">
                  {[40, 78, 116, 155].map(y => (
                    <line key={y} x1="25" y1={y} x2="375" y2={y} className="dashboard-chart-gridline" />
                  ))}
                  <polygon
                    points={`35,155 ${chartPoints} 365,155`}
                    className="dashboard-chart-area"
                  />
                  <polyline points={chartPoints} className="dashboard-chart-line" />
                  {monthlyData.map((item, index) => {
                    const x = 35 + index * 66;
                    const y = 155 - (item.count / maxCount) * 115;
                    return <circle key={item.label} cx={x} cy={y} r="4.5" className="dashboard-chart-dot" />;
                  })}
                </svg>
                <div className="dashboard-chart-months">
                  {monthlyData.map(item => <span key={item.label}>{item.label}</span>)}
                </div>
              </div>
            </article>

            <article className="dashboard-panel dashboard-type-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Report categories</h2>
                  <p>Accessibility and noise reports</p>
                </div>
              </div>

              <div className="dashboard-donut-wrap">
                <div
                  className="dashboard-donut"
                  style={{ background: `conic-gradient(#6258dc 0% ${accessibilityPercent}%, #21a6a0 ${accessibilityPercent}% 100%)` }}
                >
                  <div className="dashboard-donut-center">
                    <strong>{totalTypes}</strong>
                    <span>Total</span>
                  </div>
                </div>
              </div>

              <div className="dashboard-legend">
                <div><span className="legend-dot accessibility-dot" />Accessibility <strong>{accessibilityCount}</strong></div>
                <div><span className="legend-dot noise-dot" />Noise <strong>{noiseCount}</strong></div>
              </div>
            </article>

            <article className="dashboard-panel dashboard-status-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Report status</h2>
                  <p>Current progress breakdown</p>
                </div>
              </div>
              <div className="dashboard-status-list">
                {statusItems.map(item => {
                  const percent = reports.length ? (item.value / reports.length) * 100 : 0;
                  return (
                    <div className="dashboard-status-row" key={item.label}>
                      <div className="dashboard-status-label">
                        <span>{item.label}</span><strong>{item.value}</strong>
                      </div>
                      <div className="dashboard-progress-track">
                        <div className={`dashboard-progress-fill ${item.color}`} style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            <article className="dashboard-panel dashboard-quick-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Quick actions</h2>
                  <p>Useful shortcuts</p>
                </div>
              </div>
              <Link to="/create-report" className="dashboard-quick-action">
                <span className="quick-icon blue"><Plus size={18} /></span>
                <span><strong>Submit a report</strong><small>Report an accessibility or noise issue</small></span>
                <ArrowUpRight size={17} />
              </Link>
              <Link to="/reports" className="dashboard-quick-action">
                <span className="quick-icon purple"><FileText size={18} /></span>
                <span><strong>View my reports</strong><small>Track your submitted reports</small></span>
                <ArrowUpRight size={17} />
              </Link>
              <Link to="/map" className="dashboard-quick-action">
                <span className="quick-icon green"><MapPin size={18} /></span>
                <span><strong>Explore city map</strong><small>See reported public-space issues</small></span>
                <ArrowUpRight size={17} />
              </Link>
            </article>
          </section>

          <section className="dashboard-panel dashboard-recent-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Recent reports</h2>
                <p>Latest community submissions</p>
              </div>
              <Link to="/reports" className="dashboard-view-all">View all <ArrowUpRight size={16} /></Link>
            </div>

            {recentReports.length === 0 ? (
              <div className="dashboard-empty">
                <FileText size={34} />
                <h3>No reports yet</h3>
                <p>Create your first report and help improve your city.</p>
                <Link to="/create-report">Create a report</Link>
              </div>
            ) : (
              <div className="dashboard-table-wrap">
                <table className="dashboard-table">
                  <thead>
                    <tr><th>REPORT</th><th>CATEGORY</th><th>DATE</th><th>STATUS</th><th></th></tr>
                  </thead>
                  <tbody>
                    {recentReports.map(report => (
                      <tr key={report._id}>
                        <td>
                          <div className="dashboard-table-report">
                            <span className={`dashboard-table-icon ${report.type}`}>
                              {report.type === "noise" ? <Volume2 size={17} /> : <Accessibility size={17} />}
                            </span>
                            <strong>{report.title}</strong>
                          </div>
                        </td>
                        <td className="dashboard-capitalize">{report.type || "—"}</td>
                        <td>{formatDate(report.createdAt)}</td>
                        <td><span className={`dashboard-status-badge ${report.status || "pending"}`}>{report.status || "pending"}</span></td>
                        <td>
                          <Link className="dashboard-row-link" to={`/reports/${report._id}`} aria-label={`View ${report.title}`}>
                            <ArrowUpRight size={17} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
