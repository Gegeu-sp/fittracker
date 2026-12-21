import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import {
  adjustRestDuration,
  formatRestTime,
  formatSessionElapsed,
  parseRestDurationInput,
} from "@/lib/sessionTimers";

export type RestTimerStatus = "idle" | "running" | "paused" | "finished";

export interface SessionTimerSnapshot {
  sessionBaseMs: number;
  sessionStartedAtMs: number | null;
  configuredRestSeconds: number;
  restEndAtMs: number | null;
  restRemainingSeconds: number;
  restStatus: RestTimerStatus;
}

function playRestFinishedBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const playTone = (startOffset: number, frequency: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + 0.24);
    };

    playTone(0, 880);
    playTone(0.28, 1046.5);
    setTimeout(() => {
      ctx.close().catch(() => {
        /* noop */
      });
    }, 900);
  } catch {
    // Web Audio indisponível ou bloqueado pelo navegador; alerta visual segue normalmente.
  }
}

function triggerRestFinishedVibration(): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([150, 80, 150]);
    }
  } catch {
    // Vibração indisponível no dispositivo/navegador.
  }
}

function computeInitialElapsedSeconds(initial?: Partial<SessionTimerSnapshot>): number {
  if (!initial) return 0;
  const baseMs = typeof initial.sessionBaseMs === "number" && initial.sessionBaseMs >= 0 ? initial.sessionBaseMs : 0;
  const startedAt = typeof initial.sessionStartedAtMs === "number" ? initial.sessionStartedAtMs : null;
  const totalMs = startedAt !== null ? baseMs + Math.max(0, Date.now() - startedAt) : baseMs;
  return Math.floor(totalMs / 1000);
}

function computeInitialRestState(
  initialRestSeconds: number,
  initial?: Partial<SessionTimerSnapshot>,
): { configured: number; remaining: number; status: RestTimerStatus; endAtMs: number | null } {
  const configured =
    typeof initial?.configuredRestSeconds === "number" && initial.configuredRestSeconds > 0
      ? initial.configuredRestSeconds
      : initialRestSeconds;
  const status: RestTimerStatus = initial?.restStatus ?? "idle";

  if (status === "running" && typeof initial?.restEndAtMs === "number") {
    const remainingMs = initial.restEndAtMs - Date.now();
    if (remainingMs <= 0) {
      return { configured, remaining: 0, status: "finished", endAtMs: null };
    }
    return {
      configured,
      remaining: Math.max(0, Math.ceil(remainingMs / 1000)),
      status: "running",
      endAtMs: initial.restEndAtMs,
    };
  }

  const remaining =
    typeof initial?.restRemainingSeconds === "number" && initial.restRemainingSeconds >= 0
      ? initial.restRemainingSeconds
      : configured;

  return {
    configured,
    remaining,
    status: status === "running" ? "idle" : status,
    endAtMs: null,
  };
}

export function useSessionTimers(
  initialRestSeconds = 60,
  initialSnapshot?: Partial<SessionTimerSnapshot> | null,
) {
  const initialRest = computeInitialRestState(initialRestSeconds, initialSnapshot ?? undefined);

  // Cronômetro geral da sessão
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    computeInitialElapsedSeconds(initialSnapshot ?? undefined),
  );
  const [sessionRunning, setSessionRunning] = useState(
    () => typeof initialSnapshot?.sessionStartedAtMs === "number",
  );
  const sessionBaseMsRef = useRef(
    typeof initialSnapshot?.sessionBaseMs === "number" && initialSnapshot.sessionBaseMs >= 0
      ? initialSnapshot.sessionBaseMs
      : 0,
  );
  const sessionStartedAtRef = useRef<number | null>(
    typeof initialSnapshot?.sessionStartedAtMs === "number"
      ? initialSnapshot.sessionStartedAtMs
      : null,
  );

  // Temporizador de descanso editável
  const [configuredSeconds, setConfiguredSeconds] = useState(initialRest.configured);
  const [remainingSeconds, setRemainingSeconds] = useState(initialRest.remaining);
  const [restStatus, setRestStatus] = useState<RestTimerStatus>(initialRest.status);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const restEndAtRef = useRef<number | null>(initialRest.endAtMs);
  const restFinishedNotifiedRef = useRef(initialRest.status === "finished");
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const notifyRestFinished = useCallback(() => {
    restFinishedNotifiedRef.current = true;
    restEndAtRef.current = null;
    setRestStatus("finished");
    setRemainingSeconds(0);

    if (soundEnabledRef.current) {
      playRestFinishedBeep();
    }
    triggerRestFinishedVibration();
    toast({
      title: "Descanso finalizado!",
      description: "Hora de iniciar a próxima série.",
    });
  }, []);

  useEffect(() => {
    if (!sessionRunning && restStatus !== "running") return;

    const interval = window.setInterval(() => {
      const now = Date.now();

      if (sessionRunning && sessionStartedAtRef.current !== null) {
        const totalMs = sessionBaseMsRef.current + (now - sessionStartedAtRef.current);
        const nextElapsed = Math.floor(totalMs / 1000);
        setElapsedSeconds((prev) => (prev === nextElapsed ? prev : nextElapsed));
      }

      if (restStatus === "running" && restEndAtRef.current !== null) {
        const remainingMs = restEndAtRef.current - now;
        const nextRemaining = Math.max(0, Math.ceil(remainingMs / 1000));
        setRemainingSeconds((prev) => (prev === nextRemaining ? prev : nextRemaining));

        if (remainingMs <= 0 && !restFinishedNotifiedRef.current) {
          notifyRestFinished();
        }
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [sessionRunning, restStatus, notifyRestFinished]);

  // Ações do cronômetro da sessão
  const startSession = useCallback(() => {
    if (sessionRunning) return;
    sessionStartedAtRef.current = Date.now();
    setSessionRunning(true);
  }, [sessionRunning]);

  const pauseSession = useCallback(() => {
    if (!sessionRunning || sessionStartedAtRef.current === null) return;
    sessionBaseMsRef.current += Date.now() - sessionStartedAtRef.current;
    sessionStartedAtRef.current = null;
    setElapsedSeconds(Math.floor(sessionBaseMsRef.current / 1000));
    setSessionRunning(false);
  }, [sessionRunning]);

  const toggleSession = useCallback(() => {
    if (sessionRunning) {
      pauseSession();
    } else {
      startSession();
    }
  }, [sessionRunning, pauseSession, startSession]);

  const resetSession = useCallback(() => {
    sessionBaseMsRef.current = 0;
    sessionStartedAtRef.current = null;
    setSessionRunning(false);
    setElapsedSeconds(0);
  }, []);

  // Ações do descanso editável
  const applyRestInput = useCallback(
    (rawInput: string): number => {
      const parsed = parseRestDurationInput(rawInput, configuredSeconds);
      setConfiguredSeconds(parsed);
      restEndAtRef.current = null;
      restFinishedNotifiedRef.current = false;
      setRemainingSeconds(parsed);
      setRestStatus("idle");
      return parsed;
    },
    [configuredSeconds],
  );

  const selectPreset = useCallback((seconds: number) => {
    const safeSeconds = parseRestDurationInput(String(seconds), 60);
    setConfiguredSeconds(safeSeconds);
    restEndAtRef.current = null;
    restFinishedNotifiedRef.current = false;
    setRemainingSeconds(safeSeconds);
    setRestStatus("idle");
  }, []);

  const startRest = useCallback(
    (overrideSeconds?: number) => {
      const target =
        typeof overrideSeconds === "number" ? overrideSeconds : configuredSeconds;
      restFinishedNotifiedRef.current = false;
      restEndAtRef.current = Date.now() + target * 1000;
      setRemainingSeconds(target);
      setRestStatus("running");
    },
    [configuredSeconds],
  );

  const pauseRest = useCallback(() => {
    if (restStatus !== "running" || restEndAtRef.current === null) return;
    const remaining = Math.max(0, Math.ceil((restEndAtRef.current - Date.now()) / 1000));
    restEndAtRef.current = null;
    setRemainingSeconds(remaining);
    setRestStatus(remaining <= 0 ? "finished" : "paused");
  }, [restStatus]);

  const resumeRest = useCallback(() => {
    if (restStatus !== "paused" || remainingSeconds <= 0) return;
    restFinishedNotifiedRef.current = false;
    restEndAtRef.current = Date.now() + remainingSeconds * 1000;
    setRestStatus("running");
  }, [restStatus, remainingSeconds]);

  const adjustRest = useCallback(
    (deltaSeconds: number) => {
      if (restStatus === "running" && restEndAtRef.current !== null) {
        const currentRemaining = Math.max(
          0,
          Math.ceil((restEndAtRef.current - Date.now()) / 1000),
        );
        const nextRemaining = adjustRestDuration(currentRemaining, deltaSeconds);
        if (nextRemaining <= 0) {
          notifyRestFinished();
          return;
        }
        restFinishedNotifiedRef.current = false;
        restEndAtRef.current = Date.now() + nextRemaining * 1000;
        setRemainingSeconds(nextRemaining);
        return;
      }

      const nextRemaining = adjustRestDuration(remainingSeconds, deltaSeconds);
      setRemainingSeconds(nextRemaining);
      if (restStatus === "idle") {
        const clampedConfigured = Math.max(5, nextRemaining);
        setConfiguredSeconds(clampedConfigured);
        setRemainingSeconds(clampedConfigured);
      } else if (nextRemaining <= 0) {
        setRestStatus("finished");
      } else if (restStatus === "finished" && nextRemaining > 0) {
        setRestStatus("paused");
      }
    },
    [restStatus, remainingSeconds, notifyRestFinished],
  );

  const resetRest = useCallback(() => {
    restEndAtRef.current = null;
    restFinishedNotifiedRef.current = false;
    setRemainingSeconds(configuredSeconds);
    setRestStatus("idle");
  }, [configuredSeconds]);

  const getTimerSnapshot = useCallback((): SessionTimerSnapshot => {
    return {
      sessionBaseMs: sessionBaseMsRef.current,
      sessionStartedAtMs: sessionStartedAtRef.current,
      configuredRestSeconds: configuredSeconds,
      restEndAtMs: restEndAtRef.current,
      restRemainingSeconds: remainingSeconds,
      restStatus,
    };
  }, [configuredSeconds, remainingSeconds, restStatus]);

  return {
    getTimerSnapshot,
    session: {
      elapsedSeconds,
      formattedElapsed: formatSessionElapsed(elapsedSeconds),
      isRunning: sessionRunning,
      start: startSession,
      pause: pauseSession,
      toggle: toggleSession,
      reset: resetSession,
    },
    rest: {
      configuredSeconds,
      remainingSeconds,
      formattedRemaining: formatRestTime(remainingSeconds),
      status: restStatus,
      soundEnabled,
      setSoundEnabled,
      applyRestInput,
      selectPreset,
      start: startRest,
      pause: pauseRest,
      resume: resumeRest,
      adjust: adjustRest,
      reset: resetRest,
    },
  };
}
