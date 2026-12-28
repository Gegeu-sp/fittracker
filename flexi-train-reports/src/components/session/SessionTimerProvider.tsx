import { useCallback, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useSessionTimers, type SessionTimerSnapshot } from "@/hooks/useSessionTimers";
import {
  SessionTimerActionsContext,
  SessionTimerStateContext,
  type SessionTimerActionsValue,
  type SessionTimerStateValue,
} from "@/hooks/useSessionTimerContext";

interface SessionTimerProviderProps {
  children: ReactNode;
  elapsedSecondsRef: MutableRefObject<number>;
  timerSnapshotRef: MutableRefObject<SessionTimerSnapshot>;
  initialSnapshot?: Partial<SessionTimerSnapshot> | null;
  onSnapshotChange?: (snapshot: SessionTimerSnapshot) => void;
}

const SessionTimerProvider = ({
  children,
  elapsedSecondsRef,
  timerSnapshotRef,
  initialSnapshot,
  onSnapshotChange,
}: SessionTimerProviderProps) => {
  const timers = useSessionTimers(60, initialSnapshot);
  const { getTimerSnapshot, session, rest } = timers;

  // Refs para manter callbacks de ações com identidade 100% estável
  // evitando qualquer re-render no Textarea do Parser a cada tick de 250ms.
  const restStartRef = useRef(rest.start);
  const restConfiguredRef = useRef(rest.configuredSeconds);
  const sessionResetRef = useRef(session.reset);
  const restResetRef = useRef(rest.reset);

  restStartRef.current = rest.start;
  restConfiguredRef.current = rest.configuredSeconds;
  sessionResetRef.current = session.reset;
  restResetRef.current = rest.reset;

  const snapshot = getTimerSnapshot();

  useEffect(() => {
    elapsedSecondsRef.current = session.elapsedSeconds;
  }, [session.elapsedSeconds, elapsedSecondsRef]);

  useEffect(() => {
    const nextSnapshot = getTimerSnapshot();
    timerSnapshotRef.current = nextSnapshot;
    onSnapshotChange?.(nextSnapshot);
  }, [
    session.isRunning,
    session.elapsedSeconds,
    rest.configuredSeconds,
    rest.remainingSeconds,
    rest.status,
    getTimerSnapshot,
    timerSnapshotRef,
    onSnapshotChange,
  ]);

  const triggerAutoRest = useCallback(() => {
    restStartRef.current(restConfiguredRef.current);
  }, []);

  const resetAllTimers = useCallback(() => {
    sessionResetRef.current();
    restResetRef.current();
    elapsedSecondsRef.current = 0;
  }, [elapsedSecondsRef]);

  const actionsValue = useMemo<SessionTimerActionsValue>(
    () => ({
      triggerAutoRest,
      resetAllTimers,
    }),
    [triggerAutoRest, resetAllTimers],
  );

  const stateValue = useMemo<SessionTimerStateValue>(
    () => ({
      ...timers,
      snapshot,
    }),
    [timers, snapshot],
  );

  return (
    <SessionTimerActionsContext.Provider value={actionsValue}>
      <SessionTimerStateContext.Provider value={stateValue}>
        {children}
      </SessionTimerStateContext.Provider>
    </SessionTimerActionsContext.Provider>
  );
};

export default SessionTimerProvider;
