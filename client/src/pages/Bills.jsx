import { CreditCard, Download, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
  downloadBillReceipt,
  generateBills,
  getBills,
  payBill
} from "../api/bills";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function Bills() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [bills, setBills] = useState([]);
  const [summary, setSummary] = useState({});
  const [showGenerate, setShowGenerate] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    billingMonth: "2027-01",
    dueDate: "2027-01-20",
    waterCharge: 350,
    parkingFee: 500
  });

  async function load() {
    try {
      const data = await getBills();
      setBills(data.bills || []);
      setSummary(data.summary || {});
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load bills");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleGenerate(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const data = await generateBills({
        ...form,
        waterCharge: Number(form.waterCharge),
        parkingFee: Number(form.parkingFee)
      });
      setMessage(data.message);
      setShowGenerate(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate bills");
    }
  }

  async function handlePay(billId) {
    setError("");
    setMessage("");
    try {
      await payBill(billId, "upi");
      setMessage("Payment recorded successfully.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Payment failed");
    }
  }

  return (
    <div className="stack-sm" style={{ gap: "1.15rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance Bills</h1>
          <p className="page-subtitle">
            Collected: ₹{summary.collectedAmount || 0} • Pending: ₹{summary.pendingAmount || 0}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowGenerate((prev) => !prev)}
          >
            <Plus size={16} />
            Generate Monthly Bills
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {isAdmin && showGenerate && (
        <form className="card" onSubmit={handleGenerate}>
          <strong style={{ display: "block", marginBottom: "0.75rem" }}>
            Generate Bills for All Occupied Units
          </strong>
          <div className="form-grid">
            <div className="field">
              <label>Billing Month (YYYY-MM)</label>
              <input
                className="input"
                value={form.billingMonth}
                onChange={(e) => setForm({ ...form, billingMonth: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Due Date</label>
              <input
                className="input"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Water Charge (₹)</label>
              <input
                className="input"
                type="number"
                value={form.waterCharge}
                onChange={(e) => setForm({ ...form, waterCharge: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Parking Fee (₹)</label>
              <input
                className="input"
                type="number"
                value={form.parkingFee}
                onChange={(e) => setForm({ ...form, parkingFee: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">
            Generate Bills
          </button>
        </form>
      )}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Bill No</th>
              <th>Unit</th>
              <th>Month</th>
              <th>Total</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bills.length === 0 ? (
              <tr>
                <td colSpan={7} className="muted">
                  No maintenance bills found.
                </td>
              </tr>
            ) : (
              bills.map((bill) => (
                <tr key={bill._id}>
                  <td>
                    <strong>{bill.billNumber}</strong>
                  </td>
                  <td>
                    {bill.apartment
                      ? `${bill.apartment.block}-${bill.apartment.unitNumber}`
                      : "—"}
                  </td>
                  <td>{bill.billingMonth}</td>
                  <td>₹{bill.amount}</td>
                  <td>{new Date(bill.dueDate).toLocaleDateString()}</td>
                  <td>
                    <StatusBadge value={bill.status} />
                  </td>
                  <td>
                    <div className="row-gap">
                      {bill.status !== "paid" && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handlePay(bill._id)}
                        >
                          <CreditCard size={13} />
                          Pay Now
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => downloadBillReceipt(bill._id, bill.billNumber)}
                      >
                        <Download size={13} />
                        Receipt
                      </button>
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
