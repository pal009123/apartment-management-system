import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  assignResident,
  createApartment,
  deleteApartment,
  getApartments
} from "../api/apartments";
import { getUsers } from "../api/users";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function Apartments() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [apartments, setApartments] = useState([]);
  const [summary, setSummary] = useState({});
  const [residents, setResidents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    block: "C",
    unitNumber: "",
    floor: 1,
    bhkType: "2BHK",
    areaSqFt: 1200,
    monthlyMaintenance: 3200,
    parkingSlot: ""
  });

  async function load() {
    try {
      const data = await getApartments();
      setApartments(data.apartments || []);
      setSummary(data.summary || {});

      if (isAdmin) {
        const usersData = await getUsers({ role: "resident" });
        setResidents(usersData.users || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load apartments");
    }
  }

  useEffect(() => {
    load();
  }, [isAdmin]);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    try {
      await createApartment({
        ...form,
        floor: Number(form.floor),
        areaSqFt: Number(form.areaSqFt),
        monthlyMaintenance: Number(form.monthlyMaintenance)
      });
      setForm({
        block: "C",
        unitNumber: "",
        floor: 1,
        bhkType: "2BHK",
        areaSqFt: 1200,
        monthlyMaintenance: 3200,
        parkingSlot: ""
      });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create unit");
    }
  }

  async function handleAssign(apartmentId, residentId) {
    try {
      await assignResident(apartmentId, residentId || null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign resident");
    }
  }

  async function handleDelete(apartmentId) {
    try {
      await deleteApartment(apartmentId);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete unit");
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
            onClick={() => setShowForm((prev) => !prev)}
          >
            <Plus size={16} />
            Add Apartment Unit
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {isAdmin && showForm && (
        <form className="card" onSubmit={handleCreate}>
          <strong style={{ display: "block", marginBottom: "0.75rem" }}>
            Create New Unit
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
          </div>
          <button type="submit" className="btn btn-primary">
            Save Unit
          </button>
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
            {apartments.map((apt) => (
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
                      value={apt.resident?._id || ""}
                      onChange={(e) => handleAssign(apt._id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {residents.map((res) => (
                        <option key={res._id} value={res._id}>
                          {res.name} ({res.email})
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
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(apt._id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
