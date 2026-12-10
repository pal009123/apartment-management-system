import { Download, Paperclip, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  createComplaint,
  deleteComplaint,
  downloadComplaintAttachment,
  getComplaints,
  updateComplaintStatus
} from "../api/complaints";
import { getStaffDirectory } from "../api/users";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function Complaints() {
  const { user } = useAuth();
  const isStaffOrAdmin = ["admin", "staff"].includes(user?.role);
  const currentUserId = user?.id || user?._id;

  const [complaints, setComplaints] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notesDraft, setNotesDraft] = useState({});
  const [files, setFiles] = useState([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "plumbing",
    priority: "medium"
  });

  async function load() {
    try {
      const data = await getComplaints(statusFilter ? { status: statusFilter } : {});
      setComplaints(data.complaints || []);

      if (user?.role === "admin") {
        const staffRes = await getStaffDirectory();
        setStaffList(staffRes.staff || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load complaints");
    }
  }

  useEffect(() => {
    load();
  }, [statusFilter, user?.role]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("description", form.description);
      fd.append("category", form.category);
      fd.append("priority", form.priority);
      for (const file of files) {
        fd.append("attachments", file);
      }

      await createComplaint(fd);
      setForm({ title: "", description: "", category: "plumbing", priority: "medium" });
      setFiles([]);
      setShowForm(false);
      setMessage("Complaint submitted successfully.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit complaint");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(id, payload) {
    setError("");
    setMessage("");
    try {
      await updateComplaintStatus(id, payload);
      setMessage("Complaint updated.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update complaint");
    }
  }

  async function handleDelete(c) {
    if (!window.confirm(`Delete complaint "${c.title}"?`)) return;
    setError("");
    setMessage("");
    try {
      await deleteComplaint(c._id);
      setMessage("Complaint deleted.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete complaint");
    }
  }

  async function handleDownload(complaintId, file) {
    setError("");
    try {
      await downloadComplaintAttachment(complaintId, file.filename, file.originalName);
    } catch (err) {
      setError(err.response?.data?.message || "Could not download attachment");
    }
  }

  return (
    <div className="stack-sm" style={{ gap: "1.15rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance Complaints</h1>
          <p className="page-subtitle">
            Submit issues with Multer photo/PDF attachments and track resolution
          </p>
        </div>

        <div className="row-gap">
          <select
            className="select"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowForm((prev) => !prev)}
          >
            <Plus size={16} />
            New Complaint
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {showForm && (
        <form className="card" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label>Title</label>
              <input
                className="input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Bathroom tap leaking"
                minLength={3}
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
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical</option>
                <option value="cleaning">Cleaning</option>
                <option value="security">Security</option>
                <option value="lift">Lift</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label>Priority</label>
              <select
                className="select"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Description</label>
            <textarea
              className="textarea"
              rows={3}
              minLength={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label>Attachments (Images or PDF, max 4 files)</label>
            <input
              className="input"
              type="file"
              multiple
              accept="image/*,.pdf"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Complaint"}
          </button>
        </form>
      )}

      <div className="stack-sm">
        {complaints.length === 0 ? (
          <div className="card muted">No complaints match your filter.</div>
        ) : (
          complaints.map((c) => {
            const ownerId = c.createdBy?._id || c.createdBy;
            const canDelete =
              user?.role === "admin" ||
              (String(ownerId) === String(currentUserId) && c.status === "open");

            return (
              <div key={c._id} className="card">
                <div className="row-between">
                  <div>
                    <strong style={{ fontSize: "1rem" }}>{c.title}</strong>
                    <div className="muted">
                      {c.apartment
                        ? `Unit ${c.apartment.block}-${c.apartment.unitNumber} • `
                        : ""}
                      By {c.createdBy?.name || "Resident"} • Category: {c.category}
                      {c.assignedTo ? ` • Assigned: ${c.assignedTo.name}` : ""}
                    </div>
                  </div>
                  <div className="row-gap">
                    <StatusBadge value={c.priority} />
                    <StatusBadge value={c.status} />
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(c)}
                        title="Delete complaint"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <p style={{ marginTop: "0.6rem", fontSize: "0.9rem" }}>{c.description}</p>

                {c.resolutionNotes && (
                  <div
                    className="muted"
                    style={{
                      marginTop: "0.5rem",
                      padding: "0.45rem 0.65rem",
                      background: "var(--surface-muted)",
                      borderRadius: "6px"
                    }}
                  >
                    <strong>Resolution notes:</strong> {c.resolutionNotes}
                  </div>
                )}

                {c.attachments?.length > 0 && (
                  <div className="row-gap" style={{ marginTop: "0.75rem" }}>
                    {c.attachments.map((file) => (
                      <button
                        key={file.filename}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDownload(c._id, file)}
                      >
                        <Paperclip size={13} />
                        <span>{file.originalName}</span>
                        <Download size={13} />
                      </button>
                    ))}
                  </div>
                )}

                {isStaffOrAdmin && (
                  <div
                    className="row-gap"
                    style={{
                      marginTop: "0.9rem",
                      paddingTop: "0.75rem",
                      borderTop: "1px solid var(--border)"
                    }}
                  >
                    <select
                      className="select"
                      style={{ width: "auto" }}
                      value={c.status}
                      onChange={(e) => handleUpdate(c._id, { status: e.target.value })}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>

                    {user?.role === "admin" && (
                      <select
                        className="select"
                        style={{ width: "auto" }}
                        value={c.assignedTo?._id || ""}
                        onChange={(e) =>
                          handleUpdate(c._id, { assignedTo: e.target.value || null })
                        }
                      >
                        <option value="">Assign Staff...</option>
                        {staffList.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name} ({s.role})
                          </option>
                        ))}
                      </select>
                    )}

                    <input
                      className="input"
                      style={{ flex: 1, minWidth: "180px" }}
                      placeholder="Add resolution notes..."
                      value={
                        notesDraft[c._id] !== undefined
                          ? notesDraft[c._id]
                          : c.resolutionNotes || ""
                      }
                      onChange={(e) =>
                        setNotesDraft({ ...notesDraft, [c._id]: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        handleUpdate(c._id, {
                          resolutionNotes:
                            notesDraft[c._id] !== undefined
                              ? notesDraft[c._id]
                              : c.resolutionNotes || ""
                        })
                      }
                    >
                      Save Note
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
