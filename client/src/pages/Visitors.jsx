import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { getApartments } from "../api/apartments";
import { createVisitor, getVisitors, updateVisitorStatus } from "../api/visitors";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function Visitors() {
  const { user, refreshUser } = useAuth();
  const isStaffOrAdmin = ["admin", "staff"].includes(user?.role);

  const [visitors, setVisitors] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [passFilter, setPassFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [form, setForm] = useState({
    visitorName: "",
    phone: "",
    purpose: "guest",
    vehicleNumber: "",
    apartmentId: "",
    checkInNow: false
  });

  async function load() {
    try {
      const [visRes, aptRes] = await Promise.all([
        getVisitors(passFilter.trim() ? { passCode: passFilter.trim() } : {}),
        getApartments()
      ]);
      setVisitors(visRes.visitors || []);
      setApartments(aptRes.apartments || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load visitors");
    }
  }

  useEffect(() => {
    refreshUser().catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [passFilter]);

  const userApartmentId = user?.apartment?._id || user?.apartment || "";

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await createVisitor({
        ...form,
        apartmentId: form.apartmentId || userApartmentId || undefined
      });
      setForm({
        visitorName: "",
        phone: "",
        purpose: "guest",
        vehicleNumber: "",
        apartmentId: "",
        checkInNow: false
      });
      setShowForm(false);
      setMessage(`Created gate pass ${res.visitor?.passCode || ""}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create gate pass");
    }
  }

  async function handleStatus(id, status) {
    setError("");
    setMessage("");
    setBusyId(id);
    try {
      const res = await updateVisitorStatus(id, status);
      setMessage(res.message || "Visitor status updated.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update visitor status");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack-sm" style={{ gap: "1.15rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Visitor Gate Management</h1>
          <p className="page-subtitle">
            Pre-approve guest gate passes or log live security check-ins & check-outs
          </p>
        </div>

        <div className="row-gap">
          <input
            className="input"
            style={{ width: "170px" }}
            placeholder="Search pass code..."
            value={passFilter}
            onChange={(e) => setPassFilter(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowForm((prev) => !prev)}
          >
            <Plus size={16} />
            Create Gate Pass
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {!isStaffOrAdmin && !userApartmentId && (
        <div className="alert" style={{ background: "var(--warning-soft)", color: "var(--warning)" }}>
          No apartment unit is assigned to your account yet. Ask an Admin to assign your flat before creating gate passes.
        </div>
      )}

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          <div className="form-grid">
            <div className="field">
              <label>Visitor Name</label>
              <input
                className="input"
                value={form.visitorName}
                onChange={(e) => setForm({ ...form, visitorName: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                minLength={7}
                required
              />
            </div>
            <div className="field">
              <label>Purpose</label>
              <select
                className="select"
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              >
                <option value="guest">Guest</option>
                <option value="delivery">Delivery</option>
                <option value="maintenance">Maintenance</option>
                <option value="cab">Cab</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label>Vehicle Number</label>
              <input
                className="input"
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
                placeholder="Optional"
              />
            </div>
            {isStaffOrAdmin && (
              <div className="field">
                <label>Apartment Unit</label>
                <select
                  className="select"
                  value={form.apartmentId}
                  onChange={(e) => setForm({ ...form, apartmentId: e.target.value })}
                  required
                >
                  <option value="">Select unit...</option>
                  {apartments.map((apt) => (
                    <option key={apt._id} value={apt._id}>
                      {apt.block}-{apt.unitNumber}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {isStaffOrAdmin && (
            <label className="row-gap" style={{ marginBottom: "0.75rem", fontSize: "0.86rem" }}>
              <input
                type="checkbox"
                checked={form.checkInNow}
                onChange={(e) => setForm({ ...form, checkInNow: e.target.checked })}
              />
              Check in immediately at gate
            </label>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!isStaffOrAdmin && !userApartmentId}
          >
            Generate Pass
          </button>
        </form>
      )}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Pass Code</th>
              <th>Visitor</th>
              <th>Unit</th>
              <th>Purpose</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visitors.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  No visitor passes found.
                </td>
              </tr>
            ) : (
              visitors.map((v) => (
                <tr key={v._id}>
                  <td>
                    <code>{v.passCode}</code>
                  </td>
                  <td>
                    <strong>{v.visitorName}</strong>
                    <div className="muted">{v.phone}</div>
                  </td>
                  <td>
                    {v.apartment ? `${v.apartment.block}-${v.apartment.unitNumber}` : "—"}
                  </td>
                  <td style={{ textTransform: "capitalize" }}>{v.purpose}</td>
                  <td>
                    <StatusBadge value={v.status} />
                  </td>
                  <td>
                    <div className="row-gap">
                      {isStaffOrAdmin && v.status === "expected" && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyId === v._id}
                          onClick={() => handleStatus(v._id, "checked_in")}
                        >
                          Check In
                        </button>
                      )}
                      {isStaffOrAdmin && v.status === "checked_in" && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyId === v._id}
                          onClick={() => handleStatus(v._id, "checked_out")}
                        >
                          Check Out
                        </button>
                      )}
                      {v.status === "expected" && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busyId === v._id}
                          onClick={() => handleStatus(v._id, "cancelled")}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
