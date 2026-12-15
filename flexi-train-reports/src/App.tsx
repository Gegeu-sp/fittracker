import { useState } from "react";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import Login from "./components/Login";
import ResetPassword from "./components/ResetPassword";
import type { AuthViewMode } from "./lib/authValidation";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppSidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import StudentList from "./components/StudentList";
import StudentDetails from "./components/StudentDetails";
import WorkoutParser from "./components/WorkoutParser";
import WorkoutSession from "./components/WorkoutSession";
import WorkoutHistory from "./components/WorkoutHistory";
import WorkoutReports from "./components/WorkoutReports";
import Settings from "./components/Settings";
import ParserEquivalenceTester from "./components/dev/ParserEquivalenceTester";
import NotFound from "./pages/NotFound";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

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
    identity,
    loading,
    isPasswordRecovery,
    clearPasswordRecovery,
    signOut,
  } = useAuth();
  const [authViewMode, setAuthViewMode] = useState<AuthViewMode>("login");
  const [authBannerError, setAuthBannerError] = useState<string | null>(null);
  const [isResetRoute, setIsResetRoute] = useState(
    () => window.location.pathname === "/reset-password",
  );

  // Renderização Condicional - GATEKEEPER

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
  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#0a0a0a] text-white">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-[#ff8c00] border-t-transparent animate-spin"></div>
          <p className="text-sm text-gray-400 font-montserrat">Carregando sistema...</p>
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

  // Estado 3: Autenticado (App Protegido)
  return (
    <>
      <ConnectionStatus />
      <BrowserRouter>
        <SidebarProvider defaultOpen={true}>
          <div className="min-h-screen flex w-full bg-background relative">
            <AppSidebar />

            <div className="flex-1 flex flex-col min-w-0 relative">
              {/* Cabeçalho compacto mobile com gatilho visível do menu lateral e conta ativa */}
              <header className="md:hidden sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-border bg-background/95 backdrop-blur px-4 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <SidebarTrigger aria-label="Abrir menu lateral" />
                  <div className="min-w-0">
                    <span className="block font-bold text-sm text-foreground truncate">
                      FitTracker Pro
                    </span>
                    {identity && (
                      <span className="block text-[11px] text-muted-foreground truncate">
                        {identity.email || identity.displayName}
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    await signOut();
                  }}
                  className="flex items-center gap-1.5 shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </Button>
              </header>

              {/* Botão de Logout em Desktop */}
              <div className="hidden md:block absolute top-4 right-4 z-50">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    await signOut();
                  }}
                  className="flex items-center gap-2 shadow-lg hover:bg-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </Button>
              </div>

              <main className="flex-1 overflow-auto">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/students" element={<StudentList />} />
                  <Route path="/students/:id" element={<StudentDetails />} />
                  <Route path="/session" element={<WorkoutSession />} />
                  <Route path="/parser" element={<WorkoutParser />} />
                  <Route path="/dev/parser-tester" element={<ParserEquivalenceTester />} />
                  <Route path="/workouts" element={<WorkoutHistory />} />
                  <Route path="/reports" element={<WorkoutReports />} />
                  <Route path="/settings" element={<Settings />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
            </div>
          </div>
        </SidebarProvider>
      </BrowserRouter>
    </>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AppContent />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
