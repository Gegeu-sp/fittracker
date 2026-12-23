import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAppSetting, upsertAppSetting } from "@/services/apiAppSettings";
import {
  EMPTY_EXERCISE_CATALOG_OVERRIDES,
  EXERCISE_CATALOG_SETTINGS_KEY,
  mergeExerciseCatalog,
  parseExerciseCatalogOverrides,
  type ExerciseCatalogOverrides,
  type ResolvedExerciseCatalog,
} from "@/lib/exerciseCatalog";
import { useAuth } from "@/hooks/useAuth";

export const EXERCISE_CATALOG_QUERY_KEY = ["exercise-catalog-overrides"] as const;

export function useExerciseCatalog() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery<ExerciseCatalogOverrides>({
    queryKey: [...EXERCISE_CATALOG_QUERY_KEY, user?.id ?? "anon"],
    queryFn: async () => {
      try {
        const raw = await getAppSetting(EXERCISE_CATALOG_SETTINGS_KEY);
        return parseExerciseCatalogOverrides(raw);
      } catch {
        return {
          schemaVersion: 1,
          customExercises: [],
          groupOverrides: {},
          aliases: {},
        };
      }
    },
    enabled: Boolean(user?.id),
    staleTime: 5 * 60 * 1000,
  });

  const overrides = query.data ?? EMPTY_EXERCISE_CATALOG_OVERRIDES;

  const catalog: ResolvedExerciseCatalog = useMemo(
    () => mergeExerciseCatalog(overrides),
    [overrides],
  );

  const mutation = useMutation({
    mutationFn: async (next: ExerciseCatalogOverrides) => {
      await upsertAppSetting(EXERCISE_CATALOG_SETTINGS_KEY, JSON.stringify(next));
      return next;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData([...EXERCISE_CATALOG_QUERY_KEY, user?.id ?? "anon"], saved);
    },
  });

  return {
    catalog,
    overrides,
    isLoading: query.isLoading,
    saveOverrides: mutation.mutateAsync,
    isSaving: mutation.isPending,
  };
}
