import { NavLink, Outlet } from "react-router-dom";
import "./AppShell.css";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/expenses", label: "Expenses" },
  { to: "/login", label: "Sign in" },
  { to: "/register", label: "Register" },
];

export default function AppShell() {
  return (
    <div className="shell">
      <aside className="shell-nav" aria-label="Primary">
        <div className="shell-brand">Kharcha</div>
        <nav className="shell-links">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? "shell-link active" : "shell-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="shell-content">
        <Outlet />
      </main>
    </div>
  );
}
