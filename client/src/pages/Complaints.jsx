import { Download, Paperclip, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
  createComplaint,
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

  const [complaints, setComplaints] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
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
  }, [statusFilter]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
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
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit complaint");
    }
  }

  async function handleUpdate(id, payload) {
    try {
      await updateComplaintStatus(id, payload);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update complaint");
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

          <button type="submit" className="btn btn-primary">
            Submit Complaint
          </button>
        </form>
      )}

      <div className="stack-sm">
        {complaints.length === 0 ? (
          <div className="card muted">No complaints match your filter.</div>
        ) : (
          complaints.map((c) => (
            <div key={c._id} className="card">
              <div className="row-between">
                <div>
                  <strong style={{ fontSize: "1rem" }}>{c.title}</strong>
                  <div className="muted">
                    {c.apartment
                      ? `Unit ${c.apartment.block}-${c.apartment.unitNumber} • `
                      : ""}
                    By {c.createdBy?.name || "Resident"} • Category: {c.category}
                  </div>
                </div>
                <div className="row-gap">
                  <StatusBadge value={c.priority} />
                  <StatusBadge value={c.status} />
                </div>
              </div>

              <p style={{ marginTop: "0.6rem", fontSize: "0.9rem" }}>{c.description}</p>

              {c.attachments?.length > 0 && (
                <div className="row-gap" style={{ marginTop: "0.75rem" }}>
                  {c.attachments.map((file) => (
                    <button
                      key={file.filename}
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        downloadComplaintAttachment(c._id, file.filename, file.originalName)
                      }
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
                      onChange={(e) => handleUpdate(c._id, { assignedTo: e.target.value || null })}
                    >
                      <option value="">Assign Staff...</option>
                      {staffList.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name} ({s.role})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
