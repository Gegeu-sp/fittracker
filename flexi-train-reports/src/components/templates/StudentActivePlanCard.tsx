import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  FileCode2,
  Loader2,
  Plus,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { formatKg } from "@/lib/numberFormat";
import { suggestNextPlanDivision } from "@/lib/workoutTemplates";
import {
  getStudentActivePlans,
  getWorkoutTemplates,
  saveStudentActivePlans,
} from "@/services/apiTemplates";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

interface StudentActivePlanCardProps {
  studentId: string;
  workouts: WorkoutWithDetails[];
}

interface DraftPlanRow {
  templateId: string;
  rotuloDivisao: string;
}

export default function StudentActivePlanCard({
  studentId,
  workouts,
}: StudentActivePlanCardProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [manageOpen, setManageOpen] = useState(false);
  const [draftRows, setDraftRows] = useState<DraftPlanRow[]>([]);
  const [templateToAdd, setTemplateToAdd] = useState("");

  const { data: activePlans = [], isLoading } = useQuery({
    queryKey: ["student-active-plans", studentId],
    queryFn: () => getStudentActivePlans(studentId),
    enabled: Boolean(studentId),
  });

  const { data: allTemplates = [] } = useQuery({
    queryKey: ["workout-templates"],
    queryFn: getWorkoutTemplates,
  });

  const suggestion = useMemo(
    () => suggestNextPlanDivision(activePlans, workouts),
    [activePlans, workouts],
  );

  const templatesById = useMemo(
    () => new Map(allTemplates.map((t) => [t.id, t])),
    [allTemplates],
  );

  const saveMutation = useMutation({
    mutationFn: () =>
      saveStudentActivePlans(
        studentId,
        draftRows.map((row, idx) => ({
          templateId: row.templateId,
          rotuloDivisao: row.rotuloDivisao,
          ordem: idx,
        })),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["student-active-plans", studentId],
      });
      toast({
        title: "Ficha Ativa atualizada!",
        description: "A rotação de divisões deste aluno já está disponível.",
      });
      setManageOpen(false);
    },
    onError: (err) => {
      toast({
        title: "Erro ao salvar ficha ativa",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const openManageDialog = () => {
    setDraftRows(
      activePlans.map((item) => ({
        templateId: item.template_id,
        rotuloDivisao: item.rotulo_divisao,
      })),
    );
    setTemplateToAdd("");
    setManageOpen(true);
  };

  const handleAddDraftRow = () => {
    if (!templateToAdd) return;
    if (draftRows.some((row) => row.templateId === templateToAdd)) {
      toast({
        title: "Modelo já vinculado",
        description: "Este modelo já faz parte da ficha ativa deste aluno.",
      });
      return;
    }
    const tpl = templatesById.get(templateToAdd);
    const letter = String.fromCharCode(65 + (draftRows.length % 26));
    setDraftRows((prev) => [
      ...prev,
      {
        templateId: templateToAdd,
        rotuloDivisao: tpl?.categoria?.trim() || `Treino ${letter}`,
      },
    ]);
    setTemplateToAdd("");
  };

  const moveRow = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draftRows.length) return;
    setDraftRows((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const loadDivision = (
    path: "/parser" | "/session",
    rotuloDivisao: string,
    workoutText: string,
  ) => {
    navigate(path, {
      state: {
        prefillTemplate: {
          alunoId: studentId,
          tipoTreino: rotuloDivisao,
          workoutText,
        },
      },
    });
  };

  return (
    <>
      <Card className="card-fitness">
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardList className="h-4 w-4 text-primary" />
              Ficha Ativa (Rotação A/B/C)
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {suggestion.item
                ? suggestion.reason === "next_in_rotation"
                  ? `Próxima sugerida após "${suggestion.lastWorkoutType}": ${suggestion.item.rotulo_divisao}`
                  : `Sugestão inicial: ${suggestion.item.rotulo_divisao}`
                : "Vincule modelos da biblioteca para sugerir automaticamente a próxima aula."}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={openManageDialog}>
            Gerenciar Ficha
          </Button>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="text-xs text-muted-foreground flex items-center gap-2 py-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Carregando ficha ativa...
            </div>
          ) : activePlans.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activePlans.map((item, idx) => {
                const isNext = suggestion.index === idx;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                      isNext
                        ? "border-primary/60 bg-primary/8"
                        : "border-border/70 bg-background/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-foreground">
                            {item.rotulo_divisao}
                          </span>
                          {isNext && (
                            <Badge className="text-[10px] gap-1 bg-primary text-primary-foreground">
                              <Sparkles className="h-2.5 w-2.5" />
                              Próxima sugerida
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {item.template.nome}
                        </p>
                      </div>
                    </div>

                    <div className="text-[11px] text-muted-foreground metric-number">
                      {item.template.total_exercicios} ex • {item.template.total_series} séries •{" "}
                      {formatKg(Number(item.template.volume_total) || 0)}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() =>
                          loadDivision(
                            "/parser",
                            item.rotulo_divisao,
                            item.template.workout_text,
                          )
                        }
                      >
                        <FileCode2 className="mr-1 h-3 w-3" />
                        Parser
                      </Button>
                      <Button
                        size="sm"
                        className={`h-7 text-xs ${isNext ? "btn-fitness" : ""}`}
                        variant={isNext ? "default" : "outline"}
                        onClick={() =>
                          loadDivision(
                            "/session",
                            item.rotulo_divisao,
                            item.template.workout_text,
                          )
                        }
                      >
                        <Timer className="mr-1 h-3 w-3" />
                        Ao Vivo
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
              <span>Nenhuma ficha ativa configurada para este aluno.</span>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-primary"
                onClick={() => navigate("/templates")}
              >
                Abrir Biblioteca de Modelos
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Gerenciar Ficha Ativa</DialogTitle>
            <DialogDescription>
              Defina a sequência de divisões (ex.: Treino A → B → C). Treinos históricos não são alterados.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-2">
            <div className="flex gap-2">
              <Select value={templateToAdd} onValueChange={setTemplateToAdd}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Selecione um modelo da biblioteca" />
                </SelectTrigger>
                <SelectContent>
                  {allTemplates.length > 0 ? (
                    allTemplates.map((tpl) => (
                      <SelectItem key={tpl.id} value={tpl.id}>
                        {tpl.nome}
                        {tpl.categoria ? ` (${tpl.categoria})` : ""}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__empty" disabled>
                      Crie modelos em Modelos &amp; Catálogo primeiro
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                onClick={handleAddDraftRow}
                disabled={!templateToAdd || templateToAdd === "__empty"}
              >
                <Plus className="h-4 w-4 mr-1" />
                Adicionar
              </Button>
            </div>

            <div className="space-y-2">
              {draftRows.length > 0 ? (
                draftRows.map((row, idx) => {
                  const tpl = templatesById.get(row.templateId);
                  return (
                    <div
                      key={row.templateId}
                      className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/25 p-2.5"
                    >
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => moveRow(idx, -1)}
                          disabled={idx === 0}
                          className="p-0.5 rounded hover:bg-muted disabled:opacity-30"
                          aria-label="Mover para cima"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRow(idx, 1)}
                          disabled={idx === draftRows.length - 1}
                          className="p-0.5 rounded hover:bg-muted disabled:opacity-30"
                          aria-label="Mover para baixo"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <Input
                          value={row.rotuloDivisao}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, rotuloDivisao: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Rótulo (ex: Treino A)"
                          className="h-8 text-xs"
                        />
                        <p className="text-[11px] text-muted-foreground truncate">
                          {tpl?.nome ?? "Modelo vinculado"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() =>
                          setDraftRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted-foreground text-center py-6">
                  Adicione pelo menos um modelo acima para montar a ficha ativa.
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setManageOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="btn-fitness"
            >
              {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar Ficha Ativa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
