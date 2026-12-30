import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateDisplay } from "@/lib/utils";
import { 
  Users, 
  Search, 
  Plus, 
  Mail, 
  Phone, 
  Calendar,
  Edit,
  Eye,
  MoreVertical,
  Loader2,
  Trash2,
  MessageCircle,
  Timer,
  Dumbbell,
} from "lucide-react";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import { getAlunos, deleteAluno } from "@/services/apiAlunos";
import { getWorkouts } from "@/services/apiWorkouts";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import { matchesObjectiveSearch, parseStudentObjectives } from "@/lib/studentObjectives";
import { formatRelativeDaysLabel } from "@/lib/scheduleHelpers";
import { buildWhatsAppShareUrl, resolveStudentPhone } from "@/lib/whatsappShare";
import type { Database } from "@/integrations/supabase/types";
import StudentForm from "./StudentForm";
import ConfirmDialog from "./ConfirmDialog";
import { safeAvatarSrc } from "@/lib/utils";

type AlunoRow = Database['public']['Tables']['alunos']['Row'];

const StudentList = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "ativo" | "pausado" | "inativo">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<AlunoRow | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<AlunoRow | undefined>();
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const {
    data: alunos = [],
    isLoading: loading,
    isError: isAlunosError,
  } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  const { data: workouts = [] } = useQuery({
    queryKey: ["workouts"],
    queryFn: getWorkouts,
  });

  useEffect(() => {
    if (isAlunosError) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar a lista de alunos.",
        variant: "destructive",
      });
    }
  }, [isAlunosError]);

  useEffect(() => {
    const navState = location.state as { openNewStudent?: boolean } | null;
    if (navState?.openNewStudent) {
      setSelectedStudent(undefined);
      setFormOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const workoutCountByStudent = useMemo(() => {
    const map = new Map<string, number>();
    for (const workout of workouts) {
      map.set(workout.aluno_id, (map.get(workout.aluno_id) ?? 0) + 1);
    }
    return map;
  }, [workouts]);

  const lastWorkoutDateByStudent = useMemo(() => {
    const map = new Map<string, string>();
    for (const workout of workouts) {
      const current = map.get(workout.aluno_id);
      if (!current || workout.data_treino > current) {
        map.set(workout.aluno_id, workout.data_treino);
      }
    }
    return map;
  }, [workouts]);

  const filteredStudents = useMemo(
    () =>
      alunos.filter((aluno) => {
        const matchesStatus = statusFilter === "all" || aluno.status === statusFilter;
        const term = searchTerm.trim().toLowerCase();
        const matchesTerm =
          !term ||
          aluno.nome.toLowerCase().includes(term) ||
          aluno.email.toLowerCase().includes(term) ||
          matchesObjectiveSearch(aluno.objetivo, searchTerm);
        return matchesStatus && matchesTerm;
      }),
    [alunos, searchTerm, statusFilter],
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ativo': return 'bg-success text-success-foreground';
      case 'pausado': return 'bg-warning text-warning-foreground';
      case 'inativo': return 'bg-destructive text-destructive-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'ativo': return 'Ativo';
      case 'pausado': return 'Pausado';
      case 'inativo': return 'Inativo';
      default: return 'Desconhecido';
    }
  };

  const handleCreateStudent = () => {
    setSelectedStudent(undefined);
    setFormOpen(true);
  };

  const handleEditStudent = (student: AlunoRow) => {
    setSelectedStudent(student);
    setFormOpen(true);
  };

  const handleDeleteClick = (student: AlunoRow) => {
    setStudentToDelete(student);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    
    try {
      setIsDeleting(true);
      await deleteAluno(studentToDelete.id);
      await invalidateTrainingQueries(queryClient, studentToDelete.id);
      toast({
        title: "Aluno removido",
        description: `${studentToDelete.nome} foi removido com sucesso.`,
      });
    } catch (error) {
      console.error('Erro ao deletar aluno:', error);
      toast({
        title: "Erro",
        description: "Não foi possível remover o aluno.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setStudentToDelete(undefined);
    }
  };

  const handleFormSuccess = async () => {
    await invalidateTrainingQueries(queryClient);
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const formatDate = (dateString: string) => {
    return formatDateDisplay(dateString);
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Users className="h-5 w-5" />
              </span>
              Gerenciar Alunos
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1 metric-number">
              {loading ? "Carregando..." : `${filteredStudents.length} alunos encontrados`}
            </p>
          </div>

          <Button
            className="btn-fitness px-5 py-2.5"
            onClick={handleCreateStudent}
          >
            <Plus className="h-4 w-4 mr-2" />
            Novo Aluno
          </Button>
        </div>

        {/* Search & Status Filters */}
        <Card className="card-fitness">
          <CardContent className="p-4 sm:p-5 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Buscar alunos por nome, email ou objetivo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-input border-border focus:border-primary"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: "all", label: "Todos" },
                  { value: "ativo", label: "Ativos" },
                  { value: "pausado", label: "Pausados" },
                  { value: "inativo", label: "Inativos" },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={statusFilter === opt.value ? "default" : "outline"}
                  onClick={() => setStatusFilter(opt.value)}
                  className="h-8 text-xs"
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="card-fitness">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                  <Skeleton className="h-2 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Students Grid */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStudents.map((aluno) => (
              <Card
                key={aluno.id}
                className="card-fitness hover-glow group cursor-pointer transition-all hover:-translate-y-0.5"
                onClick={() => navigate(`/students/${aluno.id}`)}
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 border-2 border-primary/20">
                        <AvatarImage src={safeAvatarSrc(aluno.foto_url)} />
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {getInitials(aluno.nome)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg text-foreground truncate max-w-[150px] md:max-w-[200px]" title={aluno.nome}>{aluno.nome}</CardTitle>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <Badge className={`text-xs ${getStatusColor(aluno.status)}`}>
                            {getStatusText(aluno.status)}
                          </Badge>
                          <Badge variant="outline" className="text-xs metric-number">
                            {workoutCountByStudent.get(aluno.id) ?? 0} treino(s)
                          </Badge>
                          <Badge variant="secondary" className="text-[11px] font-medium">
                            {formatRelativeDaysLabel(lastWorkoutDateByStudent.get(aluno.id))}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          aria-label={`Ações para ${aluno.nome}`}
                          className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 focus:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()} 
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-popover border-border">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          handleEditStudent(aluno);
                        }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/students/${aluno.id}`);
                        }}>
                          <Eye className="h-4 w-4 mr-2" />
                          Ver Detalhes
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteClick(aluno);
                          }}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Contact Info */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{aluno.email}</span>
                    </div>
                    {aluno.telefone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-4 w-4" />
                        <span>{aluno.telefone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MessageCircle className="h-4 w-4" />
                      <span>{aluno.whatsapp || 'Não informado'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>Cadastro: {formatDate(aluno.created_at)}</span>
                    </div>
                  </div>

                  {/* Objetivos */}
                  {(() => {
                    const objectiveItems = parseStudentObjectives(aluno.objetivo).allItems;
                    if (objectiveItems.length === 0) return null;
                    return (
                      <div className="bg-secondary/10 p-3 rounded-lg border border-secondary/20">
                        <div className="text-xs font-medium text-muted-foreground mb-1.5">
                          Objetivos:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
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
                      </div>
                    );
                  })()}

                  {/* Atalhos rápidos 1-toque */}
                  {(() => {
                    const phoneInfo = resolveStudentPhone(aluno);
                    const hasPhone = Boolean(phoneInfo.normalized);
                    const firstName = aluno.nome.trim().split(" ")[0] || "aluno(a)";
                    return (
                      <div className="flex items-center gap-1.5 pt-2 border-t border-border/60">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 flex-1 text-xs border-primary/30 text-primary hover:bg-primary/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate("/session", {
                              state: { preselectedAlunoId: aluno.id },
                            });
                          }}
                        >
                          <Timer className="h-3.5 w-3.5 mr-1 shrink-0" />
                          Sessão
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 flex-1 text-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate("/parser", {
                              state: { preselectedAlunoId: aluno.id },
                            });
                          }}
                        >
                          <Dumbbell className="h-3.5 w-3.5 mr-1 shrink-0" />
                          Treino
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!hasPhone}
                          title={
                            hasPhone
                              ? `Enviar mensagem via WhatsApp (${phoneInfo.display})`
                              : "Sem telefone ou WhatsApp cadastrado"
                          }
                          className="h-8 px-2.5 text-xs border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                          onClick={(e) => {
                            e.stopPropagation();
                            const url = buildWhatsAppShareUrl(
                              `Olá, ${firstName}! Tudo bem?`,
                              aluno,
                            );
                            window.open(url, "_blank", "noopener,noreferrer");
                          }}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredStudents.length === 0 && (
          <Card className="card-fitness">
            <CardContent className="text-center py-12">
              <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium text-foreground mb-2">Nenhum aluno encontrado</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm ? `Nenhum resultado para "${searchTerm}"` : 'Comece adicionando seu primeiro aluno'}
              </p>
              <Button 
                className="btn-fitness"
                onClick={handleCreateStudent}
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Primeiro Aluno
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Form Dialog */}
      <StudentForm
        key={selectedStudent?.id ?? "new-student"}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        student={selectedStudent}
        onSuccess={handleFormSuccess}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setStudentToDelete(undefined);
        }}
        onConfirm={handleDeleteConfirm}
        title="Excluir Aluno"
        description={`Tem certeza que deseja excluir ${studentToDelete?.nome}? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        cancelText="Cancelar"
        isLoading={isDeleting}
        variant="destructive"
      />
    </div>
  );
};

export default StudentList;
