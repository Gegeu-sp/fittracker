import { createContext, useContext } from "react";
import type { SessionTimerSnapshot, useSessionTimers } from "@/hooks/useSessionTimers";

export type SessionTimerStateValue = ReturnType<typeof useSessionTimers> & {
  snapshot: SessionTimerSnapshot;
};

export interface SessionTimerActionsValue {
  triggerAutoRest: () => void;
  resetAllTimers: () => void;
}

export const SessionTimerStateContext = createContext<SessionTimerStateValue | null>(null);
export const SessionTimerActionsContext = createContext<SessionTimerActionsValue | null>(null);

export function useSessionTimerState(): SessionTimerStateValue {
  const ctx = useContext(SessionTimerStateContext);
  if (!ctx) {
    throw new Error("useSessionTimerState deve ser usado dentro de SessionTimerProvider.");
  }
  return ctx;
}

export function useSessionTimerActions(): SessionTimerActionsValue {
  const ctx = useContext(SessionTimerActionsContext);
  if (!ctx) {
    throw new Error("useSessionTimerActions deve ser usado dentro de SessionTimerProvider.");
  }
  return ctx;
}
