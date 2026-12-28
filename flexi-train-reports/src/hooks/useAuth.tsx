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
import {
  getMyAccountRole,
  type AccountRole,
  type AccountRoleInfo,
} from "@/services/apiStudentPortalApp";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  identity: UserIdentity | null;
  accountRole: AccountRole;
  isAccountActive: boolean;
  studentAccountInfo: AccountRoleInfo | null;
  roleLoading: boolean;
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
  const [roleInfo, setRoleInfo] = useState<AccountRoleInfo | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const previousUserIdRef = useRef<string | null>(null);

  const resolveRoleForUser = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setRoleInfo(null);
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);
    try {
      const info = await getMyAccountRole();
      if (info) {
        setRoleInfo(info);
      } else {
        const metaRole = nextUser.app_metadata?.role === "student" ? "student" : "trainer";
        setRoleInfo({
          role: metaRole,
          isActive: true,
          alunoId: typeof nextUser.app_metadata?.aluno_id === "string"
            ? nextUser.app_metadata.aluno_id
            : null,
          trainerUserId: typeof nextUser.app_metadata?.trainer_user_id === "string"
            ? nextUser.app_metadata.trainer_user_id
            : metaRole === "trainer"
              ? nextUser.id
              : null,
        });
      }
    } catch (err) {
      console.error("Erro ao verificar papel da conta:", err);
      const metaRole = nextUser.app_metadata?.role === "student" ? "student" : "trainer";
      setRoleInfo({
        role: metaRole,
        isActive: true,
        alunoId: typeof nextUser.app_metadata?.aluno_id === "string"
          ? nextUser.app_metadata.aluno_id
          : null,
        trainerUserId: typeof nextUser.app_metadata?.trainer_user_id === "string"
          ? nextUser.app_metadata.trainer_user_id
          : metaRole === "trainer"
            ? nextUser.id
            : null,
      });
    } finally {
      setRoleLoading(false);
    }
  }, []);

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
        if (initialSession?.user) {
          await resolveRoleForUser(initialSession.user);
        } else {
          setRoleInfo(null);
        }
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
      if (nextSession?.user && (nextUserId !== prevUserId || event === "SIGNED_IN")) {
        void resolveRoleForUser(nextSession.user);
      } else if (!nextSession) {
        setRoleInfo(null);
        setRoleLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [resetClientSessionCache, resolveRoleForUser]);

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
      setRoleInfo(null);
      setRoleLoading(false);
      setSession(null);
    }
  }, [resetClientSessionCache]);

  const user = session?.user ?? null;
  const identity = useMemo(() => getUserDisplayIdentity(user), [user]);
  const accountRole: AccountRole = roleInfo?.role ?? (user?.app_metadata?.role === "student" ? "student" : "trainer");
  const isAccountActive = roleInfo ? roleInfo.isActive : true;

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      identity,
      accountRole,
      isAccountActive,
      studentAccountInfo: roleInfo,
      roleLoading,
      loading,
      isPasswordRecovery,
      clearPasswordRecovery,
      signOut,
    }),
    [
      session,
      user,
      identity,
      accountRole,
      isAccountActive,
      roleInfo,
      roleLoading,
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
