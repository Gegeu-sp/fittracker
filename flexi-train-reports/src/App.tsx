import { useState } from "react";
import { ThemeProvider } from "next-themes";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import Login from "./components/Login";
import ResetPassword from "./components/ResetPassword";
import type { AuthViewMode } from "./lib/authValidation";
import { DEFAULT_THEME_MODE, THEME_STORAGE_KEY } from "./lib/themePreferences";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppSidebar from "./components/Sidebar";
import AppHeader from "./components/AppHeader";
import MobileBottomNav from "./components/MobileBottomNav";
import Dashboard from "./components/Dashboard";
import StudentList from "./components/StudentList";
import StudentDetails from "./components/StudentDetails";
import WorkoutParser from "./components/WorkoutParser";
import WorkoutSession from "./components/WorkoutSession";
import WorkoutHistory from "./components/WorkoutHistory";
import WorkoutReports from "./components/WorkoutReports";
import Settings from "./components/Settings";
import TemplatesAndCatalogPage from "./components/TemplatesAndCatalogPage";
import SchedulePage from "./components/SchedulePage";
import FinancePage from "./components/FinancePage";
import PublicStudentPortalPage from "./components/PublicStudentPortalPage";
import StudentAppShell from "./components/student-app/StudentAppShell";
import BluetoothHeartRateProvider from "./components/session/BluetoothHeartRateProvider";
import ParserEquivalenceTester from "./components/dev/ParserEquivalenceTester";
import NotFound from "./pages/NotFound";

import ConnectionStatus from "./components/ConnectionStatus";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 0,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const AppContent = () => {
  const {
    session,
    loading,
    roleLoading,
    accountRole,
    isAccountActive,
    signOut,
    isPasswordRecovery,
    clearPasswordRecovery,
  } = useAuth();
  const [authViewMode, setAuthViewMode] = useState<AuthViewMode>("login");
  const [authBannerError, setAuthBannerError] = useState<string | null>(null);
  const [isResetRoute, setIsResetRoute] = useState(
    () => window.location.pathname === "/reset-password",
  );

  // Renderização Condicional - GATEKEEPER

  // Estado 0: Portal Público Somente-Leitura do Aluno (/portal/:token) — SEM login e SEM esperar auth
  const portalMatch = window.location.pathname.match(/^\/portal\/([^/]+)\/?$/);
  if (portalMatch) {
    return <PublicStudentPortalPage token={decodeURIComponent(portalMatch[1])} />;
  }

  // Estado 1: Recuperação de Senha (/reset-password ou evento PASSWORD_RECOVERY)
  if (isPasswordRecovery || isResetRoute) {
    return (
      <ResetPassword
        onRequestNewLink={(errorMessage) => {
          window.history.replaceState({}, document.title, "/");
          setIsResetRoute(false);
          clearPasswordRecovery();
          setAuthBannerError(errorMessage || null);
          setAuthViewMode("forgot");
        }}
        onBackToLogin={() => {
          window.history.replaceState({}, document.title, "/");
          setIsResetRoute(false);
          clearPasswordRecovery();
          setAuthBannerError(null);
          setAuthViewMode("login");
        }}
        onCompleted={() => {
          window.history.replaceState({}, document.title, "/");
          setIsResetRoute(false);
          setAuthBannerError(null);
          setAuthViewMode("login");
        }}
      />
    );
  }

  // Estado 2: Carregando (Bloqueio Total)
  if (loading || (session && roleLoading)) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-subtle-gradient text-foreground">
        <div className="flex flex-col items-center gap-4">
          <div className="h-11 w-11 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-muted-foreground font-montserrat">
            Carregando sistema...
          </p>
        </div>
      </div>
    );
  }

  // Estado 3: Não Autenticado (Login / Criar conta / Esqueci minha senha)
  if (!session) {
    return (
      <Login
        initialMode={authViewMode}
        initialBannerError={authBannerError}
      />
    );
  }

  // Estado 3.5: Isolamento estrito para contas de aluno
  if (accountRole === "student") {
    if (!isAccountActive) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-subtle-gradient p-6">
          <div className="max-w-md w-full rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-card">
            <h1 className="text-xl font-bold text-foreground">Acesso desativado</h1>
            <p className="text-sm text-muted-foreground">
              Seu acesso ao aplicativo foi temporariamente bloqueado. Entre em contato com seu personal trainer para reativá-lo.
            </p>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Sair da conta
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        <ConnectionStatus />
        <StudentAppShell />
      </>
    );
  }

  // Estado 3: Autenticado (App Protegido)
  return (
    <BluetoothHeartRateProvider>
      <ConnectionStatus />
      <BrowserRouter>
        <SidebarProvider defaultOpen={true}>
          <div className="min-h-screen flex w-full bg-background relative">
            <AppSidebar />

            <div className="flex-1 flex flex-col min-w-0 relative">
              <AppHeader />

              <main className="flex-1 overflow-y-auto overflow-x-hidden pb-16 md:pb-0">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/students" element={<StudentList />} />
                  <Route path="/students/:id" element={<StudentDetails />} />
                  <Route path="/session" element={<WorkoutSession />} />
                  <Route path="/parser" element={<WorkoutParser />} />
                  <Route path="/templates" element={<TemplatesAndCatalogPage />} />
                  <Route path="/schedule" element={<SchedulePage />} />
                  <Route path="/finance" element={<FinancePage />} />
                  {import.meta.env.DEV && (
                    <Route path="/dev/parser-tester" element={<ParserEquivalenceTester />} />
                  )}
                  <Route path="/workouts" element={<WorkoutHistory />} />
                  <Route path="/reports" element={<WorkoutReports />} />
                  <Route path="/settings" element={<Settings />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
            </div>
          </div>
          <MobileBottomNav />
        </SidebarProvider>
      </BrowserRouter>
    </BluetoothHeartRateProvider>
  );
};

const App = () => {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme={DEFAULT_THEME_MODE}
      enableSystem
      storageKey={THEME_STORAGE_KEY}
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <AppContent />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;
