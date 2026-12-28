import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import ConfirmDialog from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import {
  FORMA_PAGAMENTO_LABELS,
  PAYMENT_STATUS_META,
  computeDueDateForMonth,
  computeMonthlyFinanceSummary,
  formatCurrencyBrl,
  formatPaymentReminderText,
  getPaymentDisplayStatus,
  parseBrlToCentavos,
  type PaymentDisplayStatus,
  type PaymentMethod,
  type StudentPayment,
} from "@/lib/financeHelpers";
import { buildWhatsAppShareUrl } from "@/lib/whatsappShare";
import { formatDateDisplay } from "@/lib/utils";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { getAlunos } from "@/services/apiAlunos";
import {
  createPayment,
  deletePayment,
  generateMonthlyCharges,
  getPaymentsByMonth,
  markPaymentPaid,
} from "@/services/apiFinance";

function getCurrentCompetencia(): string {
  const today = formatLocalIsoDate(new Date());
  return today.slice(0, 7);
}

const FinancePage = () => {
  const queryClient = useQueryClient();
  const { profile } = useTrainerProfile();
  const [competencia, setCompetencia] = useState<string>(getCurrentCompetencia);
  const [statusFilter, setStatusFilter] = useState<"todos" | PaymentDisplayStatus>("todos");
  const [searchAluno, setSearchAluno] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const [newOpen, setNewOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newAlunoId, setNewAlunoId] = useState("");
  const [newDescricao, setNewDescricao] = useState("");
  const [newValor, setNewValor] = useState("");
  const [newDueDate, setNewDueDate] = useState(() => computeDueDateForMonth(getCurrentCompetencia(), 10));
  const [newNotes, setNewNotes] = useState("");

  const [payTarget, setPayTarget] = useState<StudentPayment | null>(null);
  const [payDate, setPayDate] = useState(() => formatLocalIsoDate(new Date()));
  const [payMethod, setPayMethod] = useState<PaymentMethod>("pix");
  const [isPaying, setIsPaying] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<StudentPayment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: alunos = [] } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ["student-payments", competencia],
    queryFn: () => getPaymentsByMonth(competencia),
  });

  const summary = useMemo(() => computeMonthlyFinanceSummary(payments), [payments]);

  const filteredPayments = useMemo(() => {
    const q = searchAluno.trim().toLowerCase();
    return payments.filter((p) => {
      const display = getPaymentDisplayStatus(p);
      if (statusFilter !== "todos" && display !== statusFilter) return false;
      if (q && !(p.aluno?.nome || "").toLowerCase().includes(q) && !p.descricao.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [payments, statusFilter, searchAluno]);

  const handleGenerateCharges = async () => {
    setIsGenerating(true);
    try {
      const { created, skipped } = await generateMonthlyCharges(competencia);
      await queryClient.invalidateQueries({ queryKey: ["student-payments", competencia] });
      toast({
        title: "Cobranças processadas",
        description:
          created > 0
            ? `${created} nova(s) cobrança(s) gerada(s)${skipped > 0 ? ` (${skipped} já existiam e foram preservadas)` : ""}.`
            : skipped > 0
              ? `Nenhuma duplicata gerada: todas as ${skipped} cobranças ativas do mês já existem.`
              : "Nenhum aluno possui plano ativo configurado ainda.",
      });
    } catch (error) {
      console.error("Erro ao gerar cobranças:", error);
      toast({
        title: "Erro ao gerar cobranças",
        description: "Não foi possível gerar as cobranças do mês agora.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateAvulso = async () => {
    if (!newAlunoId || !newDescricao.trim()) {
      toast({
        title: "Campos obrigatórios",
        description: "Selecione o aluno e informe a descrição.",
        variant: "destructive",
      });
      return;
    }
    const valorCentavos = parseBrlToCentavos(newValor);
    if (valorCentavos === null) {
      toast({
        title: "Valor inválido",
        description: "Informe um valor válido em reais (ex: 150,00).",
        variant: "destructive",
      });
      return;
    }
    setIsCreating(true);
    try {
      await createPayment({
        alunoId: newAlunoId,
        competencia,
        descricao: newDescricao,
        valorCentavos,
        dataVencimento: newDueDate,
        observacoes: newNotes,
      });
      await queryClient.invalidateQueries({ queryKey: ["student-payments", competencia] });
      setNewOpen(false);
      setNewAlunoId("");
      setNewDescricao("");
      setNewValor("");
      setNewNotes("");
      toast({ title: "Cobrança avulsa lançada!" });
    } catch (error) {
      console.error("Erro ao criar cobrança:", error);
      toast({
        title: "Erro ao lançar cobrança",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmPay = async () => {
    if (!payTarget) return;
    setIsPaying(true);
    try {
      await markPaymentPaid(payTarget.id, payDate, payMethod);
      await queryClient.invalidateQueries({ queryKey: ["student-payments", competencia] });
      setPayTarget(null);
      toast({
        title: "Pagamento registrado!",
        description: `${payTarget.aluno?.nome || "Aluno"} • ${formatCurrencyBrl(payTarget.valor_centavos)}`,
      });
    } catch (error) {
      console.error("Erro ao dar baixa:", error);
      toast({
        title: "Erro ao registrar pagamento",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    } finally {
      setIsPaying(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deletePayment(deleteTarget.id);
      await queryClient.invalidateQueries({ queryKey: ["student-payments", competencia] });
      setDeleteTarget(null);
      toast({ title: "Cobrança excluída" });
    } catch (error) {
      console.error("Erro ao excluir cobrança:", error);
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir a cobrança.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleWhatsAppReminder = (payment: StudentPayment) => {
    const signature = [profile.displayName, profile.cref].filter(Boolean).join(" • ");
    const message = formatPaymentReminderText(
      payment.aluno?.nome || "Aluno",
      payment,
      signature || undefined,
    );
    const url = buildWhatsAppShareUrl(message, payment.aluno);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Wallet className="h-5 w-5" />
              </span>
              Financeiro &amp; Planos
            </h1>
            <p className="text-sm text-muted-foreground">
              Controle mensalidades, baixas em 1 clique e lembretes pelo WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={handleGenerateCharges}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              Gerar cobranças do mês
            </Button>
            <Button
              className="btn-fitness"
              onClick={() => {
                setNewDueDate(computeDueDateForMonth(competencia, 10));
                setNewOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Lançamento Avulso
            </Button>
          </div>
        </div>

        {/* KPIs Mensais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">Recebido no mês</div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 metric-number">
              {formatCurrencyBrl(summary.recebidoCentavos)}
            </div>
          </Card>
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">A receber</div>
            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 metric-number">
              {formatCurrencyBrl(summary.aReceberCentavos)}
            </div>
          </Card>
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">Em atraso</div>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 metric-number">
              {formatCurrencyBrl(summary.emAtrasoCentavos)}
            </div>
          </Card>
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">Situação dos alunos</div>
            <div className="text-sm font-semibold mt-1 metric-number">
              <span className="text-emerald-600 dark:text-emerald-400">
                {summary.alunosEmDia} em dia
              </span>
              {" • "}
              <span className="text-rose-600 dark:text-rose-400">
                {summary.alunosEmAtraso} em atraso
              </span>
            </div>
          </Card>
        </div>

        {/* Filtros + Lista */}
        <Card className="card-fitness">
          <CardHeader className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Cobranças de {competencia}</CardTitle>
                <CardDescription>
                  Clique em &ldquo;Marcar como Pago&rdquo; para dar baixa rápida ou envie lembrete no WhatsApp.
                </CardDescription>
              </div>
              <Input
                type="month"
                value={competencia}
                onChange={(e) => setCompetencia(e.target.value)}
                className="w-full sm:w-[190px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="Buscar aluno ou descrição..."
                value={searchAluno}
                onChange={(e) => setSearchAluno(e.target.value)}
              />
              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as "todos" | PaymentDisplayStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os status</SelectItem>
                  <SelectItem value="pago">Pago</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="vencendo">Vencendo em breve (≤ 5d)</SelectItem>
                  <SelectItem value="atrasado">Em atraso</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Carregando cobranças...
              </p>
            ) : filteredPayments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhuma cobrança encontrada para os filtros selecionados.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredPayments.map((payment) => {
                  const display = getPaymentDisplayStatus(payment);
                  const meta = PAYMENT_STATUS_META[display];
                  return (
                    <div
                      key={payment.id}
                      className="rounded-xl border border-border/75 bg-muted/25 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-foreground">
                            {payment.aluno?.nome || "Aluno"}
                          </span>
                          <Badge variant="outline" className={`text-[11px] ${meta.badgeClass}`}>
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{payment.descricao}</p>
                        <p className="text-xs text-muted-foreground metric-number">
                          Vencimento: {formatDateDisplay(payment.data_vencimento)}
                          {payment.data_pagamento && (
                            <span>
                              {" • "}Pago em {formatDateDisplay(payment.data_pagamento)}
                              {payment.forma_pagamento
                                ? ` (${FORMA_PAGAMENTO_LABELS[payment.forma_pagamento]})`
                                : ""}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="text-lg font-bold text-foreground metric-number mr-1">
                          {formatCurrencyBrl(payment.valor_centavos)}
                        </span>
                        {payment.status === "pendente" && (
                          <>
                            <Button
                              size="sm"
                              className="h-8 text-xs btn-fitness"
                              onClick={() => {
                                setPayDate(formatLocalIsoDate(new Date()));
                                setPayMethod("pix");
                                setPayTarget(payment);
                              }}
                            >
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                              Marcar como Pago
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs text-emerald-600 dark:text-emerald-400"
                              onClick={() => handleWhatsAppReminder(payment)}
                            >
                              <MessageCircle className="mr-1 h-3.5 w-3.5" />
                              Lembrete
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(payment)}
                          title="Excluir cobrança"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal Lançamento Avulso */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lançamento Avulso</DialogTitle>
            <DialogDescription>
              Registre avaliações pagas à parte, aulas extras ou pacotes especiais.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Aluno *</Label>
              <Select value={newAlunoId} onValueChange={setNewAlunoId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o aluno" />
                </SelectTrigger>
                <SelectContent>
                  {alunos.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pay-desc">Descrição *</Label>
              <Input
                id="pay-desc"
                placeholder="Ex: Avaliação Física Completa"
                value={newDescricao}
                onChange={(e) => setNewDescricao(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pay-val">Valor (R$) *</Label>
                <Input
                  id="pay-val"
                  inputMode="decimal"
                  placeholder="150,00"
                  value={newValor}
                  onChange={(e) => setNewValor(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pay-due">Vencimento *</Label>
                <Input
                  id="pay-due"
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pay-notes">Observações</Label>
              <Textarea
                id="pay-notes"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewOpen(false)} disabled={isCreating}>
              Cancelar
            </Button>
            <Button onClick={handleCreateAvulso} disabled={isCreating} className="btn-fitness">
              {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Lançar Cobrança
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Baixa de Pagamento */}
      <Dialog open={Boolean(payTarget)} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Recebimento</DialogTitle>
            <DialogDescription>
              {payTarget?.aluno?.nome} — {payTarget ? formatCurrencyBrl(payTarget.valor_centavos) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="paid-date">Data do Pagamento</Label>
              <Input
                id="paid-date"
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Forma de Pagamento</Label>
              <Select
                value={payMethod}
                onValueChange={(v) => setPayMethod(v as PaymentMethod)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(FORMA_PAGAMENTO_LABELS).map(([k, label]) => (
                    <SelectItem key={k} value={k}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayTarget(null)} disabled={isPaying}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmPay} disabled={isPaying} className="btn-fitness">
              {isPaying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmar Baixa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir cobrança?"
        description="Esta ação remove o lançamento financeiro selecionado."
        confirmText="Excluir"
        variant="destructive"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default FinancePage;
