import { BookOpen, Dumbbell, Library } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import WorkoutTemplatesTab from "./templates/WorkoutTemplatesTab";
import ExerciseCatalogTab from "./templates/ExerciseCatalogTab";

export default function TemplatesAndCatalogPage() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <BookOpen className="h-5 w-5" />
            </span>
            Modelos &amp; Catálogo
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Monte sua biblioteca de fichas reutilizáveis e padronize exercícios e apelidos para análises precisas.
          </p>
        </div>

        <Tabs defaultValue="templates" className="space-y-5">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="templates" className="gap-1.5">
              <Library className="h-4 w-4" />
              Modelos de Treino
            </TabsTrigger>
            <TabsTrigger value="catalog" className="gap-1.5">
              <Dumbbell className="h-4 w-4" />
              Catálogo de Exercícios
            </TabsTrigger>
          </TabsList>

          <TabsContent value="templates" className="mt-0">
            <WorkoutTemplatesTab />
          </TabsContent>

          <TabsContent value="catalog" className="mt-0">
            <ExerciseCatalogTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
