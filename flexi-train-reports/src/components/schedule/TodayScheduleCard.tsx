import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  Timer,
  X,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import {
  SCHEDULE_STATUS_META,
  type ScheduledSession,
  type ScheduledSessionStatus,
} from "@/lib/scheduleHelpers";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import {
  getTodayScheduledSessions,
  updateSessionStatus,
} from "@/services/apiSchedule";

const TodayScheduleCard = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const todayIso = useMemo(() => formatLocalIsoDate(new Date()), []);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["scheduled-sessions", "today", todayIso],
    queryFn: () => getTodayScheduledSessions(todayIso),
  });

  const handleQuickStatus = async (
    session: ScheduledSession,
    status: ScheduledSessionStatus,
  ) => {
    try {
      await updateSessionStatus(session.id, status);
      await queryClient.invalidateQueries({ queryKey: ["scheduled-sessions"] });
      toast({
        title: status === "presente" ? "Presença confirmada" : "Falta registrada",
        description: `${session.aluno?.nome || "Aluno"} às ${session.hora_inicio}.`,
      });
    } catch (error) {
      console.error("Erro ao atualizar presença:", error);
      toast({
        title: "Erro ao atualizar aula",
        description: "Não foi possível alterar o status agora.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="card-fitness">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-5 w-5 text-primary" />
              Quem Treina Hoje
            </CardTitle>
            <CardDescription>
              Aulas agendadas para hoje com início rápido da Sessão ao Vivo.
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/schedule")}
            className="text-xs"
          >
            Ver agenda
            <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4 text-center">
            Carregando aulas de hoje...
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-4">
            <p className="text-sm text-muted-foreground">
              Nenhuma aula agendada para hoje.
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate("/schedule")}>
              Agendar Aula
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sessions.map((session) => {
              const statusMeta = SCHEDULE_STATUS_META[session.status];
              return (
                <div
                  key={session.id}
                  className="rounded-xl border border-border/75 bg-muted/30 p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {session.aluno?.nome || "Aluno"}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 metric-number">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>
                          {session.hora_inicio} • {session.duracao_min} min
                        </span>
                      </div>
                      {session.foco_divisao && (
                        <p className="text-xs text-primary mt-1 truncate">
                          {session.foco_divisao}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline" className={`text-[11px] shrink-0 ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 px-2.5 text-xs btn-fitness flex-1"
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
                      Iniciar Sessão
                    </Button>
                    {session.status !== "presente" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-emerald-600 dark:text-emerald-400"
                        title="Marcar presente"
                        onClick={() => handleQuickStatus(session, "presente")}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {session.status !== "falta" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-rose-600 dark:text-rose-400"
                        title="Marcar falta"
                        onClick={() => handleQuickStatus(session, "falta")}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TodayScheduleCard;
