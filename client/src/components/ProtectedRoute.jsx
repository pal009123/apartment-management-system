import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import StatusPage from "../pages/StatusPage";

export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="status-page">
        <div className="status-card">
          <p className="muted">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Root path lands cleanly on Login; deep protected paths explicitly show 401 Unauthorized.
    if (location.pathname === "/") {
      return <Navigate to="/login" replace />;
    }
    return <StatusPage statusCode={401} attemptedPath={location.pathname} />;
  }

  if (roles && !roles.includes(user?.role)) {
    return (
      <StatusPage
        statusCode={403}
        attemptedPath={location.pathname}
        userRole={user?.role}
        requiredRoles={roles}
      />
    );
  }

  return children;
}
