import { useEffect, useState } from "react";
import {
  Calendar,
  Dumbbell,
  Instagram,
  Layers,
  Link2Off,
  Loader2,
  Ruler,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  fetchPublicStudentPortal,
  type PublicStudentPortalData,
} from "@/services/apiPortal";
import { formatDecimalPtBr, formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import { parseStudentObjectives } from "@/lib/studentObjectives";
import { formatDateDisplay } from "@/lib/utils";

interface PublicStudentPortalPageProps {
  token: string;
}

const PublicStudentPortalPage = ({ token }: PublicStudentPortalPageProps) => {
  const [data, setData] = useState<PublicStudentPortalData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetchPublicStudentPortal(token).then((result) => {
      if (cancelled) return;
      setData(result);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-subtle-gradient p-6">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Carregando seu portal de treinos...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-subtle-gradient p-6">
        <Card className="max-w-md w-full card-fitness text-center p-6 space-y-3">
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Link2Off className="h-6 w-6 text-muted-foreground" />
          </div>
          <h1 className="text-xl font-bold text-foreground">Link indisponível</h1>
          <p className="text-sm text-muted-foreground">
            Este link de acompanhamento foi desativado, substituído ou não existe mais. Solicite um novo link ao seu personal trainer.
          </p>
        </Card>
      </div>
    );
  }

  const objectiveItems = parseStudentObjectives(data.student.objetivo).allItems;

  return (
    <div className="min-h-screen bg-subtle-gradient py-6 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Identidade do Personal + Aluno */}
        <Card className="card-fitness overflow-hidden">
          <div className="bg-fitness-gradient px-5 py-4 text-black">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-black/10">
                  <Dumbbell className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-sm sm:text-base leading-tight">
                    {data.trainer.displayName || "FitTracker Pro"}
                  </p>
                  {data.trainer.cref && (
                    <p className="text-[11px] opacity-80">{data.trainer.cref}</p>
                  )}
                </div>
              </div>
              {data.trainer.instagram && (
                <span className="inline-flex items-center gap-1 text-xs font-medium bg-black/10 px-2.5 py-1 rounded-full">
                  <Instagram className="h-3.5 w-3.5" />
                  {data.trainer.instagram}
                </span>
              )}
            </div>
          </div>

          <CardContent className="p-5 space-y-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Portal de Acompanhamento
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                {data.student.nome}
              </h1>
            </div>

            {objectiveItems.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {objectiveItems.map((obj) => (
                  <Badge key={obj} variant="secondary" className="text-xs">
                    {obj}
                  </Badge>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">Treinos (últimos 30 dias)</div>
                <div className="text-2xl font-bold text-primary metric-number">
                  {formatIntegerPtBr(data.stats.sessionsLast30d)}
                </div>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">Total de sessões</div>
                <div className="text-2xl font-bold text-foreground metric-number">
                  {formatIntegerPtBr(data.stats.totalSessions)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Última Avaliação Física (somente números, quando autorizado) */}
        {data.latestAssessment && (
          <Card className="card-fitness">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Ruler className="h-4 w-4 text-primary" />
                Última Avaliação Física
              </CardTitle>
              <CardDescription>
                Realizada em {formatDateDisplay(data.latestAssessment.dataAvaliacao)}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-0">
              <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                <div className="text-xs text-muted-foreground">Peso</div>
                <div className="text-lg font-bold metric-number">
                  {formatDecimalPtBr(data.latestAssessment.pesoKg, 1)} kg
                </div>
              </div>
              {data.latestAssessment.alturaCm !== null && (
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <div className="text-xs text-muted-foreground">Altura</div>
                  <div className="text-lg font-bold metric-number">
                    {formatDecimalPtBr(data.latestAssessment.alturaCm, 0)} cm
                  </div>
                </div>
              )}
              {data.latestAssessment.imc !== null && (
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <div className="text-xs text-muted-foreground">IMC</div>
                  <div className="text-lg font-bold metric-number">
                    {formatDecimalPtBr(data.latestAssessment.imc, 1)}
                  </div>
                </div>
              )}
              {data.latestAssessment.percentualGordura !== null && (
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <div className="text-xs text-muted-foreground">% Gordura</div>
                  <div className="text-lg font-bold metric-number">
                    {formatDecimalPtBr(data.latestAssessment.percentualGordura, 1)}%
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Ficha Ativa */}
        {data.activePlan.length > 0 && (
          <Card className="card-fitness">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                Sua Ficha Ativa
              </CardTitle>
              <CardDescription>
                Estrutura prescrita para a sua rotina atual de treinos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.activePlan.map((item, idx) => (
                <div
                  key={`${item.rotuloDivisao}-${idx}`}
                  className="rounded-xl border border-border/75 bg-muted/25 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge className="text-xs">{item.rotuloDivisao}</Badge>
                      <span className="font-semibold text-sm text-foreground">
                        {item.templateNome}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground metric-number">
                      {formatIntegerPtBr(item.totalExercicios)} ex •{" "}
                      {formatIntegerPtBr(item.totalSeries)} séries •{" "}
                      {formatKg(item.volumeTotal)}
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs text-foreground/90 bg-background/60 rounded-lg p-3 border border-border/50 leading-relaxed">
                    {item.workoutText}
                  </pre>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Últimos Treinos */}
        <Card className="card-fitness">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Últimos Treinos Realizados
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentWorkouts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                Seus treinos aparecerão aqui assim que forem registrados.
              </p>
            ) : (
              <div className="space-y-3">
                {data.recentWorkouts.map((workout) => (
                  <div
                    key={workout.id}
                    className="rounded-xl border border-border/70 bg-muted/25 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-foreground">
                          {workout.tipoTreino || "Treino Realizado"}
                        </p>
                        <p className="text-xs text-muted-foreground metric-number">
                          {formatDateDisplay(workout.dataTreino)}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs metric-number">
                        {formatIntegerPtBr(workout.totalSeries)}s • {formatKg(workout.volumeTotal)}
                      </Badge>
                    </div>
                    {workout.exercises.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-border/50">
                        {workout.exercises.map((ex, i) => (
                          <div
                            key={`${ex.nome}-${i}`}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                          >
                            <span className="font-medium text-foreground">{ex.nome}</span>
                            <span className="text-muted-foreground metric-number">
                              {ex.sets
                                .map((s) => `${s.series}×${s.repeticoes}×${formatKg(s.peso)}`)
                                .join(", ")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {data.trainer.signatureQuote && (
          <p className="text-center text-xs italic text-muted-foreground pb-2">
            &ldquo;{data.trainer.signatureQuote}&rdquo;
          </p>
        )}
      </div>
    </div>
  );
};

export default PublicStudentPortalPage;
