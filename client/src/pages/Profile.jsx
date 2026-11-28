import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "../api";

function Profile() {
  const { currentUser, updateUser } = useAuth();

  // ── Name form ──────────────────────────────────────────────
  const [name, setName] = useState(currentUser?.name || "");
  const [nameLoading, setNameLoading] = useState(false);
  const [nameSuccess, setNameSuccess] = useState("");
  const [nameError, setNameError] = useState("");

  // ── Password form ──────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passLoading, setPassLoading] = useState(false);
  const [passSuccess, setPassSuccess] = useState("");
  const [passError, setPassError] = useState("");

  // Format "member since" date
  const memberSince = currentUser?.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString("en-ET", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  // ── Handle name update ─────────────────────────────────────
  const handleNameSubmit = async (e) => {
    e.preventDefault();
    setNameError("");
    setNameSuccess("");

    if (!name.trim()) {
      setNameError("Name cannot be empty");
      return;
    }

    if (name.trim() === currentUser.name) {
      setNameError("This is already your current name");
      return;
    }

    setNameLoading(true);
    try {
      const updated = await updateProfile({ name: name.trim() });
      // Update the name shown in the header immediately
      updateUser({ name: updated.name });
      setNameSuccess("Name updated successfully");
    } catch (err) {
      setNameError(err.message);
    } finally {
      setNameLoading(false);
    }
  };

  // ── Handle password change ─────────────────────────────────
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPassError("");
    setPassSuccess("");

    if (newPassword.length < 8) {
      setPassError("New password must be at least 8 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError("New passwords do not match");
      return;
    }

    setPassLoading(true);
    try {
      await updateProfile({ currentPassword, newPassword });
      setPassSuccess("Password changed successfully");
      // Clear the password fields
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPassError(err.message);
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">My Profile</h1>

      {/* ── Account info card ── */}
      <div className="bg-white rounded-lg shadow p-5 mb-6">
        <div className="flex items-center gap-4">
          {/* Avatar circle with first letter of name */}
          <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-2xl font-bold flex-shrink-0">
            {currentUser?.name?.[0]?.toUpperCase() || "?"}
          </div>
          <div>
            <p className="text-xl font-semibold">{currentUser?.name}</p>
            <p className="text-gray-500 text-sm">{currentUser?.email}</p>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  currentUser?.role === "admin"
                    ? "bg-purple-100 text-purple-700"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                {currentUser?.role}
              </span>
              <span className="text-xs text-gray-400">
                Member since {memberSince}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Update name ── */}
      <div className="bg-white rounded-lg shadow p-5 mb-6">
        <h2 className="font-semibold text-lg mb-4">Update Name</h2>
        <form onSubmit={handleNameSubmit} className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Your full name"
              required
            />
          </div>

          {nameError && (
            <p className="text-red-500 text-sm">{nameError}</p>
          )}
          {nameSuccess && (
            <p className="text-green-600 text-sm">{nameSuccess}</p>
          )}

          <button
            type="submit"
            disabled={nameLoading}
            className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {nameLoading ? "Saving..." : "Save Name"}
          </button>
        </form>
      </div>

      {/* ── Change password ── */}
      <div className="bg-white rounded-lg shadow p-5 mb-6">
        <h2 className="font-semibold text-lg mb-4">Change Password</h2>
        <form onSubmit={handlePasswordSubmit} className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Enter your current password"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Min 8 characters"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Type new password again"
              required
            />
          </div>

          {passError && (
            <p className="text-red-500 text-sm">{passError}</p>
          )}
          {passSuccess && (
            <p className="text-green-600 text-sm">{passSuccess}</p>
          )}

          <button
            type="submit"
            disabled={passLoading}
            className="bg-gray-800 text-white px-5 py-2 rounded hover:bg-gray-900 disabled:opacity-50"
          >
            {passLoading ? "Changing..." : "Change Password"}
          </button>
        </form>
      </div>

      {/* ── Quick links ── */}
      <div className="bg-white rounded-lg shadow p-5">
        <h2 className="font-semibold text-lg mb-3">Quick Links</h2>
        <div className="flex flex-col gap-2">
          <Link
            to="/my-orders"
            className="text-blue-600 hover:underline text-sm"
          >
            📦 View My Orders
          </Link>
          <Link to="/" className="text-blue-600 hover:underline text-sm">
            🛍️ Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Profile;
