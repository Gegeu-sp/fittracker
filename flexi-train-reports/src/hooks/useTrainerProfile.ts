import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAppSetting, upsertAppSetting } from "@/services/apiAppSettings";
import {
  DEFAULT_TRAINER_PROFILE,
  TRAINER_PROFILE_SETTINGS_KEY,
  parseTrainerProfile,
  type TrainerProfileFormValues,
  type TrainerProfileSettings,
} from "@/lib/trainerProfile";
import { useAuth } from "@/hooks/useAuth";

export const TRAINER_PROFILE_QUERY_KEY = ["trainer-profile"] as const;

export function useTrainerProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery<TrainerProfileSettings>({
    queryKey: [...TRAINER_PROFILE_QUERY_KEY, user?.id ?? "anon"],
    queryFn: async () => {
      try {
        const raw = await getAppSetting(TRAINER_PROFILE_SETTINGS_KEY);
        return parseTrainerProfile(raw);
      } catch {
        return { ...DEFAULT_TRAINER_PROFILE };
      }
    },
    enabled: Boolean(user?.id),
    staleTime: 5 * 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: async (values: TrainerProfileFormValues) => {
      const next: TrainerProfileSettings = {
        schemaVersion: 1,
        displayName: values.displayName.trim(),
        cref: values.cref.trim(),
        instagram: values.instagram.trim(),
        signatureQuote: values.signatureQuote.trim(),
        defaultRestSeconds: Math.round(values.defaultRestSeconds),
      };
      await upsertAppSetting(TRAINER_PROFILE_SETTINGS_KEY, JSON.stringify(next));
      return next;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData([...TRAINER_PROFILE_QUERY_KEY, user?.id ?? "anon"], saved);
    },
  });

  return {
    profile: query.data ?? DEFAULT_TRAINER_PROFILE,
    isLoading: query.isLoading,
    saveProfile: mutation.mutateAsync,
    isSaving: mutation.isPending,
  };
}
