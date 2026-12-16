import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { createAluno, updateAluno } from "@/services/apiAlunos";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import {
  STUDENT_OBJECTIVE_OPTIONS,
  parseStudentObjectives,
  serializeStudentObjectives,
} from "@/lib/studentObjectives";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type AlunoRow = Database['public']['Tables']['alunos']['Row'];

function normalizeStatus(
  status: string | null | undefined,
): "ativo" | "pausado" | "inativo" {
  const normalized = status?.trim().toLowerCase();
  if (
    normalized === "ativo" ||
    normalized === "pausado" ||
    normalized === "inativo"
  ) {
    return normalized;
  }
  return "ativo";
}

const formSchema = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  telefone: z.string().optional(),
  whatsapp: z.string().optional(),
  status: z.enum(["ativo", "pausado", "inativo"]),
  foto_url: z.string().url("URL inválida").optional().or(z.literal("")),
  selectedObjectives: z.array(z.string()).default([]),
  customObjective: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

function buildFormValues(student?: AlunoRow): FormData {
  const parsed = parseStudentObjectives(student?.objetivo);
  return {
    nome: student?.nome ?? "",
    email: student?.email ?? "",
    telefone: student?.telefone ?? "",
    whatsapp: student?.whatsapp ?? "",
    status: normalizeStatus(student?.status),
    foto_url: student?.foto_url ?? "",
    selectedObjectives: parsed.selected,
    customObjective: parsed.customText,
  };
}

interface StudentFormProps {
  open: boolean;
  onClose: () => void;
  student?: AlunoRow;
  onSuccess?: () => void;
}

const StudentForm = ({ open, onClose, student, onSuccess }: StudentFormProps) => {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const isEditing = !!student;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: buildFormValues(student),
  });

  useEffect(() => {
    if (!open) return;
    form.reset(buildFormValues(student));
  }, [open, student, form]);

  const onSubmit = async (data: FormData) => {
    try {
      setIsLoading(true);
      
      // Clean up empty strings to null for optional fields
      const cleanData = {
        nome: data.nome.trim(),
        email: data.email.trim(),
        telefone: data.telefone?.trim() || null,
        whatsapp: data.whatsapp?.trim() || null,
        status: data.status,
        foto_url: data.foto_url?.trim() || null,
        objetivo: serializeStudentObjectives(
          data.selectedObjectives,
          data.customObjective,
        ),
      };

      if (isEditing && student) {
        await updateAluno(student.id, cleanData);
        await invalidateTrainingQueries(queryClient, student.id);
        toast({
          title: "Aluno atualizado",
          description: `${cleanData.nome} foi atualizado com sucesso.`,
        });
      } else {
        const created = await createAluno(cleanData);
        await invalidateTrainingQueries(queryClient, created.id);
        toast({
          title: "Aluno criado",
          description: `${cleanData.nome} foi adicionado com sucesso.`,
        });
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Erro ao salvar aluno:', error);
      toast({
        title: "Erro",
        description: `Não foi possível ${isEditing ? 'atualizar' : 'criar'} o aluno.`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
    >
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Aluno" : "Novo Aluno"}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Atualize as informações do aluno."
              : "Adicione um novo aluno ao sistema."
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome *</FormLabel>
                  <FormControl>
                    <Input placeholder="Nome completo" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="email@exemplo.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="telefone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Telefone</FormLabel>
                  <FormControl>
                    <Input placeholder="(11) 99999-9999" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="whatsapp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>WhatsApp</FormLabel>
                  <FormControl>
                    <Input placeholder="(11) 99999-9999" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="pausado">Pausado</SelectItem>
                      <SelectItem value="inativo">Inativo</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="foto_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL da Foto</FormLabel>
                  <FormControl>
                    <Input placeholder="https://exemplo.com/foto.jpg" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="selectedObjectives"
              render={({ field }) => {
                const selectedList = field.value ?? [];
                const toggleObjective = (objective: string, checked: boolean) => {
                  const next = checked
                    ? Array.from(new Set([...selectedList, objective]))
                    : selectedList.filter((item) => item !== objective);
                  field.onChange(next);
                };

                return (
                  <FormItem>
                    <div className="flex items-center justify-between gap-2">
                      <FormLabel>Objetivos</FormLabel>
                      {selectedList.length > 0 && (
                        <Badge variant="secondary" className="text-xs font-medium">
                          {selectedList.length} selecionado(s)
                        </Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {STUDENT_OBJECTIVE_OPTIONS.map((objective, idx) => {
                        const isChecked = selectedList.includes(objective);
                        const checkboxId = `student-objective-${idx}`;
                        return (
                          <div
                            key={objective}
                            className={cn(
                              "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors",
                              isChecked
                                ? "border-primary bg-primary/10 text-foreground"
                                : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40",
                            )}
                          >
                            <Checkbox
                              id={checkboxId}
                              checked={isChecked}
                              onCheckedChange={(checked) =>
                                toggleObjective(objective, checked === true)
                              }
                            />
                            <label
                              htmlFor={checkboxId}
                              className="flex-1 cursor-pointer select-none leading-snug"
                            >
                              {objective}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <FormField
              control={form.control}
              name="customObjective"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel>Outro objetivo / observação (opcional)</FormLabel>
                    {field.value && field.value.trim().length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs text-muted-foreground"
                        onClick={() => field.onChange("")}
                      >
                        Limpar
                      </Button>
                    )}
                  </div>
                  <FormControl>
                    <Input
                      placeholder="Ex.: Preparação corrida 10km, pós-operatório..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading} className="btn-fitness">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Atualizar" : "Criar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default StudentForm;
