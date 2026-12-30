import {
  Brain,
  CheckCircle,
  Copy,
  Eye,
  Instagram,
  MessageCircle,
  Palette,
  Phone,
  Send,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Database } from "@/integrations/supabase/types";
import { getExerciseTotalReps, type ParsedWorkout } from "@/lib/workoutParserModel";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import {
  getWorkoutCardTheme,
  type WorkoutCardPreferences,
} from "@/lib/workoutCardTheme";

type AlunoRow = Database["public"]["Tables"]["alunos"]["Row"];

interface WorkoutResultPanelProps {
  parsedWorkout: ParsedWorkout | null;
  selectedAluno?: AlunoRow;
  targetNumber: string;
  usingWhatsapp: boolean;
  fallbackTelefone: boolean;
  canSend: boolean;
  whatsappApiConfigured?: boolean;
  isExporting: boolean;
  isSendingWhatsapp: boolean;
  cardPreferences: WorkoutCardPreferences;
  onOpenPreview: () => void;
  onCopyText: () => void;
  onDownloadStory: () => void;
  onOpenWhatsAppDirect: () => void;
  onSendWhatsapp: () => void;
}

const WorkoutResultPanel = ({
  parsedWorkout,
  selectedAluno,
  targetNumber,
  usingWhatsapp,
  fallbackTelefone,
  canSend,
  whatsappApiConfigured = true,
  isExporting,
  isSendingWhatsapp,
  cardPreferences,
  onOpenPreview,
  onCopyText,
  onDownloadStory,
  onOpenWhatsAppDirect,
  onSendWhatsapp,
}: WorkoutResultPanelProps) => {
  const activeTheme = getWorkoutCardTheme(cardPreferences.themeId);

  return (
    <Card className="card-fitness">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <span className="flex items-center gap-2">
            <CheckCircle
              className={`h-5 w-5 ${parsedWorkout ? "text-success" : "text-muted-foreground"}`}
            />
            Resultado em Tempo Real
          </span>
          <Badge variant="outline" className="text-[11px] font-medium gap-1.5">
            <Palette className="h-3 w-3 text-primary" />
            {activeTheme.label}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent>
        {parsedWorkout ? (
          <div className="space-y-6 animate-slide-up">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 gap-4 tabular-nums">
              <div className="bg-primary/10 p-3 rounded-lg text-center">
                <div className="text-2xl font-bold text-primary">
                  {formatIntegerPtBr(parsedWorkout.totalSets)}
                </div>
                <div className="text-xs text-muted-foreground">Séries Totais</div>
              </div>
              <div className="bg-primary/10 p-3 rounded-lg text-center">
                <div className="text-2xl font-bold text-primary">
                  {formatIntegerPtBr(parsedWorkout.totalReps)}
                </div>
                <div className="text-xs text-muted-foreground">Repetições</div>
              </div>
            </div>

            <div className="bg-fitness-gradient p-4 rounded-xl text-center tabular-nums shadow-sm">
              <div className="text-3xl font-bold text-primary-foreground">
                {formatKg(parsedWorkout.totalVolume)}
              </div>
              <div className="text-sm font-medium text-primary-foreground/85">Volume Total</div>
            </div>

            {/* Exercises List & Action Bar */}
            <div className="space-y-3">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-medium text-primary flex items-center gap-2 shrink-0">
                    <Target className="h-4 w-4" />
                    Exercícios Identificados ({parsedWorkout.exercises.length})
                  </h4>

                  {selectedAluno && (
                    <Badge
                      variant="outline"
                      className={
                        usingWhatsapp
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : fallbackTelefone
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                            : "border-destructive/30 text-destructive"
                      }
                    >
                      {usingWhatsapp ? (
                        <>
                          <MessageCircle className="h-3.5 w-3.5 mr-1 shrink-0" />
                          <span className="truncate max-w-[180px]">
                            Via WhatsApp: {targetNumber}
                          </span>
                        </>
                      ) : fallbackTelefone ? (
                        <>
                          <Phone className="h-3.5 w-3.5 mr-1 shrink-0" />
                          <span className="truncate max-w-[180px]">
                            Via Telefone: {targetNumber}
                          </span>
                        </>
                      ) : (
                        <>Sem número cadastrado</>
                      )}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={onOpenPreview}>
                    <Eye className="h-4 w-4 mr-1.5" />
                    Pré-visualizar
                  </Button>

                  <Button type="button" size="sm" variant="outline" onClick={onCopyText}>
                    <Copy className="h-4 w-4 mr-1.5" />
                    Copiar texto
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={onDownloadStory}
                    disabled={isExporting}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white"
                  >
                    {isExporting ? (
                      <Zap className="h-4 w-4 mr-1.5 animate-spin" />
                    ) : (
                      <Instagram className="h-4 w-4 mr-1.5" />
                    )}
                    {isExporting ? "Gerando..." : "Story IG"}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={onOpenWhatsAppDirect}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <MessageCircle className="h-4 w-4 mr-1.5" />
                    Abrir no WhatsApp
                  </Button>

                  {whatsappApiConfigured && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={onSendWhatsapp}
                      disabled={!canSend || isSendingWhatsapp}
                      title={
                        !canSend
                          ? "Selecione um aluno com WhatsApp ou telefone cadastrado"
                          : "Enviar cartão em imagem via Evolution API (opcional)"
                      }
                      className="border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                    >
                      {isSendingWhatsapp ? (
                        <Zap className="h-4 w-4 mr-1.5 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4 mr-1.5" />
                      )}
                      {isSendingWhatsapp ? "Enviando..." : "Enviar Cartão"}
                    </Button>
                  )}
                </div>
              </div>

              <div className="max-h-[540px] overflow-y-auto pr-1 space-y-3">
                {parsedWorkout.exercises.map((exercise, index) => {
                  const totalRepsExercise = getExerciseTotalReps(exercise);
                  return (
                    <div
                      key={`${exercise.name}-${index}`}
                      className="bg-secondary/10 p-3 rounded-lg border border-secondary/20"
                    >
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 mb-2">
                        <h5 className="font-medium text-foreground break-words">
                          <span className="text-primary/80 mr-1.5 tabular-nums">{index + 1}.</span>
                          {exercise.name}
                        </h5>

                        <Badge
                          variant="outline"
                          className="border-primary/30 text-primary shrink-0 tabular-nums"
                        >
                          {formatIntegerPtBr(exercise.totalSets)}s • {formatIntegerPtBr(totalRepsExercise)}r •{" "}
                          {formatKg(exercise.totalVolume)}
                        </Badge>
                      </div>

                      <div className="space-y-1">
                        {exercise.details.map((detail, detailIndex) => (
                          <div
                            key={detailIndex}
                            className="flex items-center justify-between gap-2 text-sm text-muted-foreground tabular-nums"
                          >
                            <span>
                              {detail.sets} série{detail.sets > 1 ? "s" : ""} × {detail.reps} rep ×{" "}
                              {formatKg(detail.weight)}
                            </span>
                            <span className="font-medium text-foreground/80 shrink-0">
                              = {formatKg(detail.volume)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Summary */}
            <div className="bg-success/10 p-4 rounded-lg border border-success/20">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-success" />
                <span className="font-medium text-success">Resumo do Treino</span>
              </div>
              <p className="text-sm text-muted-foreground tabular-nums">{parsedWorkout.summary}</p>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>
              Cole ou digite a descrição do treino ao lado para visualizar o cálculo e personalizar
              o cartão em tempo real.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WorkoutResultPanel;
