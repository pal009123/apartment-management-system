import { FileQuestion, Lock, ShieldAlert } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const STATUS_META = {
  401: {
    code: 401,
    label: "Unauthorized",
    heading: "Authentication Required",
    description:
      "You must be signed in with a valid account to access this route.",
    icon: Lock,
    badgeClass: "badge-warning"
  },
  403: {
    code: 403,
    label: "Forbidden",
    heading: "Access Denied",
    description:
      "Your current account role does not have permission to view this page.",
    icon: ShieldAlert,
    badgeClass: "badge-danger"
  },
  404: {
    code: 404,
    label: "Not Found",
    heading: "Page Not Found",
    description:
      "The requested path does not exist in Skyline Residency Portal.",
    icon: FileQuestion,
    badgeClass: "badge-info"
  }
};

export default function StatusPage({
  statusCode = 404,
  attemptedPath,
  userRole,
  requiredRoles
}) {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const meta = STATUS_META[statusCode] || STATUS_META[404];
  const Icon = meta.icon;
  const targetPath = attemptedPath || location.pathname;

  return (
    <div className="status-page">
      <div className="status-card">
        <div className="status-icon-wrap">
          <Icon size={28} />
        </div>

        <span className={`badge ${meta.badgeClass}`} style={{ fontSize: "0.82rem" }}>
          HTTP {meta.code} • {meta.label}
        </span>

        <h1 className="status-code-title">
          {meta.code} — {meta.heading}
        </h1>
        <p className="muted" style={{ maxWidth: "420px", margin: "0 auto" }}>
          {meta.description}
        </p>

        <div className="status-details">
          <div>
            <strong>Requested Path:</strong> <code>{targetPath}</code>
          </div>
          {statusCode === 403 && userRole && (
            <div>
              <strong>Your Role:</strong> <code>{userRole}</code>
              {requiredRoles?.length ? (
                <>
                  {" "}• <strong>Required:</strong>{" "}
                  <code>{requiredRoles.join(", ")}</code>
                </>
              ) : null}
            </div>
          )}
        </div>

        <div className="row-gap" style={{ justifyContent: "center", marginTop: "1.25rem" }}>
          {statusCode === 401 ? (
            <>
              <Link
                to="/login"
                state={{ from: targetPath }}
                className="btn btn-primary"
              >
                Sign In to Continue
              </Link>
              <Link to="/register" className="btn btn-secondary">
                Register Resident
              </Link>
            </>
          ) : isAuthenticated ? (
            <Link to="/" className="btn btn-primary">
              Back to Dashboard
            </Link>
          ) : (
            <Link to="/login" className="btn btn-primary">
              Go to Sign In
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
