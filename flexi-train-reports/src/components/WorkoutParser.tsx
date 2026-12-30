import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, RotateCcw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useExerciseCatalog } from "@/hooks/useExerciseCatalog";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import { getScopedStorageKey } from "@/lib/authValidation";
import {
  clearParserDraft,
  hasMeaningfulParserDraft,
  loadParserDraft,
  saveParserDraft,
} from "@/lib/parserDraft";
import { formatTrainerSignatureLine } from "@/lib/trainerProfile";
import { getAlunos } from "@/services/apiAlunos";
import { createWorkout, getWorkoutsByAluno, updateWorkout } from "@/services/apiWorkouts";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import { isWhatsappConfigured, sendWorkoutImage } from "@/services/apiWhatsapp";
import { buildWhatsAppShareUrl, resolveStudentPhone } from "@/lib/whatsappShare";
import { formatDateDisplay } from "@/lib/utils";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import type { PrefillParserState } from "@/lib/studentPeriodExport";
import {
  findUnrecognizedWorkoutLines,
  parseWorkoutTextModel,
  serializeWorkoutToText,
  type EditWorkoutState,
} from "@/lib/workoutParserModel";
import {
  captureElementAsPngDataUrl,
  downloadDataUrlAsPng,
  extractBase64FromDataUrl,
} from "@/lib/workoutCardExport";
import {
  formatWorkoutShareText,
  getWorkoutCardTheme,
  loadWorkoutCardPreferences,
  saveWorkoutCardPreferences,
  type WorkoutCardPreferences,
} from "@/lib/workoutCardTheme";
import WorkoutCardPreview from "./parser/WorkoutCardPreview";
import WorkoutCardPreviewModal from "./parser/WorkoutCardPreviewModal";
import WorkoutInputPanel from "./parser/WorkoutInputPanel";
import WorkoutResultPanel from "./parser/WorkoutResultPanel";
import type { LoadPlanOrTemplatePayload } from "./parser/LoadPlanOrTemplatePopover";

const EXAMPLE_WORKOUT_TEXT = `Agachamento livre
1x12x40kg
1x10x50kg
1x8x60kg
1x6x70kg

Supino inclinado
3x12x20kg
1x10x20kg
1x8x20kg

Rosca direta unil.
1x12x6kg
2x10/10x8kg
1x8/8x10kg

Leg press
3x12x100kg
1x20x80kg`;

const WorkoutParser = () => {
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { catalog } = useExerciseCatalog();
  const { profile: trainerProfile } = useTrainerProfile();
  const trainerSignatureLine = useMemo(
    () => formatTrainerSignatureLine(trainerProfile),
    [trainerProfile],
  );

  const [workoutText, setWorkoutText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isCopyingLast, setIsCopyingLast] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSendingWhatsapp, setIsSendingWhatsapp] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmWhatsappOpen, setConfirmWhatsappOpen] = useState(false);
  const [confirmCancelEditOpen, setConfirmCancelEditOpen] = useState(false);
  const [pendingCopyWorkout, setPendingCopyWorkout] = useState<{
    text: string;
    tipoTreino?: string;
    sourceLabel?: string;
  } | null>(null);
  const [restoredDraftBanner, setRestoredDraftBanner] = useState(false);
  const draftHydratedRef = useRef(false);
  const [selectedAlunoId, setSelectedAlunoId] = useState("");
  const [dataTreino, setDataTreino] = useState(() => formatLocalIsoDate(new Date()));
  const [tipoTreino, setTipoTreino] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingObservacoes, setEditingObservacoes] = useState<string | undefined>(undefined);
  const [cardPreferences, setCardPreferences] = useState<WorkoutCardPreferences>(() =>
    loadWorkoutCardPreferences(user?.id),
  );
  const whatsappApiConfigured = isWhatsappConfigured();

  useEffect(() => {
    setCardPreferences(loadWorkoutCardPreferences(user?.id));
  }, [user?.id]);

  const handleUpdateCardPreferences = (patch: Partial<WorkoutCardPreferences>) => {
    setCardPreferences((prev) => {
      const next: WorkoutCardPreferences = { ...prev, ...patch };
      saveWorkoutCardPreferences(user?.id, next);
      return next;
    });
  };

  const { data: alunos = [], isError: isStudentsError } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  useEffect(() => {
    if (isStudentsError) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar a lista de alunos.",
        variant: "destructive",
      });
    }
  }, [isStudentsError]);

  // Fonte única em tempo real: nunca permite salvar ou exportar dados desatualizados
  const parsedWorkout = useMemo(() => {
    const raw = parseWorkoutTextModel(workoutText);
    return raw.exercises.length > 0 ? raw : null;
  }, [workoutText]);

  const unrecognizedLines = useMemo(
    () => findUnrecognizedWorkoutLines(workoutText),
    [workoutText],
  );

  const selectedAluno = alunos.find((a) => a.id === selectedAlunoId);
  const resolvedPhone = resolveStudentPhone(selectedAluno);
  const usingWhatsapp = resolvedPhone.source === "whatsapp";
  const fallbackTelefone = resolvedPhone.source === "telefone";
  const targetNumber = resolvedPhone.display || "";
  const canSend = Boolean(selectedAluno && resolvedPhone.normalized);
  const activeTheme = getWorkoutCardTheme(cardPreferences.themeId);
  const dateFormatted = formatDateDisplay(dataTreino);

  const effectiveCardPreferences = useMemo<WorkoutCardPreferences>(() => {
    const hasCustomQuote =
      cardPreferences.motivationalQuote.trim() !== "" &&
      cardPreferences.motivationalQuote.trim() !== "Foco, consistência e evolução.";
    return {
      ...cardPreferences,
      brandHandle:
        cardPreferences.brandHandle.trim() || trainerProfile.instagram.trim(),
      motivationalQuote: hasCustomQuote
        ? cardPreferences.motivationalQuote
        : trainerProfile.signatureQuote.trim() || cardPreferences.motivationalQuote,
    };
  }, [cardPreferences, trainerProfile]);

  // Hidratação síncrona vinda do Histórico (edição/repetir), da extração por período do Aluno, de Modelo/Ficha Ativa ou atalho de aluno
  useEffect(() => {
    const state = location.state as {
      editWorkout?: EditWorkoutState;
      prefillParser?: PrefillParserState;
      prefillTemplate?: { alunoId?: string; tipoTreino?: string; workoutText: string };
      preselectedAlunoId?: string;
    } | null;

    if (state?.editWorkout) {
      const workout = state.editWorkout;
      draftHydratedRef.current = true;
      setRestoredDraftBanner(false);
      setEditingId(workout.id);
      setEditingObservacoes(workout.observacoes ?? undefined);
      setSelectedAlunoId(workout.aluno_id);
      setDataTreino(workout.data_treino);
      setTipoTreino(workout.tipo_treino || "");
      setWorkoutText(serializeWorkoutToText(workout.exercises));
      window.history.replaceState({}, document.title);
      return;
    }

    if (state?.prefillTemplate) {
      const tpl = state.prefillTemplate;
      draftHydratedRef.current = true;
      setRestoredDraftBanner(false);
      setEditingId(null);
      setEditingObservacoes(undefined);
      if (tpl.alunoId) setSelectedAlunoId(tpl.alunoId);
      setDataTreino(formatLocalIsoDate(new Date()));
      setTipoTreino(tpl.tipoTreino || "");
      setWorkoutText(tpl.workoutText);
      toast({
        title: "Modelo carregado no Parser",
        description: "Ajuste cargas ou repetições livremente — o modelo original não será alterado.",
      });
      window.history.replaceState({}, document.title);
      return;
    }

    if (state?.prefillParser) {
      const prefill = state.prefillParser;
      draftHydratedRef.current = true;
      setRestoredDraftBanner(false);
      setEditingId(null);
      setEditingObservacoes(undefined);
      setSelectedAlunoId(prefill.alunoId);
      setDataTreino(prefill.dataTreino || formatLocalIsoDate(new Date()));
      setTipoTreino(prefill.tipoTreino || "");
      setWorkoutText(prefill.workoutText);

      const parsed = parseWorkoutTextModel(prefill.workoutText);
      if (parsed.exercises.length > 0) {
        toast({
          title: "Parser do período carregado",
          description: `${parsed.exercises.length} exercício(s) pronto(s) para revisão ou novo salvamento.`,
        });
      }

      window.history.replaceState({}, document.title);
      return;
    }

    if (state?.preselectedAlunoId) {
      draftHydratedRef.current = true;
      setRestoredDraftBanner(false);
      setEditingId(null);
      setEditingObservacoes(undefined);
      setSelectedAlunoId(state.preselectedAlunoId);
      setDataTreino(formatLocalIsoDate(new Date()));
      window.history.replaceState({}, document.title);
      return;
    }

    if (!draftHydratedRef.current && user?.id) {
      draftHydratedRef.current = true;
      const savedDraft = loadParserDraft(user.id);
      if (savedDraft) {
        setSelectedAlunoId(savedDraft.selectedAlunoId || "");
        setDataTreino(savedDraft.workoutDate || formatLocalIsoDate(new Date()));
        setTipoTreino(savedDraft.tipoTreino || "");
        setWorkoutText(savedDraft.workoutText || "");
        setRestoredDraftBanner(true);
      }
    }
  }, [location.state, user?.id]);

  // Persistência automática do rascunho fora do modo edição
  useEffect(() => {
    if (!draftHydratedRef.current || !user?.id || editingId) return;
    const draft = {
      schemaVersion: 1 as const,
      updatedAt: Date.now(),
      selectedAlunoId,
      workoutDate: dataTreino,
      tipoTreino,
      workoutText,
    };
    if (hasMeaningfulParserDraft(draft)) {
      saveParserDraft(user.id, draft);
    } else {
      clearParserDraft(user.id);
    }
  }, [user?.id, editingId, selectedAlunoId, dataTreino, tipoTreino, workoutText]);

  const resetForm = () => {
    clearParserDraft(user?.id);
    setRestoredDraftBanner(false);
    setWorkoutText("");
    setSelectedAlunoId("");
    setTipoTreino("");
    setEditingId(null);
    setEditingObservacoes(undefined);
    setDataTreino(formatLocalIsoDate(new Date()));
  };

  const handleParseWorkout = () => {
    if (!workoutText.trim()) {
      toast({
        title: "Erro",
        description: "Por favor, insira a descrição do treino.",
        variant: "destructive",
      });
      return;
    }

    if (!parsedWorkout) {
      toast({
        title: "Nenhum exercício reconhecido",
        description: "Verifique o formato informado e tente novamente.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Treino validado!",
      description:
        unrecognizedLines.length > 0
          ? `${parsedWorkout.exercises.length} exercício(s) válido(s), com ${unrecognizedLines.length} linha(s) para revisar.`
          : `${parsedWorkout.exercises.length} exercício(s) pronto(s) sem erros.`,
    });
  };

  const handleUseExample = () => {
    setWorkoutText(EXAMPLE_WORKOUT_TEXT);
  };

  const applyCopiedWorkout = (text: string, nextTipo?: string, sourceLabel?: string) => {
    setWorkoutText(text);
    if (nextTipo && (!tipoTreino.trim() || sourceLabel)) {
      setTipoTreino(nextTipo);
    }
    toast({
      title: sourceLabel ? `${sourceLabel} carregado` : "Último treino carregado",
      description: sourceLabel
        ? "Ajuste cargas ou repetições livremente — o modelo original permanece intacto."
        : "Os exercícios da última sessão foram preenchidos no Parser.",
    });
  };

  const handleLoadPlanOrTemplate = (payload: LoadPlanOrTemplatePayload) => {
    if (workoutText.trim().length > 0 && workoutText.trim() !== payload.workoutText.trim()) {
      setPendingCopyWorkout({
        text: payload.workoutText,
        tipoTreino: payload.tipoTreino,
        sourceLabel: payload.sourceLabel,
      });
      return;
    }
    applyCopiedWorkout(payload.workoutText, payload.tipoTreino, payload.sourceLabel);
  };

  const handleCopyLastWorkout = async () => {
    if (!selectedAlunoId) {
      toast({
        title: "Selecione um aluno",
        description: "Escolha um aluno cadastrado para copiar o último treino.",
        variant: "destructive",
      });
      return;
    }

    setIsCopyingLast(true);
    try {
      const history = await getWorkoutsByAluno(selectedAlunoId);
      if (!history || history.length === 0) {
        toast({
          title: "Sem treinos anteriores",
          description: "Este aluno ainda não possui treinos salvos para copiar.",
        });
        return;
      }

      const latest = history[0];
      const serialized = serializeWorkoutToText(
        latest.exercises.map((ex) => ({
          nome: ex.nome,
          exercise_sets: ex.exercise_sets.map((s) => ({
            series: s.series,
            repeticoes: s.repeticoes,
            peso: s.peso,
          })),
        })),
      );

      if (!serialized.trim()) {
        toast({
          title: "Treino sem exercícios",
          description: "O último treino registrado não contém séries válidas.",
        });
        return;
      }

      if (workoutText.trim().length > 0 && workoutText.trim() !== serialized.trim()) {
        setPendingCopyWorkout({
          text: serialized,
          tipoTreino: latest.tipo_treino || undefined,
        });
        return;
      }

      applyCopiedWorkout(serialized, latest.tipo_treino || undefined);
    } catch (error) {
      console.error("Erro ao copiar último treino:", error);
      toast({
        title: "Erro ao buscar histórico",
        description: "Não foi possível carregar o último treino do aluno agora.",
        variant: "destructive",
      });
    } finally {
      setIsCopyingLast(false);
    }
  };

  const handleCancelEdit = () => {
    if (workoutText.trim().length > 0) {
      setConfirmCancelEditOpen(true);
      return;
    }
    resetForm();
  };

  const handleSaveWorkout = async () => {
    if (!parsedWorkout || !selectedAlunoId) {
      toast({
        title: "Erro",
        description: "Selecione um aluno e informe um treino válido antes de salvar.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const exercisesData = parsedWorkout.exercises.map((exercise, index) => ({
        nome: exercise.name,
        ordem: index + 1,
        sets: exercise.details.map((detail, setIndex) => ({
          series: detail.sets,
          repeticoes: detail.reps.toString(),
          peso: detail.weight,
          volume: detail.volume,
          ordem: setIndex + 1,
        })),
      }));

      if (editingId) {
        await updateWorkout(editingId, {
          alunoId: selectedAlunoId,
          dataTreino,
          tipoTreino: tipoTreino || undefined,
          observacoes: editingObservacoes,
          exercises: exercisesData,
        });
      } else {
        await createWorkout({
          alunoId: selectedAlunoId,
          dataTreino,
          tipoTreino: tipoTreino || undefined,
          exercises: exercisesData,
        });
      }

      await invalidateTrainingQueries(queryClient, selectedAlunoId);

      toast({
        title: editingId ? "Treino atualizado!" : "Treino salvo com sucesso!",
        description: `Treino de ${selectedAluno?.nome ?? "aluno"} foi ${editingId ? "atualizado" : "registrado"} no sistema.`,
      });

      resetForm();
    } catch (error) {
      console.error("Erro ao salvar treino:", error);
      toast({
        title: "Erro ao salvar treino",
        description: "Não foi possível salvar o treino. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyShareText = async () => {
    if (!parsedWorkout) return;
    const text = formatWorkoutShareText({
      parsedWorkout,
      studentName: selectedAluno?.nome,
      dateFormatted,
      workoutType: tipoTreino,
      brandHandle: effectiveCardPreferences.brandHandle,
      trainerSignature: trainerSignatureLine,
    });

    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Texto copiado!",
        description: "Treino formatado copiado para a área de transferência.",
      });
    } catch {
      toast({
        title: "Não foi possível copiar",
        description: "Permita o acesso à área de transferência no navegador e tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadStory = async () => {
    if (!parsedWorkout || isExporting) return;

    setIsExporting(true);
    toast({ title: "Gerando Story...", description: `Aplicando tema ${activeTheme.label}...` });
    try {
      const dataUrl = await captureElementAsPngDataUrl("hidden-blue-card", {
        minHeight: 1280,
        backgroundColor: activeTheme.exportBackgroundColor,
      });
      if (!dataUrl) {
        toast({
          title: "Erro",
          description: "Não foi possível gerar a imagem.",
          variant: "destructive",
        });
        return;
      }

      const studentFileLabel = selectedAluno?.nome.replace(/\s+/g, "_") || "aluno";
      await downloadDataUrlAsPng(dataUrl, `Treino_${studentFileLabel}_${dataTreino}.png`);
      toast({ title: "Sucesso!", description: "Imagem baixada." });
    } catch (error) {
      console.error("Erro ao baixar Story:", error);
      toast({
        title: "Erro",
        description: "Não foi possível gerar a imagem.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenWhatsAppDirect = () => {
    if (!parsedWorkout) return;
    const text = formatWorkoutShareText({
      parsedWorkout,
      studentName: selectedAluno?.nome,
      dateFormatted,
      workoutType: tipoTreino,
      brandHandle: effectiveCardPreferences.brandHandle,
      trainerSignature: trainerSignatureLine,
    });
    const url = buildWhatsAppShareUrl(text, selectedAluno);
    if (resolvedPhone.source === "none") {
      toast({
        title: "Sem telefone cadastrado",
        description:
          "Abrindo o WhatsApp com o texto pronto para você escolher o contato manualmente.",
      });
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleRequestSendWhatsapp = () => {
    if (!parsedWorkout || !selectedAlunoId) {
      toast({
        title: "Erro",
        description: "Selecione um aluno e informe um treino válido.",
        variant: "destructive",
      });
      return;
    }

    if (!targetNumber) {
      toast({
        title: "Telefone ausente",
        description: "Preencha o WhatsApp no cadastro do aluno.",
        variant: "destructive",
      });
      return;
    }

    setConfirmWhatsappOpen(true);
  };

  const executeSendWhatsapp = async () => {
    setConfirmWhatsappOpen(false);
    if (!parsedWorkout || !selectedAlunoId || !targetNumber) return;

    setIsSendingWhatsapp(true);
    try {
      const dataUrl = await captureElementAsPngDataUrl("hidden-blue-card", {
        minHeight: 1280,
        backgroundColor: activeTheme.exportBackgroundColor,
      });
      const base64 = dataUrl ? extractBase64FromDataUrl(dataUrl) : null;
      if (!base64) {
        toast({
          title: "Erro",
          description: "Falha ao gerar imagem do treino.",
          variant: "destructive",
        });
        return;
      }

      toast({ title: "Enviando", description: `Enviando para ${targetNumber}...` });
      const storageKey = user
        ? getScopedStorageKey(user.id, "whatsapp_instance_name")
        : "whatsapp_instance_name";
      const instanceName = localStorage.getItem(storageKey) || "Personal";
      const caption = `Treino ${dateFormatted}${tipoTreino ? ` - ${tipoTreino}` : ""}`;

      await sendWorkoutImage(instanceName, targetNumber, base64, caption);
      toast({ title: "Enviado", description: "Treino enviado via WhatsApp." });
    } catch (error) {
      console.error("Erro ao enviar treino via WhatsApp:", error);
      toast({
        title: "Erro ao enviar",
        description: "Verifique a conexão com o serviço do WhatsApp.",
        variant: "destructive",
      });
    } finally {
      setIsSendingWhatsapp(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
      <WorkoutCardPreview
        id="hidden-blue-card"
        parsedWorkout={parsedWorkout}
        studentName={selectedAluno?.nome || "ALUNO"}
        date={dateFormatted}
        workoutType={tipoTreino}
        preferences={effectiveCardPreferences}
        trainerSignatureLine={trainerSignatureLine}
        previewMode="hidden"
      />

      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Brain className="h-5 w-5" />
            </span>
            Parser Inteligente de Treinos
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Transforme descrições em texto em cartões modernos e relatórios estruturados em tempo
            real
          </p>
        </div>

        {restoredDraftBanner && !editingId && (
          <Alert className="border-primary/30 bg-primary/5 flex flex-wrap items-center justify-between gap-3">
            <AlertDescription className="text-sm text-foreground">
              Rascunho anterior do Parser restaurado automaticamente.
            </AlertDescription>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetForm}
              className="shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Descartar rascunho
            </Button>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <WorkoutInputPanel
            alunos={alunos}
            selectedAluno={selectedAluno}
            selectedAlunoId={selectedAlunoId}
            dataTreino={dataTreino}
            tipoTreino={tipoTreino}
            workoutText={workoutText}
            editingId={editingId}
            hasParsedWorkout={Boolean(parsedWorkout)}
            unrecognizedLines={unrecognizedLines}
            isSaving={isSaving}
            isCopyingLast={isCopyingLast}
            catalog={catalog}
            onSelectAluno={setSelectedAlunoId}
            onChangeDataTreino={setDataTreino}
            onChangeTipoTreino={setTipoTreino}
            onChangeWorkoutText={setWorkoutText}
            onParse={handleParseWorkout}
            onUseExample={handleUseExample}
            onCopyLastWorkout={handleCopyLastWorkout}
            onLoadPlanOrTemplate={handleLoadPlanOrTemplate}
            onCancelEdit={handleCancelEdit}
            onSave={handleSaveWorkout}
          />

          <WorkoutResultPanel
            parsedWorkout={parsedWorkout}
            selectedAluno={selectedAluno}
            targetNumber={targetNumber}
            usingWhatsapp={usingWhatsapp}
            fallbackTelefone={fallbackTelefone}
            canSend={canSend}
            whatsappApiConfigured={whatsappApiConfigured}
            isExporting={isExporting}
            isSendingWhatsapp={isSendingWhatsapp}
            cardPreferences={effectiveCardPreferences}
            onOpenPreview={() => setPreviewOpen(true)}
            onCopyText={handleCopyShareText}
            onDownloadStory={handleDownloadStory}
            onOpenWhatsAppDirect={handleOpenWhatsAppDirect}
            onSendWhatsapp={handleRequestSendWhatsapp}
          />
        </div>
      </div>

      <WorkoutCardPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        parsedWorkout={parsedWorkout}
        studentName={selectedAluno?.nome || "ALUNO"}
        dateFormatted={dateFormatted}
        workoutType={tipoTreino}
        preferences={effectiveCardPreferences}
        trainerSignatureLine={trainerSignatureLine}
        onUpdatePreferences={handleUpdateCardPreferences}
        canSendWhatsapp={canSend}
        showWhatsappApiButton={whatsappApiConfigured}
        isExporting={isExporting}
        isSendingWhatsapp={isSendingWhatsapp}
        onDownloadStory={handleDownloadStory}
        onCopyText={handleCopyShareText}
        onRequestSendWhatsapp={handleRequestSendWhatsapp}
      />

      <ConfirmDialog
        open={Boolean(pendingCopyWorkout)}
        onClose={() => setPendingCopyWorkout(null)}
        onConfirm={() => {
          if (pendingCopyWorkout) {
            applyCopiedWorkout(
              pendingCopyWorkout.text,
              pendingCopyWorkout.tipoTreino,
              pendingCopyWorkout.sourceLabel,
            );
          }
          setPendingCopyWorkout(null);
        }}
        title="Substituir exercícios atuais?"
        description={
          pendingCopyWorkout?.sourceLabel
            ? `Já existem exercícios digitados no Parser. Deseja substituí-los por "${pendingCopyWorkout.sourceLabel}"?`
            : "Já existem exercícios digitados no Parser. Deseja substituí-los pelo último treino registrado deste aluno?"
        }
        confirmText="Substituir"
        cancelText="Manter atual"
      />

      <ConfirmDialog
        open={confirmCancelEditOpen}
        onClose={() => setConfirmCancelEditOpen(false)}
        onConfirm={() => {
          setConfirmCancelEditOpen(false);
          resetForm();
        }}
        title="Cancelar edição?"
        description="As alterações feitas neste treino serão descartadas e o formulário voltará para criação de um novo treino."
        confirmText="Cancelar edição"
        cancelText="Continuar editando"
        variant="destructive"
      />

      <ConfirmDialog
        open={confirmWhatsappOpen}
        onClose={() => setConfirmWhatsappOpen(false)}
        onConfirm={executeSendWhatsapp}
        title="Confirmar envio via WhatsApp"
        description={`Enviar cartão (${activeTheme.label}) de ${selectedAluno?.nome ?? "aluno"} para ${targetNumber} (${usingWhatsapp ? "WhatsApp" : "Telefone"})?`}
        confirmText="Enviar agora"
        cancelText="Voltar"
      />
    </div>
  );
};

export default WorkoutParser;
