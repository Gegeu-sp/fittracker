import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Camera,
  Edit,
  LineChart as LineChartIcon,
  Loader2,
  Plus,
  Ruler,
  Trash2,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { ModernChartTooltip } from "@/components/charts/ChartTheme";
import { useChartTheme } from "@/hooks/useChartTheme";
import { toast } from "@/hooks/use-toast";
import {
  ASSESSMENT_METRIC_OPTIONS,
  buildAssessmentChartSeries,
  computeAssessmentDiff,
  computeBmi,
  getBmiClassification,
  type AssessmentMetricKey,
  type StudentAssessment,
} from "@/lib/assessments";
import { formatDecimalPtBr } from "@/lib/numberFormat";
import { formatDateDisplay } from "@/lib/utils";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import {
  createAssessment,
  deleteAssessment,
  getAssessmentsByAluno,
  getSignedAssessmentPhotoUrl,
  updateAssessment,
  uploadAssessmentPhoto,
  type AssessmentPhotoSide,
} from "@/services/apiAssessments";

interface StudentAssessmentsTabProps {
  studentId: string;
  studentName: string;
}

interface AssessmentFormState {
  dataAvaliacao: string;
  pesoKg: string;
  alturaCm: string;
  percentualGordura: string;
  toraxCm: string;
  cinturaCm: string;
  abdomenCm: string;
  quadrilCm: string;
  bracoDirCm: string;
  bracoEsqCm: string;
  coxaDirCm: string;
  coxaEsqCm: string;
  panturrilhaDirCm: string;
  panturrilhaEsqCm: string;
  observacoes: string;
}

const EMPTY_FORM = (): AssessmentFormState => ({
  dataAvaliacao: formatLocalIsoDate(new Date()),
  pesoKg: "",
  alturaCm: "",
  percentualGordura: "",
  toraxCm: "",
  cinturaCm: "",
  abdomenCm: "",
  quadrilCm: "",
  bracoDirCm: "",
  bracoEsqCm: "",
  coxaDirCm: "",
  coxaEsqCm: "",
  panturrilhaDirCm: "",
  panturrilhaEsqCm: "",
  observacoes: "",
});

const PHOTO_SIDES: { side: AssessmentPhotoSide; label: string; field: keyof StudentAssessment }[] = [
  { side: "frente", label: "Frente", field: "foto_frente_path" },
  { side: "lado", label: "Lado", field: "foto_lado_path" },
  { side: "costas", label: "Costas", field: "foto_costas_path" },
];

function parseOptionalNumber(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function numberToInput(val: number | null | undefined): string {
  if (typeof val !== "number" || !Number.isFinite(val)) return "";
  return String(val).replace(".", ",");
}

const StudentAssessmentsTab = ({ studentId, studentName }: StudentAssessmentsTabProps) => {
  const queryClient = useQueryClient();
  const { tokens: chartTokens } = useChartTheme();
  const [selectedMetric, setSelectedMetric] = useState<AssessmentMetricKey>("peso_kg");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StudentAssessment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentAssessment | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [form, setForm] = useState<AssessmentFormState>(EMPTY_FORM);
  const [photoFiles, setPhotoFiles] = useState<Partial<Record<AssessmentPhotoSide, File | null>>>({});
  const [comparePrevId, setComparePrevId] = useState<string>("");
  const [compareCurrId, setCompareCurrId] = useState<string>("");
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  const { data: assessments = [], isLoading } = useQuery({
    queryKey: ["student-assessments", studentId],
    queryFn: () => getAssessmentsByAluno(studentId),
    enabled: Boolean(studentId),
  });

  // Seleciona automaticamente as 2 avaliações mais recentes para o comparativo
  useEffect(() => {
    if (assessments.length >= 2) {
      setCompareCurrId((prev) =>
        assessments.some((a) => a.id === prev) ? prev : assessments[0].id,
      );
      setComparePrevId((prev) =>
        assessments.some((a) => a.id === prev) ? prev : assessments[1].id,
      );
    } else if (assessments.length === 1) {
      setCompareCurrId(assessments[0].id);
      setComparePrevId("");
    }
  }, [assessments]);

  // Busca signed URLs privadas das fotos
  useEffect(() => {
    const paths = new Set<string>();
    assessments.forEach((a) => {
      if (a.foto_frente_path) paths.add(a.foto_frente_path);
      if (a.foto_lado_path) paths.add(a.foto_lado_path);
      if (a.foto_costas_path) paths.add(a.foto_costas_path);
    });
    const missing = [...paths].filter((p) => !signedUrls[p]);
    if (missing.length === 0) return;

    let cancelled = false;
    void Promise.all(
      missing.map(async (path) => ({
        path,
        url: await getSignedAssessmentPhotoUrl(path),
      })),
    ).then((results) => {
      if (cancelled) return;
      setSignedUrls((prev) => {
        const next = { ...prev };
        results.forEach(({ path, url }) => {
          if (url) next[path] = url;
        });
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [assessments, signedUrls]);

  const metricMeta = useMemo(
    () =>
      ASSESSMENT_METRIC_OPTIONS.find((m) => m.key === selectedMetric) ??
      ASSESSMENT_METRIC_OPTIONS[0],
    [selectedMetric],
  );

  const chartSeries = useMemo(
    () => buildAssessmentChartSeries(assessments, selectedMetric),
    [assessments, selectedMetric],
  );

  const latest = assessments[0] ?? null;
  const latestBmi = latest ? computeBmi(latest.peso_kg, latest.altura_cm) : null;
  const latestBmiClass = getBmiClassification(latestBmi);

  const comparePrev = assessments.find((a) => a.id === comparePrevId) ?? null;
  const compareCurr = assessments.find((a) => a.id === compareCurrId) ?? null;
  const diffItems = useMemo(() => {
    if (!comparePrev || !compareCurr) return [];
    return computeAssessmentDiff(comparePrev, compareCurr);
  }, [comparePrev, compareCurr]);

  const openNewDialog = () => {
    setEditing(null);
    const base = EMPTY_FORM();
    if (latest?.altura_cm) {
      base.alturaCm = numberToInput(latest.altura_cm);
    }
    setForm(base);
    setPhotoFiles({});
    setDialogOpen(true);
  };

  const openEditDialog = (item: StudentAssessment) => {
    setEditing(item);
    setForm({
      dataAvaliacao: item.data_avaliacao.split("T")[0],
      pesoKg: numberToInput(item.peso_kg),
      alturaCm: numberToInput(item.altura_cm),
      percentualGordura: numberToInput(item.percentual_gordura),
      toraxCm: numberToInput(item.torax_cm),
      cinturaCm: numberToInput(item.cintura_cm),
      abdomenCm: numberToInput(item.abdomen_cm),
      quadrilCm: numberToInput(item.quadril_cm),
      bracoDirCm: numberToInput(item.braco_dir_cm),
      bracoEsqCm: numberToInput(item.braco_esq_cm),
      coxaDirCm: numberToInput(item.coxa_dir_cm),
      coxaEsqCm: numberToInput(item.coxa_esq_cm),
      panturrilhaDirCm: numberToInput(item.panturrilha_dir_cm),
      panturrilhaEsqCm: numberToInput(item.panturrilha_esq_cm),
      observacoes: item.observacoes || "",
    });
    setPhotoFiles({});
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const pesoKg = parseOptionalNumber(form.pesoKg);
    if (pesoKg === null || pesoKg <= 0 || pesoKg > 400) {
      toast({
        title: "Peso inválido",
        description: "Informe um peso entre 0,1 kg e 400 kg.",
        variant: "destructive",
      });
      return;
    }

    const alturaCm = parseOptionalNumber(form.alturaCm);
    if (alturaCm !== null && (alturaCm < 50 || alturaCm > 260)) {
      toast({
        title: "Altura inválida",
        description: "Se informada, a altura deve estar entre 50 cm e 260 cm.",
        variant: "destructive",
      });
      return;
    }

    const percentualGordura = parseOptionalNumber(form.percentualGordura);
    if (percentualGordura !== null && (percentualGordura < 1 || percentualGordura > 70)) {
      toast({
        title: "% de gordura inválido",
        description: "Se informado, o % de gordura deve estar entre 1% e 70%.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        alunoId: studentId,
        dataAvaliacao: form.dataAvaliacao || formatLocalIsoDate(new Date()),
        pesoKg,
        alturaCm,
        percentualGordura,
        toraxCm: parseOptionalNumber(form.toraxCm),
        cinturaCm: parseOptionalNumber(form.cinturaCm),
        abdomenCm: parseOptionalNumber(form.abdomenCm),
        quadrilCm: parseOptionalNumber(form.quadrilCm),
        bracoDirCm: parseOptionalNumber(form.bracoDirCm),
        bracoEsqCm: parseOptionalNumber(form.bracoEsqCm),
        coxaDirCm: parseOptionalNumber(form.coxaDirCm),
        coxaEsqCm: parseOptionalNumber(form.coxaEsqCm),
        panturrilhaDirCm: parseOptionalNumber(form.panturrilhaDirCm),
        panturrilhaEsqCm: parseOptionalNumber(form.panturrilhaEsqCm),
        observacoes: form.observacoes,
      };

      const saved = editing
        ? await updateAssessment(editing.id, payload)
        : await createAssessment(payload);

      // Upload opcional não bloqueante das fotos no bucket privado
      const uploadErrors: string[] = [];
      for (const { side, label } of PHOTO_SIDES) {
        const file = photoFiles[side];
        if (!file) continue;
        try {
          await uploadAssessmentPhoto(studentId, saved.id, side, file);
        } catch (err) {
          console.error(`Erro no upload da foto (${side}):`, err);
          uploadErrors.push(label);
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["student-assessments", studentId] });
      setDialogOpen(false);
      setSignedUrls({});

      if (uploadErrors.length > 0) {
        toast({
          title: "Avaliação salva com aviso nas fotos",
          description: `Os dados foram salvos, mas falhou o envio das fotos: ${uploadErrors.join(", ")}.`,
        });
      } else {
        toast({
          title: editing ? "Avaliação atualizada!" : "Avaliação registrada!",
          description: `Avaliação física de ${studentName} salva com sucesso.`,
        });
      }
    } catch (error) {
      console.error("Erro ao salvar avaliação física:", error);
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível salvar a avaliação física agora.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteAssessment(deleteTarget.id);
      await queryClient.invalidateQueries({ queryKey: ["student-assessments", studentId] });
      toast({
        title: "Avaliação excluída",
        description: "O registro foi removido com sucesso.",
      });
      setDeleteTarget(null);
    } catch (error) {
      console.error("Erro ao excluir avaliação:", error);
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível remover a avaliação.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const setField = (key: keyof AssessmentFormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Resumo */}
      <Card className="card-fitness">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Ruler className="h-5 w-5 text-primary" />
              Avaliação Física &amp; Evolução Corporal
            </CardTitle>
            <CardDescription>
              Medidas, composição corporal, IMC automático e fotos privadas (nunca exibidas no portal público).
            </CardDescription>
          </div>
          <Button onClick={openNewDialog} className="btn-fitness shrink-0">
            <Plus className="mr-2 h-4 w-4" />
            Nova Avaliação
          </Button>
        </CardHeader>
        {latest && (
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-0">
            <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Último Peso</div>
              <div className="text-xl font-bold text-foreground metric-number">
                {formatDecimalPtBr(latest.peso_kg, 1)} kg
              </div>
              <div className="text-[11px] text-muted-foreground">
                {formatDateDisplay(latest.data_avaliacao)}
              </div>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">% Gordura</div>
              <div className="text-xl font-bold text-foreground metric-number">
                {latest.percentual_gordura !== null
                  ? `${formatDecimalPtBr(latest.percentual_gordura, 1)}%`
                  : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">IMC</div>
              <div className="text-xl font-bold text-foreground metric-number">
                {latestBmi !== null ? formatDecimalPtBr(latestBmi, 1) : "—"}
              </div>
              {latestBmiClass && (
                <div className="text-[11px] text-primary">{latestBmiClass}</div>
              )}
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Cintura</div>
              <div className="text-xl font-bold text-foreground metric-number">
                {latest.cintura_cm !== null
                  ? `${formatDecimalPtBr(latest.cintura_cm, 1)} cm`
                  : "—"}
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {isLoading ? (
        <Card className="card-fitness p-8 text-center text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Carregando avaliações físicas...
        </Card>
      ) : assessments.length === 0 ? (
        <Card className="card-fitness p-10 text-center space-y-3">
          <Ruler className="h-10 w-10 text-muted-foreground/60 mx-auto" />
          <p className="font-medium text-foreground">Nenhuma avaliação registrada ainda</p>
          <p className="text-sm text-muted-foreground">
            Registre a primeira avaliação de {studentName} com peso, medidas e fotos opcionais.
          </p>
          <Button onClick={openNewDialog} variant="outline">
            <Plus className="mr-2 h-4 w-4" />
            Registrar Primeira Avaliação
          </Button>
        </Card>
      ) : (
        <>
          {/* Gráfico de Evolução */}
          <Card className="card-fitness">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <LineChartIcon className="h-4 w-4 text-primary" />
                  Evolução de {metricMeta.label}
                </CardTitle>
                <CardDescription>
                  Selecione a medida para acompanhar a trajetória no tempo.
                </CardDescription>
              </div>
              <Select
                value={selectedMetric}
                onValueChange={(v) => setSelectedMetric(v as AssessmentMetricKey)}
              >
                <SelectTrigger className="w-full sm:w-[220px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSESSMENT_METRIC_OPTIONS.map((opt) => (
                    <SelectItem key={opt.key} value={opt.key}>
                      {opt.label} {opt.unit ? `(${opt.unit})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              {chartSeries.length > 0 ? (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartSeries} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.gridStroke} vertical={false} />
                      <XAxis
                        dataKey="label"
                        stroke={chartTokens.axisTickColor}
                        tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        stroke={chartTokens.axisTickColor}
                        tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        content={
                          <ModernChartTooltip
                            labelFormatter={(_, payload) => {
                              const date = payload[0]?.payload?.date;
                              return typeof date === "string" ? formatDateDisplay(date) : "";
                            }}
                            valueFormatter={(v) =>
                              `${formatDecimalPtBr(Number(v), 1)}${metricMeta.unit ? ` ${metricMeta.unit}` : ""}`
                            }
                          />
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        name={metricMeta.label}
                        stroke={chartTokens.primary}
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: chartTokens.primary }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhum valor registrado para {metricMeta.label} ainda.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Comparativo Lado a Lado */}
          {assessments.length >= 2 && comparePrev && compareCurr && (
            <Card className="card-fitness">
              <CardHeader className="space-y-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ArrowLeftRight className="h-4 w-4 text-primary" />
                    Comparativo Antes &amp; Depois
                  </CardTitle>
                  <CardDescription>
                    Compare duas avaliações lado a lado com diferenças calculadas e fotos privadas.
                  </CardDescription>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Avaliação Anterior</Label>
                    <Select value={comparePrevId} onValueChange={setComparePrevId}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {assessments.map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {formatDateDisplay(a.data_avaliacao)} — {formatDecimalPtBr(a.peso_kg, 1)} kg
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Avaliação Atual</Label>
                    <Select value={compareCurrId} onValueChange={setCompareCurrId}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {assessments.map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {formatDateDisplay(a.data_avaliacao)} — {formatDecimalPtBr(a.peso_kg, 1)} kg
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {diffItems.map((item) => {
                    const suffix = item.unit ? ` ${item.unit}` : "";
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl border border-border/70 bg-muted/25 p-3 space-y-1"
                      >
                        <div className="text-xs font-medium text-muted-foreground">{item.label}</div>
                        <div className="text-sm text-foreground metric-number">
                          {item.previous !== null ? `${formatDecimalPtBr(item.previous, 1)}${suffix}` : "—"}{" "}
                          <span className="text-muted-foreground">→</span>{" "}
                          <strong>
                            {item.current !== null ? `${formatDecimalPtBr(item.current, 1)}${suffix}` : "—"}
                          </strong>
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-[11px] metric-number ${
                            item.delta === null || item.delta === 0
                              ? "text-muted-foreground"
                              : item.delta < 0
                                ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                : "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          Δ {item.formattedDelta}
                        </Badge>
                      </div>
                    );
                  })}
                </div>

                {/* Fotos lado a lado (quando houver) */}
                {PHOTO_SIDES.some(
                  ({ field }) => Boolean(comparePrev[field]) || Boolean(compareCurr[field]),
                ) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    {PHOTO_SIDES.map(({ side, label, field }) => {
                      const prevPath = comparePrev[field] as string | null;
                      const currPath = compareCurr[field] as string | null;
                      if (!prevPath && !currPath) return null;
                      return (
                        <div key={side} className="rounded-xl border border-border/70 p-3 space-y-2">
                          <div className="text-xs font-semibold text-foreground">{label}</div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <span className="text-[10px] text-muted-foreground">
                                {formatDateDisplay(comparePrev.data_avaliacao)}
                              </span>
                              {prevPath && signedUrls[prevPath] ? (
                                <img
                                  src={signedUrls[prevPath]}
                                  alt={`${label} anterior`}
                                  className="aspect-[3/4] w-full rounded-lg object-cover border border-border/50"
                                />
                              ) : (
                                <div className="aspect-[3/4] rounded-lg bg-muted/40 flex items-center justify-center text-[10px] text-muted-foreground">
                                  Sem foto
                                </div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] text-muted-foreground">
                                {formatDateDisplay(compareCurr.data_avaliacao)}
                              </span>
                              {currPath && signedUrls[currPath] ? (
                                <img
                                  src={signedUrls[currPath]}
                                  alt={`${label} atual`}
                                  className="aspect-[3/4] w-full rounded-lg object-cover border border-border/50"
                                />
                              ) : (
                                <div className="aspect-[3/4] rounded-lg bg-muted/40 flex items-center justify-center text-[10px] text-muted-foreground">
                                  Sem foto
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Histórico de Avaliações */}
          <Card className="card-fitness">
            <CardHeader>
              <CardTitle className="text-base">
                Histórico de Avaliações ({assessments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {assessments.map((item) => {
                const bmi = computeBmi(item.peso_kg, item.altura_cm);
                const bmiClass = getBmiClassification(bmi);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border/70 bg-muted/25 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-foreground">
                          {formatDateDisplay(item.data_avaliacao)}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted-foreground metric-number">
                          <span>Peso: <strong className="text-foreground">{formatDecimalPtBr(item.peso_kg, 1)} kg</strong></span>
                          {item.altura_cm !== null && (
                            <span>Altura: {formatDecimalPtBr(item.altura_cm, 0)} cm</span>
                          )}
                          {bmi !== null && (
                            <span className="text-primary">
                              IMC: {formatDecimalPtBr(bmi, 1)} ({bmiClass})
                            </span>
                          )}
                          {item.percentual_gordura !== null && (
                            <span>%G: {formatDecimalPtBr(item.percentual_gordura, 1)}%</span>
                          )}
                          {item.cintura_cm !== null && (
                            <span>Cintura: {formatDecimalPtBr(item.cintura_cm, 1)} cm</span>
                          )}
                          {item.abdomen_cm !== null && (
                            <span>Abdômen: {formatDecimalPtBr(item.abdomen_cm, 1)} cm</span>
                          )}
                          {item.quadril_cm !== null && (
                            <span>Quadril: {formatDecimalPtBr(item.quadril_cm, 1)} cm</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(item)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {PHOTO_SIDES.some(({ field }) => Boolean(item[field])) && (
                      <div className="flex flex-wrap gap-2">
                        {PHOTO_SIDES.map(({ side, label, field }) => {
                          const path = item[field] as string | null;
                          if (!path) return null;
                          const url = signedUrls[path];
                          return (
                            <div key={side} className="w-20 space-y-1">
                              {url ? (
                                <a href={url} target="_blank" rel="noreferrer">
                                  <img
                                    src={url}
                                    alt={`${label} ${item.data_avaliacao}`}
                                    className="w-20 h-24 rounded-lg object-cover border border-border/60"
                                  />
                                </a>
                              ) : (
                                <div className="w-20 h-24 rounded-lg bg-muted/50 flex items-center justify-center">
                                  <Camera className="h-4 w-4 text-muted-foreground" />
                                </div>
                              )}
                              <div className="text-[10px] text-center text-muted-foreground">
                                {label}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {item.observacoes && (
                      <p className="text-xs text-muted-foreground italic">
                        {item.observacoes}
                      </p>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </>
      )}

      {/* Modal Criar/Editar Avaliação */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Avaliação Física" : "Nova Avaliação Física"}</DialogTitle>
            <DialogDescription>
              Apenas data e peso são obrigatórios. IMC é calculado automaticamente quando a altura é informada.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ass-date">Data *</Label>
                <Input
                  id="ass-date"
                  type="date"
                  value={form.dataAvaliacao}
                  onChange={(e) => setField("dataAvaliacao", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ass-weight">Peso (kg) *</Label>
                <Input
                  id="ass-weight"
                  inputMode="decimal"
                  placeholder="78,5"
                  value={form.pesoKg}
                  onChange={(e) => setField("pesoKg", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ass-height">Altura (cm)</Label>
                <Input
                  id="ass-height"
                  inputMode="decimal"
                  placeholder="175"
                  value={form.alturaCm}
                  onChange={(e) => setField("alturaCm", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ass-fat">% Gordura</Label>
                <Input
                  id="ass-fat"
                  inputMode="decimal"
                  placeholder="15,2"
                  value={form.percentualGordura}
                  onChange={(e) => setField("percentualGordura", e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Circunferências (cm, opcionais)
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-2">
                {[
                  { key: "toraxCm", label: "Tórax" },
                  { key: "cinturaCm", label: "Cintura" },
                  { key: "abdomenCm", label: "Abdômen" },
                  { key: "quadrilCm", label: "Quadril" },
                  { key: "bracoDirCm", label: "Braço D." },
                  { key: "bracoEsqCm", label: "Braço E." },
                  { key: "coxaDirCm", label: "Coxa D." },
                  { key: "coxaEsqCm", label: "Coxa E." },
                  { key: "panturrilhaDirCm", label: "Pant. D." },
                  { key: "panturrilhaEsqCm", label: "Pant. E." },
                ].map(({ key, label }) => (
                  <div key={key} className="space-y-1">
                    <Label htmlFor={`ass-${key}`} className="text-xs">
                      {label}
                    </Label>
                    <Input
                      id={`ass-${key}`}
                      inputMode="decimal"
                      placeholder="cm"
                      value={form[key as keyof AssessmentFormState]}
                      onChange={(e) => setField(key as keyof AssessmentFormState, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5" />
                Fotos Privadas (opcionais — bucket seguro)
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
                {PHOTO_SIDES.map(({ side, label }) => (
                  <div key={side} className="space-y-1">
                    <Label htmlFor={`ass-photo-${side}`} className="text-xs">
                      {label}
                    </Label>
                    <Input
                      id={`ass-photo-${side}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setPhotoFiles((prev) => ({
                          ...prev,
                          [side]: e.target.files?.[0] ?? null,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ass-notes">Observações</Label>
              <Textarea
                id="ass-notes"
                placeholder="Anotações sobre postura, assimetrias ou protocolo utilizado..."
                value={form.observacoes}
                onChange={(e) => setField("observacoes", e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="btn-fitness">
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Salvar Alterações" : "Registrar Avaliação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir avaliação física?"
        description="Esta ação remove o registro de medidas e não pode ser desfeita."
        confirmText="Excluir"
        variant="destructive"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default StudentAssessmentsTab;
