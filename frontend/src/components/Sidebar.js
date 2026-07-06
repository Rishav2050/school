import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/App";
import { LayoutDashboard, Users, GraduationCap, BookOpen, CalendarCheck, FileSpreadsheet, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const navItems = [
  { path: "/", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/students", icon: Users, label: "Students" },
  { path: "/teachers", icon: GraduationCap, label: "Teachers" },
  { path: "/classes", icon: BookOpen, label: "Classes" },
  { path: "/attendance", icon: CalendarCheck, label: "Attendance" },
  { path: "/grades", icon: FileSpreadsheet, label: "Grades" },
];

export default function Sidebar() {
  const { logout, username } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-slate-200 bg-white" data-testid="sidebar">
      <div className="flex h-full flex-col">
        <div className="border-b border-slate-200 p-6">
          <h2 className="text-2xl font-bold font-heading text-slate-900">Academia</h2>
          <p className="text-sm text-slate-500 mt-1">Admin Panel</p>
        </div>
        
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                data-testid={`nav-${item.label.toLowerCase()}`}
                className={({ isActive }) =>
                  isActive
                    ? "flex items-center gap-3 rounded-lg px-3 py-2 bg-slate-100 text-slate-900 font-medium"
                    : "flex items-center gap-3 rounded-lg px-3 py-2 text-slate-500 transition-all hover:text-slate-900 hover:bg-slate-100"
                }
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="px-3 py-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Logged in as</p>
            <p className="text-sm font-medium text-slate-700 mt-1">{username}</p>
          </div>
          <Button
            onClick={handleLogout}
            data-testid="logout-button"
            variant="ghost"
            className="w-full justify-start text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Logout
          </Button>
        </div>
      </div>
    </aside>
  );
}