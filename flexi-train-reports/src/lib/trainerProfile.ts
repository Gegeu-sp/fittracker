import { z } from "zod";

export const TRAINER_PROFILE_SETTINGS_KEY = "trainer_profile_v1";

export interface TrainerProfileSettings {
  schemaVersion: 1;
  displayName: string;
  cref: string;
  instagram: string;
  signatureQuote: string;
  defaultRestSeconds: number;
}

export const DEFAULT_TRAINER_PROFILE: TrainerProfileSettings = {
  schemaVersion: 1,
  displayName: "",
  cref: "",
  instagram: "",
  signatureQuote: "",
  defaultRestSeconds: 60,
};

export const trainerProfileSchema = z.object({
  displayName: z
    .string()
    .max(80, "Nome profissional deve ter no máximo 80 caracteres."),
  cref: z.string().max(40, "CREF deve ter no máximo 40 caracteres."),
  instagram: z.string().max(60, "Instagram deve ter no máximo 60 caracteres."),
  signatureQuote: z
    .string()
    .max(100, "Assinatura deve ter no máximo 100 caracteres."),
  defaultRestSeconds: z.coerce
    .number()
    .int("Informe um número inteiro de segundos.")
    .min(5, "O descanso mínimo é de 5 segundos.")
    .max(3600, "O descanso máximo é de 3.600 segundos (60 min)."),
});

export type TrainerProfileFormValues = z.infer<typeof trainerProfileSchema>;

export function parseTrainerProfile(
  raw: string | null | undefined,
): TrainerProfileSettings {
  if (!raw || !raw.trim()) {
    return { ...DEFAULT_TRAINER_PROFILE };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<TrainerProfileSettings>;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_TRAINER_PROFILE };
    }

    const restCandidate = Number(parsed.defaultRestSeconds);
    const defaultRestSeconds =
      Number.isInteger(restCandidate) && restCandidate >= 5 && restCandidate <= 3600
        ? restCandidate
        : 60;

    return {
      schemaVersion: 1,
      displayName: typeof parsed.displayName === "string" ? parsed.displayName.slice(0, 80) : "",
      cref: typeof parsed.cref === "string" ? parsed.cref.slice(0, 40) : "",
      instagram: typeof parsed.instagram === "string" ? parsed.instagram.slice(0, 60) : "",
      signatureQuote:
        typeof parsed.signatureQuote === "string" ? parsed.signatureQuote.slice(0, 100) : "",
      defaultRestSeconds,
    };
  } catch {
    return { ...DEFAULT_TRAINER_PROFILE };
  }
}

export function formatTrainerSignatureLine(
  profile?: Partial<TrainerProfileSettings> | null,
): string {
  if (!profile) return "";
  const parts = [
    profile.displayName?.trim(),
    profile.cref?.trim(),
    profile.instagram?.trim(),
  ].filter((item): item is string => Boolean(item));

  return parts.join(" • ");
}
