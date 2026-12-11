import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  assignResident,
  createApartment,
  deleteApartment,
  getApartments,
  updateApartment
} from "../api/apartments";
import { getUsers } from "../api/users";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

const EMPTY_FORM = {
  block: "C",
  unitNumber: "",
  floor: 1,
  bhkType: "2BHK",
  areaSqFt: 1200,
  monthlyMaintenance: 3200,
  parkingSlot: "",
  status: "vacant"
};

export default function Apartments() {
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === "admin";

  const [apartments, setApartments] = useState([]);
  const [summary, setSummary] = useState({});
  const [residents, setResidents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  async function load() {
    try {
      const data = await getApartments();
      setApartments(data.apartments || []);
      setSummary(data.summary || {});

      if (isAdmin) {
        const usersData = await getUsers();
        setResidents((usersData.users || []).filter((u) => u.isActive));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load apartments");
    }
  }

  useEffect(() => {
    load();
  }, [isAdmin]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError("");
    setMessage("");
  }

  function openEdit(apt) {
    setEditingId(apt._id);
    setForm({
      block: apt.block,
      unitNumber: apt.unitNumber,
      floor: apt.floor,
      bhkType: apt.bhkType,
      areaSqFt: apt.areaSqFt,
      monthlyMaintenance: apt.monthlyMaintenance,
      parkingSlot: apt.parkingSlot || "",
      status: apt.status
    });
    setShowForm(true);
    setError("");
    setMessage("");
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    const payload = {
      ...form,
      floor: Number(form.floor),
      areaSqFt: Number(form.areaSqFt),
      monthlyMaintenance: Number(form.monthlyMaintenance)
    };

    try {
      if (editingId) {
        await updateApartment(editingId, payload);
        setMessage(`Updated unit ${payload.block}-${payload.unitNumber}.`);
      } else {
        await createApartment(payload);
        setMessage(`Created unit ${payload.block}-${payload.unitNumber}.`);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save apartment unit");
    }
  }

  async function handleAssign(apt, residentId) {
    setError("");
    setMessage("");
    setBusyId(apt._id);
    try {
      const res = await assignResident(apt._id, residentId || null);
      setMessage(res.message || `Updated resident for ${apt.block}-${apt.unitNumber}.`);
      await load();
      refreshUser().catch(() => {});
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign resident");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(apt) {
    if (!window.confirm(`Delete unit ${apt.block}-${apt.unitNumber}? Related bills/visitors may also be deleted.`)) {
      return;
    }
    setError("");
    setMessage("");
    setBusyId(apt._id);
    try {
      await deleteApartment(apt._id);
      setMessage(`Deleted unit ${apt.block}-${apt.unitNumber}.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete unit");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack-sm" style={{ gap: "1.15rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Apartments & Units</h1>
          <p className="page-subtitle">
            Occupied: {summary.occupied || 0} • Vacant: {summary.vacant || 0} • Maintenance:{" "}
            {summary.maintenance || 0}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => (showForm ? setShowForm(false) : openCreate())}
          >
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? "Close Form" : "Add Apartment Unit"}
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {isAdmin && showForm && (
        <form className="card" onSubmit={handleSave}>
          <strong style={{ display: "block", marginBottom: "0.75rem" }}>
            {editingId ? `Edit Unit ${form.block}-${form.unitNumber}` : "Create New Unit"}
          </strong>
          <div className="form-grid">
            <div className="field">
              <label>Block / Wing</label>
              <input
                className="input"
                value={form.block}
                onChange={(e) => setForm({ ...form, block: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Unit Number</label>
              <input
                className="input"
                value={form.unitNumber}
                onChange={(e) => setForm({ ...form, unitNumber: e.target.value })}
                placeholder="301"
                required
              />
            </div>
            <div className="field">
              <label>Floor</label>
              <input
                className="input"
                type="number"
                min={0}
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Type</label>
              <select
                className="select"
                value={form.bhkType}
                onChange={(e) => setForm({ ...form, bhkType: e.target.value })}
              >
                <option value="1BHK">1BHK</option>
                <option value="2BHK">2BHK</option>
                <option value="3BHK">3BHK</option>
                <option value="4BHK">4BHK</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </div>
            <div className="field">
              <label>Area (sq.ft)</label>
              <input
                className="input"
                type="number"
                min={200}
                value={form.areaSqFt}
                onChange={(e) => setForm({ ...form, areaSqFt: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Monthly Fee (₹)</label>
              <input
                className="input"
                type="number"
                min={0}
                value={form.monthlyMaintenance}
                onChange={(e) => setForm({ ...form, monthlyMaintenance: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Parking Slot</label>
              <input
                className="input"
                value={form.parkingSlot}
                onChange={(e) => setForm({ ...form, parkingSlot: e.target.value })}
                placeholder="P-C301"
              />
            </div>
            {editingId && (
              <div className="field">
                <label>Status</label>
                <select
                  className="select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="vacant">Vacant</option>
                  <option value="occupied">Occupied</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            )}
          </div>
          <div className="row-gap">
            <button type="submit" className="btn btn-primary">
              {editingId ? "Update Unit" : "Save Unit"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setShowForm(false);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Unit</th>
              <th>Type</th>
              <th>Area</th>
              <th>Monthly Fee</th>
              <th>Parking</th>
              <th>Resident</th>
              <th>Status</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {apartments.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 8 : 7} className="muted">
                  No apartment units found.
                </td>
              </tr>
            ) : (
              apartments.map((apt) => (
                <tr key={apt._id}>
                  <td>
                    <strong>
                      {apt.block}-{apt.unitNumber}
                    </strong>{" "}
                    <span className="muted">(Fl {apt.floor})</span>
                  </td>
                  <td>{apt.bhkType}</td>
                  <td>{apt.areaSqFt} sq.ft</td>
                  <td>₹{apt.monthlyMaintenance}</td>
                  <td>{apt.parkingSlot || "—"}</td>
                  <td>
                    {isAdmin ? (
                      <select
                        className="select"
                        disabled={busyId === apt._id}
                        value={apt.resident?.resident_id || apt.resident_id || ""}
                        onChange={(e) => handleAssign(apt, e.target.value)}
                      >
                        <option value="">Unassigned</option>
                        {residents.map((res) => (
                          <option key={res._id} value={res._id}>
                            {res.name} ({res.email})
                            {res.apartment ? ` [${res.apartment.block}-${res.apartment.unitNumber}]` : ""}
                          </option>
                        ))}
                      </select>
                    ) : apt.resident ? (
                      `${apt.resident.name}`
                    ) : (
                      "Vacant"
                    )}
                  </td>
                  <td>
                    <StatusBadge value={apt.status} />
                  </td>
                  {isAdmin && (
                    <td>
                      <div className="row-gap">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(apt)}
                          title="Edit apartment unit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busyId === apt._id}
                          onClick={() => handleDelete(apt)}
                          title="Delete apartment unit"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
