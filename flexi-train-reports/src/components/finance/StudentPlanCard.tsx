import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  PERIODICIDADE_LABELS,
  formatCurrencyBrl,
  parseBrlToCentavos,
  type PlanPeriodicity,
} from "@/lib/financeHelpers";
import { getStudentPlan, upsertStudentPlan } from "@/services/apiFinance";

interface StudentPlanCardProps {
  studentId: string;
  studentName: string;
}

const PLAN_STATUS_META = {
  ativo: {
    label: "Ativo",
    className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  pausado: {
    label: "Pausado",
    className: "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  cancelado: {
    label: "Cancelado",
    className: "border-border bg-muted text-muted-foreground",
  },
} as const;

const StudentPlanCard = ({ studentId, studentName }: StudentPlanCardProps) => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [nomePlano, setNomePlano] = useState("Consultoria Mensal");
  const [periodicidade, setPeriodicidade] = useState<PlanPeriodicity>("mensal");
  const [valorInput, setValorInput] = useState("");
  const [diaVencimento, setDiaVencimento] = useState("10");
  const [status, setStatus] = useState<"ativo" | "pausado" | "cancelado">("ativo");

  const { data: plan, isLoading } = useQuery({
    queryKey: ["student-plan", studentId],
    queryFn: () => getStudentPlan(studentId),
    enabled: Boolean(studentId),
  });

  useEffect(() => {
    if (!open) return;
    if (plan) {
      setNomePlano(plan.nome_plano);
      setPeriodicidade(plan.periodicidade);
      setValorInput((plan.valor_centavos / 100).toFixed(2).replace(".", ","));
      setDiaVencimento(String(plan.dia_vencimento));
      setStatus(plan.status);
    } else {
      setNomePlano("Plano Mensal");
      setPeriodicidade("mensal");
      setValorInput("");
      setDiaVencimento("10");
      setStatus("ativo");
    }
  }, [open, plan]);

  const handleSave = async () => {
    if (!nomePlano.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Informe o nome do plano comercial.",
        variant: "destructive",
      });
      return;
    }
    const valorCentavos = parseBrlToCentavos(valorInput);
    if (valorCentavos === null) {
      toast({
        title: "Valor inválido",
        description: "Informe um valor válido em reais (ex: 350,00).",
        variant: "destructive",
      });
      return;
    }
    const dueDay = Number.parseInt(diaVencimento, 10);
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
      toast({
        title: "Dia inválido",
        description: "O dia de vencimento deve estar entre 1 e 31.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      await upsertStudentPlan({
        alunoId: studentId,
        nomePlano,
        periodicidade,
        valorCentavos,
        diaVencimento: dueDay,
        status,
      });
      await queryClient.invalidateQueries({ queryKey: ["student-plan", studentId] });
      setOpen(false);
      toast({
        title: "Plano salvo!",
        description: `Plano financeiro de ${studentName} atualizado.`,
      });
    } catch (error) {
      console.error("Erro ao salvar plano:", error);
      toast({
        title: "Erro ao salvar plano",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="card-fitness">
      <CardHeader className="pb-3 flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            Plano Financeiro
          </CardTitle>
          <CardDescription>
            Usado para geração automática mensal na aba Financeiro (privado).
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          {plan ? "Editar Plano" : "Configurar"}
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Carregando plano...</p>
        ) : plan ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 p-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-foreground">{plan.nome_plano}</span>
                <Badge variant="outline" className={`text-[11px] ${PLAN_STATUS_META[plan.status].className}`}>
                  {PLAN_STATUS_META[plan.status].label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {PERIODICIDADE_LABELS[plan.periodicidade]} • Vence todo dia {plan.dia_vencimento}
              </p>
            </div>
            <div className="text-lg font-bold text-primary metric-number">
              {formatCurrencyBrl(plan.valor_centavos)}
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Nenhum plano comercial configurado para este aluno ainda.
          </p>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Plano Comercial — {studentName}</DialogTitle>
            <DialogDescription>
              Dias 29–31 são ajustados automaticamente para o último dia em meses menores (ex: fevereiro).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="plan-name">Nome do Plano *</Label>
              <Input
                id="plan-name"
                value={nomePlano}
                onChange={(e) => setNomePlano(e.target.value)}
                placeholder="Ex: Personal 3x/semana"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Periodicidade</Label>
                <Select
                  value={periodicidade}
                  onValueChange={(v) => setPeriodicidade(v as PlanPeriodicity)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PERIODICIDADE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="plan-value">Valor (R$) *</Label>
                <Input
                  id="plan-value"
                  inputMode="decimal"
                  placeholder="350,00"
                  value={valorInput}
                  onChange={(e) => setValorInput(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="plan-due-day">Dia de Vencimento (1–31) *</Label>
                <Input
                  id="plan-due-day"
                  type="number"
                  min={1}
                  max={31}
                  value={diaVencimento}
                  onChange={(e) => setDiaVencimento(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Status do Plano</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as "ativo" | "pausado" | "cancelado")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="pausado">Pausado</SelectItem>
                    <SelectItem value="cancelado">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="btn-fitness">
              {isSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Salvar Plano
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default StudentPlanCard;
