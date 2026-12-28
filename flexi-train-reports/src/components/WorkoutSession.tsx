import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { RotateCcw, Timer } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import type { SessionTimerSnapshot } from "@/hooks/useSessionTimers";
import { INITIAL_HR_SUMMARY, type HeartRateSessionSummary } from "@/lib/heartRateBluetooth";
import {
  SESSION_DRAFT_SCHEMA_VERSION,
  clearSessionDraft,
  hasMeaningfulSessionDraft,
  loadSessionDraft,
  saveSessionDraft,
  type SessionDraft,
} from "@/lib/sessionDraft";
import { serializeWorkoutToText } from "@/lib/workoutParserModel";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";
import { toast } from "@/hooks/use-toast";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import SessionTimerCard from "./session/SessionTimerCard";
import SessionTimerProvider from "./session/SessionTimerProvider";
import SessionFloatingTimerBar from "./session/SessionFloatingTimerBar";
import HeartRateBluetoothCard from "./session/HeartRateBluetoothCard";
import SessionParserSection, {
  type SessionParserFormState,
} from "./session/SessionParserSection";

const DEFAULT_TIMER_SNAPSHOT: SessionTimerSnapshot = {
  sessionBaseMs: 0,
  sessionStartedAtMs: null,
  configuredRestSeconds: 60,
  restEndAtMs: null,
  restRemainingSeconds: 60,
  restStatus: "idle",
};

const WorkoutSession = () => {
  const location = useLocation();
  const { user } = useAuth();
  const { profile: trainerProfile } = useTrainerProfile();
  const defaultRestRef = useRef<number>(trainerProfile.defaultRestSeconds || 60);
  defaultRestRef.current = trainerProfile.defaultRestSeconds || 60;
  const userId = user?.id;

  const [initialDraft, setInitialDraft] = useState<SessionDraft | null>(() => loadSessionDraft(userId));
  const [restoredBannerVisible, setRestoredBannerVisible] = useState(() => Boolean(initialDraft));
  const [sessionMountKey, setSessionMountKey] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [preselectedAlunoId, setPreselectedAlunoId] = useState<string>("");
  const [prefillFocus, setPrefillFocus] = useState<string>("");
  const timerCardWrapperRef = useRef<HTMLDivElement | null>(null);
  const [isMainTimerVisible, setIsMainTimerVisible] = useState(true);

  useEffect(() => {
    const target = timerCardWrapperRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setIsMainTimerVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsMainTimerVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [sessionMountKey]);

  const elapsedSecondsRef = useRef<number>(0);
  const hrSummaryRef = useRef<HeartRateSessionSummary>(
    initialDraft?.hrSummary ?? { ...INITIAL_HR_SUMMARY, recentSamples: [] },
  );
  const timerSnapshotRef = useRef<SessionTimerSnapshot>(
    initialDraft
      ? {
          sessionBaseMs: initialDraft.sessionBaseMs,
          sessionStartedAtMs: initialDraft.sessionStartedAtMs,
          configuredRestSeconds: initialDraft.configuredRestSeconds,
          restEndAtMs: initialDraft.restEndAtMs,
          restRemainingSeconds: initialDraft.restRemainingSeconds,
          restStatus: initialDraft.restStatus,
        }
      : DEFAULT_TIMER_SNAPSHOT,
  );
  const parserStateRef = useRef<SessionParserFormState>({
    selectedAlunoId: initialDraft?.selectedAlunoId ?? "",
    dataTreino: initialDraft?.dataTreino ?? formatLocalIsoDate(new Date()),
    tipoTreino: initialDraft?.tipoTreino ?? "",
    workoutText: initialDraft?.workoutText ?? "",
    manualNotes: initialDraft?.manualNotes ?? "",
    includeAutoSummary: initialDraft?.includeAutoSummary ?? true,
    autoRestOnComplete: initialDraft?.autoRestOnComplete ?? true,
    completedSetKeys: initialDraft?.completedSetKeys ?? [],
    sessionRpe: initialDraft?.sessionRpe ?? null,
  });

  const persistCurrentDraft = useCallback(() => {
    if (!userId) return;

    const draft: SessionDraft = {
      schemaVersion: SESSION_DRAFT_SCHEMA_VERSION,
      updatedAt: Date.now(),
      ...parserStateRef.current,
      ...timerSnapshotRef.current,
      hrSummary: hrSummaryRef.current,
    };

    if (hasMeaningfulSessionDraft(draft)) {
      saveSessionDraft(userId, draft);
    } else {
      clearSessionDraft(userId);
    }
  }, [userId]);

  // Aplica o descanso padrão do Perfil Profissional somente em novas sessões ociosas (sem rascunho ativo)
  useEffect(() => {
    if (initialDraft) return;
    const state = location.state as { loadWorkout?: unknown; prefillTemplate?: unknown } | null;
    if (state?.loadWorkout || state?.prefillTemplate) return;
    const snap = timerSnapshotRef.current;
    const isCompletelyIdle =
      snap.sessionBaseMs === 0 &&
      snap.sessionStartedAtMs === null &&
      snap.restStatus === "idle" &&
      !hasMeaningfulSessionDraft({
        ...parserStateRef.current,
        ...snap,
        hrSummary: hrSummaryRef.current,
      });

    if (
      isCompletelyIdle &&
      trainerProfile.defaultRestSeconds >= 5 &&
      snap.configuredRestSeconds !== trainerProfile.defaultRestSeconds
    ) {
      timerSnapshotRef.current = {
        ...snap,
        configuredRestSeconds: trainerProfile.defaultRestSeconds,
        restRemainingSeconds: trainerProfile.defaultRestSeconds,
      };
      setInitialDraft({
        schemaVersion: SESSION_DRAFT_SCHEMA_VERSION,
        updatedAt: Date.now(),
        ...parserStateRef.current,
        ...timerSnapshotRef.current,
        hrSummary: hrSummaryRef.current,
      });
      setSessionMountKey((prev) => prev + 1);
    }
  }, [trainerProfile.defaultRestSeconds, initialDraft, location.state]);

  useEffect(() => {
    const state = location.state as {
      preselectedAlunoId?: string;
      prefillFocus?: string;
      loadWorkout?: WorkoutWithDetails;
      prefillTemplate?: { alunoId?: string; tipoTreino?: string; workoutText: string };
    } | null;

    if (state?.prefillTemplate) {
      const tpl = state.prefillTemplate;
      const defaultRest = defaultRestRef.current;
      const loadedDraft: SessionDraft = {
        schemaVersion: SESSION_DRAFT_SCHEMA_VERSION,
        updatedAt: Date.now(),
        selectedAlunoId: tpl.alunoId || "",
        dataTreino: formatLocalIsoDate(new Date()),
        tipoTreino: tpl.tipoTreino || "",
        workoutText: tpl.workoutText,
        manualNotes: "",
        includeAutoSummary: true,
        autoRestOnComplete: true,
        completedSetKeys: [],
        sessionRpe: null,
        sessionBaseMs: 0,
        sessionStartedAtMs: null,
        configuredRestSeconds: defaultRest,
        restEndAtMs: null,
        restRemainingSeconds: defaultRest,
        restStatus: "idle",
        hrSummary: { ...INITIAL_HR_SUMMARY, recentSamples: [] },
      };

      elapsedSecondsRef.current = 0;
      hrSummaryRef.current = { ...INITIAL_HR_SUMMARY, recentSamples: [] };
      timerSnapshotRef.current = {
        sessionBaseMs: 0,
        sessionStartedAtMs: null,
        configuredRestSeconds: defaultRest,
        restEndAtMs: null,
        restRemainingSeconds: defaultRest,
        restStatus: "idle",
      };
      parserStateRef.current = {
        selectedAlunoId: loadedDraft.selectedAlunoId,
        dataTreino: loadedDraft.dataTreino,
        tipoTreino: loadedDraft.tipoTreino,
        workoutText: loadedDraft.workoutText,
        manualNotes: "",
        includeAutoSummary: true,
        autoRestOnComplete: true,
        completedSetKeys: [],
        sessionRpe: null,
      };
      setInitialDraft(loadedDraft);
      setRestoredBannerVisible(false);
      setPreselectedAlunoId(loadedDraft.selectedAlunoId);
      if (userId) {
        saveSessionDraft(userId, loadedDraft);
      }
      setSessionMountKey((prev) => prev + 1);
      window.history.replaceState({}, document.title);
      toast({
        title: "Modelo carregado na Sessão ao Vivo",
        description: "O modelo original permanece inalterado — ajuste livremente durante a aula.",
      });
      return;
    }

    if (state?.loadWorkout) {
      const workout = state.loadWorkout;
      const serialized = serializeWorkoutToText(
        (workout.exercises || []).map((ex) => ({
          nome: ex.nome,
          exercise_sets: (ex.exercise_sets || []).map((s) => ({
            series: s.series,
            repeticoes: s.repeticoes,
            peso: s.peso,
          })),
        })),
      );
      const loadedDraft: SessionDraft = {
        schemaVersion: SESSION_DRAFT_SCHEMA_VERSION,
        updatedAt: Date.now(),
        selectedAlunoId: workout.aluno_id,
        dataTreino: formatLocalIsoDate(new Date()),
        tipoTreino: workout.tipo_treino || "",
        workoutText: serialized,
        manualNotes: "",
        includeAutoSummary: true,
        autoRestOnComplete: true,
        completedSetKeys: [],
        sessionRpe: null,
        ...DEFAULT_TIMER_SNAPSHOT,
        hrSummary: { ...INITIAL_HR_SUMMARY, recentSamples: [] },
      };

      elapsedSecondsRef.current = 0;
      hrSummaryRef.current = { ...INITIAL_HR_SUMMARY, recentSamples: [] };
      timerSnapshotRef.current = DEFAULT_TIMER_SNAPSHOT;
      parserStateRef.current = {
        selectedAlunoId: loadedDraft.selectedAlunoId,
        dataTreino: loadedDraft.dataTreino,
        tipoTreino: loadedDraft.tipoTreino,
        workoutText: loadedDraft.workoutText,
        manualNotes: loadedDraft.manualNotes,
        includeAutoSummary: loadedDraft.includeAutoSummary,
        autoRestOnComplete: loadedDraft.autoRestOnComplete,
        completedSetKeys: loadedDraft.completedSetKeys,
        sessionRpe: null,
      };
      setInitialDraft(loadedDraft);
      setRestoredBannerVisible(false);
      setPreselectedAlunoId(workout.aluno_id);
      if (userId) {
        saveSessionDraft(userId, loadedDraft);
      }
      setSessionMountKey((prev) => prev + 1);
      window.history.replaceState({}, document.title);
      toast({
        title: "Treino carregado na Sessão ao Vivo",
        description: "Aluno e roteiro preenchidos para a data de hoje.",
      });
      return;
    }

    if (state?.preselectedAlunoId || state?.prefillFocus) {
      if (state.preselectedAlunoId) {
        setPreselectedAlunoId(state.preselectedAlunoId);
      }
      if (state.prefillFocus) {
        setPrefillFocus(state.prefillFocus);
      }
      window.history.replaceState({}, document.title);
    }
  }, [location.state, userId]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      const current: SessionDraft = {
        schemaVersion: SESSION_DRAFT_SCHEMA_VERSION,
        updatedAt: Date.now(),
        ...parserStateRef.current,
        ...timerSnapshotRef.current,
        hrSummary: hrSummaryRef.current,
      };
      if (hasMeaningfulSessionDraft(current)) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  const handleTimerSnapshotChange = useCallback(
    (snapshot: SessionTimerSnapshot) => {
      timerSnapshotRef.current = snapshot;
      persistCurrentDraft();
    },
    [persistCurrentDraft],
  );

  const handleHrSummaryChange = useCallback(
    (summary: HeartRateSessionSummary) => {
      hrSummaryRef.current = summary;
      persistCurrentDraft();
    },
    [persistCurrentDraft],
  );

  const handleParserStateChange = useCallback(
    (state: SessionParserFormState) => {
      parserStateRef.current = state;
      persistCurrentDraft();
    },
    [persistCurrentDraft],
  );

  const handleWorkoutSaved = useCallback(() => {
    clearSessionDraft(userId);
    setRestoredBannerVisible(false);
    setResetSignal((prev) => prev + 1);
  }, [userId]);

  const handleDiscardDraft = useCallback(() => {
    clearSessionDraft(userId);
    setRestoredBannerVisible(false);
    elapsedSecondsRef.current = 0;
    hrSummaryRef.current = { ...INITIAL_HR_SUMMARY, recentSamples: [] };
    timerSnapshotRef.current = DEFAULT_TIMER_SNAPSHOT;
    parserStateRef.current = {
      selectedAlunoId: "",
      dataTreino: formatLocalIsoDate(new Date()),
      tipoTreino: "",
      workoutText: "",
      manualNotes: "",
      includeAutoSummary: true,
      autoRestOnComplete: true,
      completedSetKeys: [],
      sessionRpe: null,
    };
    setInitialDraft(null);
    setPreselectedAlunoId("");
    setPrefillFocus("");
    setSessionMountKey((prev) => prev + 1);
  }, [userId]);

  const activeInitialDraft = initialDraft;

  return (
    <SessionTimerProvider
      key={`timer-provider-${sessionMountKey}`}
      elapsedSecondsRef={elapsedSecondsRef}
      timerSnapshotRef={timerSnapshotRef}
      initialSnapshot={activeInitialDraft}
      onSnapshotChange={handleTimerSnapshotChange}
    >
      <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6 pb-28">
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Timer className="h-5 w-5" />
              </span>
              Sessão de Treino ao Vivo
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Controle o tempo da aula, intervalos de descanso, frequência cardíaca e registre o
              treino diretamente para o aluno
            </p>
          </div>

          {restoredBannerVisible && (
            <Alert className="border-primary/30 bg-primary/5 flex flex-wrap items-center justify-between gap-3">
              <AlertDescription className="text-sm text-foreground">
                Rascunho de sessão anterior restaurado automaticamente para continuar de onde você
                parou.
              </AlertDescription>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDiscardDraft}
                className="shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Descartar Rascunho
              </Button>
            </Alert>
          )}

          {/* Painéis ao vivo (isolados para não interferir na digitação do Parser) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <div ref={timerCardWrapperRef}>
              <SessionTimerCard
                initialConfiguredRestSeconds={activeInitialDraft?.configuredRestSeconds ?? 60}
                resetSignal={resetSignal}
              />
            </div>
            <HeartRateBluetoothCard
              key={`hr-${sessionMountKey}`}
              hrSummaryRef={hrSummaryRef}
              initialSummary={activeInitialDraft?.hrSummary}
              onSummaryChange={handleHrSummaryChange}
              resetSignal={resetSignal}
            />
          </div>

          {/* Parser Inteligente de Treinos + Quantificação + Checklist + Salvamento por Aluno */}
          <SessionParserSection
            key={`parser-${sessionMountKey}`}
            elapsedSecondsRef={elapsedSecondsRef}
            hrSummaryRef={hrSummaryRef}
            initialAlunoId={preselectedAlunoId}
            initialTipoTreino={prefillFocus}
            initialState={activeInitialDraft}
            onStateChange={handleParserStateChange}
            onWorkoutSaved={handleWorkoutSaved}
          />
        </div>

        <SessionFloatingTimerBar visible={!isMainTimerVisible} />
      </div>
    </SessionTimerProvider>
  );
};

export default WorkoutSession;
