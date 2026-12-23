import { useMemo } from "react";
import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  extractLineAtCursor,
  suggestExercisesForQuery,
  type CatalogExercise,
  type ResolvedExerciseCatalog,
} from "@/lib/exerciseCatalog";

interface ExerciseAutocompleteBarProps {
  value: string;
  cursorPosition: number;
  catalog: ResolvedExerciseCatalog;
  onSelectSuggestion: (nextText: string, nextCursor: number) => void;
}

export default function ExerciseAutocompleteBar({
  value,
  cursorPosition,
  catalog,
  onSelectSuggestion,
}: ExerciseAutocompleteBarProps) {
  const activeLine = useMemo(
    () => extractLineAtCursor(value, cursorPosition),
    [value, cursorPosition],
  );

  const suggestions = useMemo(() => {
    if (activeLine.isSeriesLine) return [];
    const trimmed = activeLine.lineText.trim();
    if (trimmed.length < 2) return [];
    return suggestExercisesForQuery(trimmed, catalog, 6);
  }, [activeLine, catalog]);

  if (suggestions.length === 0) return null;

  const handlePick = (exercise: CatalogExercise) => {
    const before = value.slice(0, activeLine.lineStart);
    const after = value.slice(activeLine.lineEnd);
    const insertion = exercise.canonicalName;
    const nextText = `${before}${insertion}${after}`;
    onSelectSuggestion(nextText, before.length + insertion.length);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-2">
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary mr-1">
        <Sparkles className="h-3 w-3" />
        Sugestões:
      </span>
      {suggestions.map((exercise) => (
        <button
          key={exercise.id}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => handlePick(exercise)}
          className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-card px-2.5 py-0.5 text-xs hover:border-primary/60 hover:bg-primary/10 transition-colors"
        >
          <span className="font-medium text-foreground">{exercise.canonicalName}</span>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-primary/25 text-muted-foreground">
            {exercise.primaryGroup}
          </Badge>
        </button>
      ))}
    </div>
  );
}
