import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getScopedStorageKey } from "@/lib/authValidation";
import { getAlunos } from "@/services/apiAlunos";
import { createWorkout, updateWorkout } from "@/services/apiWorkouts";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import { sendWorkoutImage } from "@/services/apiWhatsapp";
import { formatDateDisplay } from "@/lib/utils";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import type { PrefillParserState } from "@/lib/studentPeriodExport";
import {
  parseWorkoutTextModel,
  serializeWorkoutToText,
  type EditWorkoutState,
  type ParsedWorkout,
} from "@/lib/workoutParserModel";
import {
  captureElementAsPngDataUrl,
  downloadDataUrlAsPng,
  extractBase64FromDataUrl,
} from "@/lib/workoutCardExport";
import WorkoutCardPreview from "./parser/WorkoutCardPreview";
import WorkoutInputPanel from "./parser/WorkoutInputPanel";
import WorkoutResultPanel from "./parser/WorkoutResultPanel";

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

  const [workoutText, setWorkoutText] = useState("");
  const [parsedWorkout, setParsedWorkout] = useState<ParsedWorkout | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSendingWhatsapp, setIsSendingWhatsapp] = useState(false);
  const [selectedAlunoId, setSelectedAlunoId] = useState("");
  const [dataTreino, setDataTreino] = useState(() => formatLocalIsoDate(new Date()));
  const [tipoTreino, setTipoTreino] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingObservacoes, setEditingObservacoes] = useState<string | undefined>(undefined);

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

  const selectedAluno = alunos.find((a) => a.id === selectedAlunoId);
  const usingWhatsapp = Boolean(selectedAluno?.whatsapp);
  const fallbackTelefone = Boolean(selectedAluno?.telefone) && !usingWhatsapp;
  const targetNumber = selectedAluno?.whatsapp || selectedAluno?.telefone || "";
  const canSend = Boolean(selectedAluno && targetNumber);

  // Hidratação síncrona vinda do Histórico (edição/repetir) ou da extração por período do Aluno
  useEffect(() => {
    const state = location.state as {
      editWorkout?: EditWorkoutState;
      prefillParser?: PrefillParserState;
    } | null;

    if (state?.editWorkout) {
      const workout = state.editWorkout;
      setEditingId(workout.id);
      setEditingObservacoes(workout.observacoes ?? undefined);
      setSelectedAlunoId(workout.aluno_id);
      setDataTreino(workout.data_treino);
      setTipoTreino(workout.tipo_treino || "");

      const text = serializeWorkoutToText(workout.exercises);
      setWorkoutText(text);

      const parsed = parseWorkoutTextModel(text);
      setParsedWorkout(parsed.exercises.length > 0 ? parsed : null);

      window.history.replaceState({}, document.title);
      return;
    }

    if (state?.prefillParser) {
      const prefill = state.prefillParser;
      setEditingId(null);
      setEditingObservacoes(undefined);
      setSelectedAlunoId(prefill.alunoId);
      setDataTreino(prefill.dataTreino || formatLocalIsoDate(new Date()));
      setTipoTreino(prefill.tipoTreino || "");
      setWorkoutText(prefill.workoutText);

      const parsed = parseWorkoutTextModel(prefill.workoutText);
      setParsedWorkout(parsed.exercises.length > 0 ? parsed : null);

      if (parsed.exercises.length > 0) {
        toast({
          title: "Parser do período carregado",
          description: `${parsed.exercises.length} exercício(s) pronto(s) para revisão ou novo salvamento.`,
        });
      }

      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleParseWorkout = () => {
    if (!workoutText.trim()) {
      toast({
        title: "Erro",
        description: "Por favor, insira a descrição do treino.",
        variant: "destructive",
      });
      return;
    }

    const parsed = parseWorkoutTextModel(workoutText);
    if (parsed.exercises.length === 0) {
      setParsedWorkout(null);
      toast({
        title: "Nenhum exercício reconhecido",
        description: "Verifique o formato informado e tente novamente.",
        variant: "destructive",
      });
      return;
    }

    setParsedWorkout(parsed);
    toast({
      title: "Treino processado com sucesso!",
      description: `${parsed.exercises.length} exercício${parsed.exercises.length > 1 ? "s" : ""} identificado${parsed.exercises.length > 1 ? "s" : ""}.`,
    });
  };

  const handleUseExample = () => {
    setWorkoutText(EXAMPLE_WORKOUT_TEXT);
    setParsedWorkout(null);
  };

  const handleSaveWorkout = async () => {
    if (!parsedWorkout || !selectedAlunoId) {
      toast({
        title: "Erro",
        description: "Selecione um aluno e processe o treino antes de salvar.",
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

      setWorkoutText("");
      setParsedWorkout(null);
      setSelectedAlunoId("");
      setTipoTreino("");
      setEditingId(null);
      setEditingObservacoes(undefined);
      setDataTreino(formatLocalIsoDate(new Date()));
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

  const handleDownloadStory = async () => {
    if (!parsedWorkout || isExporting) return;

    setIsExporting(true);
    toast({ title: "Gerando Story...", description: "Preparando imagem alinhada..." });
    try {
      const dataUrl = await captureElementAsPngDataUrl("hidden-blue-card");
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

  const handleSendWhatsapp = async () => {
    if (!parsedWorkout || !selectedAlunoId) {
      toast({
        title: "Erro",
        description: "Selecione um aluno e processe o treino.",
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

    setIsSendingWhatsapp(true);
    try {
      const dataUrl = await captureElementAsPngDataUrl("hidden-blue-card");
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
      const caption = `Treino ${formatDateDisplay(dataTreino)}${tipoTreino ? ` - ${tipoTreino}` : ""}`;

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
        date={formatDateDisplay(dataTreino)}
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
            Transforme descrições em texto em relatórios estruturados automaticamente
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <WorkoutInputPanel
            alunos={alunos}
            selectedAlunoId={selectedAlunoId}
            dataTreino={dataTreino}
            tipoTreino={tipoTreino}
            workoutText={workoutText}
            editingId={editingId}
            hasParsedWorkout={Boolean(parsedWorkout)}
            isSaving={isSaving}
            onSelectAluno={setSelectedAlunoId}
            onChangeDataTreino={setDataTreino}
            onChangeTipoTreino={setTipoTreino}
            onChangeWorkoutText={setWorkoutText}
            onParse={handleParseWorkout}
            onUseExample={handleUseExample}
            onSave={handleSaveWorkout}
          />

          <WorkoutResultPanel
            parsedWorkout={parsedWorkout}
            selectedAluno={selectedAluno}
            targetNumber={targetNumber}
            usingWhatsapp={usingWhatsapp}
            fallbackTelefone={fallbackTelefone}
            canSend={canSend}
            isExporting={isExporting}
            isSendingWhatsapp={isSendingWhatsapp}
            onDownloadStory={handleDownloadStory}
            onSendWhatsapp={handleSendWhatsapp}
          />
        </div>
      </div>
    </div>
  );
};

export default WorkoutParser;
