import { LogOut, User } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SidebarTrigger } from "@/components/ui/sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { resolveRouteMeta } from "@/lib/themePreferences";

export default function AppHeader() {
  const location = useLocation();
  const { identity, signOut } = useAuth();
  const routeMeta = resolveRouteMeta(location.pathname);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/75 bg-background/85 px-3 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <SidebarTrigger
          aria-label="Alternar menu lateral"
          className="h-8 w-8 shrink-0 rounded-lg border border-border/70 bg-card/70 hover:bg-muted"
        />
        <div className="hidden sm:block h-5 w-px bg-border/80" aria-hidden="true" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-foreground sm:text-base">
              {routeMeta.title}
            </h2>
            {routeMeta.badge && (
              <Badge
                variant="secondary"
                className="hidden sm:inline-flex border border-primary/25 bg-primary/10 px-2 py-0 text-[10px] font-semibold uppercase tracking-wide text-primary"
              >
                {routeMeta.badge}
              </Badge>
            )}
          </div>
          <p className="hidden md:block truncate text-xs text-muted-foreground">
            {routeMeta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {identity && (
          <div
            className="hidden lg:flex max-w-[220px] items-center gap-1.5 rounded-lg border border-border/75 bg-card/70 px-2.5 py-1 text-xs text-muted-foreground"
            title={identity.email || identity.displayName}
          >
            <User className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate font-medium text-foreground">
              {identity.displayName || identity.email}
            </span>
          </div>
        )}

        <ThemeToggle variant="compact" align="end" />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={async () => {
            await signOut();
          }}
          aria-label="Sair da conta"
          className="h-8 gap-1.5 rounded-lg border-destructive/30 bg-destructive/10 px-2.5 text-xs font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden xs:inline sm:inline">Sair</span>
        </Button>
      </div>
    </header>
  );
}
