import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Dumbbell,
  Gauge,
  Hourglass,
  Instagram,
  KeyRound,
  Loader2,
  LogOut,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import ConfirmDialog from "@/components/ConfirmDialog";
import ThemeToggle from "@/components/ThemeToggle";
import StudentCheckinExerciseCard from "@/components/student-app/StudentCheckinExerciseCard";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useSessionTimers } from "@/hooks/useSessionTimers";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import { PSE_SCALE, getPseEntry } from "@/lib/sessionLiveHelpers";
import { parseStudentObjectives } from "@/lib/studentObjectives";
import {
  buildEditableWorkoutFromPlan,
  clearStudentCheckinDraft,
  computeCheckinTotals,
  createExtraCheckinExercise,
  isValidRepsFormat,
  loadStudentCheckinDraft,
  resolveSuggestedDivision,
  saveStudentCheckinDraft,
  serializeCheckinForSubmit,
  type EditableCheckinExercise,
  type EditableCheckinSet,
} from "@/lib/studentCheckin";
import { updateAccountPassword } from "@/services/apiAuth";
import { formatDateDisplay } from "@/lib/utils";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import {
  getStudentTodayWorkspace,
  submitStudentWorkoutCheckin,
} from "@/services/apiStudentPortalApp";

const StudentAppShell = () => {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const todayIso = useMemo(() => formatLocalIsoDate(new Date()), []);
  const userId = user?.id;

  const {
    data: workspace,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["student-workspace", userId ?? "anon", todayIso],
    queryFn: () => getStudentTodayWorkspace(todayIso),
    enabled: Boolean(userId),
  });

  const [selectedLabel, setSelectedLabel] = useState<string>("");
  const [exercises, setExercises] = useState<EditableCheckinExercise[]>([]);
  const [sessionRpe, setSessionRpe] = useState<number | null>(null);
  const [observacoes, setObservacoes] = useState<string>("");
  const [autoRestOnCheck, setAutoRestOnCheck] = useState(true);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"today" | "history">("today");
  const [addExerciseOpen, setAddExerciseOpen] = useState(false);
  const [extraName, setExtraName] = useState("");
  const [extraSeries, setExtraSeries] = useState("3");
  const [extraReps, setExtraReps] = useState("12");
  const [extraWeight, setExtraWeight] = useState("0");
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const initializedRef = useRef(false);

  const defaultRest = workspace?.trainer.defaultRestSeconds ?? 60;
  const { rest } = useSessionTimers(defaultRest, null);
  const restSelectPresetRef = useRef(rest.selectPreset);
  restSelectPresetRef.current = rest.selectPreset;

  const suggestion = useMemo(
    () =>
      resolveSuggestedDivision(
        workspace?.activePlan ?? [],
        workspace?.recentWorkouts ?? [],
        workspace?.todaySchedule ?? null,
      ),
    [workspace],
  );

  // Inicializa divisão e exercícios (priorizando rascunho salvo localmente)
  useEffect(() => {
    if (!workspace || initializedRef.current) return;
    initializedRef.current = true;

    restSelectPresetRef.current(workspace.trainer.defaultRestSeconds || 60);

    const draft = loadStudentCheckinDraft(userId);
    if (draft && draft.exercises.length > 0) {
      setSelectedLabel(draft.selectedDivisionLabel);
      setExercises(draft.exercises);
      setSessionRpe(draft.sessionRpe);
      setObservacoes(draft.observacoes);
      setRestoredFromDraft(true);
      return;
    }

    if (suggestion.item) {
      setSelectedLabel(suggestion.item.rotuloDivisao);
      setExercises(
        buildEditableWorkoutFromPlan(
          suggestion.item.workoutText,
          workspace.recentWorkouts,
        ),
      );
    }
  }, [workspace, suggestion, userId]);

  // Persiste rascunho localmente sempre que o aluno altera algo
  useEffect(() => {
    if (!initializedRef.current || !userId) return;
    if (exercises.length === 0) {
      clearStudentCheckinDraft(userId);
      return;
    }
    saveStudentCheckinDraft(userId, {
      schemaVersion: 1,
      updatedAt: Date.now(),
      selectedDivisionLabel: selectedLabel,
      dataTreino: todayIso,
      exercises,
      sessionRpe,
      observacoes,
    });
  }, [userId, selectedLabel, todayIso, exercises, sessionRpe, observacoes]);

  const totals = useMemo(() => computeCheckinTotals(exercises), [exercises]);
  const selectedPseEntry = useMemo(() => getPseEntry(sessionRpe), [sessionRpe]);
  const objectiveItems = useMemo(
    () => parseStudentObjectives(workspace?.student.objetivo).allItems,
    [workspace?.student.objetivo],
  );

  const handleSelectDivision = (rotuloDivisao: string) => {
    if (!workspace) return;
    const item = workspace.activePlan.find((p) => p.rotuloDivisao === rotuloDivisao);
    if (!item) return;
    setSelectedLabel(item.rotuloDivisao);
    setExercises(
      buildEditableWorkoutFromPlan(item.workoutText, workspace.recentWorkouts),
    );
    setRestoredFromDraft(false);
  };

  const handleDiscardDraft = () => {
    clearStudentCheckinDraft(userId);
    setRestoredFromDraft(false);
    setSessionRpe(null);
    setObservacoes("");
    if (workspace && suggestion.item) {
      setSelectedLabel(suggestion.item.rotuloDivisao);
      setExercises(
        buildEditableWorkoutFromPlan(
          suggestion.item.workoutText,
          workspace.recentWorkouts,
        ),
      );
    } else {
      setExercises([]);
    }
  };

  const handleUpdateSet = (
    exerciseId: string,
    setId: string,
    patch: Partial<EditableCheckinSet>,
  ) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== exerciseId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            },
      ),
    );
  };

  const handleToggleSetCompleted = (
    exerciseId: string,
    setId: string,
    completed: boolean,
  ) => {
    handleUpdateSet(exerciseId, setId, { completed });
    if (completed && autoRestOnCheck) {
      rest.start(rest.configuredSeconds);
    }
  };

  const handleAddSet = (exerciseId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `${exerciseId}-set-${Date.now()}-${ex.sets.length}`,
              series: last?.series ?? 1,
              repeticoes: last?.repeticoes ?? "10",
              peso: last?.peso ?? 0,
              completed: false,
            },
          ],
        };
      }),
    );
  };

  const handleRemoveSet = (exerciseId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== exerciseId
          ? ex
          : { ...ex, sets: ex.sets.filter((s) => s.id !== setId) },
      ),
    );
  };

  const handleRemoveExercise = (exerciseId: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== exerciseId));
  };

  const handleAddExtraExercise = () => {
    const cleanName = extraName.trim();
    if (!cleanName) {
      toast({
        title: "Informe o nome do exercício",
        description: "Digite o nome do exercício extra antes de adicionar.",
        variant: "destructive",
      });
      return;
    }

    if (!isValidRepsFormat(extraReps)) {
      toast({
        title: "Repetições inválidas",
        description: "Use um número (ex.: 12) ou unilateral (ex.: 10/10).",
        variant: "destructive",
      });
      return;
    }

    const parsedSeries = Number.parseInt(extraSeries, 10);
    const parsedWeight = Number.parseFloat(extraWeight.replace(",", "."));
    const created = createExtraCheckinExercise({
      name: cleanName,
      series: Number.isFinite(parsedSeries) ? parsedSeries : 3,
      repeticoes: extraReps,
      peso: Number.isFinite(parsedWeight) ? parsedWeight : 0,
    });

    setExercises((prev) => [...prev, created]);
    setExtraName("");
    setExtraSeries("3");
    setExtraReps("12");
    setExtraWeight("0");
    setAddExerciseOpen(false);
    toast({
      title: "Exercício extra adicionado",
      description: `${created.name} foi incluído no seu treino de hoje.`,
    });
  };

  const handleUpdatePassword = async () => {
    if (newPassword.length < 6) {
      toast({
        title: "Senha muito curta",
        description: "Informe uma senha com pelo menos 6 caracteres.",
        variant: "destructive",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: "Senhas diferentes",
        description: "A confirmação deve ser igual à nova senha.",
        variant: "destructive",
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updateAccountPassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setPasswordModalOpen(false);
      toast({
        title: "Senha alterada!",
        description: "Sua nova senha já está ativa para os próximos acessos.",
      });
    } catch (err) {
      toast({
        title: "Erro ao alterar senha",
        description:
          err instanceof Error
            ? err.message
            : "Não foi possível atualizar sua senha agora.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const performSubmit = async () => {
    const payload = serializeCheckinForSubmit(exercises);
    if (payload.length === 0) {
      toast({
        title: "Nenhuma série válida",
        description: "Preencha ao menos um exercício com séries, repetições e carga válidas.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const saved = await submitStudentWorkoutCheckin({
        dataTreino: todayIso,
        tipoTreino: selectedLabel || null,
        observacoes: observacoes.trim() || null,
        pse: sessionRpe,
        exercises: payload,
      });

      clearStudentCheckinDraft(userId);
      setRestoredFromDraft(false);
      setDuplicateConfirmOpen(false);
      setSessionRpe(null);
      setObservacoes("");
      initializedRef.current = false;

      await queryClient.invalidateQueries({ queryKey: ["student-workspace"] });

      toast({
        title: "Check-in salvo com sucesso!",
        description: `${formatIntegerPtBr(saved.totalSeries)} séries • ${formatIntegerPtBr(saved.totalRepeticoes)} reps • ${formatKg(Number(saved.volumeTotal))}`,
      });
      setActiveTab("history");
    } catch (err) {
      console.error("Erro ao salvar check-in:", err);
      toast({
        title: "Erro ao salvar check-in",
        description:
          "Seus ajustes foram preservados localmente. Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitClick = () => {
    const payload = serializeCheckinForSubmit(exercises);
    if (payload.length === 0) {
      toast({
        title: "Nenhuma série válida",
        description: "Preencha ao menos um exercício com séries e repetições válidas.",
        variant: "destructive",
      });
      return;
    }

    if (workspace?.stats.hasCheckinToday) {
      setDuplicateConfirmOpen(true);
      return;
    }

    void performSubmit();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-subtle-gradient p-6">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Carregando seu treino do dia...</p>
        </div>
      </div>
    );
  }

  if (isError || !workspace) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-subtle-gradient p-6">
        <Card className="max-w-md w-full card-fitness p-6 text-center space-y-4">
          <Dumbbell className="h-10 w-10 text-destructive mx-auto" />
          <h1 className="text-xl font-bold text-foreground">
            Não foi possível abrir seu espaço
          </h1>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : "Verifique sua conexão ou fale com seu personal trainer."}
          </p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => refetch()}>
              Tentar novamente
            </Button>
            <Button variant="ghost" onClick={() => void signOut()}>
              <LogOut className="mr-1.5 h-4 w-4" />
              Sair
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const progressPct =
    rest.configuredSeconds > 0
      ? Math.max(0, Math.min(100, (rest.remainingSeconds / rest.configuredSeconds) * 100))
      : 0;

  return (
    <div className="min-h-screen bg-subtle-gradient pb-28">
      {/* Cabeçalho mobile-first */}
      <header className="sticky top-0 z-30 border-b border-border/75 bg-card/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-fitness-gradient text-black shrink-0">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-foreground truncate">
                {workspace.trainer.displayName || "FitTracker Pro"}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {workspace.trainer.cref || workspace.student.nome}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {workspace.trainer.instagram && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-muted-foreground mr-1">
                <Instagram className="h-3.5 w-3.5" />
                {workspace.trainer.instagram}
              </span>
            )}
            <ThemeToggle variant="compact" align="end" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPasswordModalOpen(true)}
              aria-label="Alterar senha"
              title="Alterar senha"
              className="h-8 w-8 text-muted-foreground"
            >
              <KeyRound className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void signOut()}
              className="h-8 px-2 text-xs text-muted-foreground"
            >
              <LogOut className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 space-y-5">
        {/* Boas-vindas + stats */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">
            Olá, <span className="text-gradient">{workspace.student.nome.split(" ")[0]}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-1.5">
            {objectiveItems.map((obj) => (
              <Badge key={obj} variant="secondary" className="text-[11px]">
                {obj}
              </Badge>
            ))}
            <Badge variant="outline" className="text-[11px] metric-number">
              {workspace.stats.sessionsLast30d} treino(s) nos últimos 30 dias
            </Badge>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "today" | "history")}
          className="space-y-4"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="today" className="gap-1.5">
              <ClipboardList className="h-4 w-4" />
              Treino de Hoje
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-1.5">
              <Calendar className="h-4 w-4" />
              Meu Histórico ({workspace.recentWorkouts.length})
            </TabsTrigger>
          </TabsList>

          {/* Aba 1: Treino do Dia & Check-in */}
          <TabsContent value="today" className="space-y-4 mt-0">
            {workspace.activePlan.length === 0 ? (
              <Card className="card-fitness p-8 text-center space-y-2">
                <ClipboardList className="h-10 w-10 text-muted-foreground/60 mx-auto" />
                <h2 className="font-semibold text-foreground">
                  Sua ficha ainda não foi configurada
                </h2>
                <p className="text-sm text-muted-foreground">
                  Assim que seu personal trainer vincular sua ficha ativa, o treino do dia aparecerá aqui.
                </p>
              </Card>
            ) : (
              <>
                {restoredFromDraft && (
                  <Alert className="border-primary/35 bg-primary/8 flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <AlertDescription className="text-xs text-foreground">
                      Rascunho em andamento restaurado automaticamente.
                    </AlertDescription>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={handleDiscardDraft}
                    >
                      <RotateCcw className="h-3 w-3 mr-1" />
                      Reiniciar treino
                    </Button>
                  </Alert>
                )}

                {workspace.todaySchedule && (
                  <Alert className="border-emerald-500/35 bg-emerald-500/8 py-2.5">
                    <Sparkles className="h-4 w-4 text-emerald-500" />
                    <AlertDescription className="text-xs text-foreground">
                      Aula agendada hoje às <strong>{workspace.todaySchedule.horaInicio}</strong>
                      {workspace.todaySchedule.focoDivisao
                        ? ` • Foco: ${workspace.todaySchedule.focoDivisao}`
                        : ""}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Seletor de divisão da Ficha Ativa */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Escolha a divisão do treino
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <Switch
                        id="student-auto-rest"
                        checked={autoRestOnCheck}
                        onCheckedChange={setAutoRestOnCheck}
                      />
                      <Label htmlFor="student-auto-rest" className="text-[11px] text-muted-foreground">
                        Descanso automático ({rest.configuredSeconds}s)
                      </Label>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {workspace.activePlan.map((item, idx) => {
                      const isSelected = selectedLabel === item.rotuloDivisao;
                      const isSuggested = suggestion.index === idx;
                      return (
                        <Button
                          key={`${item.rotuloDivisao}-${idx}`}
                          type="button"
                          size="sm"
                          variant={isSelected ? "default" : "outline"}
                          onClick={() => handleSelectDivision(item.rotuloDivisao)}
                          className={isSelected ? "btn-fitness" : ""}
                        >
                          {item.rotuloDivisao}
                          {isSuggested && (
                            <Sparkles className="ml-1.5 h-3 w-3" />
                          )}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                {/* Resumo ao vivo igual ao Parser */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 metric-number">
                  <div className="rounded-xl border border-primary/25 bg-primary/8 p-2.5 text-center">
                    <div className="text-xl font-bold text-primary">{totals.exercisesCount}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Exercícios</div>
                  </div>
                  <div className="rounded-xl border border-primary/25 bg-primary/8 p-2.5 text-center">
                    <div className="text-xl font-bold text-primary">{formatIntegerPtBr(totals.totalSets)}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Séries</div>
                  </div>
                  <div className="rounded-xl border border-primary/25 bg-primary/8 p-2.5 text-center">
                    <div className="text-xl font-bold text-primary">{formatIntegerPtBr(totals.totalReps)}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Repetições</div>
                  </div>
                  <div className="rounded-xl bg-fitness-gradient p-2.5 text-center text-black">
                    <div className="text-xl font-bold">{formatKg(totals.totalVolume)}</div>
                    <div className="text-[10px] uppercase opacity-80">Tonelagem</div>
                  </div>
                </div>

                {/* Cards de exercícios editáveis */}
                <div className="space-y-3">
                  {exercises.map((exercise, index) => (
                    <StudentCheckinExerciseCard
                      key={exercise.id}
                      index={index}
                      exercise={exercise}
                      onUpdateSet={handleUpdateSet}
                      onToggleSetCompleted={handleToggleSetCompleted}
                      onAddSet={handleAddSet}
                      onRemoveSet={handleRemoveSet}
                      onRemoveExercise={handleRemoveExercise}
                    />
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAddExerciseOpen(true)}
                    className="w-full border-dashed border-primary/40 text-primary hover:bg-primary/10"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Adicionar exercício
                  </Button>
                </div>

                {/* PSE 1–10 + Observações */}
                <Card className="card-fitness">
                  <CardContent className="p-4 space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <Gauge className="h-3.5 w-3.5 text-amber-500" />
                          Esforço percebido (PSE 1–10, opcional)
                        </Label>
                        {sessionRpe !== null && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setSessionRpe(null)}
                            className="h-6 px-2 text-xs text-muted-foreground"
                          >
                            Limpar
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                        {PSE_SCALE.map((entry) => {
                          const active = sessionRpe === entry.value;
                          return (
                            <Button
                              key={entry.value}
                              type="button"
                              size="sm"
                              variant={active ? "default" : "outline"}
                              onClick={() => setSessionRpe(active ? null : entry.value)}
                              className={`h-8 px-0 text-xs font-bold tabular-nums ${
                                active
                                  ? entry.value >= 8
                                    ? "bg-rose-600 text-white border-rose-600"
                                    : entry.value >= 5
                                      ? "bg-amber-500 text-black border-amber-500"
                                      : "bg-emerald-600 text-white border-emerald-600"
                                  : ""
                              }`}
                            >
                              {entry.value}
                            </Button>
                          );
                        })}
                      </div>
                      {selectedPseEntry && (
                        <p className="text-[11px] text-muted-foreground">
                          PSE {selectedPseEntry.value}/10 — {selectedPseEntry.label}: {selectedPseEntry.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="student-checkin-notes" className="text-xs">
                        Observações para o personal (opcional)
                      </Label>
                      <Textarea
                        id="student-checkin-notes"
                        placeholder="Ex: Senti leve cansaço no ombro, aumentei carga no supino..."
                        value={observacoes}
                        onChange={(e) => setObservacoes(e.target.value)}
                        className="min-h-[72px]"
                      />
                    </div>

                    <Button
                      type="button"
                      onClick={handleSubmitClick}
                      disabled={isSaving}
                      className="btn-fitness w-full h-11 text-sm font-bold"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Salvando Check-in...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Fazer Check-in / Salvar Treino
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Aba 2: Meu Histórico */}
          <TabsContent value="history" className="space-y-4 mt-0">
            <div className="grid grid-cols-2 gap-3 metric-number">
              <Card className="card-fitness p-4">
                <div className="text-xs text-muted-foreground">Últimos 30 dias</div>
                <div className="text-2xl font-bold text-primary">
                  {formatIntegerPtBr(workspace.stats.sessionsLast30d)}
                </div>
              </Card>
              <Card className="card-fitness p-4">
                <div className="text-xs text-muted-foreground">Total de treinos</div>
                <div className="text-2xl font-bold text-foreground">
                  {formatIntegerPtBr(workspace.stats.totalSessions)}
                </div>
              </Card>
            </div>

            {workspace.recentWorkouts.length === 0 ? (
              <Card className="card-fitness p-8 text-center text-sm text-muted-foreground">
                Seus treinos realizados aparecerão aqui assim que você finalizar seu primeiro check-in.
              </Card>
            ) : (
              <div className="space-y-3">
                {workspace.recentWorkouts.map((workout) => (
                  <Card key={workout.id} className="card-fitness">
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base flex items-center gap-2 flex-wrap">
                            <span>{workout.tipoTreino || "Treino Realizado"}</span>
                            {workout.isStudentCheckin && (
                              <Badge
                                variant="outline"
                                className="text-[10px] border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                              >
                                <CheckCircle2 className="mr-1 h-3 w-3" />
                                Check-in
                              </Badge>
                            )}
                          </CardTitle>
                          <CardDescription className="text-xs metric-number">
                            {formatDateDisplay(workout.dataTreino)}
                          </CardDescription>
                        </div>
                        <Badge variant="outline" className="text-xs metric-number">
                          {formatIntegerPtBr(workout.totalSeries)}s • {formatIntegerPtBr(workout.totalRepeticoes)}r •{" "}
                          {formatKg(Number(workout.volumeTotal))}
                        </Badge>
                      </div>
                    </CardHeader>
                    {workout.exercises.length > 0 && (
                      <CardContent className="pt-0 space-y-1">
                        {workout.exercises.map((ex, i) => (
                          <div
                            key={`${workout.id}-${ex.nome}-${i}`}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-xs py-0.5 border-t border-border/40 first:border-t-0"
                          >
                            <span className="font-medium text-foreground">{ex.nome}</span>
                            <span className="text-muted-foreground metric-number">
                              {ex.sets
                                .map((s) => `${s.series}×${s.repeticoes}×${formatKg(Number(s.peso))}`)
                                .join(", ")}
                            </span>
                          </div>
                        ))}
                      </CardContent>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {workspace.trainer.signatureQuote && (
          <p className="text-center text-xs italic text-muted-foreground pt-2">
            &ldquo;{workspace.trainer.signatureQuote}&rdquo;
          </p>
        )}
      </main>

      {/* Barra flutuante compacta de descanso para o aluno */}
      {activeTab === "today" && workspace.activePlan.length > 0 && (
        <div className="fixed bottom-3 inset-x-3 z-40 sm:left-auto sm:right-6 sm:w-[390px] rounded-2xl border border-primary/35 bg-card/95 backdrop-blur-md shadow-2xl overflow-hidden">
          <div className="h-1 w-full bg-secondary">
            <div
              className={`h-full transition-all duration-200 ${
                rest.status === "finished" ? "bg-success" : "bg-primary"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="px-3 py-2 flex items-center gap-2">
            <Hourglass className="h-4 w-4 text-primary shrink-0" />
            <span
              className={`text-lg font-bold tabular-nums min-w-[54px] ${
                rest.status === "finished" ? "text-success animate-pulse" : "text-primary"
              }`}
            >
              {rest.formattedRemaining}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2 text-[11px]"
              onClick={() => rest.adjust(-15)}
            >
              <Minus className="h-3 w-3" />
              15s
            </Button>
            {rest.status === "running" ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-7 flex-1 text-xs"
                onClick={rest.pause}
              >
                <Pause className="h-3 w-3 mr-1" />
                Pausar
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                className="h-7 flex-1 text-xs btn-fitness"
                onClick={() =>
                  rest.status === "paused"
                    ? rest.resume()
                    : rest.start(rest.configuredSeconds)
                }
              >
                <Play className="h-3 w-3 mr-1" />
                {rest.status === "paused" ? "Retomar" : "Descanso"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2 text-[11px]"
              onClick={() => rest.adjust(15)}
            >
              <Plus className="h-3 w-3" />
              15s
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={() => rest.setSoundEnabled(!rest.soundEnabled)}
              aria-label="Alternar som do descanso"
            >
              {rest.soundEnabled ? (
                <Bell className="h-3.5 w-3.5 text-primary" />
              ) : (
                <BellOff className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={duplicateConfirmOpen}
        onClose={() => setDuplicateConfirmOpen(false)}
        onConfirm={performSubmit}
        title="Já existe check-in hoje"
        description="Você já registrou um treino na data de hoje. Deseja salvar este segundo treino mesmo assim?"
        confirmText="Salvar mesmo assim"
        isLoading={isSaving}
      />

      {/* Modal Adicionar Exercício Extra */}
      <Dialog open={addExerciseOpen} onOpenChange={setAddExerciseOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar Exercício Extra</DialogTitle>
            <DialogDescription>
              Inclua um exercício adicional apenas no check-in de hoje (sua ficha original não é
              alterada).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="extra-ex-name">Nome do exercício *</Label>
              <Input
                id="extra-ex-name"
                placeholder="Ex.: Panturrilha em pé"
                value={extraName}
                onChange={(e) => setExtraName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="extra-ex-series">Séries</Label>
                <Input
                  id="extra-ex-series"
                  type="number"
                  min={1}
                  max={100}
                  value={extraSeries}
                  onChange={(e) => setExtraSeries(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="extra-ex-reps">Reps</Label>
                <Input
                  id="extra-ex-reps"
                  placeholder="12 ou 10/10"
                  value={extraReps}
                  onChange={(e) => setExtraReps(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="extra-ex-weight">Carga (kg)</Label>
                <Input
                  id="extra-ex-weight"
                  type="number"
                  min={0}
                  max={2000}
                  step="0.5"
                  value={extraWeight}
                  onChange={(e) => setExtraWeight(e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddExerciseOpen(false)}>
              Cancelar
            </Button>
            <Button className="btn-fitness" onClick={handleAddExtraExercise}>
              <Plus className="mr-1.5 h-4 w-4" />
              Incluir no treino
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Alterar Senha */}
      <Dialog
        open={passwordModalOpen}
        onOpenChange={(open) => {
          setPasswordModalOpen(open);
          if (!open) {
            setNewPassword("");
            setConfirmPassword("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Alterar Minha Senha
            </DialogTitle>
            <DialogDescription>
              Defina uma nova senha pessoal (mínimo de 6 caracteres) para acessar o aplicativo.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="student-new-pass">Nova senha</Label>
              <Input
                id="student-new-pass"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="student-confirm-pass">Confirmar nova senha</Label>
              <Input
                id="student-confirm-pass"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPasswordModalOpen(false)}
              disabled={isUpdatingPassword}
            >
              Cancelar
            </Button>
            <Button
              className="btn-fitness"
              onClick={() => void handleUpdatePassword()}
              disabled={isUpdatingPassword}
            >
              {isUpdatingPassword ? "Salvando..." : "Atualizar senha"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentAppShell;
