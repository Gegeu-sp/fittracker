import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Copy,
  Dumbbell,
  Edit,
  FileCode2,
  Loader2,
  Plus,
  Search,
  Timer,
  Trash2,
} from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import ExerciseAutocompleteBar from "@/components/parser/ExerciseAutocompleteBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useExerciseCatalog } from "@/hooks/useExerciseCatalog";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import {
  computeTemplateMetrics,
  extractTemplateCategories,
  filterTemplates,
  type WorkoutTemplate,
} from "@/lib/workoutTemplates";
import {
  createWorkoutTemplate,
  deleteWorkoutTemplate,
  duplicateWorkoutTemplate,
  getWorkoutTemplates,
  updateWorkoutTemplate,
} from "@/services/apiTemplates";

const WORKOUT_TEMPLATES_QUERY_KEY = ["workout-templates"] as const;

export default function WorkoutTemplatesTab() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { catalog } = useExerciseCatalog();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutTemplate | null>(null);

  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [descricao, setDescricao] = useState("");
  const [workoutText, setWorkoutText] = useState("");
  const [cursorPos, setCursorPos] = useState(0);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: WORKOUT_TEMPLATES_QUERY_KEY,
    queryFn: getWorkoutTemplates,
  });

  const categories = useMemo(() => extractTemplateCategories(templates), [templates]);
  const filtered = useMemo(
    () => filterTemplates(templates, searchQuery, selectedCategory),
    [templates, searchQuery, selectedCategory],
  );
  const liveMetrics = useMemo(() => computeTemplateMetrics(workoutText), [workoutText]);

  const invalidateTemplates = () => {
    void queryClient.invalidateQueries({ queryKey: WORKOUT_TEMPLATES_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ["student-active-plans"] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingTemplate) {
        return updateWorkoutTemplate(editingTemplate.id, {
          nome,
          categoria,
          descricao,
          workoutText,
        });
      }
      return createWorkoutTemplate({
        nome,
        categoria,
        descricao,
        workoutText,
      });
    },
    onSuccess: () => {
      invalidateTemplates();
      toast({
        title: editingTemplate ? "Modelo atualizado!" : "Modelo criado!",
        description: "Pronto para usar no Parser, na Sessão ao Vivo ou em Fichas Ativas.",
      });
      setEditorOpen(false);
    },
    onError: (err) => {
      toast({
        title: "Erro ao salvar modelo",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateWorkoutTemplate,
    onSuccess: () => {
      invalidateTemplates();
      toast({ title: "Modelo duplicado!", description: "Uma cópia foi adicionada à biblioteca." });
    },
    onError: () => {
      toast({
        title: "Erro ao duplicar",
        description: "Não foi possível duplicar este modelo.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWorkoutTemplate,
    onSuccess: () => {
      invalidateTemplates();
      toast({
        title: "Modelo excluído",
        description: "Vínculos em fichas ativas foram removidos sem afetar treinos históricos.",
      });
      setDeleteTarget(null);
    },
    onError: () => {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir este modelo.",
        variant: "destructive",
      });
    },
  });

  const openNewEditor = () => {
    setEditingTemplate(null);
    setNome("");
    setCategoria("");
    setDescricao("");
    setWorkoutText("");
    setCursorPos(0);
    setEditorOpen(true);
  };

  const openEditEditor = (template: WorkoutTemplate) => {
    setEditingTemplate(template);
    setNome(template.nome);
    setCategoria(template.categoria || "");
    setDescricao(template.descricao || "");
    setWorkoutText(template.workout_text);
    setCursorPos(template.workout_text.length);
    setEditorOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Informe um nome para o modelo de treino.",
        variant: "destructive",
      });
      return;
    }
    if (!workoutText.trim() || liveMetrics.totalExercicios === 0) {
      toast({
        title: "Roteiro inválido",
        description: "Adicione pelo menos um exercício com séries válidas no formato do Parser.",
        variant: "destructive",
      });
      return;
    }
    saveMutation.mutate();
  };

  const sendToRoute = (path: "/parser" | "/session", template: WorkoutTemplate) => {
    navigate(path, {
      state: {
        prefillTemplate: {
          tipoTreino: template.categoria || template.nome,
          workoutText: template.workout_text,
        },
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar modelo, categoria ou exercício..."
              className="pl-9"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as categorias</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={openNewEditor} className="btn-fitness shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Novo Modelo
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-primary" />
          Carregando biblioteca de modelos...
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((template) => (
            <Card key={template.id} className="card-fitness flex flex-col">
              <CardHeader className="pb-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-snug">{template.nome}</CardTitle>
                  {template.categoria && (
                    <Badge variant="outline" className="border-primary/35 text-primary shrink-0">
                      {template.categoria}
                    </Badge>
                  )}
                </div>
                {template.descricao && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {template.descricao}
                  </p>
                )}
              </CardHeader>

              <CardContent className="flex-1 flex flex-col justify-between gap-4">
                <div className="grid grid-cols-3 gap-2 text-center rounded-lg bg-muted/40 border border-border/60 p-2.5 metric-number">
                  <div>
                    <div className="text-sm font-bold text-primary">
                      {template.total_exercicios}
                    </div>
                    <div className="text-[10px] text-muted-foreground">Exercícios</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-primary">
                      {template.total_series}
                    </div>
                    <div className="text-[10px] text-muted-foreground">Séries</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-primary">
                      {formatKg(Number(template.volume_total) || 0, { suffix: false })}
                    </div>
                    <div className="text-[10px] text-muted-foreground">Vol. (kg)</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => sendToRoute("/parser", template)}
                    >
                      <FileCode2 className="mr-1.5 h-3.5 w-3.5" />
                      Parser
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-primary/30 text-primary hover:bg-primary/10"
                      onClick={() => sendToRoute("/session", template)}
                    >
                      <Timer className="mr-1.5 h-3.5 w-3.5" />
                      Ao Vivo
                    </Button>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Duplicar modelo"
                      onClick={() => duplicateMutation.mutate(template)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Editar modelo"
                      onClick={() => openEditEditor(template)}
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Excluir modelo"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(template)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="card-fitness">
          <CardContent className="text-center py-12 space-y-3">
            <Dumbbell className="h-11 w-11 mx-auto text-muted-foreground opacity-50" />
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground">
                Nenhum modelo encontrado
              </h3>
              <p className="text-sm text-muted-foreground">
                {templates.length === 0
                  ? "Crie fichas reutilizáveis (Treino A, B, C, Full Body) para prescrever em 1 clique."
                  : "Tente ajustar sua busca ou categoria."}
              </p>
            </div>
            {templates.length === 0 && (
              <Button onClick={openNewEditor} className="btn-fitness">
                <Plus className="mr-2 h-4 w-4" />
                Criar primeiro modelo
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Modal Criar / Editar Modelo */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? "Editar Modelo de Treino" : "Novo Modelo de Treino"}
            </DialogTitle>
            <DialogDescription>
              Use o mesmo formato do Parser. Alterações não afetam treinos históricos já salvos.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-nome">Nome do modelo *</Label>
                <Input
                  id="tpl-nome"
                  placeholder="Ex: Empurrar A - Hipertrofia"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tpl-categoria">Categoria / Divisão (opcional)</Label>
                <Input
                  id="tpl-categoria"
                  placeholder="Ex: Treino A, Full Body..."
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-desc">Orientações / Observação (opcional)</Label>
              <Input
                id="tpl-desc"
                placeholder="Ex: Cadência 3-0-1-0, descanso 90s nos compostos"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tpl-text">Roteiro de exercícios *</Label>
              <Textarea
                ref={textareaRef}
                id="tpl-text"
                className="min-h-[190px] resize-y"
                placeholder={"Supino Reto\n3x10x60kg\n\nDesenvolvimento com Halteres\n3x12x16kg"}
                value={workoutText}
                onChange={(e) => {
                  setWorkoutText(e.target.value);
                  setCursorPos(e.target.selectionStart ?? e.target.value.length);
                }}
                onClick={(e) => setCursorPos(e.currentTarget.selectionStart ?? 0)}
                onKeyUp={(e) => setCursorPos(e.currentTarget.selectionStart ?? 0)}
              />
              <ExerciseAutocompleteBar
                value={workoutText}
                cursorPosition={cursorPos}
                catalog={catalog}
                onSelectSuggestion={(nextText, nextCursor) => {
                  setWorkoutText(nextText);
                  setCursorPos(nextCursor);
                  requestAnimationFrame(() => {
                    textareaRef.current?.focus();
                    textareaRef.current?.setSelectionRange(nextCursor, nextCursor);
                  });
                }}
              />
            </div>

            <div className="grid grid-cols-4 gap-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-center metric-number">
              <div>
                <div className="text-base font-bold text-primary">
                  {liveMetrics.totalExercicios}
                </div>
                <div className="text-[11px] text-muted-foreground">Exercícios</div>
              </div>
              <div>
                <div className="text-base font-bold text-primary">
                  {liveMetrics.totalSeries}
                </div>
                <div className="text-[11px] text-muted-foreground">Séries</div>
              </div>
              <div>
                <div className="text-base font-bold text-primary">
                  {formatIntegerPtBr(liveMetrics.totalRepeticoes)}
                </div>
                <div className="text-[11px] text-muted-foreground">Reps</div>
              </div>
              <div>
                <div className="text-base font-bold text-primary">
                  {formatKg(liveMetrics.volumeTotal)}
                </div>
                <div className="text-[11px] text-muted-foreground">Volume est.</div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saveMutation.isPending} className="btn-fitness">
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingTemplate ? "Salvar alterações" : "Criar modelo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Excluir modelo de treino?"
        description={`O modelo "${deleteTarget?.nome}" será removido da biblioteca e desvinculado das fichas ativas dos alunos que o usam. Nenhum treino histórico já realizado será apagado.`}
        confirmText="Excluir modelo"
        cancelText="Cancelar"
        isLoading={deleteMutation.isPending}
        variant="destructive"
      />
    </div>
  );
}
