import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit,
  Plus,
  RefreshCw,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { getAlunos } from "@/services/apiAlunos";
import {
  createScheduledSession,
  createScheduledSessionsBatch,
  deleteScheduledSession,
  getScheduledSessions,
  updateScheduledSession,
  updateSessionStatus,
} from "@/services/apiSchedule";
import {
  SCHEDULE_STATUS_META,
  WEEKDAY_LABELS,
  computeAttendanceStats,
  detectScheduleConflicts,
  expandWeeklyRecurrenceDates,
  getTodaySessions,
  getWeekDates,
  type ScheduledSession,
  type ScheduledSessionStatus,
} from "@/lib/scheduleHelpers";
import { formatDateDisplay } from "@/lib/utils";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";

function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getWeekdayShort(iso: string): string {
  return parseLocalDate(iso)
    .toLocaleDateString("pt-BR", { weekday: "short" })
    .replace(".", "");
}

const SchedulePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<"dia" | "semana">("semana");
  const [anchorDate, setAnchorDate] = useState<string>(() => formatLocalIsoDate(new Date()));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduledSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduledSession | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formAlunoId, setFormAlunoId] = useState("");
  const [formDate, setFormDate] = useState(() => formatLocalIsoDate(new Date()));
  const [formTime, setFormTime] = useState("08:00");
  const [formDuration, setFormDuration] = useState("60");
  const [formFocus, setFormFocus] = useState("");
  const [formStatus, setFormStatus] = useState<ScheduledSessionStatus>("agendada");
  const [formNotes, setFormNotes] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringWeekdays, setRecurringWeekdays] = useState<number[]>([]);
  const [recurringWeeks, setRecurringWeeks] = useState("4");

  const todayIso = useMemo(() => formatLocalIsoDate(new Date()), []);
  const weekDates = useMemo(() => getWeekDates(parseLocalDate(anchorDate)), [anchorDate]);

  const queryStart = viewMode === "dia" ? (anchorDate < todayIso ? anchorDate : todayIso) : weekDates[0] < todayIso ? weekDates[0] : todayIso;
  const queryEnd = viewMode === "dia" ? (anchorDate > todayIso ? anchorDate : todayIso) : weekDates[6] > todayIso ? weekDates[6] : todayIso;

  const { data: alunos = [] } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  const { data: allSessions = [], isLoading } = useQuery({
    queryKey: ["scheduled-sessions", queryStart, queryEnd],
    queryFn: () => getScheduledSessions(queryStart, queryEnd),
  });

  const visibleSessions = useMemo(() => {
    if (viewMode === "dia") {
      return allSessions.filter((s) => s.data_aula.split("T")[0] === anchorDate);
    }
    const set = new Set(weekDates);
    return allSessions.filter((s) => set.has(s.data_aula.split("T")[0]));
  }, [allSessions, viewMode, anchorDate, weekDates]);

  const todaySessions = useMemo(() => getTodaySessions(allSessions, new Date()), [allSessions]);
  const conflicts = useMemo(() => detectScheduleConflicts(allSessions), [allSessions]);
  const stats = useMemo(() => computeAttendanceStats(visibleSessions), [visibleSessions]);

  const openNew = (defaultDate?: string) => {
    const targetDate = defaultDate || anchorDate;
    setEditing(null);
    setFormAlunoId("");
    setFormDate(targetDate);
    setFormTime("08:00");
    setFormDuration("60");
    setFormFocus("");
    setFormStatus("agendada");
    setFormNotes("");
    setIsRecurring(false);
    setRecurringWeekdays([parseLocalDate(targetDate).getDay()]);
    setRecurringWeeks("4");
    setDialogOpen(true);
  };

  const openEdit = (session: ScheduledSession) => {
    setEditing(session);
    setFormAlunoId(session.aluno_id);
    setFormDate(session.data_aula.split("T")[0]);
    setFormTime(session.hora_inicio);
    setFormDuration(String(session.duracao_min));
    setFormFocus(session.foco_divisao || "");
    setFormStatus(session.status);
    setFormNotes(session.observacoes || "");
    setIsRecurring(false);
    setDialogOpen(true);
  };

  const toggleRecurringWeekday = (day: number) => {
    setRecurringWeekdays((prev) =>
      prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day].sort((a, b) => a - b),
    );
  };

  const recurrencePreviewDates = useMemo(() => {
    if (!isRecurring || editing) return [];
    const parsedWeeks = Number.parseInt(recurringWeeks, 10);
    return expandWeeklyRecurrenceDates(
      formDate,
      recurringWeekdays,
      Number.isFinite(parsedWeeks) ? parsedWeeks : 4,
    );
  }, [isRecurring, editing, formDate, recurringWeekdays, recurringWeeks]);

  const shiftDate = (direction: -1 | 1) => {
    const base = parseLocalDate(anchorDate);
    const delta = viewMode === "dia" ? direction : direction * 7;
    base.setDate(base.getDate() + delta);
    setAnchorDate(formatLocalIsoDate(base));
  };

  const handleSave = async () => {
    if (!formAlunoId) {
      toast({
        title: "Selecione um aluno",
        description: "Escolha o aluno para agendar a aula.",
        variant: "destructive",
      });
      return;
    }

    const duration = Number.parseInt(formDuration, 10);
    if (!Number.isFinite(duration) || duration < 15 || duration > 240) {
      toast({
        title: "Duração inválida",
        description: "Informe uma duração entre 15 e 240 minutos.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        alunoId: formAlunoId,
        dataAula: formDate,
        horaInicio: formTime,
        duracaoMin: duration,
        focoDivisao: formFocus,
        status: formStatus,
        observacoes: formNotes,
      };
      if (editing) {
        await updateScheduledSession(editing.id, payload);
        await queryClient.invalidateQueries({ queryKey: ["scheduled-sessions"] });
        setDialogOpen(false);
        toast({
          title: "Aula atualizada!",
          description: `${formatDateDisplay(formDate)} às ${formTime}.`,
        });
      } else if (isRecurring) {
        if (recurrencePreviewDates.length === 0) {
          toast({
            title: "Selecione os dias da semana",
            description: "Marque ao menos um dia para gerar as aulas recorrentes.",
            variant: "destructive",
          });
          setIsSaving(false);
          return;
        }
        const batch = recurrencePreviewDates.map((dateIso) => ({
          ...payload,
          dataAula: dateIso,
        }));
        const created = await createScheduledSessionsBatch(batch);
        await queryClient.invalidateQueries({ queryKey: ["scheduled-sessions"] });
        setDialogOpen(false);
        toast({
          title: `${created.length} aula(s) agendada(s)!`,
          description: `Recorrência semanal salva às ${formTime}.`,
        });
      } else {
        await createScheduledSession(payload);
        await queryClient.invalidateQueries({ queryKey: ["scheduled-sessions"] });
        setDialogOpen(false);
        toast({
          title: "Aula agendada!",
          description: `${formatDateDisplay(formDate)} às ${formTime}.`,
        });
      }
    } catch (error) {
      console.error("Erro ao salvar aula:", error);
      toast({
        title: "Erro ao salvar aula",
        description: "Verifique os dados informados e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatus = async (session: ScheduledSession, status: ScheduledSessionStatus) => {
    try {
      await updateSessionStatus(session.id, status);
      await queryClient.invalidateQueries({ queryKey: ["scheduled-sessions"] });
      toast({
        title: `Status: ${SCHEDULE_STATUS_META[status].label}`,
        description: `${session.aluno?.nome || "Aluno"} • ${formatDateDisplay(session.data_aula)} ${session.hora_inicio}`,
      });
    } catch (error) {
      console.error("Erro ao atualizar status da aula:", error);
      toast({
        title: "Erro ao atualizar status",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteScheduledSession(deleteTarget.id);
      await queryClient.invalidateQueries({ queryKey: ["scheduled-sessions"] });
      setDeleteTarget(null);
      toast({ title: "Aula removida da agenda" });
    } catch (error) {
      console.error("Erro ao excluir aula:", error);
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível remover a aula agora.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const renderSessionItem = (session: ScheduledSession) => {
    const meta = SCHEDULE_STATUS_META[session.status];
    const hasConflict = conflicts.has(session.id);

    return (
      <div
        key={session.id}
        className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
          hasConflict
            ? "border-amber-500/60 bg-amber-500/5"
            : "border-border/75 bg-muted/25"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-foreground">
                {session.aluno?.nome || "Aluno"}
              </span>
              {hasConflict && (
                <Badge
                  variant="outline"
                  className="border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px]"
                >
                  <AlertTriangle className="mr-1 h-3 w-3" />
                  Conflito de horário
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 metric-number">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>
                {session.hora_inicio} • {session.duracao_min} min
              </span>
              {session.foco_divisao && (
                <span className="text-primary font-medium">• {session.foco_divisao}</span>
              )}
            </div>
          </div>
          <Badge variant="outline" className={`text-[11px] ${meta.badgeClass}`}>
            {meta.label}
          </Badge>
        </div>

        {session.observacoes && (
          <p className="text-xs text-muted-foreground italic">{session.observacoes}</p>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs text-emerald-600 dark:text-emerald-400"
            onClick={() => handleStatus(session, "presente")}
          >
            <Check className="mr-1 h-3.5 w-3.5" />
            Presente
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs text-rose-600 dark:text-rose-400"
            onClick={() => handleStatus(session, "falta")}
          >
            <X className="mr-1 h-3.5 w-3.5" />
            Falta
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs text-amber-600 dark:text-amber-400"
            onClick={() => openEdit({ ...session, status: "remarcada" })}
          >
            <RefreshCw className="mr-1 h-3.5 w-3.5" />
            Remarcar
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 px-2"
            onClick={() => openEdit(session)}
            title="Editar aula"
          >
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-destructive hover:text-destructive"
            onClick={() => setDeleteTarget(session)}
            title="Excluir aula"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <CalendarDays className="h-5 w-5" />
              </span>
              Agenda &amp; Presença
            </h1>
            <p className="text-sm text-muted-foreground">
              Organize horários, registre presenças/faltas e inicie sessões ao vivo com 1 clique.
            </p>
          </div>
          <Button onClick={() => openNew()} className="btn-fitness shrink-0">
            <Plus className="mr-2 h-4 w-4" />
            Agendar Aula
          </Button>
        </div>

        {/* Quem treina hoje */}
        <Card className="card-fitness">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Timer className="h-4 w-4 text-primary" />
              Quem Treina Hoje ({todaySessions.length})
            </CardTitle>
            <CardDescription>{formatDateDisplay(todayIso)}</CardDescription>
          </CardHeader>
          <CardContent>
            {todaySessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma aula agendada para hoje.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {todaySessions.map((session) => (
                  <div
                    key={session.id}
                    className="rounded-xl border border-border/75 bg-muted/30 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{session.aluno?.nome || "Aluno"}</p>
                      <p className="text-xs text-muted-foreground metric-number">
                        {session.hora_inicio} • {session.foco_divisao || `${session.duracao_min} min`}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      className="btn-fitness h-8 text-xs shrink-0"
                      onClick={() =>
                        navigate("/session", {
                          state: {
                            preselectedAlunoId: session.aluno_id,
                            prefillFocus: session.foco_divisao || undefined,
                          },
                        })
                      }
                    >
                      <Timer className="mr-1 h-3.5 w-3.5" />
                      Iniciar
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* KPIs de presença do período */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">Aulas no período</div>
            <div className="text-2xl font-bold metric-number">{stats.total}</div>
          </Card>
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">Presentes</div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 metric-number">
              {stats.presentes}
            </div>
          </Card>
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">Faltas</div>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 metric-number">
              {stats.faltas}
            </div>
          </Card>
          <Card className="card-fitness p-4">
            <div className="text-xs text-muted-foreground">Taxa de Presença</div>
            <div className="text-2xl font-bold text-primary metric-number">
              {stats.presentes + stats.faltas > 0 ? `${stats.attendanceRatePct}%` : "—"}
            </div>
          </Card>
        </div>

        {/* Barra de navegação Dia/Semana */}
        <Card className="card-fitness">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => shiftDate(-1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setAnchorDate(todayIso)}>
                Hoje
              </Button>
              <Button variant="outline" size="icon" onClick={() => shiftDate(1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <span className="text-sm font-semibold ml-1 metric-number">
                {viewMode === "dia"
                  ? formatDateDisplay(anchorDate)
                  : `${formatDateDisplay(weekDates[0]).slice(0, 5)} – ${formatDateDisplay(weekDates[6])}`}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant={viewMode === "dia" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("dia")}
              >
                <CalendarDays className="mr-1.5 h-4 w-4" />
                Dia
              </Button>
              <Button
                variant={viewMode === "semana" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("semana")}
              >
                <CalendarRange className="mr-1.5 h-4 w-4" />
                Semana
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Carregando agenda...</p>
            ) : viewMode === "dia" ? (
              <div className="space-y-3">
                {visibleSessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Nenhuma aula agendada neste dia.
                  </p>
                ) : (
                  visibleSessions.map(renderSessionItem)
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {weekDates.map((dateIso) => {
                  const dayItems = visibleSessions.filter(
                    (s) => s.data_aula.split("T")[0] === dateIso,
                  );
                  const isToday = dateIso === todayIso;
                  return (
                    <div
                      key={dateIso}
                      className={`rounded-xl border p-3.5 space-y-2.5 ${
                        isToday ? "border-primary/50 bg-primary/5" : "border-border/60 bg-background/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold capitalize text-sm">
                            {getWeekdayShort(dateIso)}, {formatDateDisplay(dateIso).slice(0, 5)}
                          </span>
                          {isToday && (
                            <Badge className="text-[10px]">Hoje</Badge>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => openNew(dateIso)}
                        >
                          <Plus className="mr-1 h-3.5 w-3.5" />
                          Adicionar
                        </Button>
                      </div>
                      {dayItems.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Sem aulas agendadas</p>
                      ) : (
                        <div className="space-y-2">{dayItems.map(renderSessionItem)}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal Criar/Editar Aula */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Aula" : "Agendar Nova Aula"}</DialogTitle>
            <DialogDescription>
              Conflitos de horário são sinalizados visualmente sem bloquear o agendamento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Aluno *</Label>
              <Select value={formAlunoId} onValueChange={setFormAlunoId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o aluno" />
                </SelectTrigger>
                <SelectContent>
                  {alunos.map((aluno) => (
                    <SelectItem key={aluno.id} value={aluno.id}>
                      {aluno.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sch-date">Data *</Label>
                <Input
                  id="sch-date"
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sch-time">Horário *</Label>
                <Input
                  id="sch-time"
                  type="time"
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sch-dur">Duração (min)</Label>
                <Input
                  id="sch-dur"
                  type="number"
                  min={15}
                  max={240}
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sch-focus">Foco / Divisão (opcional)</Label>
                <Input
                  id="sch-focus"
                  placeholder="Ex: Treino A - Peito/Tríceps"
                  value={formFocus}
                  onChange={(e) => setFormFocus(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={formStatus}
                  onValueChange={(v) => setFormStatus(v as ScheduledSessionStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="agendada">Agendada</SelectItem>
                    <SelectItem value="presente">Presente</SelectItem>
                    <SelectItem value="falta">Falta</SelectItem>
                    <SelectItem value="remarcada">Remarcada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {!editing && (
              <div className="rounded-xl border border-border/75 bg-muted/25 p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Label htmlFor="sch-recurring" className="text-sm font-medium">
                      Repetir semanalmente
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Gere várias aulas em lote para o aluno fixo.
                    </p>
                  </div>
                  <Switch
                    id="sch-recurring"
                    checked={isRecurring}
                    onCheckedChange={(checked) => {
                      setIsRecurring(checked);
                      if (checked && recurringWeekdays.length === 0) {
                        setRecurringWeekdays([parseLocalDate(formDate).getDay()]);
                      }
                    }}
                  />
                </div>

                {isRecurring && (
                  <div className="space-y-3 pt-1">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Dias da semana</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {WEEKDAY_LABELS.map((day) => {
                          const selected = recurringWeekdays.includes(day.value);
                          return (
                            <Button
                              key={day.value}
                              type="button"
                              size="sm"
                              variant={selected ? "default" : "outline"}
                              onClick={() => toggleRecurringWeekday(day.value)}
                              className="h-7 px-2.5 text-xs"
                            >
                              {day.short}
                            </Button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="space-y-1.5 w-32">
                        <Label htmlFor="sch-weeks" className="text-xs">
                          Semanas (1–12)
                        </Label>
                        <Input
                          id="sch-weeks"
                          type="number"
                          min={1}
                          max={12}
                          value={recurringWeeks}
                          onChange={(e) => setRecurringWeeks(e.target.value)}
                          className="h-8"
                        />
                      </div>
                      <Badge variant="secondary" className="text-xs metric-number mb-1">
                        {recurrencePreviewDates.length} aula(s) serão criadas
                      </Badge>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sch-notes">Observações</Label>
              <Textarea
                id="sch-notes"
                placeholder="Ex: Levar elástico, aula em dupla..."
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="btn-fitness">
              {editing ? "Salvar Alterações" : "Confirmar Agendamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir aula da agenda?"
        description="Esta ação remove o agendamento selecionado."
        confirmText="Excluir"
        variant="destructive"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default SchedulePage;
