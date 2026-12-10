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
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [showGenerate, setShowGenerate] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    billingMonth: new Date().toISOString().slice(0, 7),
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    waterCharge: 350,
    parkingFee: 500
  });

  async function load() {
    try {
      const data = await getBills(statusFilter ? { status: statusFilter } : {});
      setBills(data.bills || []);
      setSummary(data.summary || {});
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load bills");
    }
  }

  useEffect(() => {
    load();
  }, [statusFilter]);

  async function handleGenerate(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setGenerating(true);
    try {
      const data = await generateBills({
        ...form,
        waterCharge: Number(form.waterCharge),
        parkingFee: Number(form.parkingFee)
      });
      setMessage(
        data.createdCount === 0
          ? `No new bills generated (already billed: ${(data.skippedUnits || []).join(", ")})`
          : data.skippedUnits?.length
            ? `${data.message} (Skipped existing: ${data.skippedUnits.join(", ")})`
            : data.message
      );
      setShowGenerate(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate bills");
    } finally {
      setGenerating(false);
    }
  }

  async function handlePay(billId) {
    setError("");
    setMessage("");
    setBusyId(billId);
    try {
      await payBill(billId, paymentMethod);
      setMessage("Payment recorded successfully.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Payment failed");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownload(bill) {
    setError("");
    try {
      await downloadBillReceipt(bill._id, bill.billNumber);
    } catch (err) {
      setError(err.response?.data?.message || "Could not download receipt");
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

        <div className="row-gap">
          <select
            className="select"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Bills</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>

          <select
            className="select"
            style={{ width: "auto" }}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            title="Preferred payment method"
          >
            <option value="upi">Pay via UPI</option>
            <option value="card">Pay via Card</option>
            <option value="netbanking">Pay via NetBanking</option>
            <option value="cash">Cash</option>
          </select>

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
                pattern="\d{4}-\d{2}"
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
                min={0}
                value={form.waterCharge}
                onChange={(e) => setForm({ ...form, waterCharge: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Parking Fee (₹)</label>
              <input
                className="input"
                type="number"
                min={0}
                value={form.parkingFee}
                onChange={(e) => setForm({ ...form, parkingFee: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={generating}>
            {generating ? "Generating..." : "Generate Bills"}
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
              <th>Total & Breakdown</th>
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
              bills.map((bill) => {
                const bd = bill.breakdown || {};
                return (
                  <tr key={bill._id}>
                    <td>
                      <strong>{bill.billNumber}</strong>
                      {bill.transactionRef && (
                        <div className="muted">{bill.transactionRef}</div>
                      )}
                    </td>
                    <td>
                      {bill.apartment
                        ? `${bill.apartment.block}-${bill.apartment.unitNumber}`
                        : "—"}
                    </td>
                    <td>{bill.billingMonth}</td>
                    <td>
                      <strong>₹{bill.amount}</strong>
                      <div className="muted" style={{ fontSize: "0.75rem" }}>
                        Maint ₹{bd.maintenanceFee || 0} + Water ₹{bd.waterCharge || 0} + Park ₹
                        {bd.parkingFee || 0}
                      </div>
                    </td>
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
                            disabled={busyId === bill._id}
                            onClick={() => handlePay(bill._id)}
                          >
                            <CreditCard size={13} />
                            {busyId === bill._id ? "Paying..." : "Pay Now"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleDownload(bill)}
                        >
                          <Download size={13} />
                          Receipt
                        </button>
                      </div>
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
