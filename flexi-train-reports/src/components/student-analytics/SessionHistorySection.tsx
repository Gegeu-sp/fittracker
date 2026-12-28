import { useMemo, useState } from "react";
import { Copy, Dumbbell, Eye, Search } from "lucide-react";
import type { NormalizedSession } from "@/lib/studentAnalytics";
import { isStudentCheckinWorkout } from "@/lib/studentCheckin";
import { formatDateDisplay } from "@/lib/utils";
import { formatDecimalPtBr, formatKg } from "@/lib/numberFormat";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SessionHistorySectionProps {
  sessions: NormalizedSession[];
  originalWorkouts: WorkoutWithDetails[];
  onRepeatWorkout: (workout: WorkoutWithDetails) => void;
  onSelectSession: (session: NormalizedSession) => void;
  onNewWorkout: () => void;
}

type SortKey = "date_desc" | "date_asc" | "volume_desc" | "sets_desc";

export default function SessionHistorySection({
  sessions,
  originalWorkouts,
  onRepeatWorkout,
  onSelectSession,
  onNewWorkout,
}: SessionHistorySectionProps) {
  const [search, setSearch] = useState("");
  const [focusFilter, setFocusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortKey>("date_desc");

  const workoutById = useMemo(() => {
    const map = new Map<string, WorkoutWithDetails>();
    for (const w of originalWorkouts) {
      map.set(w.id, w);
    }
    return map;
  }, [originalWorkouts]);

  const availableFocuses = useMemo(() => {
    const set = new Set<string>();
    for (const s of sessions) {
      set.add(s.tipoTreino || "Geral");
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sessions.filter((s) => {
      const focus = s.tipoTreino || "Geral";
      if (focusFilter !== "all" && focus !== focusFilter) return false;
      if (!q) return true;
      const haystack = [
        focus,
        s.observacoes || "",
        ...s.exercises.map((e) => `${e.name} ${e.muscleGroup}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "date_asc") return a.date.localeCompare(b.date);
      if (sortBy === "volume_desc") return b.tonnageKg - a.tonnageKg;
      if (sortBy === "sets_desc") return b.setsCount - a.setsCount;
      return b.date.localeCompare(a.date);
    });
  }, [sessions, search, focusFilter, sortBy]);

  return (
    <Card className="card-fitness">
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle>Histórico de Treinos no Período</CardTitle>
            <CardDescription>
              Clique em uma sessão para abrir séries, cargas e 1RM ou use
              Repetir para reutilizar como base.
            </CardDescription>
          </div>
          <Badge variant="outline">
            {filtered.length} de {sessions.length} sessão(ões)
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar exercício, foco ou observação..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={focusFilter} onValueChange={setFocusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filtrar por foco" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os focos</SelectItem>
              {availableFocuses.map((focus) => (
                <SelectItem key={focus} value={focus}>
                  {focus}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(value: SortKey) => setSortBy(value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date_desc">Mais recentes primeiro</SelectItem>
              <SelectItem value="date_asc">Mais antigos primeiro</SelectItem>
              <SelectItem value="volume_desc">Maior volume</SelectItem>
              <SelectItem value="sets_desc">Mais séries</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {filtered.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo/Foco</TableHead>
                <TableHead>Exercícios</TableHead>
                <TableHead className="text-right">Séries / Reps</TableHead>
                <TableHead className="text-right">Volume Total</TableHead>
                <TableHead className="text-right">ACWR</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((session) => {
                const rawWorkout = workoutById.get(session.id);
                return (
                  <TableRow
                    key={session.id}
                    onClick={() => onSelectSession(session)}
                    className="cursor-pointer group hover:bg-muted/50 transition-colors"
                  >
                    <TableCell className="font-medium">
                      {formatDateDisplay(session.date)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="font-normal">
                          {session.tipoTreino || "Geral"}
                        </Badge>
                        {isStudentCheckinWorkout(session.observacoes) && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                          >
                            Check-in do Aluno
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[240px] truncate">
                      {session.exercisesCount} mov. (
                      {session.exercises.map((e) => e.name).join(", ")})
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {session.setsCount} / {session.repsCount}
                    </TableCell>
                    <TableCell className="text-right font-bold text-primary">
                      {formatKg(session.tonnageKg)}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {session.acwrAtDate !== null
                        ? formatDecimalPtBr(session.acwrAtDate, 2)
                        : "—"}
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onSelectSession(session)}
                          title="Detalhar sessão"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {rawWorkout && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onRepeatWorkout(rawWorkout)}
                            title="Copiar este treino para hoje"
                          >
                            <Copy className="h-4 w-4 mr-1" />
                            Repetir
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Dumbbell className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum treino encontrado com os filtros do período atual.</p>
            <Button
              variant="link"
              onClick={onNewWorkout}
              className="mt-2 text-primary"
            >
              Registrar novo treino
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
