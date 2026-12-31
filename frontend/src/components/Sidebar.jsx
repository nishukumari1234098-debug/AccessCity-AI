
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Map,
  ShieldCheck,
  Accessibility,
  Users,
  UserRound,
  X,
} from "lucide-react";
import "./Sidebar.css";

const links = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "My Reports", path: "/reports", icon: FileText },
  { name: "Create Report", path: "/create-report", icon: PlusCircle },
  { name: "City Map", path: "/map", icon: Map },
  { name: "My Profile", path: "/profile", icon: UserRound },
];

function Sidebar({ open, onClose }) {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const role = user.role;

  return (
    <>
      {open && (
        <div className="sidebar-overlay" onClick={onClose} />
      )}

      <aside className={`sidebar ${open ? "sidebar-open" : ""}`} aria-label="Main sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <Accessibility size={25} />
          </div>

          <div className="sidebar-brand-text">
            <h1>AccessCity</h1>
            <p>AI PLATFORM</p>
          </div>

          <button className="sidebar-close" onClick={onClose} aria-label="Close navigation">
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-section-label">MAIN MENU</div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
              }
            >
              <Icon size={20} />
              <span>{name}</span>
            </NavLink>
          ))}

          {["admin", "authority"].includes(role) && (
            <>
              <div className="sidebar-section-label sidebar-management-label">
                MANAGEMENT
              </div>

              <NavLink
                to="/admin"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
                }
              >
                <ShieldCheck size={20} />
                <span>Admin Dashboard</span>
              </NavLink>

              {role === "admin" && (
                <NavLink
                  to="/admin/users"
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
                  }
                >
                  <Users size={20} />
                  <span>User Management</span>
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-info-icon">
            <Accessibility size={24} />
          </div>
          <h3>Inclusive cities matter.</h3>
          <p>
            Every report helps make public spaces better for everyone.
          </p>
          <div className="sidebar-info-line" />
          <span>ACCESSIBILITY · COMMUNITY · CHANGE</span>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
