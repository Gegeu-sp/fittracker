import { useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Brain,
  Copy,
  Loader2,
  Pencil,
  Save,
  X,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { parseStudentObjectives } from "@/lib/studentObjectives";
import type { ResolvedExerciseCatalog } from "@/lib/exerciseCatalog";
import ExerciseAutocompleteBar from "./ExerciseAutocompleteBar";
import LoadPlanOrTemplatePopover, {
  type LoadPlanOrTemplatePayload,
} from "./LoadPlanOrTemplatePopover";
import type { UnrecognizedWorkoutLine } from "@/lib/workoutParserModel";
import type { Database } from "@/integrations/supabase/types";

type AlunoRow = Database["public"]["Tables"]["alunos"]["Row"];

interface WorkoutInputPanelProps {
  alunos: AlunoRow[];
  selectedAluno?: AlunoRow;
  selectedAlunoId: string;
  dataTreino: string;
  tipoTreino: string;
  workoutText: string;
  editingId: string | null;
  hasParsedWorkout: boolean;
  unrecognizedLines: UnrecognizedWorkoutLine[];
  isSaving: boolean;
  isCopyingLast: boolean;
  catalog?: ResolvedExerciseCatalog;
  onSelectAluno: (alunoId: string) => void;
  onChangeDataTreino: (date: string) => void;
  onChangeTipoTreino: (tipo: string) => void;
  onChangeWorkoutText: (text: string) => void;
  onParse: () => void;
  onUseExample: () => void;
  onCopyLastWorkout: () => void;
  onLoadPlanOrTemplate: (payload: LoadPlanOrTemplatePayload) => void;
  onCancelEdit: () => void;
  onSave: () => void;
}

const STATUS_PRIORITY: Record<string, number> = {
  ativo: 0,
  pausado: 1,
  inativo: 2,
};

const UNRECOGNIZED_REASON_LABEL: Record<UnrecognizedWorkoutLine["reason"], string> = {
  invalid_format: "formato não reconhecido",
  missing_exercise: "série sem nome de exercício acima",
  missing_sets: "exercício sem séries válidas",
};

function getStatusLabel(status: string): string {
  if (status === "ativo") return "Ativo";
  if (status === "pausado") return "Pausado";
  return "Inativo";
}

const WorkoutInputPanel = ({
  alunos,
  selectedAluno,
  selectedAlunoId,
  dataTreino,
  tipoTreino,
  workoutText,
  editingId,
  hasParsedWorkout,
  unrecognizedLines,
  isSaving,
  isCopyingLast,
  catalog,
  onSelectAluno,
  onChangeDataTreino,
  onChangeTipoTreino,
  onChangeWorkoutText,
  onParse,
  onUseExample,
  onCopyLastWorkout,
  onLoadPlanOrTemplate,
  onCancelEdit,
  onSave,
}: WorkoutInputPanelProps) => {
  const sortedAlunos = useMemo(() => {
    return [...alunos].sort((a, b) => {
      const rankA = STATUS_PRIORITY[a.status] ?? 3;
      const rankB = STATUS_PRIORITY[b.status] ?? 3;
      if (rankA !== rankB) return rankA - rankB;
      return a.nome.localeCompare(b.nome, "pt-BR");
    });
  }, [alunos]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [cursorPos, setCursorPos] = useState(0);

  const selectedObjectives = useMemo(
    () => parseStudentObjectives(selectedAluno?.objetivo).allItems,
    [selectedAluno?.objetivo],
  );

  return (
    <Card className="card-fitness">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Descrição do Treino
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {editingId && (
          <Alert className="border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="flex items-center gap-2 text-xs text-foreground">
              <Pencil className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span>Editando um treino já salvo no histórico.</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancelEdit}
              className="h-7 text-xs shrink-0"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Cancelar edição
            </Button>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="parser-student-select">Aluno *</Label>
            <Select value={selectedAlunoId} onValueChange={onSelectAluno}>
              <SelectTrigger id="parser-student-select">
                <SelectValue placeholder="Selecione um aluno" />
              </SelectTrigger>
              <SelectContent>
                {sortedAlunos.map((aluno) => (
                  <SelectItem key={aluno.id} value={aluno.id}>
                    <span className="flex items-center gap-2">
                      <span>{aluno.nome}</span>
                      {aluno.status !== "ativo" && (
                        <span className="text-[11px] text-muted-foreground">
                          ({getStatusLabel(aluno.status)})
                        </span>
                      )}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="parser-workout-date">Data do Treino</Label>
            <Input
              id="parser-workout-date"
              type="date"
              value={dataTreino}
              onChange={(e) => onChangeDataTreino(e.target.value)}
            />
          </div>
        </div>

        {selectedAluno && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border/60 bg-secondary/10 px-3 py-2 text-xs">
            <Badge
              variant={selectedAluno.status === "ativo" ? "default" : "outline"}
              className="text-[11px]"
            >
              {getStatusLabel(selectedAluno.status)}
            </Badge>
            {selectedObjectives.length > 0 ? (
              selectedObjectives.map((obj) => (
                <Badge key={obj} variant="secondary" className="text-[11px] font-medium">
                  {obj}
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground">Sem objetivos cadastrados</span>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="parser-workout-type">Tipo de Treino (opcional)</Label>
          <Input
            id="parser-workout-type"
            placeholder="Ex: Treino A - Peito/Tríceps"
            value={tipoTreino}
            onChange={(e) => onChangeTipoTreino(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="workout-text">Cole ou digite a descrição do treino:</Label>
            <div className="flex flex-wrap gap-1.5">
              <LoadPlanOrTemplatePopover
                alunoId={selectedAlunoId || undefined}
                onSelect={onLoadPlanOrTemplate}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCopyLastWorkout}
                disabled={!selectedAlunoId || isCopyingLast}
                className="h-7 text-xs border-primary/30 hover:bg-primary/10"
              >
                {isCopyingLast ? (
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                ) : (
                  <Copy className="h-3 w-3 mr-1" />
                )}
                Copiar último treino
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onUseExample}
                className="h-7 text-xs border-primary/30 hover:bg-primary/10"
              >
                Usar Exemplo
              </Button>
            </div>
          </div>
          <Textarea
            ref={textareaRef}
            id="workout-text"
            placeholder={
              "Exemplo: Supino reto 3x12 com 80kg\nDesenvolvimento 4x10 com 32,5kg\nCrucifixo 3x15 com 20kg"
            }
            className="min-h-[220px] bg-input border-border focus:border-primary resize-y"
            value={workoutText}
            onChange={(e) => {
              onChangeWorkoutText(e.target.value);
              setCursorPos(e.target.selectionStart ?? e.target.value.length);
            }}
            onClick={(e) => setCursorPos(e.currentTarget.selectionStart ?? 0)}
            onKeyUp={(e) => setCursorPos(e.currentTarget.selectionStart ?? 0)}
          />
          {catalog && (
            <ExerciseAutocompleteBar
              value={workoutText}
              cursorPosition={cursorPos}
              catalog={catalog}
              onSelectSuggestion={(nextText, nextCursor) => {
                onChangeWorkoutText(nextText);
                setCursorPos(nextCursor);
                requestAnimationFrame(() => {
                  textareaRef.current?.focus();
                  textareaRef.current?.setSelectionRange(nextCursor, nextCursor);
                });
              }}
            />
          )}
        </div>

        {unrecognizedLines.length > 0 && (
          <Alert variant="destructive" className="py-3">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle className="text-xs font-semibold">
              {unrecognizedLines.length} linha(s) não reconhecida(s) pelo Parser
            </AlertTitle>
            <AlertDescription className="text-xs space-y-1 mt-1">
              {unrecognizedLines.slice(0, 5).map((issue) => (
                <div key={`${issue.lineNumber}-${issue.text}`} className="truncate">
                  <span className="font-semibold tabular-nums">Linha {issue.lineNumber}:</span>{" "}
                  &ldquo;{issue.text}&rdquo; ({UNRECOGNIZED_REASON_LABEL[issue.reason]})
                </div>
              ))}
              {unrecognizedLines.length > 5 && (
                <div className="opacity-80">
                  + {unrecognizedLines.length - 5} outra(s) linha(s) pendente(s) de revisão.
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={onParse} className="btn-fitness flex-1 min-w-[180px]">
            <Brain className="h-4 w-4 mr-2" />
            Validar Treino
          </Button>
        </div>

        {hasParsedWorkout && (
          <div className="pt-4 border-t border-border space-y-2">
            <Button
              type="button"
              onClick={onSave}
              disabled={isSaving || !selectedAlunoId}
              className="btn-fitness w-full"
            >
              {isSaving ? (
                <>
                  <Zap className="h-4 w-4 mr-2 animate-spin" />
                  Salvando Treino...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {editingId ? "Atualizar Treino" : "Salvar no Sistema"}
                </>
              )}
            </Button>
            {!selectedAlunoId && (
              <p className="text-xs text-muted-foreground text-center">
                Selecione um aluno acima para habilitar o salvamento.
              </p>
            )}
          </div>
        )}

        <div className="bg-secondary/10 p-4 rounded-lg border border-secondary/20">
          <h4 className="font-medium text-sm mb-2 text-primary">Formatos Suportados:</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>
              • <strong>Variação de carga:</strong> 1x12x40kg, 1x10x50kg
            </li>
            <li>
              • <strong>Carga constante:</strong> 3x12x20kg, 1x10x20kg
            </li>
            <li>
              • <strong>Exercício unilateral:</strong> 2x10/10x8kg
            </li>
            <li>
              • <strong>Drop-set:</strong> 3x12x100kg, 1x20x80kg
            </li>
            <li>
              • <strong>Formato tradicional:</strong> &quot;Supino 3x12 com 80kg&quot;
            </li>
            <li>• Vírgula como separador decimal (57,5kg)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default WorkoutInputPanel;
