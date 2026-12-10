import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { updateProfile } from "../api/auth";
import { SERVER_BASE_URL } from "../api/client";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    refreshUser().catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  async function handleSave(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);
    try {
      await updateProfile({ name, phone });
      await refreshUser();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid-2">
      <form className="card" onSubmit={handleSave}>
        <h2 style={{ fontSize: "1.1rem", marginBottom: "0.85rem" }}>My Profile</h2>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <div className="field">
          <label>Name</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>Email</label>
          <input className="input" value={user?.email || ""} disabled />
        </div>
        <div className="field">
          <label>Phone</label>
          <input
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Assigned Role</label>
          <div>
            <StatusBadge value={user?.role} />
          </div>
        </div>

        {user?.apartment && (
          <div className="demo-box" style={{ marginBottom: "0.9rem" }}>
            <strong style={{ fontSize: "0.84rem" }}>Assigned Unit</strong>
            <div className="muted" style={{ marginTop: "0.25rem" }}>
              Block {user.apartment.block}-{user.apartment.unitNumber} (Floor{" "}
              {user.apartment.floor}) • {user.apartment.bhkType} •{" "}
              {user.apartment.areaSqFt} sq.ft • Parking:{" "}
              {user.apartment.parkingSlot || "None"}
            </div>
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>

      <div className="card stack-sm">
        <h2 style={{ fontSize: "1.1rem" }}>Backend Developer Tools</h2>
        <p className="muted">
          Inspect live OpenAPI documentation and runtime health diagnostics exposed by
          the Express server.
        </p>

        <a
          href={`${SERVER_BASE_URL || ""}/api/docs`}
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary"
        >
          <ExternalLink size={15} />
          Open Swagger / OpenAPI UI (/api/docs)
        </a>

        <a
          href={`${SERVER_BASE_URL || ""}/api/health`}
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary"
        >
          <ExternalLink size={15} />
          View Server Health JSON (/api/health)
        </a>
      </div>
    </div>
  );
}
