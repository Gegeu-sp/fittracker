import { useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, Home, Menu, Timer, Users } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Início", path: "/", icon: Home, exact: true },
  { label: "Alunos", path: "/students", icon: Users, exact: false },
  { label: "Sessão", path: "/session", icon: Timer, exact: false },
  { label: "Agenda", path: "/schedule", icon: CalendarDays, exact: false },
] as const;

const MobileBottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { setOpenMobile } = useSidebar();

  return (
    <nav
      aria-label="Navegação rápida mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-border/80 bg-card/95 backdrop-blur-md flex items-center justify-around px-1"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {NAV_ITEMS.map((item) => {
        const isActive = item.exact
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path);
        const Icon = item.icon;
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => navigate(item.path)}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 h-full rounded-lg transition-colors",
              isActive
                ? "text-primary font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn("h-5 w-5", isActive && "scale-105")} />
            <span className="text-[11px] leading-tight">{item.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => setOpenMobile(true)}
        className="flex flex-1 flex-col items-center justify-center gap-0.5 h-full rounded-lg text-muted-foreground hover:text-foreground transition-colors"
      >
        <Menu className="h-5 w-5" />
        <span className="text-[11px] leading-tight">Menu</span>
      </button>
    </nav>
  );
};

export default MobileBottomNav;
