import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Dumbbell,
  Edit,
  FileCode2,
  HeartPulse,
  ListChecks,
  Mail,
  MessageCircle,
  Phone,
  Ruler,
  Timer,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { getAlunoById } from "@/services/apiAlunos";
import { getWorkoutsByAluno, type WorkoutWithDetails } from "@/services/apiWorkouts";
import StudentMonthlyReport from "@/components/StudentMonthlyReport";
import StudentForm from "@/components/StudentForm";
import StudentActivePlanCard from "@/components/templates/StudentActivePlanCard";
import StudentAssessmentsTab from "@/components/assessments/StudentAssessmentsTab";
import StudentPlanCard from "@/components/finance/StudentPlanCard";
import StudentPortalCard from "@/components/portal/StudentPortalCard";
import StudentAccessCard from "@/components/student-app/StudentAccessCard";
import { useExerciseCatalog } from "@/hooks/useExerciseCatalog";
import type { Aluno } from "@/types/aluno";
import { safeAvatarSrc, formatDateDisplay } from "@/lib/utils";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import { parseStudentObjectives } from "@/lib/studentObjectives";
import {
  computeStudentAnalytics,
  DEFAULT_ANALYTICS_CONFIG,
  type AnalyticsConfig,
  type NormalizedSession,
} from "@/lib/studentAnalytics";
import AnalyticsControlBar from "@/components/student-analytics/AnalyticsControlBar";
import OverviewSection from "@/components/student-analytics/OverviewSection";
import LoadDistributionSection from "@/components/student-analytics/LoadDistributionSection";
import StrengthAndPrilepinSection from "@/components/student-analytics/StrengthAndPrilepinSection";
import PeriodParserExportSection from "@/components/student-analytics/PeriodParserExportSection";
import PulseAndAuditSection from "@/components/student-analytics/PulseAndAuditSection";
import SessionHistorySection from "@/components/student-analytics/SessionHistorySection";
import SessionDetailDrawer from "@/components/student-analytics/SessionDetailDrawer";

const StudentDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { catalog } = useExerciseCatalog();
  const [config, setConfig] = useState<AnalyticsConfig>(() => DEFAULT_ANALYTICS_CONFIG);
  const [selectedSession, setSelectedSession] = useState<NormalizedSession | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  // Fetch student details
  const { data: student, isLoading: isLoadingStudent } = useQuery({
    queryKey: ['student', id],
    queryFn: () => id ? getAlunoById(id) : null,
    enabled: !!id
  });

  // Fetch workout history
  const { data: workouts, isLoading: isLoadingWorkouts } = useQuery({
    queryKey: ['student-workouts', id],
    queryFn: () => id ? getWorkoutsByAluno(id) : [],
    enabled: !!id
  });

  const analytics = useMemo(
    () => computeStudentAnalytics(workouts || [], config, catalog),
    [workouts, config, catalog]
  );

  const originalWorkoutById = useMemo(
    () => new Map((workouts || []).map((w) => [w.id, w])),
    [workouts]
  );

  const objectiveItems = useMemo(
    () => parseStudentObjectives(student?.objetivo).allItems,
    [student?.objetivo],
  );

  const periodLabel = useMemo(() => {
    switch (config.periodPreset) {
      case "28d":
        return "Últimos 28 dias";
      case "56d":
        return "Últimos 56 dias";
      case "84d":
        return "Últimos 84 dias";
      case "all":
        return "Todo o histórico";
      case "custom":
        return analytics.startDate && analytics.endDate
          ? `${formatDateDisplay(analytics.startDate)} a ${formatDateDisplay(analytics.endDate)}`
          : "Período personalizado";
    }
  }, [config.periodPreset, analytics.startDate, analytics.endDate]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const handleReuseWorkout = (workout: WorkoutWithDetails) => {
    navigate('/parser', { 
      state: { 
        editWorkout: {
          ...workout,
          id: null, // Clear ID to create new instead of update
          data_treino: formatLocalIsoDate(new Date()) // Set to local today
        } 
      } 
    });
    toast({
      title: "Cópia de Treino Iniciada",
      description: "Os dados foram carregados no parser para um novo treino.",
    });
  };

  if (isLoadingStudent || isLoadingWorkouts) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <Button variant="ghost" disabled>
            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
          </Button>
          <div className="flex items-center gap-4">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
          <Skeleton className="h-[400px] w-full" />
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-6 flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold mb-4">Aluno não encontrado</h2>
        <Button onClick={() => navigate('/students')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para Lista
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/students')}
            className="hover:bg-muted/70"
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para Lista
          </Button>

          <div className="flex flex-col md:flex-row items-start md:items-center gap-6 bg-card p-5 sm:p-6 rounded-2xl border border-border/75 shadow-card">
            <Avatar className="h-24 w-24 border-4 border-background shadow-xl">
              <AvatarImage src={safeAvatarSrc(student.foto_url)} className="object-cover" />
              <AvatarFallback className="bg-primary/20 text-primary text-2xl font-bold">
                {getInitials(student.nome)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-3xl font-bold text-gradient">{student.nome}</h1>
                <Badge variant={student.status === 'ativo' ? 'default' : 'secondary'} className="capitalize">
                  {student.status}
                </Badge>
              </div>
              
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Desde {formatDateDisplay(student.created_at)}
                </div>
                <div className="flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  {student.email}
                </div>
                {student.telefone && (
                  <div className="flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {student.telefone}
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <MessageCircle className="h-4 w-4" />
                  {student.whatsapp || 'Não informado'}
                </div>
              </div>

              {objectiveItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <Target className="h-4 w-4 text-primary shrink-0" />
                  {objectiveItems.map((item) => (
                    <Badge
                      key={item}
                      variant="secondary"
                      className="text-xs font-medium"
                    >
                      {item}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Editar
              </Button>
              <StudentMonthlyReport student={student as Aluno} workouts={workouts || []} catalog={catalog} />
              <Button
                variant="outline"
                onClick={() => navigate('/session', { state: { preselectedAlunoId: student.id } })}
              >
                <Timer className="mr-2 h-4 w-4 text-primary" />
                Sessão ao Vivo
              </Button>
              <Button onClick={() => navigate('/parser')} className="btn-fitness">
                <Dumbbell className="mr-2 h-4 w-4" />
                Novo Treino
              </Button>
            </div>
          </div>
        </div>

        {/* Ficha Ativa (Rotação A/B/C) */}
        <StudentActivePlanCard studentId={student.id} workouts={workouts || []} />

        {/* Gestão Comercial, Acesso do Aluno & Portal Público */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <StudentPlanCard studentId={student.id} studentName={student.nome} />
          <StudentAccessCard student={student as Aluno} />
          <StudentPortalCard student={student as Aluno} />
        </div>

        {/* Analytics Control Bar */}
        <AnalyticsControlBar
          config={config}
          onChange={setConfig}
          dateRangeError={analytics.dateRangeError}
          totalFilteredWorkouts={analytics.sessions.length}
          totalAllWorkouts={analytics.totalWorkoutsAllTime}
          startDate={analytics.startDate}
          endDate={analytics.endDate}
        />

        {/* Deep Analytics & Extraction Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 h-auto gap-1 p-1">
            <TabsTrigger value="overview" className="gap-1.5 py-2 text-xs sm:text-sm">
              <BarChart3 className="h-4 w-4 shrink-0" />
              <span>Visão Geral &amp; Carga</span>
            </TabsTrigger>
            <TabsTrigger value="strength" className="gap-1.5 py-2 text-xs sm:text-sm">
              <TrendingUp className="h-4 w-4 shrink-0" />
              <span>Força (1RM) &amp; Prilepin</span>
            </TabsTrigger>
            <TabsTrigger value="assessments" className="gap-1.5 py-2 text-xs sm:text-sm">
              <Ruler className="h-4 w-4 shrink-0" />
              <span>Avaliação Física</span>
            </TabsTrigger>
            <TabsTrigger value="parser" className="gap-1.5 py-2 text-xs sm:text-sm">
              <FileCode2 className="h-4 w-4 shrink-0" />
              <span>Parser do Período</span>
            </TabsTrigger>
            <TabsTrigger value="pulse" className="gap-1.5 py-2 text-xs sm:text-sm">
              <HeartPulse className="h-4 w-4 shrink-0" />
              <span>Pulso &amp; Auditoria</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="gap-1.5 py-2 text-xs sm:text-sm">
              <ListChecks className="h-4 w-4 shrink-0" />
              <span>Sessões ({analytics.sessions.length})</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-0">
            <OverviewSection analytics={analytics} config={config} />
            <LoadDistributionSection analytics={analytics} config={config} />
          </TabsContent>

          <TabsContent value="strength" className="space-y-6 mt-0">
            <StrengthAndPrilepinSection
              analytics={analytics}
              config={config}
              onConfigChange={setConfig}
            />
          </TabsContent>

          <TabsContent value="assessments" className="space-y-6 mt-0">
            <StudentAssessmentsTab studentId={student.id} studentName={student.nome} />
          </TabsContent>

          <TabsContent value="parser" className="space-y-6 mt-0">
            <PeriodParserExportSection
              studentId={student.id}
              studentName={student.nome}
              periodLabel={periodLabel}
              analytics={analytics}
              onOpenInParser={(prefill) =>
                navigate("/parser", { state: { prefillParser: prefill } })
              }
            />
          </TabsContent>

          <TabsContent value="pulse" className="space-y-6 mt-0">
            <PulseAndAuditSection analytics={analytics} />
          </TabsContent>

          <TabsContent value="sessions" className="space-y-6 mt-0">
            <SessionHistorySection
              sessions={analytics.sessions}
              originalWorkouts={workouts || []}
              onRepeatWorkout={handleReuseWorkout}
              onSelectSession={setSelectedSession}
              onNewWorkout={() => navigate("/parser")}
            />
          </TabsContent>
        </Tabs>

        <SessionDetailDrawer
          session={selectedSession}
          originalWorkout={
            selectedSession
              ? (originalWorkoutById.get(selectedSession.id) ?? null)
              : null
          }
          student={student}
          open={Boolean(selectedSession)}
          onClose={() => setSelectedSession(null)}
          onRepeatWorkout={handleReuseWorkout}
          onLoadInLiveSession={(workout) =>
            navigate("/session", { state: { loadWorkout: workout } })
          }
        />

        <StudentForm
          key={student.id}
          open={editOpen}
          onClose={() => setEditOpen(false)}
          student={student}
          onSuccess={() => {
            void invalidateTrainingQueries(queryClient, student.id);
          }}
        />
      </div>
    </div>
  );
};

// Helper component for icon missing in lucide import
const Target = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

export default StudentDetails;
