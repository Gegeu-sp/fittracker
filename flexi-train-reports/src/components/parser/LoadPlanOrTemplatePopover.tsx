import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, FolderOpen, Loader2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getStudentActivePlans, getWorkoutTemplates } from "@/services/apiTemplates";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import { cn } from "@/lib/utils";

export interface LoadPlanOrTemplatePayload {
  tipoTreino: string;
  workoutText: string;
  sourceLabel: string;
}

interface LoadPlanOrTemplatePopoverProps {
  alunoId?: string;
  onSelect: (payload: LoadPlanOrTemplatePayload) => void;
  disabled?: boolean;
  className?: string;
}

const LoadPlanOrTemplatePopover = ({
  alunoId,
  onSelect,
  disabled,
  className,
}: LoadPlanOrTemplatePopoverProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const { data: activePlans = [], isLoading: isLoadingPlans } = useQuery({
    queryKey: ["student-active-plans", alunoId],
    queryFn: () => getStudentActivePlans(alunoId!),
    enabled: open && Boolean(alunoId),
  });

  const { data: templates = [], isLoading: isLoadingTemplates } = useQuery({
    queryKey: ["workout-templates"],
    queryFn: getWorkoutTemplates,
    enabled: open,
  });

  const normalizedQuery = search.trim().toLowerCase();

  const filteredPlans = useMemo(() => {
    if (!normalizedQuery) return activePlans;
    return activePlans.filter((item) => {
      const tpl = item.template;
      return (
        item.rotulo_divisao.toLowerCase().includes(normalizedQuery) ||
        (tpl?.nome ?? "").toLowerCase().includes(normalizedQuery) ||
        (tpl?.categoria ?? "").toLowerCase().includes(normalizedQuery)
      );
    });
  }, [activePlans, normalizedQuery]);

  const filteredTemplates = useMemo(() => {
    if (!normalizedQuery) return templates;
    return templates.filter(
      (tpl) =>
        tpl.nome.toLowerCase().includes(normalizedQuery) ||
        (tpl.categoria ?? "").toLowerCase().includes(normalizedQuery) ||
        (tpl.descricao ?? "").toLowerCase().includes(normalizedQuery),
    );
  }, [templates, normalizedQuery]);

  const handleChoose = (payload: LoadPlanOrTemplatePayload) => {
    setOpen(false);
    setSearch("");
    onSelect(payload);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={cn("h-7 text-xs border-primary/30 hover:bg-primary/10", className)}
      >
        <FolderOpen className="h-3 w-3 mr-1" />
        Carregar ficha/modelo
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch("");
        }}
      >
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-primary" />
              Carregar Ficha Ativa ou Modelo
            </DialogTitle>
            <DialogDescription>
              Selecione uma divisão da ficha do aluno ou um modelo da sua biblioteca para preencher o
              Parser sem alterar o original.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, divisão ou categoria..."
              className="pl-9"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-5 pr-1 max-h-[52vh]">
            {alunoId && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Ficha Ativa do Aluno</span>
                </div>

                {isLoadingPlans ? (
                  <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground justify-center">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Carregando ficha ativa...
                  </div>
                ) : filteredPlans.length === 0 ? (
                  <p className="text-xs text-muted-foreground rounded-lg border border-dashed border-border p-3 text-center">
                    {activePlans.length === 0
                      ? "Nenhuma divisão vinculada à ficha ativa deste aluno."
                      : "Nenhuma divisão corresponde à busca."}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredPlans.map((plan) => {
                      const tpl = plan.template;
                      if (!tpl) return null;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() =>
                            handleChoose({
                              tipoTreino: `${plan.rotulo_divisao} - ${tpl.nome}`,
                              workoutText: tpl.workout_text,
                              sourceLabel: `${plan.rotulo_divisao} (${tpl.nome})`,
                            })
                          }
                          className="w-full text-left rounded-xl border border-primary/25 bg-primary/5 hover:bg-primary/10 transition-colors p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-foreground truncate">
                              {plan.rotulo_divisao} · {tpl.nome}
                            </span>
                            {tpl.categoria && (
                              <Badge variant="secondary" className="text-[10px] shrink-0">
                                {tpl.categoria}
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground tabular-nums">
                            {formatIntegerPtBr(tpl.total_exercicios)} ex •{" "}
                            {formatIntegerPtBr(tpl.total_series)} séries •{" "}
                            {formatKg(tpl.volume_total)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <ClipboardList className="h-3.5 w-3.5" />
                <span>Modelos da Biblioteca</span>
              </div>

              {isLoadingTemplates ? (
                <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground justify-center">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Carregando modelos...
                </div>
              ) : filteredTemplates.length === 0 ? (
                <p className="text-xs text-muted-foreground rounded-lg border border-dashed border-border p-3 text-center">
                  {templates.length === 0
                    ? "Nenhum modelo cadastrado ainda. Crie em Modelos na barra lateral."
                    : "Nenhum modelo corresponde à busca."}
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() =>
                        handleChoose({
                          tipoTreino: tpl.nome,
                          workoutText: tpl.workout_text,
                          sourceLabel: tpl.nome,
                        })
                      }
                      className="w-full text-left rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-foreground truncate">
                          {tpl.nome}
                        </span>
                        {tpl.categoria && (
                          <Badge variant="outline" className="text-[10px] shrink-0">
                            {tpl.categoria}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {formatIntegerPtBr(tpl.total_exercicios)} ex •{" "}
                        {formatIntegerPtBr(tpl.total_series)} séries •{" "}
                        {formatKg(tpl.volume_total)}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default LoadPlanOrTemplatePopover;
