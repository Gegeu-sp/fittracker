import type { QueryClient } from "@tanstack/react-query";

export async function invalidateTrainingQueries(
  queryClient: QueryClient,
  alunoId?: string,
): Promise<void> {
  const tasks: Promise<void>[] = [
    queryClient.invalidateQueries({ queryKey: ["students"] }),
    queryClient.invalidateQueries({ queryKey: ["workouts"] }),
    queryClient.invalidateQueries({ queryKey: ["student-workouts"] }),
  ];

  if (alunoId) {
    tasks.push(queryClient.invalidateQueries({ queryKey: ["student", alunoId] }));
    tasks.push(
      queryClient.invalidateQueries({ queryKey: ["student-workouts", alunoId] }),
    );
  }

  await Promise.all(tasks);
}
