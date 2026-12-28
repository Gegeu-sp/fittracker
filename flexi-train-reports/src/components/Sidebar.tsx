import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  Users,
  Brain,
  FileText,
  Settings,
  Dumbbell,
  TrendingUp,
  Target,
  Timer,
  User,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { useMetrics } from "@/hooks/useMetrics";
import { useAuth } from "@/hooks/useAuth";

const menuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: LayoutDashboard,
    description: "Visão geral do sistema",
  },
  {
    title: "Alunos",
    url: "/students",
    icon: Users,
    description: "Gerenciar alunos",
  },
  {
    title: "Sessão de Treino",
    url: "/session",
    icon: Timer,
    description: "Controle ao vivo da aula",
  },
  {
    title: "Parser de Treinos",
    url: "/parser",
    icon: Brain,
    description: "Processar descrições",
  },
  {
    title: "Modelos & Catálogo",
    url: "/templates",
    icon: BookOpen,
    description: "Fichas e exercícios",
  },
  {
    title: "Agenda",
    url: "/schedule",
    icon: CalendarDays,
    description: "Aulas e presença",
  },
  {
    title: "Financeiro",
    url: "/finance",
    icon: Wallet,
    description: "Planos e mensalidades",
  },
  {
    title: "Histórico",
    url: "/workouts",
    icon: FileText,
    description: "Treinos registrados",
  },
  {
    title: "Relatórios",
    url: "/reports",
    icon: TrendingUp,
    description: "Gerar relatórios",
  },
  {
    title: "Configurações",
    url: "/settings",
    icon: Settings,
    description: "Configurações do sistema",
  },
];

const AppSidebar = () => {
  const { isMobile, setOpenMobile } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;
  const {
    activeStudents,
    sessionsLast7Days,
    attentionStudentCount,
    loading,
  } = useMetrics();
  const { identity } = useAuth();

  const isActive = (path: string) => {
    if (path === "/") {
      return currentPath === "/";
    }
    return currentPath.startsWith(path);
  };

  const getNavClasses = (path: string) => {
    const baseClasses =
      "flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 hover:bg-sidebar-accent w-full group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-0 group-data-[collapsible=icon]:h-9 group-data-[collapsible=icon]:w-9";
    const activeClasses = isActive(path)
      ? "bg-primary/15 text-primary font-semibold border border-primary/25 shadow-sm hover:bg-primary/20 hover:text-primary"
      : "text-sidebar-foreground/85 hover:text-sidebar-accent-foreground border border-transparent";

    return `${baseClasses} ${activeClasses}`;
  };

  const handleNavClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar" collapsible="icon">
      {/* Header */}
      <SidebarHeader className="p-4 border-b border-sidebar-border group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
          <div className="p-2 bg-fitness-gradient rounded-xl shadow-sm shrink-0">
            <Dumbbell className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <h2 className="text-lg font-bold text-sidebar-foreground truncate">FitTracker</h2>
            <p className="text-xs text-sidebar-foreground/60 truncate">Pro System</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-3 group-data-[collapsible=icon]:px-1.5 group-data-[collapsible=icon]:py-3">
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="text-sidebar-foreground/80 mb-2 px-2 group-data-[collapsible=icon]:hidden">
            Menu Principal
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5">
              {menuItems.map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.title}
                      className="h-auto min-h-[48px] p-0 group-data-[collapsible=icon]:!size-9 group-data-[collapsible=icon]:!min-h-0 group-data-[collapsible=icon]:!p-0 group-data-[collapsible=icon]:mx-auto"
                    >
                      <NavLink
                        to={item.url}
                        onClick={handleNavClick}
                        className={getNavClasses(item.url)}
                        aria-label={item.title}
                      >
                        <item.icon className="h-5 w-5 flex-shrink-0" />
                        <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                          <div className="font-medium leading-tight truncate">{item.title}</div>
                          <div className="text-xs opacity-70 leading-tight truncate mt-0.5">
                            {item.description}
                          </div>
                        </div>
                        {active && (
                          <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 group-data-[collapsible=icon]:hidden" />
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Quick Stats */}
        <SidebarGroup className="mt-6 p-0 group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel className="text-sidebar-foreground/80 mb-2 px-2">
            Resumo Rápido
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="space-y-3">
              <div className="bg-sidebar-accent/20 p-3 rounded-lg border border-sidebar-border">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="h-4 w-4 text-primary flex-shrink-0" />
                  <span className="text-sm font-medium text-sidebar-foreground min-w-0 truncate">
                    Alunos Ativos
                  </span>
                </div>
                <div className="text-xl font-bold text-primary metric-number">
                  {loading ? "..." : activeStudents}
                </div>
              </div>

              <div className="bg-sidebar-accent/35 p-3 rounded-xl border border-sidebar-border">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="h-4 w-4 text-primary flex-shrink-0" />
                  <span className="text-sm font-medium text-sidebar-foreground min-w-0 truncate">
                    Aulas (7 dias)
                  </span>
                </div>
                <div className="text-xl font-bold text-primary metric-number">
                  {loading ? "..." : sessionsLast7Days}
                </div>
                <div className="text-xs text-sidebar-foreground/60">sessões</div>
              </div>

              <div className="bg-sidebar-accent/35 p-3 rounded-xl border border-sidebar-border">
                <div className="flex items-center gap-2 mb-1">
                  <ShieldAlert className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  <span className="text-sm font-medium text-sidebar-foreground min-w-0 truncate">
                    Em Atenção
                  </span>
                </div>
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400 metric-number">
                  {loading ? "..." : attentionStudentCount}
                </div>
                <div className="text-xs text-sidebar-foreground/60">
                  {attentionStudentCount > 0 ? "alunos ativos" : "tudo em dia"}
                </div>
              </div>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="border-t border-sidebar-border p-3 mt-auto group-data-[collapsible=icon]:p-1.5">
        {identity && (
          <div
            title={`${identity.displayName}${identity.email ? ` (${identity.email})` : ""}`}
            className="flex items-center gap-2.5 rounded-lg border border-sidebar-border bg-sidebar-accent/25 p-2 mb-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1.5"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">
                {identity.displayName}
              </p>
              {identity.email && (
                <p className="text-[11px] text-sidebar-foreground/60 truncate">
                  {identity.email}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="text-center mb-3 group-data-[collapsible=icon]:hidden">
          <p className="text-xs text-sidebar-foreground/60">FitTracker Pro v1.0</p>
          <p className="text-xs text-sidebar-foreground/40 mt-1">Sistema Personal Trainer</p>
        </div>

        <SidebarTrigger
          aria-label="Alternar barra lateral"
          title="Recolher ou expandir menu (Ctrl+B)"
          className="w-full bg-sidebar-accent hover:bg-sidebar-accent/80 text-sidebar-accent-foreground border-sidebar-border"
        />
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
