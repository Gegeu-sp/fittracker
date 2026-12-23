import { useMemo, useState } from "react";
import { Edit, Loader2, Plus, Search, Tag, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { toast } from "@/hooks/use-toast";
import { useExerciseCatalog } from "@/hooks/useExerciseCatalog";
import {
  normalizeCatalogKey,
  validateAliasAddition,
  type CatalogExercise,
} from "@/lib/exerciseCatalog";
import {
  MUSCLE_GROUPS,
  MUSCLE_GROUP_COLORS,
  type MuscleGroup,
} from "@/lib/studentAnalytics";

export default function ExerciseCatalogTab() {
  const { catalog, overrides, isLoading, saveOverrides, isSaving } = useExerciseCatalog();

  const [searchQuery, setSearchQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<string>("all");

  // Modal criar exercício personalizado
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrimary, setNewPrimary] = useState<MuscleGroup>("Peito");
  const [newSecondaries, setNewSecondaries] = useState<MuscleGroup[]>([]);

  // Modal editar exercício / gerenciar aliases
  const [editing, setEditing] = useState<CatalogExercise | null>(null);
  const [editPrimary, setEditPrimary] = useState<MuscleGroup>("Peito");
  const [editSecondaries, setEditSecondaries] = useState<MuscleGroup[]>([]);
  const [aliasInput, setAliasInput] = useState("");
  const [aliasError, setAliasError] = useState<string | null>(null);

  const filteredExercises = useMemo(() => {
    const norm = normalizeCatalogKey(searchQuery);
    return catalog.exercises.filter((ex) => {
      if (groupFilter !== "all" && ex.primaryGroup !== groupFilter) return false;
      if (!norm) return true;
      return (
        ex.normalizedKey.includes(norm) ||
        ex.aliases.some((alias) => normalizeCatalogKey(alias).includes(norm))
      );
    });
  }, [catalog.exercises, searchQuery, groupFilter]);

  const toggleSecondary = (
    group: MuscleGroup,
    current: MuscleGroup[],
    setter: (next: MuscleGroup[]) => void,
  ) => {
    if (current.includes(group)) {
      setter(current.filter((g) => g !== group));
    } else {
      setter([...current, group]);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    const key = normalizeCatalogKey(trimmed);
    if (!key) {
      toast({
        title: "Nome obrigatório",
        description: "Informe o nome canônico do exercício.",
        variant: "destructive",
      });
      return;
    }
    if (catalog.byNormalizedName.has(key)) {
      toast({
        title: "Exercício já existe",
        description: "Já existe um exercício com este nome no catálogo.",
        variant: "destructive",
      });
      return;
    }

    try {
      await saveOverrides({
        ...overrides,
        customExercises: [
          ...overrides.customExercises,
          {
            id: `custom-${Date.now()}`,
            canonicalName: trimmed,
            primaryGroup: newPrimary,
            secondaryGroups: newSecondaries.filter((g) => g !== newPrimary),
          },
        ],
      });
      toast({ title: "Exercício adicionado!", description: `${trimmed} disponível no catálogo.` });
      setNewName("");
      setNewSecondaries([]);
      setCreateOpen(false);
    } catch {
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível salvar o exercício personalizado.",
        variant: "destructive",
      });
    }
  };

  const openEditModal = (exercise: CatalogExercise) => {
    setEditing(exercise);
    setEditPrimary(exercise.primaryGroup);
    setEditSecondaries(exercise.secondaryGroups);
    setAliasInput("");
    setAliasError(null);
  };

  const handleSaveGroupOverride = async () => {
    if (!editing) return;
    try {
      const nextOverrides = {
        ...overrides,
        groupOverrides: {
          ...overrides.groupOverrides,
          [editing.normalizedKey]: {
            primaryGroup: editPrimary,
            secondaryGroups: editSecondaries.filter((g) => g !== editPrimary),
          },
        },
      };
      await saveOverrides(nextOverrides);
      toast({
        title: "Grupo muscular atualizado!",
        description: "Análises e gráficos serão atualizados automaticamente.",
      });
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              primaryGroup: editPrimary,
              secondaryGroups: editSecondaries.filter((g) => g !== editPrimary),
            }
          : null,
      );
    } catch {
      toast({
        title: "Erro ao atualizar",
        description: "Não foi possível salvar o grupo muscular.",
        variant: "destructive",
      });
    }
  };

  const handleAddAlias = async () => {
    if (!editing) return;
    const validation = validateAliasAddition(catalog, editing.canonicalName, aliasInput);
    if (validation.valid === false) {
      setAliasError(validation.error);
      return;
    }

    setAliasError(null);
    try {
      await saveOverrides({
        ...overrides,
        aliases: {
          ...overrides.aliases,
          [validation.normalizedAlias]: editing.canonicalName,
        },
      });
      toast({
        title: "Apelido vinculado!",
        description: `"${aliasInput.trim()}" agora consolida em "${editing.canonicalName}".`,
      });
      setEditing((prev) =>
        prev
          ? { ...prev, aliases: [...prev.aliases, validation.normalizedAlias] }
          : null,
      );
      setAliasInput("");
    } catch {
      toast({
        title: "Erro ao vincular apelido",
        description: "Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleRemoveAlias = async (alias: string) => {
    if (!editing) return;
    const aliasKey = normalizeCatalogKey(alias);
    const nextAliases = { ...overrides.aliases };
    delete nextAliases[aliasKey];

    try {
      await saveOverrides({ ...overrides, aliases: nextAliases });
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              aliases: prev.aliases.filter((a) => normalizeCatalogKey(a) !== aliasKey),
            }
          : null,
      );
    } catch {
      toast({
        title: "Erro ao remover apelido",
        description: "Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCustom = async (exercise: CatalogExercise) => {
    if (!exercise.isCustom) return;
    const nextAliases = { ...overrides.aliases };
    for (const [k, v] of Object.entries(nextAliases)) {
      if (normalizeCatalogKey(v) === exercise.normalizedKey) {
        delete nextAliases[k];
      }
    }
    const nextGroupOverrides = { ...overrides.groupOverrides };
    delete nextGroupOverrides[exercise.normalizedKey];

    try {
      await saveOverrides({
        ...overrides,
        customExercises: overrides.customExercises.filter((c) => c.id !== exercise.id),
        groupOverrides: nextGroupOverrides,
        aliases: nextAliases,
      });
      toast({
        title: "Exercício removido",
        description: "Nenhum treino histórico foi alterado.",
      });
      setEditing(null);
    } catch {
      toast({
        title: "Erro ao remover",
        description: "Não foi possível excluir o exercício.",
        variant: "destructive",
      });
    }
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
              placeholder="Buscar exercício ou apelido..."
              className="pl-9"
            />
          </div>
          <Select value={groupFilter} onValueChange={setGroupFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Grupo muscular" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os grupos</SelectItem>
              {MUSCLE_GROUPS.map((group) => (
                <SelectItem key={group} value={group}>
                  {group}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={() => setCreateOpen(true)} className="btn-fitness shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Novo Exercício
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-primary" />
          Carregando catálogo...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredExercises.map((exercise) => (
            <Card key={exercise.id} className="card-fitness">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold truncate">
                      {exercise.canonicalName}
                    </CardTitle>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <Badge
                        variant="outline"
                        className="text-[11px]"
                        style={{
                          borderColor: `${MUSCLE_GROUP_COLORS[exercise.primaryGroup]}66`,
                          color: MUSCLE_GROUP_COLORS[exercise.primaryGroup],
                        }}
                      >
                        {exercise.primaryGroup}
                      </Badge>
                      {exercise.isCustom && (
                        <Badge variant="secondary" className="text-[10px]">
                          Personalizado
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    title="Editar grupo e apelidos"
                    onClick={() => openEditModal(exercise)}
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-1.5">
                {exercise.secondaryGroups.length > 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    Secundários: {exercise.secondaryGroups.join(", ")}
                  </p>
                )}
                {exercise.aliases.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {exercise.aliases.map((alias) => (
                      <Badge key={alias} variant="outline" className="text-[10px] font-normal">
                        <Tag className="h-2.5 w-2.5 mr-1 opacity-70" />
                        {alias}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground/70">Sem apelidos vinculados</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Criar Exercício Personalizado */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Exercício Personalizado</DialogTitle>
            <DialogDescription>
              Adicione um movimento exclusivo do seu método com grupo muscular definido.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCustom} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-new-name">Nome canônico *</Label>
              <Input
                id="cat-new-name"
                placeholder="Ex: Supino Articulado Pegada Neutra"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Grupo muscular primário</Label>
              <Select
                value={newPrimary}
                onValueChange={(value) => setNewPrimary(value as MuscleGroup)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MUSCLE_GROUPS.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Grupos secundários (opcional)</Label>
              <div className="grid grid-cols-2 gap-2">
                {MUSCLE_GROUPS.filter((g) => g !== newPrimary).map((g) => (
                  <label key={g} className="flex items-center gap-2 text-xs cursor-pointer">
                    <Checkbox
                      checked={newSecondaries.includes(g)}
                      onCheckedChange={() =>
                        toggleSecondary(g, newSecondaries, setNewSecondaries)
                      }
                    />
                    {g}
                  </label>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving} className="btn-fitness">
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Salvar exercício
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Editar Grupo & Apelidos */}
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing?.canonicalName}</DialogTitle>
            <DialogDescription>
              Ajuste o grupo muscular e vincule apelidos para unificar variações nas análises sem alterar treinos antigos.
            </DialogDescription>
          </DialogHeader>

          {editing && (
            <div className="space-y-5">
              <div className="space-y-3 rounded-xl border border-border/70 bg-muted/25 p-3">
                <div className="space-y-1.5">
                  <Label>Grupo muscular primário</Label>
                  <Select
                    value={editPrimary}
                    onValueChange={(value) => setEditPrimary(value as MuscleGroup)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MUSCLE_GROUPS.map((g) => (
                        <SelectItem key={g} value={g}>
                          {g}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Grupos secundários</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {MUSCLE_GROUPS.filter((g) => g !== editPrimary).map((g) => (
                      <label key={g} className="flex items-center gap-1.5 text-xs cursor-pointer">
                        <Checkbox
                          checked={editSecondaries.includes(g)}
                          onCheckedChange={() =>
                            toggleSecondary(g, editSecondaries, setEditSecondaries)
                          }
                        />
                        {g}
                      </label>
                    ))}
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveGroupOverride}
                  disabled={isSaving}
                >
                  Salvar grupo muscular
                </Button>
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="alias-input">Apelidos / Variações de escrita</Label>
                <div className="flex gap-2">
                  <Input
                    id="alias-input"
                    placeholder="Ex: Supino Reto Barra, Bench Press"
                    value={aliasInput}
                    onChange={(e) => {
                      setAliasInput(e.target.value);
                      if (aliasError) setAliasError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleAddAlias();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={handleAddAlias} disabled={isSaving}>
                    <Plus className="h-4 w-4 mr-1" />
                    Vincular
                  </Button>
                </div>
                {aliasError && <p className="text-xs text-destructive">{aliasError}</p>}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {editing.aliases.length > 0 ? (
                    editing.aliases.map((alias) => (
                      <Badge key={alias} variant="secondary" className="gap-1.5 py-1">
                        {alias}
                        <button
                          type="button"
                          onClick={() => handleRemoveAlias(alias)}
                          aria-label={`Remover apelido ${alias}`}
                          className="hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Nenhum apelido cadastrado ainda.
                    </span>
                  )}
                </div>
              </div>

              <DialogFooter className="flex items-center justify-between sm:justify-between">
                {editing.isCustom ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteCustom(editing)}
                    disabled={isSaving}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Excluir personalizado
                  </Button>
                ) : (
                  <span className="text-[11px] text-muted-foreground">
                    Exercício padrão do catálogo
                  </span>
                )}
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Fechar
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
