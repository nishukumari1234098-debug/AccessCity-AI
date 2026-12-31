import { useEffect, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  UserRound,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

import api from "../services/api";
import "./AdminUsers.css";

const roles = ["citizen", "authority", "admin"];

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  const fetchUsers = async (searchText = search) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/admin/users?search=${encodeURIComponent(searchText)}`
      );

      setUsers(response.data.users || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers("");
  }, []);

  const handleSearch = (value) => {
    setSearch(value);
    fetchUsers(value);
  };

  const updateRole = async (user, newRole) => {
    if (user.role === newRole) return;

    const confirmed = window.confirm(
      `Change ${user.name}'s role from ${user.role} to ${newRole}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(user._id);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/admin/users/${user._id}/role`,
        { role: newRole }
      );

      setUsers((previous) =>
        previous.map((item) =>
          item._id === user._id
            ? { ...item, role: response.data.user.role }
            : item
        )
      );

      setSuccess(`${user.name}'s role updated successfully.`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update user role."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const adminCount = users.filter(
    (user) => user.role === "admin"
  ).length;

  return (
    <div className="admin-users-page">
      <div className="admin-users-heading">
        <div>
          <span className="admin-eyebrow">ACCOUNT MANAGEMENT</span>
          <h1>User Management</h1>
          <p>View registered users and manage their platform roles.</p>
        </div>

        <div className="admin-users-heading-icon">
          <Users size={25} />
          User Control
        </div>
      </div>

      <div className="admin-users-stats">
        <div className="admin-users-stat">
          <div className="admin-users-stat-icon blue">
            <Users size={22} />
          </div>
          <div>
            <span>Loaded Users</span>
            <strong>{users.length}</strong>
          </div>
        </div>

        <div className="admin-users-stat">
          <div className="admin-users-stat-icon green">
            <UserRound size={22} />
          </div>
          <div>
            <span>Citizens</span>
            <strong>
              {users.filter((user) => user.role === "citizen").length}
            </strong>
          </div>
        </div>

        <div className="admin-users-stat">
          <div className="admin-users-stat-icon purple">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span>Authorities</span>
            <strong>
              {users.filter((user) => user.role === "authority").length}
            </strong>
          </div>
        </div>

        <div className="admin-users-stat">
          <div className="admin-users-stat-icon orange">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span>Administrators</span>
            <strong>{adminCount}</strong>
          </div>
        </div>
      </div>

      <section className="admin-users-card">
        <div className="admin-users-card-heading">
          <div>
            <h2>Registered Users</h2>
            <p>Search accounts and change their assigned roles.</p>
          </div>

          <button
            className="admin-users-refresh"
            onClick={() => fetchUsers()}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="admin-users-message error">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

        {success && (
          <div className="admin-users-message success">
            <CheckCircle size={17} />
            {success}
          </div>
        )}

        <div className="admin-users-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="admin-users-loading">
            <RefreshCw className="admin-users-spinner" size={24} />
            <p>Loading users...</p>
          </div>
        ) : (
          <div className="admin-users-table-wrapper">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th>Current Role</th>
                  <th>Manage Role</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => {
                  const isCurrentUser =
                    user._id === currentUser._id;

                  return (
                    <tr key={user._id}>
                      <td>
                        <div className="admin-user-name">
                          <div className="admin-user-avatar">
                            {user.name?.charAt(0)?.toUpperCase() || "U"}
                          </div>
                          <div>
                            <strong>{user.name}</strong>
                            {isCurrentUser && (
                              <span className="admin-you-label">
                                You
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>{user.email}</td>

                      <td>
                        {new Date(user.createdAt).toLocaleDateString(
                          "en-IN"
                        )}
                      </td>

                      <td>
                        <span
                          className={`admin-user-role ${user.role}`}
                        >
                          {user.role}
                        </span>
                      </td>

                      <td>
                        <select
                          value={user.role}
                          disabled={
                            isCurrentUser ||
                            updatingId === user._id
                          }
                          onChange={(e) =>
                            updateRole(user, e.target.value)
                          }
                        >
                          {roles.map((role) => (
                            <option key={role} value={role}>
                              {role.charAt(0).toUpperCase() +
                                role.slice(1)}
                            </option>
                          ))}
                        </select>

                        {updatingId === user._id && (
                          <span className="admin-user-updating">
                            Updating...
                          </span>
                        )}

                        {isCurrentUser && (
                          <span className="admin-user-updating">
                            Your account
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {users.length === 0 && (
                  <tr>
                    <td colSpan="5" className="admin-users-empty">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <p className="admin-users-note">
          For security, you cannot change your own role.
        </p>
      </section>
    </div>
  );
}

export default AdminUsers;
