import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { signOutAccount } from "@/services/apiAuth";
import {
  clearTransientAuthStorage,
  getUserDisplayIdentity,
  type UserIdentity,
} from "@/lib/authValidation";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  identity: UserIdentity | null;
  loading: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const previousUserIdRef = useRef<string | null>(null);

  const resetClientSessionCache = useCallback(() => {
    queryClient.clear();
    clearTransientAuthStorage();
  }, [queryClient]);

  useEffect(() => {
    let mounted = true;

    const loadInitialSession = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        previousUserIdRef.current = initialSession?.user?.id ?? null;
        setSession(initialSession);
      } catch (error) {
        console.error("Erro ao verificar sessão:", error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      const prevUserId = previousUserIdRef.current;
      const nextUserId = nextSession?.user?.id ?? null;

      if (
        event === "SIGNED_OUT" ||
        (prevUserId !== null && nextUserId !== prevUserId) ||
        (prevUserId !== null && nextUserId === null)
      ) {
        resetClientSessionCache();
      }

      if (event === "PASSWORD_RECOVERY") {
        setIsPasswordRecovery(true);
      } else if (event === "SIGNED_OUT") {
        setIsPasswordRecovery(false);
      }

      previousUserIdRef.current = nextUserId;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [resetClientSessionCache]);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await signOutAccount();
    } finally {
      resetClientSessionCache();
      previousUserIdRef.current = null;
      setIsPasswordRecovery(false);
      setSession(null);
    }
  }, [resetClientSessionCache]);

  const user = session?.user ?? null;
  const identity = useMemo(() => getUserDisplayIdentity(user), [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      identity,
      loading,
      isPasswordRecovery,
      clearPasswordRecovery,
      signOut,
    }),
    [
      session,
      user,
      identity,
      loading,
      isPasswordRecovery,
      clearPasswordRecovery,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser utilizado dentro de AuthProvider.");
  }
  return context;
}
