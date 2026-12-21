import { useMemo, useState } from "react";
import {
  Brain,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import type { StudentAnalyticsResult } from "@/lib/studentAnalytics";
import {
  buildPeriodAnalyticalSummary,
  buildPeriodCsv,
  buildPeriodParserText,
  buildPrefillParserState,
  type PeriodParserMode,
  type PrefillParserState,
} from "@/lib/studentPeriodExport";
import { parseWorkoutTextModel } from "@/lib/workoutParserModel";
import { formatDateDisplay } from "@/lib/utils";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import { toast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface PeriodParserExportSectionProps {
  studentId: string;
  studentName: string;
  periodLabel: string;
  analytics: StudentAnalyticsResult;
  onOpenInParser: (prefill: PrefillParserState) => void;
}

export default function PeriodParserExportSection({
  studentId,
  studentName,
  periodLabel,
  analytics,
  onOpenInParser,
}: PeriodParserExportSectionProps) {
  const [mode, setMode] = useState<PeriodParserMode>("consolidated");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const hasSessions = analytics.sessions.length > 0;

  const previewText = useMemo(
    () =>
      buildPeriodParserText(analytics.sessions, {
        mode,
        includeSessionHeaders: true,
      }),
    [analytics.sessions, mode],
  );

  const prefillState = useMemo(
    () =>
      buildPrefillParserState(studentId, analytics.sessions, {
        mode,
        tipoTreino: `Base ${periodLabel}`,
      }),
    [studentId, analytics.sessions, mode, periodLabel],
  );

  const parsedCheck = useMemo(
    () => parseWorkoutTextModel(prefillState.workoutText),
    [prefillState.workoutText],
  );

  const summaryText = useMemo(
    () =>
      buildPeriodAnalyticalSummary({
        studentName,
        periodLabel,
        analytics,
      }),
    [studentName, periodLabel, analytics],
  );

  const handleCopy = async (text: string, key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
      toast({ title: "Copiado", description: message });
    } catch {
      toast({
        title: "Erro ao copiar",
        description: "Selecione o texto manualmente para copiar.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadCsv = () => {
    if (!hasSessions) return;
    const csv = buildPeriodCsv(analytics.sessions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = studentName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-");
    link.href = url;
    link.download = `fittracker-${safeName || "aluno"}-${analytics.startDate}-a-${analytics.endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({
      title: "Planilha CSV exportada",
      description: `Séries de ${analytics.startDate} até ${analytics.endDate} baixadas com sucesso.`,
    });
  };

  return (
    <div className="space-y-6">
      <Card className="card-fitness border-primary/20">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Brain className="h-5 w-5 text-primary" />
                Gerar Parser de Treinos do Período
              </CardTitle>
              <CardDescription>
                Extrai os treinos reais de {formatDateDisplay(analytics.startDate)}{" "}
                a {formatDateDisplay(analytics.endDate)} no formato exato do
                Parser Inteligente, sem alterar nenhum treino salvo.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={mode === "consolidated" ? "default" : "outline"}
                onClick={() => setMode("consolidated")}
              >
                Consolidado por Exercício
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "chronological" ? "default" : "outline"}
                onClick={() => setMode("chronological")}
              >
                Cronológico por Sessão
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {!hasSessions ? (
            <Alert>
              <AlertTitle>Período sem sessões</AlertTitle>
              <AlertDescription>
                Nenhum treino foi registrado entre{" "}
                {formatDateDisplay(analytics.startDate)} e{" "}
                {formatDateDisplay(analytics.endDate)}. Escolha outro período para
                gerar o Parser ou exportar os dados.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-primary border-primary/30">
                    {parsedCheck.exercises.length} exercício(s) reconhecido(s)
                  </Badge>
                  <Badge variant="outline">
                    {formatIntegerPtBr(parsedCheck.totalSets)} séries • {formatIntegerPtBr(parsedCheck.totalReps)} reps •{" "}
                    {formatKg(parsedCheck.totalVolume)}
                  </Badge>
                </div>
                <span className="text-muted-foreground">
                  {mode === "consolidated"
                    ? "Última execução de cada exercício distinto no período"
                    : "Todas as sessões em ordem cronológica"}
                </span>
              </div>

              <Textarea
                value={previewText}
                readOnly
                rows={12}
                className="font-mono text-xs bg-background/60 resize-y"
                aria-label="Prévia do Parser gerado do período"
              />

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  onClick={() => onOpenInParser(prefillState)}
                  className="btn-fitness"
                >
                  <Brain className="mr-2 h-4 w-4" />
                  Abrir no Parser de Treinos
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    handleCopy(
                      prefillState.workoutText,
                      "parser",
                      "Texto estruturado copiado para colar no Parser.",
                    )
                  }
                >
                  {copiedKey === "parser" ? (
                    <Check className="mr-2 h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="mr-2 h-4 w-4" />
                  )}
                  Copiar Parser
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDownloadCsv}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Exportar Planilha (CSV)
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="card-fitness">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
                Resumo Analítico do Período
              </CardTitle>
              <CardDescription>
                Relatório em texto pronto para compartilhar via WhatsApp ou
                anexar ao prontuário do aluno.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!hasSessions}
              onClick={() =>
                handleCopy(
                  summaryText,
                  "summary",
                  "Resumo analítico copiado para a área de transferência.",
                )
              }
            >
              {copiedKey === "summary" ? (
                <Check className="mr-2 h-4 w-4 text-emerald-400" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Copiar Resumo Analítico
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Textarea
            value={summaryText}
            readOnly
            rows={8}
            className="text-xs bg-background/60 resize-none"
            aria-label="Resumo analítico do período"
          />
        </CardContent>
      </Card>
    </div>
  );
}
