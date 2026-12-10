import { Building2 } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@skyline.com", password: "Skyline@123" },
  { label: "Staff", email: "staff@skyline.com", password: "Skyline@123" },
  { label: "Resident (A-101)", email: "aarav@skyline.com", password: "Skyline@123" }
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = location.state?.from;
  const blockedRedirects = ["/login", "/register", "/unauthorized", "/forbidden"];
  const redirectTarget =
    rawFrom && !blockedRedirects.includes(rawFrom) ? rawFrom : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to sign in");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="row-gap" style={{ marginBottom: "1rem" }}>
          <div className="brand-icon">
            <Building2 size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Skyline Residency</h1>
            <p className="muted">Apartment Management System</p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Email</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@skyline.com"
              required
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "0.4rem" }}
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="demo-box">
          <div style={{ fontSize: "0.78rem", fontWeight: 600 }}>Quick Fill Demo Accounts</div>
          <div className="demo-buttons">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="muted" style={{ marginTop: "1rem", textAlign: "center" }}>
          New resident?{" "}
          <Link to="/register" style={{ color: "var(--primary)", fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
