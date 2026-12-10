import {
  Building2,
  CalendarCheck,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Megaphone,
  ShieldCheck,
  UserCircle,
  Users,
  Wrench
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import NotificationBell from "./NotificationBell";
import StatusBadge from "./StatusBadge";

export default function Layout() {
  const { user, logout } = useAuth();
  const { liveBanner } = useNotifications();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const navItems = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "staff", "resident"] },
    { to: "/apartments", label: "Apartments", icon: Building2, roles: ["admin", "staff", "resident"] },
    { to: "/complaints", label: "Complaints", icon: Wrench, roles: ["admin", "staff", "resident"] },
    { to: "/bills", label: "Maintenance Bills", icon: CreditCard, roles: ["admin", "resident"] },
    { to: "/visitors", label: "Visitor Gate", icon: ShieldCheck, roles: ["admin", "staff", "resident"] },
    { to: "/amenities", label: "Amenities", icon: CalendarCheck, roles: ["admin", "staff", "resident"] },
    { to: "/announcements", label: "Announcements", icon: Megaphone, roles: ["admin", "staff", "resident"] },
    { to: "/users", label: "RBAC Users", icon: Users, roles: ["admin"] },
    { to: "/profile", label: "Profile & API", icon: UserCircle, roles: ["admin", "staff", "resident"] }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Building2 size={20} />
          </div>
          <div>
            <div className="brand-title">Skyline Residency</div>
            <div className="brand-sub">Apartment Portal</div>
          </div>
        </div>

        <nav className="nav-links">
          {navItems
            .filter((item) => item.roles.includes(user?.role))
            .map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: "0.82rem", color: "#e2e8f0" }}>
            {user?.name}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
            style={{ width: "100%" }}
          >
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <StatusBadge value={user?.role} />
            {user?.apartment && (
              <span className="muted">
                Unit {user.apartment.block}-{user.apartment.unitNumber}
              </span>
            )}
          </div>

          <div className="topbar-right">
            <NotificationBell />
            <span style={{ fontSize: "0.86rem", fontWeight: 600 }}>{user?.name}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-signout"
              onClick={handleLogout}
              title="Sign out"
            >
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <main className="page-content">
          {liveBanner && (
            <div className="alert alert-success">
              <strong>{liveBanner.title}:</strong> {liveBanner.message}
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
