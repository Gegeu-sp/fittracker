import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Award,
  Calendar,
  Copy,
  MessageCircle,
  Printer,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import type { ResolvedExerciseCatalog } from "@/lib/exerciseCatalog";
import { formatTrainerSignatureLine } from "@/lib/trainerProfile";
import {
  computeStudentMonthlyReport,
  formatMonthlyReportShareText,
  getCurrentYearMonth,
  listAvailableMonths,
} from "@/lib/monthlyReportExport";
import {
  formatDecimalPtBr,
  formatIntegerPtBr,
  formatKg,
  formatPercentPtBr,
} from "@/lib/numberFormat";
import { formatDateDisplay } from "@/lib/utils";
import { buildWhatsAppShareUrl, resolveStudentPhone } from "@/lib/whatsappShare";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";
import type { Aluno } from "@/types/aluno";

interface StudentMonthlyReportProps {
  student: Aluno;
  workouts: WorkoutWithDetails[];
  catalog?: ResolvedExerciseCatalog;
}

export default function StudentMonthlyReport({
  student,
  workouts,
  catalog,
}: StudentMonthlyReportProps) {
  const { profile } = useTrainerProfile();
  const trainerSignature = useMemo(() => formatTrainerSignatureLine(profile), [profile]);
  const currentYearMonth = useMemo(() => getCurrentYearMonth(), []);
  const monthOptions = useMemo(() => listAvailableMonths(workouts), [workouts]);
  const [selectedYearMonth, setSelectedYearMonth] = useState(currentYearMonth);
  const [isPrinting, setIsPrinting] = useState(false);

  const report = useMemo(
    () => computeStudentMonthlyReport(workouts, selectedYearMonth, catalog),
    [workouts, selectedYearMonth, catalog],
  );

  const resolvedPhone = useMemo(
    () => resolveStudentPhone(student),
    [student],
  );

  useEffect(() => {
    if (!isPrinting) return;

    document.body.classList.add("printing-portal-report");

    const cleanup = () => {
      document.body.classList.remove("printing-portal-report");
      setIsPrinting(false);
    };

    window.addEventListener("afterprint", cleanup, { once: true });
    const printTimer = window.setTimeout(() => {
      window.print();
    }, 80);
    const safetyTimer = window.setTimeout(cleanup, 1500);

    return () => {
      window.removeEventListener("afterprint", cleanup);
      window.clearTimeout(printTimer);
      window.clearTimeout(safetyTimer);
      document.body.classList.remove("printing-portal-report");
    };
  }, [isPrinting]);

  const handleCopyText = async () => {
    if (report.totalCount === 0) {
      toast({
        title: "Sem treinos no mês",
        description: "Selecione outro mês com sessões registradas para copiar.",
      });
      return;
    }

    const baseText = formatMonthlyReportShareText(student.nome, report);
    const text = trainerSignature ? `${baseText}\n\n— ${trainerSignature}` : baseText;
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Relatório copiado",
        description: "Conteúdo pronto para colar no WhatsApp.",
      });
    } catch {
      toast({
        title: "Não foi possível copiar",
        description: "Permita o acesso à área de transferência no navegador.",
        variant: "destructive",
      });
    }
  };

  const handleOpenWhatsApp = () => {
    if (report.totalCount === 0) {
      toast({
        title: "Sem treinos no mês",
        description: "Selecione outro mês com sessões registradas para enviar.",
      });
      return;
    }

    const baseText = formatMonthlyReportShareText(student.nome, report);
    const text = trainerSignature ? `${baseText}\n\n— ${trainerSignature}` : baseText;
    const url = buildWhatsAppShareUrl(text, student);
    if (resolvedPhone.source === "none") {
      toast({
        title: "Sem telefone cadastrado",
        description:
          "Abrindo o WhatsApp com o relatório pronto para você escolher o contato manualmente.",
      });
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const realPrCount = report.personalRecords.filter((p) => p.kind === "pr").length;

  const printableBody = (
    <div id="fittracker-print-root" className="hidden print:block p-6 text-slate-900 bg-white space-y-5">
      <div className="border-b border-slate-300 pb-3 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Relatório Mensal de Treinamento</h1>
          <p className="text-sm text-slate-600">
            Aluno: <strong>{student.nome}</strong> • Período: <strong>{report.monthLabel}</strong>
          </p>
        </div>
        <div className="text-right text-xs text-slate-500">
          FitTracker Pro
          {trainerSignature && (
            <>
              <br />
              <strong className="text-slate-700">{trainerSignature}</strong>
            </>
          )}
          <br />
          Emitido em {formatDateDisplay(new Date().toISOString())}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <div className="border border-slate-300 rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-slate-500">Sessões</div>
          <div className="text-xl font-bold">{formatIntegerPtBr(report.totalCount)}</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-slate-500">Volume Total</div>
          <div className="text-xl font-bold">{formatKg(report.totalVolume)}</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-slate-500">Média / Sessão</div>
          <div className="text-xl font-bold">{formatKg(report.averageVolume)}</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-slate-500">Freq. Semanal</div>
          <div className="text-xl font-bold">
            {formatDecimalPtBr(report.avgSessionsPerWeek, 1)}/sem
          </div>
        </div>
      </div>

      {report.typeBreakdown.length > 0 && (
        <div>
          <h2 className="text-sm font-bold uppercase text-slate-700 mb-2">
            Distribuição por Tipo de Treino
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {report.typeBreakdown.map((item) => (
              <div
                key={item.tipoTreino}
                className="border border-slate-200 rounded p-2 flex justify-between text-xs"
              >
                <span>{item.tipoTreino}</span>
                <strong>
                  {item.count} ({formatPercentPtBr(item.percentage, { decimals: 0 })})
                </strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {report.personalRecords.length > 0 && (
        <div>
          <h2 className="text-sm font-bold uppercase text-slate-700 mb-2">
            Destaques e Recordes Pessoais (PRs)
          </h2>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 p-2 text-left">Exercício</th>
                <th className="border border-slate-300 p-2 text-left">Tipo</th>
                <th className="border border-slate-300 p-2 text-left">Data</th>
                <th className="border border-slate-300 p-2 text-right">Carga (kg)</th>
                <th className="border border-slate-300 p-2 text-right">1RM Estimado</th>
              </tr>
            </thead>
            <tbody>
              {report.personalRecords.map((pr) => (
                <tr key={pr.normalizedName}>
                  <td className="border border-slate-300 p-2 font-medium">{pr.exerciseName}</td>
                  <td className="border border-slate-300 p-2">
                    {pr.kind === "pr" ? "Novo PR" : "1º Registro"}
                  </td>
                  <td className="border border-slate-300 p-2">{formatDateDisplay(pr.date)}</td>
                  <td className="border border-slate-300 p-2 text-right">
                    {pr.previousWeightKg !== null
                      ? `${formatKg(pr.previousWeightKg)} → ${formatKg(pr.currentWeightKg)}`
                      : formatKg(pr.currentWeightKg)}
                  </td>
                  <td className="border border-slate-300 p-2 text-right">
                    {pr.previous1RmKg !== null
                      ? `${formatKg(pr.previous1RmKg)} → ${formatKg(pr.current1RmKg)}`
                      : formatKg(pr.current1RmKg)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">
            <Calendar className="mr-2 h-4 w-4 text-primary" />
            Relatório Mensal
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
              <div>
                <DialogTitle>Relatório Mensal • {student.nome}</DialogTitle>
                <DialogDescription>
                  Acompanhamento completo de frequência, volume e recordes pessoais do mês.
                </DialogDescription>
              </div>
              <Select value={selectedYearMonth} onValueChange={setSelectedYearMonth}>
                <SelectTrigger className="w-[210px]">
                  <SelectValue placeholder="Selecione o mês" />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map((option) => (
                    <SelectItem key={option.yearMonth} value={option.yearMonth}>
                      {option.label} ({option.workoutCount})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1">
            {report.totalCount > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl border border-border/70 bg-muted/40 text-center">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Treinos
                    </div>
                    <div className="text-2xl font-bold mt-1 metric-number">
                      {formatIntegerPtBr(report.totalCount)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-border/70 bg-muted/40 text-center">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Volume Total
                    </div>
                    <div className="text-xl font-bold text-primary mt-1 metric-number">
                      {formatKg(report.totalVolume)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-border/70 bg-muted/40 text-center">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Média / Treino
                    </div>
                    <div className="text-xl font-bold mt-1 metric-number">
                      {formatKg(report.averageVolume)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-border/70 bg-muted/40 text-center">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Freq. Semanal
                    </div>
                    <div className="text-xl font-bold mt-1 metric-number">
                      {formatDecimalPtBr(report.avgSessionsPerWeek, 1)}/sem
                    </div>
                  </div>
                </div>

                {report.typeBreakdown.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5 text-primary" />
                      Distribuição por Tipo de Treino
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {report.typeBreakdown.map((item) => (
                        <div
                          key={item.tipoTreino}
                          className="flex items-center justify-between rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-xs"
                        >
                          <span className="font-medium truncate">{item.tipoTreino}</span>
                          <Badge variant="outline" className="metric-number shrink-0">
                            {item.count}x ({formatPercentPtBr(item.percentage, { decimals: 0 })})
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-amber-500" />
                      Recordes Pessoais e Primeiros Registros
                    </h4>
                    {realPrCount > 0 && (
                      <Badge className="bg-amber-500/15 text-amber-700 border-amber-500/40 dark:text-amber-300">
                        {realPrCount} novo(s) PR(s)
                      </Badge>
                    )}
                  </div>

                  {report.personalRecords.length > 0 ? (
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {report.personalRecords.map((pr) => (
                        <div
                          key={pr.normalizedName}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold truncate">{pr.exerciseName}</span>
                              <Badge
                                variant="outline"
                                className={
                                  pr.kind === "pr"
                                    ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px]"
                                    : "text-[10px]"
                                }
                              >
                                {pr.kind === "pr" ? "Novo PR" : "1º Registro"}
                              </Badge>
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                              {formatDateDisplay(pr.date)}
                            </span>
                          </div>

                          <div className="text-right metric-number">
                            <div className="font-semibold text-foreground">
                              {pr.previousWeightKg !== null
                                ? `${formatKg(pr.previousWeightKg)} → ${formatKg(pr.currentWeightKg)}`
                                : formatKg(pr.currentWeightKg)}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              1RM est.:{" "}
                              {pr.previous1RmKg !== null
                                ? `${formatKg(pr.previous1RmKg)} → ${formatKg(pr.current1RmKg)}`
                                : formatKg(pr.current1RmKg)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground rounded-lg border border-border/60 bg-background/40 p-3">
                      Nenhum exercício com carga externa superou marcas anteriores neste mês.
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-8 space-y-3 rounded-xl border border-border/60 bg-muted/20">
                <Calendar className="h-10 w-10 mx-auto text-muted-foreground opacity-50" />
                <div className="space-y-1">
                  <p className="font-medium text-sm">
                    Nenhum treino registrado em {report.monthLabel}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Escolha outro mês no seletor acima para visualizar os resultados.
                  </p>
                </div>
                {selectedYearMonth !== currentYearMonth && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedYearMonth(currentYearMonth)}
                  >
                    Voltar ao mês atual
                  </Button>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-border pt-3 flex-col gap-2 sm:flex-col sm:space-x-0">
            <p className="text-[11px] text-muted-foreground text-center">
              {resolvedPhone.source === "whatsapp"
                ? `Destino WhatsApp: ${resolvedPhone.display}`
                : resolvedPhone.source === "telefone"
                  ? `Destino Telefone (fallback): ${resolvedPhone.display}`
                  : "Sem telefone cadastrado — abrirá o WhatsApp para escolha manual"}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 w-full">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsPrinting(true)}
                disabled={report.totalCount === 0}
              >
                <Printer className="mr-1.5 h-4 w-4" />
                Imprimir / PDF
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopyText}
                disabled={report.totalCount === 0}
              >
                <Copy className="mr-1.5 h-4 w-4" />
                Copiar texto
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleOpenWhatsApp}
                disabled={report.totalCount === 0}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <MessageCircle className="mr-1.5 h-4 w-4" />
                Abrir no WhatsApp
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isPrinting && createPortal(printableBody, document.body)}
    </>
  );
}
