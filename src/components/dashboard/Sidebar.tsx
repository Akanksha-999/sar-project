import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Satellite, Map, AlertTriangle, BarChart3, Settings, LogOut, Shield, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/dashboard", icon: BarChart3, label: "Overview", end: true },
  { to: "/dashboard/map", icon: Map, label: "Map & Analysis" },
  { to: "/dashboard/alerts", icon: AlertTriangle, label: "Alerts" },
  { to: "/dashboard/regions", icon: Shield, label: "Protected Regions" },
  { to: "/dashboard/new-scan", icon: Plus, label: "New Scan" },
];

export default function DashboardSidebar() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <aside className="w-64 h-screen bg-card border-r border-border flex flex-col shrink-0">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <Satellite className="h-7 w-7 text-primary" />
          <span className="text-lg font-bold tracking-tight text-foreground">SARVIGYAN</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">SAR Change Detection System</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                isActive
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors w-full"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
