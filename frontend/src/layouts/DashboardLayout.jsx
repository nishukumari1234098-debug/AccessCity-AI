import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import {
  Menu,
  Bell,
  UserCircle,
  LogOut,
  CheckCheck,
  X,
  RefreshCw,
  Accessibility,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./DashboardLayout.css";

function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      setNotificationLoading(true);

      const response = await api.get("/notifications");

      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error("Unable to load notifications:", error);
    } finally {
      setNotificationLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.isRead) {
        await api.patch(`/notifications/${notification._id}/read`);

        setNotifications((previous) =>
          previous.map((item) =>
            item._id === notification._id
              ? { ...item, isRead: true }
              : item
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      setShowNotifications(false);

      if (notification.reportId) {
        navigate(`/reports/${notification.reportId}`);
      }
    } catch (error) {
      console.error("Unable to open notification:", error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Unable to mark notifications as read:", error);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="dashboard-layout">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Sidebar open={open} onClose={() => setOpen(false)} />

      <div className="dashboard-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
              aria-expanded={open}
            >
              <Menu size={23} />
            </button>

            <div>
              <h2>AccessCity AI</h2>
              <p>Inclusive City Management</p>
            </div>
          </div>

          <div className="topbar-right">
            <div className="notification-wrapper">
              <button
                className="topbar-notification"
                onClick={() => {
                  setShowNotifications((previous) => !previous);
                  if (!showNotifications) fetchNotifications();
                }}
                title="Notifications"
                aria-label="Open notifications"
                aria-expanded={showNotifications}
              >
                <Bell size={20} />

                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div>
                      <h3>Notifications</h3>
                      <p>{unreadCount} unread notifications</p>
                    </div>

                    <button
                      className="notification-close"
                      onClick={() => setShowNotifications(false)}
                      aria-label="Close notifications"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="notification-actions">
                    <button onClick={fetchNotifications}>
                      <RefreshCw size={14} />
                      Refresh
                    </button>

                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead}>
                        <CheckCheck size={14} />
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="notification-list" aria-live="polite">
                    {notificationLoading && notifications.length === 0 ? (
                      <div className="notification-empty">
                        Loading notifications...
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="notification-empty">
                        <Bell size={25} />
                        <strong>No notifications yet</strong>
                        <span>Updates about your reports will appear here.</span>
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          key={notification._id}
                          className={`notification-item ${
                            notification.isRead ? "read" : "unread"
                          }`}
                          onClick={() =>
                            handleNotificationClick(notification)
                          }
                        >
                          <span className="notification-dot" />

                          <span className="notification-item-content">
                            <strong>{notification.title}</strong>
                            <span>{notification.message}</span>
                            <small>{formatDate(notification.createdAt)}</small>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="topbar-profile">
              <UserCircle size={35} />

              <div className="topbar-user-info">
                <strong>{user?.name || "Citizen"}</strong>
                <span>{user?.role || "citizen"}</span>
              </div>
            </div>

            <button
              className="topbar-logout"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main id="main-content" className="dashboard-content" tabIndex="-1">
          <Outlet />
        </main>

        <footer className="dashboard-footer">
          <div className="footer-main">
            <div className="footer-brand">
              <div className="footer-brand-mark">
                <Accessibility size={23} />
              </div>
              <div>
                <h3>AccessCity AI</h3>
                <p>Technology for more inclusive communities.</p>
              </div>
            </div>

            <div className="footer-message">
              <span className="footer-eyebrow">OUR MISSION</span>
              <p>
                Making every public space accessible, peaceful and inclusive.
                Together, every report can make a difference.
              </p>
            </div>

            <nav className="footer-links" aria-label="Footer navigation">
              <span className="footer-eyebrow">QUICK LINKS</span>
              <Link to="/">Dashboard</Link>
              <Link to="/reports">My Reports</Link>
              <Link to="/create-report">Create Report</Link>
              <Link to="/map">City Map</Link>
            </nav>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} AccessCity AI. All rights reserved.</span>
            <span>Built for accessible and inclusive cities.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default DashboardLayout;
