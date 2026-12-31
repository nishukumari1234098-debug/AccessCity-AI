import { useState } from "react";
import {
  UserRound,
  Mail,
  ShieldCheck,
  Pencil,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  LockKeyhole,
  KeyRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./Profile.css";

function Profile() {
  const { user, updateProfile } = useAuth();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await updateProfile(name);

      setName(response.user.name);
      setMessage("Your profile has been updated successfully.");
      setEditing(false);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update your profile."
      );
    } finally {
      setLoading(false);
    }
  };

  const cancelEditing = () => {
    setName(user?.name || "");
    setEditing(false);
    setError("");
    setMessage("");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await api.patch("/auth/change-password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setPasswordMessage(
        response.data.message || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(
        err.response?.data?.message || "Unable to change password."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : "Citizen";

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <div>
          <span className="profile-eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>View and manage your AccessCity AI account.</p>
        </div>
      </div>

      <section className="profile-card">
        <div className="profile-cover">
          <div className="profile-avatar">
            <UserRound size={42} />
          </div>
        </div>

        <div className="profile-main-info">
          <div>
            <h2>{user?.name || "User"}</h2>
            <span className="profile-role-badge">
              <ShieldCheck size={15} />
              {roleLabel}
            </span>
          </div>

          {!editing && (
            <button
              className="profile-edit-button"
              onClick={() => {
                setName(user?.name || "");
                setMessage("");
                setError("");
                setEditing(true);
              }}
            >
              <Pencil size={16} />
              Edit Profile
            </button>
          )}
        </div>

        {message && (
          <div className="profile-message profile-success">
            <CheckCircle size={18} />
            {message}
          </div>
        )}

        {error && (
          <div className="profile-message profile-error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <div className="profile-details">
          <h3>Personal Information</h3>

          {editing ? (
            <form onSubmit={handleSave}>
              <div className="profile-field">
                <label htmlFor="profile-name">Full Name</label>
                <div className="profile-input-wrap">
                  <UserRound size={18} />
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    required
                  />
                </div>
              </div>

              <div className="profile-field">
                <label>Email Address</label>
                <div className="profile-readonly">
                  <Mail size={18} />
                  <span>{user?.email}</span>
                </div>
              </div>

              <div className="profile-form-actions">
                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={cancelEditing}
                  disabled={loading}
                >
                  <X size={17} />
                  Cancel
                </button>

                <button
                  type="submit"
                  className="profile-save-button"
                  disabled={loading}
                >
                  <Save size={17} />
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className="profile-info-grid">
              <div className="profile-info-item">
                <span>Full Name</span>
                <strong>
                  <UserRound size={17} />
                  {user?.name || "Not available"}
                </strong>
              </div>

              <div className="profile-info-item">
                <span>Email Address</span>
                <strong>
                  <Mail size={17} />
                  {user?.email || "Not available"}
                </strong>
              </div>

              <div className="profile-info-item">
                <span>Account Role</span>
                <strong>
                  <ShieldCheck size={17} />
                  {roleLabel}
                </strong>
              </div>
            </div>
          )}
        </div>

        <div className="profile-security-section">
          <div className="profile-security-heading">
            <div className="profile-security-icon">
              <LockKeyhole size={21} />
            </div>
            <div>
              <h3>Change Password</h3>
              <p>Update your account password securely.</p>
            </div>
          </div>

          {passwordMessage && (
            <div className="profile-message profile-success">
              <CheckCircle size={18} />
              {passwordMessage}
            </div>
          )}

          {passwordError && (
            <div className="profile-message profile-error">
              <AlertCircle size={18} />
              {passwordError}
            </div>
          )}

          <form onSubmit={handleChangePassword}>
            <div className="profile-password-grid">
              <div className="profile-field">
                <label htmlFor="current-password">
                  Current Password
                </label>
                <div className="profile-input-wrap">
                  <KeyRound size={18} />
                  <input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    required
                  />
                </div>
              </div>

              <div className="profile-field">
                <label htmlFor="new-password">New Password</label>
                <div className="profile-input-wrap">
                  <LockKeyhole size={18} />
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    required
                  />
                </div>
              </div>

              <div className="profile-field">
                <label htmlFor="confirm-password">
                  Confirm New Password
                </label>
                <div className="profile-input-wrap">
                  <LockKeyhole size={18} />
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    minLength={8}
                    required
                  />
                </div>
              </div>
            </div>

            <p className="profile-password-hint">
              Your new password must contain at least 8 characters.
            </p>

            <div className="profile-form-actions">
              <button
                type="submit"
                className="profile-save-button"
                disabled={passwordLoading}
              >
                <LockKeyhole size={17} />
                {passwordLoading ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

export default Profile;
