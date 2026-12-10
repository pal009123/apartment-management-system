import { Pin, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncements,
  toggleAnnouncementPin,
  viewAnnouncementAttachment
} from "../api/announcements";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function Announcements() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [announcements, setAnnouncements] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "general",
    pinned: false
  });

  async function load() {
    try {
      const data = await getAnnouncements(
        categoryFilter ? { category: categoryFilter } : {}
      );
      setAnnouncements(data.announcements || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load announcements");
    }
  }

  useEffect(() => {
    load();
  }, [categoryFilter]);

  async function handlePublish(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("content", form.content);
      fd.append("category", form.category);
      fd.append("pinned", String(form.pinned));
      if (file) fd.append("attachment", file);

      await createAnnouncement(fd);
      setForm({ title: "", content: "", category: "general", pinned: false });
      setFile(null);
      setShowForm(false);
      setMessage("Announcement published.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to publish announcement");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTogglePin(id) {
    setError("");
    setMessage("");
    try {
      await toggleAnnouncementPin(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update pin status");
    }
  }

  async function handleDelete(a) {
    if (!window.confirm(`Delete announcement "${a.title}"?`)) return;
    setError("");
    setMessage("");
    try {
      await deleteAnnouncement(a._id);
      setMessage("Announcement deleted.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete announcement");
    }
  }

  async function handleViewAttachment(id) {
    setError("");
    try {
      await viewAnnouncementAttachment(id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not open attachment");
    }
  }

  return (
    <div className="stack-sm" style={{ gap: "1.15rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Community Noticeboard</h1>
          <p className="page-subtitle">
            Real-time society announcements, maintenance schedules, and alerts
          </p>
        </div>

        <div className="row-gap">
          <select
            className="select"
            style={{ width: "auto" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="general">General</option>
            <option value="maintenance">Maintenance</option>
            <option value="event">Event</option>
            <option value="emergency">Emergency</option>
          </select>

          {isAdmin && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowForm((prev) => !prev)}
            >
              <Plus size={16} />
              Publish Notice
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {isAdmin && showForm && (
        <form className="card" onSubmit={handlePublish}>
          <div className="form-grid">
            <div className="field">
              <label>Title</label>
              <input
                className="input"
                minLength={3}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="general">General</option>
                <option value="maintenance">Maintenance</option>
                <option value="event">Event</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Content</label>
            <textarea
              className="textarea"
              rows={3}
              minLength={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label>Optional Attachment (Image or PDF)</label>
            <input
              className="input"
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>

          <label className="row-gap" style={{ marginBottom: "0.75rem", fontSize: "0.86rem" }}>
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
            />
            Pin notice to top
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Publishing..." : "Publish Announcement"}
          </button>
        </form>
      )}

      <div className="stack-sm">
        {announcements.length === 0 ? (
          <div className="card muted">No announcements match your filter.</div>
        ) : (
          announcements.map((a) => (
            <div key={a._id} className="card">
              <div className="row-between">
                <div className="row-gap">
                  {a.pinned && <Pin size={15} color="#0f4c81" />}
                  <strong style={{ fontSize: "1rem" }}>{a.title}</strong>
                  <StatusBadge value={a.category} />
                </div>

                {isAdmin && (
                  <div className="row-gap">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleTogglePin(a._id)}
                    >
                      {a.pinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(a)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>

              <p style={{ marginTop: "0.6rem", fontSize: "0.91rem" }}>{a.content}</p>

              {(a.hasAttachment || a.attachmentUrl) && (
                <div style={{ marginTop: "0.65rem" }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleViewAttachment(a._id)}
                  >
                    View Attachment
                  </button>
                </div>
              )}

              <div className="muted" style={{ marginTop: "0.6rem" }}>
                Posted by {a.createdBy?.name || "Management"} •{" "}
                {new Date(a.createdAt).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
