import { Activity, Brain, Save, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Database } from "@/integrations/supabase/types";

type AlunoRow = Database["public"]["Tables"]["alunos"]["Row"];

interface WorkoutInputPanelProps {
  alunos: AlunoRow[];
  selectedAlunoId: string;
  dataTreino: string;
  tipoTreino: string;
  workoutText: string;
  editingId: string | null;
  hasParsedWorkout: boolean;
  isSaving: boolean;
  onSelectAluno: (alunoId: string) => void;
  onChangeDataTreino: (date: string) => void;
  onChangeTipoTreino: (tipo: string) => void;
  onChangeWorkoutText: (text: string) => void;
  onParse: () => void;
  onUseExample: () => void;
  onSave: () => void;
}

const WorkoutInputPanel = ({
  alunos,
  selectedAlunoId,
  dataTreino,
  tipoTreino,
  workoutText,
  editingId,
  hasParsedWorkout,
  isSaving,
  onSelectAluno,
  onChangeDataTreino,
  onChangeTipoTreino,
  onChangeWorkoutText,
  onParse,
  onUseExample,
  onSave,
}: WorkoutInputPanelProps) => {
  return (
    <Card className="card-fitness">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Descrição do Treino
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Aluno *</Label>
            <Select value={selectedAlunoId} onValueChange={onSelectAluno}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um aluno" />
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

          <div className="space-y-2">
            <Label>Data do Treino</Label>
            <Input
              type="date"
              value={dataTreino}
              onChange={(e) => onChangeDataTreino(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Tipo de Treino (opcional)</Label>
          <Input
            placeholder="Ex: Treino A - Peito/Tríceps"
            value={tipoTreino}
            onChange={(e) => onChangeTipoTreino(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="workout-text">Cole ou digite a descrição do treino:</Label>
          <Textarea
            id="workout-text"
            placeholder={
              "Exemplo: Supino reto 3x12 com 80kg\nDesenvolvimento 4x10 com 32,5kg\nCrucifixo 3x15 com 20kg"
            }
            className="min-h-[220px] bg-input border-border focus:border-primary resize-y"
            value={workoutText}
            onChange={(e) => onChangeWorkoutText(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <Button onClick={onParse} className="btn-fitness flex-1 min-w-[180px]">
            <Brain className="h-4 w-4 mr-2" />
            Processar Treino
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onUseExample}
            className="border-primary/30 hover:bg-primary/10"
          >
            Usar Exemplo
          </Button>
        </div>

        {hasParsedWorkout && (
          <div className="pt-4 border-t border-border">
            <Button
              onClick={onSave}
              disabled={isSaving || !selectedAlunoId}
              className="btn-fitness w-full"
            >
              {isSaving ? (
                <>
                  <Zap className="h-4 w-4 mr-2 animate-spin" />
                  Salvando Treino...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {editingId ? "Atualizar Treino" : "Salvar no Sistema"}
                </>
              )}
            </Button>
          </div>
        )}

        <div className="bg-secondary/10 p-4 rounded-lg border border-secondary/20">
          <h4 className="font-medium text-sm mb-2 text-primary">Formatos Suportados:</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>
              • <strong>Variação de carga:</strong> 1x12x40kg, 1x10x50kg
            </li>
            <li>
              • <strong>Carga constante:</strong> 3x12x20kg, 1x10x20kg
            </li>
            <li>
              • <strong>Exercício unilateral:</strong> 2x10/10x8kg
            </li>
            <li>
              • <strong>Drop-set:</strong> 3x12x100kg, 1x20x80kg
            </li>
            <li>
              • <strong>Formato tradicional:</strong> &quot;Supino 3x12 com 80kg&quot;
            </li>
            <li>• Vírgula como separador decimal (57,5kg)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default WorkoutInputPanel;
