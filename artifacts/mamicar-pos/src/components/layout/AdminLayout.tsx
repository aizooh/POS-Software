import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { LayoutDashboard, Package, Monitor, FileText, Users, LogOut } from "lucide-react";

export function AdminLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user || user.role !== "admin") {
    return null; // Will be handled by route guard
  }

  const navItems = [
    { href: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/admin/stock?tab=products", icon: Package, label: "Accessories" },
    { href: "/admin/stock?tab=services", icon: Monitor, label: "Services" },
    { href: "/admin/reports", icon: FileText, label: "Reports" },
    { href: "/admin/staff", icon: Users, label: "Staff" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary text-white flex items-center justify-center font-bold text-xl rounded">
              M
            </div>
            <span className="font-bold tracking-widest text-lg">MAMICAR</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const itemPath = item.href.split("?")[0];
            const itemParam = new URLSearchParams(item.href.split("?")[1] ?? "").get("tab");
            const fullSearch = typeof window !== "undefined" ? window.location.search : "";
            const currentTab = new URLSearchParams(fullSearch).get("tab");
            const isActive = itemParam
              ? location === itemPath && currentTab === itemParam
              : location === itemPath;
            const Icon = item.icon;
            
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border mt-auto">
          <div className="mb-4 px-4">
            <p className="text-sm text-muted-foreground">Signed in as Admin</p>
            <p className="font-medium">{user.name}</p>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-muted rounded-md transition-colors font-medium"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
