import { CalendarPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  cancelAmenityBooking,
  createAmenityBooking,
  getAmenityBookings
} from "../api/amenities";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

const TIME_SLOTS = [
  "07:00 - 09:00",
  "09:00 - 11:00",
  "16:00 - 18:00",
  "18:00 - 20:00",
  "20:00 - 22:00"
];

function getLocalToday() {
  return new Intl.DateTimeFormat("en-CA").format(new Date());
}

export default function Amenities() {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;
  const todayStr = getLocalToday();

  const [bookings, setBookings] = useState([]);
  const [filterAmenity, setFilterAmenity] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    amenity: "clubhouse",
    bookingDate: todayStr,
    timeSlot: "18:00 - 20:00",
    notes: ""
  });

  async function load() {
    try {
      const data = await getAmenityBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load bookings");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const bookedSlotsForSelection = useMemo(() => {
    const set = new Set();
    for (const b of bookings) {
      if (
        b.status === "confirmed" &&
        b.amenity === form.amenity &&
        b.bookingDate === form.bookingDate
      ) {
        set.add(b.timeSlot);
      }
    }
    return set;
  }, [bookings, form.amenity, form.bookingDate]);

  const isSelectedSlotBooked = bookedSlotsForSelection.has(form.timeSlot);

  const visibleBookings = useMemo(() => {
    if (!filterAmenity) return bookings;
    return bookings.filter((b) => b.amenity === filterAmenity);
  }, [bookings, filterAmenity]);

  async function handleBook(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (isSelectedSlotBooked) {
      setError(`Slot ${form.timeSlot} on ${form.bookingDate} is already booked.`);
      return;
    }
    setSubmitting(true);
    try {
      await createAmenityBooking(form);
      setForm({ ...form, notes: "" });
      setMessage(`Confirmed ${form.amenity.replace("_", " ")} on ${form.bookingDate} (${form.timeSlot}).`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Slot booking failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id) {
    setError("");
    setMessage("");
    try {
      await cancelAmenityBooking(id);
      setMessage("Amenity booking cancelled.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel booking");
    }
  }

  return (
    <div className="stack-sm" style={{ gap: "1.15rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Amenity Bookings</h1>
          <p className="page-subtitle">
            Reserve Clubhouse, Gym, Swimming Pool, Banquet Hall, or Guest Parking
          </p>
        </div>

        <select
          className="select"
          style={{ width: "auto" }}
          value={filterAmenity}
          onChange={(e) => setFilterAmenity(e.target.value)}
        >
          <option value="">All Amenities</option>
          <option value="clubhouse">Clubhouse</option>
          <option value="gym">Gym</option>
          <option value="swimming_pool">Swimming Pool</option>
          <option value="banquet_hall">Banquet Hall</option>
          <option value="guest_parking">Guest Parking</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {user?.role !== "staff" && (
        <form className="card" onSubmit={handleBook}>
          <strong style={{ display: "block", marginBottom: "0.75rem" }}>
            Book an Amenity Slot
          </strong>
          <div className="form-grid">
            <div className="field">
              <label>Amenity</label>
              <select
                className="select"
                value={form.amenity}
                onChange={(e) => setForm({ ...form, amenity: e.target.value })}
              >
                <option value="clubhouse">Clubhouse</option>
                <option value="gym">Gym</option>
                <option value="swimming_pool">Swimming Pool</option>
                <option value="banquet_hall">Banquet Hall</option>
                <option value="guest_parking">Guest Parking</option>
              </select>
            </div>
            <div className="field">
              <label>Date</label>
              <input
                className="input"
                type="date"
                min={todayStr}
                value={form.bookingDate}
                onChange={(e) => setForm({ ...form, bookingDate: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Time Slot</label>
              <select
                className="select"
                value={form.timeSlot}
                onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
              >
                {TIME_SLOTS.map((slot) => {
                  const taken = bookedSlotsForSelection.has(slot);
                  return (
                    <option key={slot} value={slot} disabled={taken}>
                      {slot} {taken ? "(Already Booked)" : ""}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="field">
              <label>Notes</label>
              <input
                className="input"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Optional purpose"
              />
            </div>
          </div>

          <div className="row-gap" style={{ marginBottom: "0.85rem" }}>
            <span className="muted" style={{ fontSize: "0.78rem" }}>
              Availability for {form.amenity.replace("_", " ")} on {form.bookingDate}:
            </span>
            {TIME_SLOTS.map((slot) => {
              const taken = bookedSlotsForSelection.has(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={taken}
                  onClick={() => setForm({ ...form, timeSlot: slot })}
                  className={`badge ${taken ? "badge-danger" : form.timeSlot === slot ? "badge-info" : "badge-success"}`}
                  style={{
                    border: "none",
                    cursor: taken ? "not-allowed" : "pointer",
                    opacity: taken ? 0.75 : 1
                  }}
                >
                  {slot} {taken ? "• Booked" : "• Open"}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || isSelectedSlotBooked}
          >
            <CalendarPlus size={15} />
            {submitting
              ? "Booking..."
              : isSelectedSlotBooked
                ? "Selected Slot Already Booked"
                : "Confirm Reservation"}
          </button>
        </form>
      )}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Amenity</th>
              <th>Date</th>
              <th>Time Slot</th>
              <th>Booked By</th>
              <th>Notes</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleBookings.length === 0 ? (
              <tr>
                <td colSpan={7} className="muted">
                  No amenity reservations found.
                </td>
              </tr>
            ) : (
              visibleBookings.map((b) => {
                const ownerId = b.bookedBy?._id || b.bookedBy;
                const canCancel =
                  b.status === "confirmed" &&
                  (user?.role === "admin" || String(ownerId) === String(currentUserId));

                return (
                  <tr key={b._id}>
                    <td style={{ textTransform: "capitalize", fontWeight: 600 }}>
                      {b.amenity.replace("_", " ")}
                    </td>
                    <td>
                      <strong>{b.bookingDate}</strong>
                    </td>
                    <td>{b.timeSlot}</td>
                    <td>
                      {b.bookedBy?.name || "Resident"}
                      {b.apartment ? ` (${b.apartment.block}-${b.apartment.unitNumber})` : ""}
                    </td>
                    <td className="muted">{b.notes || "—"}</td>
                    <td>
                      <StatusBadge value={b.status} />
                    </td>
                    <td>
                      {canCancel && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleCancel(b._id)}
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
