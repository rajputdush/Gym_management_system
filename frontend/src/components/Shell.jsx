import { NavLink, useNavigate } from "react-router-dom";
import { Dumbbell, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Shell({ nav, roleLabel, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="flex w-60 shrink-0 flex-col bg-iron-900 text-white/90">
        <div className="flex items-center gap-2.5 border-b border-white/10 px-6 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-primary-600 text-white">
            <Dumbbell size={17} strokeWidth={2.25} />
          </div>
          <div className="leading-none">
            <p className="font-display text-[18px] font-semibold uppercase tracking-wide text-white">Ironclad</p>
            <p className="text-[11px] text-white/40">{roleLabel}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 px-3 py-4">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 border-l-[3px] px-3 py-2 text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? "border-primary-500 bg-white/[0.06] text-white"
                    : "border-transparent text-white/55 hover:border-white/20 hover:bg-white/[0.03] hover:text-white/85"
                }`
              }
            >
              <item.icon size={16} strokeWidth={2} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-3 py-4">
          <div className="mb-2 flex items-center gap-2.5 px-3 py-1.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-600 text-[12px] font-semibold text-white">
              {user?.name?.[0]?.toUpperCase() || "?"}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-medium text-white">{user?.name}</p>
              <p className="truncate text-[11px] capitalize text-white/40">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-[13.5px] font-medium text-white/55 transition-colors hover:bg-white/[0.05] hover:text-primary-300"
          >
            <LogOut size={16} strokeWidth={2} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto px-10 py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
