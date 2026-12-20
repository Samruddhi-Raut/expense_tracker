import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./AppShell.css";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/expenses", label: "Expenses", end: true },
  { to: "/expenses/new", label: "Add expense", end: true },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="shell">
      <aside className="shell-nav" aria-label="Primary">
        <div className="shell-nav-top">
          <div className="shell-brand">Kharcha</div>
          <nav className="shell-links">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? "shell-link active" : "shell-link"
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="shell-user">
          <span className="shell-user-name" title={user?.name || ""}>
            {user?.name}
          </span>
          <button type="button" className="btn btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="shell-content">
        <Outlet />
      </main>
    </div>
  );
}
