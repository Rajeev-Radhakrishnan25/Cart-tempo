import { useState } from "react";
import { User } from "lucide-react";
import toast from "react-hot-toast";

import api from "../api/api";
import Navbar from "../components/Navbar";
import SiteFooter from "../components/SiteFooter";
import { useAuth } from "../context/AuthContext";

const notificationItems = [
  {
    key: "newInquiryAlerts",
    label: "New inquiry alerts",
    description: "Get notified when someone contacts you about your listings",
  },
  {
    key: "savedListingPriceUpdates",
    label: "Saved listing price updates",
    description: "Get alerts when prices change on items you've saved",
  },
  {
    key: "listingStatusUpdates",
    label: "Listing status updates",
    description: "Receive notifications about your listing status changes",
  },
];

function roleLabel(role) {
  if (!role) return "Student";
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default function Profile() {
  const { user, updateUser } = useAuth();

  const userId = user?._id || user?.id;

  const [formData, setFormData] = useState({
    name: user?.name || "",
    campusLocation: user?.campusLocation || "",
  });

  const [notificationPrefs, setNotificationPrefs] = useState({
    newInquiryAlerts: user?.notificationPreferences?.newInquiryAlerts ?? true,
    savedListingPriceUpdates:
      user?.notificationPreferences?.savedListingPriceUpdates ?? true,
    listingStatusUpdates:
      user?.notificationPreferences?.listingStatusUpdates ?? true,
  });

  const [saving, setSaving] = useState(false);

  function handleFieldChange(event) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function toggleNotification(key) {
    setNotificationPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!userId) {
      toast.error("Could not determine your account. Please log in again.");
      return;
    }

    const trimmedName = formData.name.trim();

    if (!trimmedName) {
      toast.error("Name cannot be empty.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.put(`/users/${userId}`, {
        name: trimmedName,
        campusLocation: formData.campusLocation.trim(),
        notificationPreferences: notificationPrefs,
      });

      updateUser(response.data);
      toast.success("Profile updated successfully.");
    } catch (error) {
      console.error("Update profile error:", error);
      toast.error(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to update profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!user) {
    return (
      <>
        <Navbar />
        <main className="page-container">
          <p className="page-message">Loading your profile...</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="page-container profile-page">
        <h1 className="profile-heading">Profile &amp; Settings</h1>

        <form className="profile-form" onSubmit={handleSubmit}>
          <section className="profile-card">
            <div className="profile-card-header">
              <div className="profile-avatar-icon">
                <User size={30} />
              </div>

              <div>
                <h2>{user.name}</h2>
                <p className="profile-email">{user.email}</p>
                <p className="profile-role">Role: {roleLabel(user.role)}</p>
              </div>
            </div>

            <label className="profile-field">
              Full name
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleFieldChange}
              />
            </label>

            <label className="profile-field">
              Email
              <input type="email" value={user.email} readOnly />
            </label>

            <label className="profile-field">
              Campus location
              <input
                type="text"
                name="campusLocation"
                placeholder="e.g. North Campus Dorm B"
                value={formData.campusLocation}
                onChange={handleFieldChange}
              />
            </label>
          </section>

          <section className="profile-card">
            <h2 className="profile-card-title">Notification Settings</h2>
            <p className="profile-card-subtitle">
              Choose which notifications you'd like to receive
            </p>

            <div className="notification-list">
              {notificationItems.map((item) => (
                <div className="notification-item" key={item.key}>
                  <div>
                    <strong>{item.label}</strong>
                    <p>{item.description}</p>
                  </div>

                  <button
                    type="button"
                    className={`toggle-switch ${
                      notificationPrefs[item.key] ? "is-on" : ""
                    }`}
                    role="switch"
                    aria-checked={notificationPrefs[item.key]}
                    aria-label={item.label}
                    onClick={() => toggleNotification(item.key)}
                  >
                    <span className="toggle-knob" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="profile-card">
            <h2 className="profile-card-title">Account Security</h2>
            <p className="profile-field-label">Change password</p>
            <p className="profile-card-subtitle">
              Password changes aren't connected yet — this needs a secure
              password-update endpoint on the backend before it can be
              enabled here.
            </p>

            <input
              className="standalone-input"
              type="password"
              placeholder="Current password"
              autoComplete="current-password"
              disabled
            />

            <input
              className="standalone-input"
              type="password"
              placeholder="New password"
              autoComplete="new-password"
              disabled
            />

            <input
              className="standalone-input"
              type="password"
              placeholder="Confirm new password"
              autoComplete="new-password"
              disabled
            />
          </section>

          <button
            type="submit"
            className="profile-save-button"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </main>

      <SiteFooter />
    </>
  );
}
