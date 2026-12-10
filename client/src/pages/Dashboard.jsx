import { Building2, CreditCard, ShieldCheck, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAnnouncements } from "../api/announcements";
import { getApartments } from "../api/apartments";
import { getBills } from "../api/bills";
import { getComplaints } from "../api/complaints";
import { getVisitors } from "../api/visitors";
import StatusBadge from "../components/StatusBadge";
import WeatherWidget from "../components/WeatherWidget";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [stats, setStats] = useState({
    apartments: 0,
    openComplaints: 0,
    pendingBillsAmount: 0,
    activeVisitors: 0
  });
  const [notices, setNotices] = useState([]);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshUser().catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const requests = [
          getApartments(),
          getComplaints({ limit: 5 }),
          getVisitors(),
          getAnnouncements()
        ];
        if (user.role !== "staff") {
          requests.push(getBills());
        }

        const [aptRes, compRes, visRes, annRes, billRes] = await Promise.all(requests);
        if (!active) return;

        const openCount = (compRes.complaints || []).filter((c) =>
          ["open", "in_progress"].includes(c.status)
        ).length;

        const activeVis = (visRes.visitors || []).filter((v) =>
          ["expected", "checked_in"].includes(v.status)
        ).length;

        setStats({
          apartments: aptRes.summary?.total || 0,
          openComplaints: openCount,
          pendingBillsAmount: billRes?.summary?.pendingAmount || 0,
          activeVisitors: activeVis
        });

        setRecentComplaints((compRes.complaints || []).slice(0, 4));
        setNotices((annRes.announcements || []).slice(0, 3));
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load dashboard overview");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [user?.role]);

  return (
    <div className="stack-sm" style={{ gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          <p className="page-subtitle">
            {user?.apartment
              ? `Assigned Unit: Block ${user.apartment.block}-${user.apartment.unitNumber}`
              : "Overview of Skyline Residency operations"}
          </p>
        </div>
        <Link to="/complaints" className="btn btn-primary">
          Report Maintenance Issue
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-4">
        <div className="card stat-card">
          <div>
            <div className="stat-label">
              {user?.role === "resident" ? "Visible Units" : "Total Units"}
            </div>
            <div className="stat-value">{loading ? "—" : stats.apartments}</div>
          </div>
          <div className="stat-icon">
            <Building2 size={20} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Active Complaints</div>
            <div className="stat-value">{loading ? "—" : stats.openComplaints}</div>
          </div>
          <div className="stat-icon">
            <Wrench size={20} />
          </div>
        </div>

        {user?.role !== "staff" && (
          <div className="card stat-card">
            <div>
              <div className="stat-label">Pending Dues</div>
              <div className="stat-value">
                {loading ? "—" : `₹${stats.pendingBillsAmount}`}
              </div>
            </div>
            <div className="stat-icon">
              <CreditCard size={20} />
            </div>
          </div>
        )}

        <div className="card stat-card">
          <div>
            <div className="stat-label">Active Gate Passes</div>
            <div className="stat-value">{loading ? "—" : stats.activeVisitors}</div>
          </div>
          <div className="stat-icon">
            <ShieldCheck size={20} />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="row-between" style={{ marginBottom: "0.85rem" }}>
            <strong>Latest Announcements</strong>
            <Link to="/announcements" className="muted">
              View all
            </Link>
          </div>
          <div className="stack-sm">
            {notices.length === 0 ? (
              <div className="muted">No announcements yet.</div>
            ) : (
              notices.map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: "0.7rem",
                    borderRadius: "8px",
                    background: "var(--surface-muted)",
                    border: "1px solid var(--border)"
                  }}
                >
                  <div className="row-between">
                    <strong style={{ fontSize: "0.9rem" }}>{n.title}</strong>
                    <StatusBadge value={n.category} />
                  </div>
                  <p className="muted" style={{ marginTop: "0.3rem" }}>
                    {n.content.slice(0, 120)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <WeatherWidget />
      </div>

      <div className="card">
        <div className="row-between" style={{ marginBottom: "0.85rem" }}>
          <strong>Recent Maintenance Complaints</strong>
          <Link to="/complaints" className="muted">
            Manage complaints
          </Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentComplaints.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted">
                    No complaints recorded.
                  </td>
                </tr>
              ) : (
                recentComplaints.map((c) => (
                  <tr key={c._id}>
                    <td>{c.title}</td>
                    <td style={{ textTransform: "capitalize" }}>{c.category}</td>
                    <td>
                      <StatusBadge value={c.priority} />
                    </td>
                    <td>
                      <StatusBadge value={c.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
