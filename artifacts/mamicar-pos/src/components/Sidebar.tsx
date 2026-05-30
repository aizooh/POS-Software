import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";

interface NavItem {
  label: string;
  href: string;
  exact?: boolean;
}

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", exact: true },
  { label: "Accessories", href: "/admin/stock?tab=products" },
  { label: "Services", href: "/admin/stock?tab=services" },
  { label: "Reports", href: "/admin/reports" },
  { label: "Staff", href: "/admin/staff" },
];

export default function Sidebar() {
  const [location, navigate] = useLocation();
  const { user, logout } = useAuth();

  function isActive(item: NavItem) {
    const base = item.href.split("?")[0];
    if (item.exact) return location === base || location === "/";
    return location.startsWith(base);
  }

  return (
    <aside className="w-56 min-h-screen bg-sidebar flex flex-col border-r border-sidebar-border shrink-0">
      <div className="px-5 py-5 border-b border-sidebar-border">
        <h1 className="text-lg font-bold text-foreground leading-tight">Mamicar</h1>
        <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mt-0.5">
          Cyber & Accessories
        </p>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-0.5">
        {NAV.map((item) => (
          <button
            key={item.href}
            onClick={() => navigate(item.href.split("?")[0] + (item.href.includes("?") ? "?" + item.href.split("?")[1] : ""))}
            className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive(item)
                ? "bg-primary text-primary-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-sidebar-border space-y-1">
        <div className="px-3 py-2">
          <p className="text-xs font-medium text-foreground truncate">{user?.name}</p>
          <p className="text-[10px] font-mono text-muted-foreground capitalize">{user?.role}</p>
        </div>
        <button
          onClick={logout}
          className="w-full text-left px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
