import type { MuscleGroup } from "@/lib/studentAnalytics";

export const EXERCISE_CATALOG_SETTINGS_KEY = "exercise_catalog_v1";

export interface CatalogExerciseSeed {
  id: string;
  canonicalName: string;
  primaryGroup: MuscleGroup;
  secondaryGroups: MuscleGroup[];
}

export interface CustomExerciseEntry {
  id: string;
  canonicalName: string;
  primaryGroup: MuscleGroup;
  secondaryGroups: MuscleGroup[];
}

export interface ExerciseGroupOverride {
  primaryGroup: MuscleGroup;
  secondaryGroups: MuscleGroup[];
}

export interface ExerciseCatalogOverrides {
  schemaVersion: 1;
  customExercises: CustomExerciseEntry[];
  groupOverrides: Record<string, ExerciseGroupOverride>;
  aliases: Record<string, string>; // normalizedAlias -> canonicalName
}

export interface CatalogExercise {
  id: string;
  canonicalName: string;
  normalizedKey: string;
  primaryGroup: MuscleGroup;
  secondaryGroups: MuscleGroup[];
  isCustom: boolean;
  aliases: string[];
}

export interface ResolvedExerciseInfo {
  canonicalName: string;
  normalizedKey: string;
  primaryGroup: MuscleGroup;
  secondaryGroups: MuscleGroup[];
  matchedByCatalog: boolean;
}

export interface ResolvedExerciseCatalog {
  exercises: CatalogExercise[];
  byNormalizedName: Map<string, CatalogExercise>;
  aliasToCanonicalKey: Map<string, string>;
  overrides: ExerciseCatalogOverrides;
}

export type AliasValidationResult =
  | { valid: true; normalizedAlias: string }
  | { valid: false; error: string };

export const EMPTY_EXERCISE_CATALOG_OVERRIDES: ExerciseCatalogOverrides = {
  schemaVersion: 1,
  customExercises: [],
  groupOverrides: {},
  aliases: {},
};

export const DEFAULT_EXERCISE_CATALOG: readonly CatalogExerciseSeed[] = [
  // Peito (9)
  { id: "seed-supino-reto", canonicalName: "Supino Reto", primaryGroup: "Peito", secondaryGroups: ["Ombros", "Braços"] },
  { id: "seed-supino-inclinado", canonicalName: "Supino Inclinado", primaryGroup: "Peito", secondaryGroups: ["Ombros", "Braços"] },
  { id: "seed-supino-declinado", canonicalName: "Supino Declinado", primaryGroup: "Peito", secondaryGroups: ["Braços"] },
  { id: "seed-supino-halter", canonicalName: "Supino com Halteres", primaryGroup: "Peito", secondaryGroups: ["Ombros", "Braços"] },
  { id: "seed-supino-inc-halter", canonicalName: "Supino Inclinado com Halteres", primaryGroup: "Peito", secondaryGroups: ["Ombros", "Braços"] },
  { id: "seed-crucifixo-reto", canonicalName: "Crucifixo Reto", primaryGroup: "Peito", secondaryGroups: ["Ombros"] },
  { id: "seed-crucifixo-inclinado", canonicalName: "Crucifixo Inclinado", primaryGroup: "Peito", secondaryGroups: ["Ombros"] },
  { id: "seed-crossover", canonicalName: "Crossover", primaryGroup: "Peito", secondaryGroups: ["Ombros"] },
  { id: "seed-peck-deck", canonicalName: "Voador / Peck Deck", primaryGroup: "Peito", secondaryGroups: ["Ombros"] },
  { id: "seed-flexao", canonicalName: "Flexão de Braços", primaryGroup: "Peito", secondaryGroups: ["Ombros", "Braços", "Core"] },

  // Costas (10)
  { id: "seed-puxada-frontal", canonicalName: "Puxada Frontal", primaryGroup: "Costas", secondaryGroups: ["Braços"] },
  { id: "seed-puxada-neutra", canonicalName: "Puxada Neutra", primaryGroup: "Costas", secondaryGroups: ["Braços"] },
  { id: "seed-barra-fixa", canonicalName: "Barra Fixa", primaryGroup: "Costas", secondaryGroups: ["Braços", "Core"] },
  { id: "seed-remada-curvada", canonicalName: "Remada Curvada", primaryGroup: "Costas", secondaryGroups: ["Braços", "Core"] },
  { id: "seed-remada-baixa", canonicalName: "Remada Baixa", primaryGroup: "Costas", secondaryGroups: ["Braços"] },
  { id: "seed-remada-unilateral", canonicalName: "Remada Unilateral", primaryGroup: "Costas", secondaryGroups: ["Braços"] },
  { id: "seed-remada-cavalinho", canonicalName: "Remada Cavalinho", primaryGroup: "Costas", secondaryGroups: ["Braços"] },
  { id: "seed-remada-maquina", canonicalName: "Remada Máquina", primaryGroup: "Costas", secondaryGroups: ["Braços"] },
  { id: "seed-pulldown", canonicalName: "Pulldown", primaryGroup: "Costas", secondaryGroups: ["Core"] },
  { id: "seed-face-pull", canonicalName: "Face Pull", primaryGroup: "Costas", secondaryGroups: ["Ombros"] },

  // Quadríceps (10)
  { id: "seed-agachamento-livre", canonicalName: "Agachamento Livre", primaryGroup: "Quadríceps", secondaryGroups: ["Posterior", "Core"] },
  { id: "seed-agachamento-smith", canonicalName: "Agachamento Smith", primaryGroup: "Quadríceps", secondaryGroups: ["Posterior"] },
  { id: "seed-agachamento-frontal", canonicalName: "Agachamento Frontal", primaryGroup: "Quadríceps", secondaryGroups: ["Core"] },
  { id: "seed-agachamento-bulgaro", canonicalName: "Agachamento Búlgaro", primaryGroup: "Quadríceps", secondaryGroups: ["Posterior"] },
  { id: "seed-agachamento-goblet", canonicalName: "Agachamento Goblet", primaryGroup: "Quadríceps", secondaryGroups: ["Core"] },
  { id: "seed-leg-press", canonicalName: "Leg Press 45°", primaryGroup: "Quadríceps", secondaryGroups: ["Posterior"] },
  { id: "seed-hack-squat", canonicalName: "Hack Squat", primaryGroup: "Quadríceps", secondaryGroups: ["Posterior"] },
  { id: "seed-cadeira-extensora", canonicalName: "Cadeira Extensora", primaryGroup: "Quadríceps", secondaryGroups: [] },
  { id: "seed-afundo", canonicalName: "Afundo", primaryGroup: "Quadríceps", secondaryGroups: ["Posterior"] },
  { id: "seed-passada", canonicalName: "Passada", primaryGroup: "Quadríceps", secondaryGroups: ["Posterior"] },

  // Posterior / Glúteos (9)
  { id: "seed-terra", canonicalName: "Levantamento Terra", primaryGroup: "Posterior", secondaryGroups: ["Costas", "Core"] },
  { id: "seed-stiff", canonicalName: "Stiff", primaryGroup: "Posterior", secondaryGroups: ["Costas"] },
  { id: "seed-rdl", canonicalName: "RDL (Terra Romeno)", primaryGroup: "Posterior", secondaryGroups: ["Costas"] },
  { id: "seed-mesa-flexora", canonicalName: "Mesa Flexora", primaryGroup: "Posterior", secondaryGroups: [] },
  { id: "seed-cadeira-flexora", canonicalName: "Cadeira Flexora", primaryGroup: "Posterior", secondaryGroups: [] },
  { id: "seed-flexora-em-pe", canonicalName: "Flexora em Pé", primaryGroup: "Posterior", secondaryGroups: [] },
  { id: "seed-elevacao-pelvica", canonicalName: "Elevação Pélvica", primaryGroup: "Posterior", secondaryGroups: ["Quadríceps"] },
  { id: "seed-cadeira-abdutora", canonicalName: "Cadeira Abdutora", primaryGroup: "Posterior", secondaryGroups: [] },
  { id: "seed-good-morning", canonicalName: "Good Morning", primaryGroup: "Posterior", secondaryGroups: ["Core"] },

  // Ombros (8)
  { id: "seed-desenv-barra", canonicalName: "Desenvolvimento com Barra", primaryGroup: "Ombros", secondaryGroups: ["Braços"] },
  { id: "seed-desenv-halter", canonicalName: "Desenvolvimento com Halteres", primaryGroup: "Ombros", secondaryGroups: ["Braços"] },
  { id: "seed-desenv-maquina", canonicalName: "Desenvolvimento Máquina", primaryGroup: "Ombros", secondaryGroups: ["Braços"] },
  { id: "seed-elevacao-lateral", canonicalName: "Elevação Lateral", primaryGroup: "Ombros", secondaryGroups: [] },
  { id: "seed-elevacao-lat-cabo", canonicalName: "Elevação Lateral no Cabo", primaryGroup: "Ombros", secondaryGroups: [] },
  { id: "seed-elevacao-frontal", canonicalName: "Elevação Frontal", primaryGroup: "Ombros", secondaryGroups: [] },
  { id: "seed-crucifixo-inverso", canonicalName: "Crucifixo Inverso", primaryGroup: "Ombros", secondaryGroups: ["Costas"] },
  { id: "seed-encolhimento", canonicalName: "Encolhimento de Ombros", primaryGroup: "Ombros", secondaryGroups: ["Costas"] },

  // Braços (12)
  { id: "seed-rosca-direta", canonicalName: "Rosca Direta", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-rosca-alternada", canonicalName: "Rosca Alternada", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-rosca-martelo", canonicalName: "Rosca Martelo", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-rosca-scott", canonicalName: "Rosca Scott", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-rosca-inclinada", canonicalName: "Rosca Inclinada", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-rosca-concentrada", canonicalName: "Rosca Concentrada", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-triceps-corda", canonicalName: "Tríceps Corda", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-triceps-barra", canonicalName: "Tríceps Pulley Barra", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-triceps-testa", canonicalName: "Tríceps Testa", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-triceps-frances", canonicalName: "Tríceps Francês", primaryGroup: "Braços", secondaryGroups: [] },
  { id: "seed-mergulho", canonicalName: "Mergulho em Paralelas", primaryGroup: "Braços", secondaryGroups: ["Peito", "Ombros"] },
  { id: "seed-rosca-punho", canonicalName: "Rosca Punho", primaryGroup: "Braços", secondaryGroups: [] },

  // Panturrilha (4)
  { id: "seed-panturrilha-pe", canonicalName: "Panturrilha em Pé", primaryGroup: "Panturrilha", secondaryGroups: [] },
  { id: "seed-panturrilha-sentado", canonicalName: "Panturrilha Sentado", primaryGroup: "Panturrilha", secondaryGroups: [] },
  { id: "seed-panturrilha-leg", canonicalName: "Panturrilha no Leg Press", primaryGroup: "Panturrilha", secondaryGroups: [] },
  { id: "seed-panturrilha-burrinho", canonicalName: "Panturrilha Burrinho", primaryGroup: "Panturrilha", secondaryGroups: [] },

  // Core (6)
  { id: "seed-prancha", canonicalName: "Prancha Abdominal", primaryGroup: "Core", secondaryGroups: [] },
  { id: "seed-abd-infra", canonicalName: "Abdominal Infra", primaryGroup: "Core", secondaryGroups: [] },
  { id: "seed-abd-supra", canonicalName: "Abdominal Supra", primaryGroup: "Core", secondaryGroups: [] },
  { id: "seed-abd-polia", canonicalName: "Abdominal na Polia", primaryGroup: "Core", secondaryGroups: [] },
  { id: "seed-roda-abdominal", canonicalName: "Roda Abdominal", primaryGroup: "Core", secondaryGroups: [] },
  { id: "seed-elevacao-pernas", canonicalName: "Elevação de Pernas", primaryGroup: "Core", secondaryGroups: [] },
];

export function normalizeCatalogKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.,;:]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseExerciseCatalogOverrides(
  raw: string | null | undefined,
): ExerciseCatalogOverrides {
  if (!raw || !raw.trim()) {
    return {
      schemaVersion: 1,
      customExercises: [],
      groupOverrides: {},
      aliases: {},
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ExerciseCatalogOverrides>;
    if (!parsed || typeof parsed !== "object") {
      return { schemaVersion: 1, customExercises: [], groupOverrides: {}, aliases: {} };
    }

    const customExercises = Array.isArray(parsed.customExercises)
      ? parsed.customExercises.filter(
          (item): item is CustomExerciseEntry =>
            Boolean(
              item &&
                typeof item.id === "string" &&
                typeof item.canonicalName === "string" &&
                item.canonicalName.trim() &&
                typeof item.primaryGroup === "string",
            ),
        )
      : [];

    const groupOverrides =
      parsed.groupOverrides && typeof parsed.groupOverrides === "object"
        ? parsed.groupOverrides
        : {};

    const aliases: Record<string, string> = {};
    if (parsed.aliases && typeof parsed.aliases === "object") {
      for (const [k, v] of Object.entries(parsed.aliases)) {
        const normKey = normalizeCatalogKey(k);
        if (normKey && typeof v === "string" && v.trim()) {
          aliases[normKey] = v.trim();
        }
      }
    }

    return {
      schemaVersion: 1,
      customExercises,
      groupOverrides,
      aliases,
    };
  } catch {
    return { schemaVersion: 1, customExercises: [], groupOverrides: {}, aliases: {} };
  }
}

export function mergeExerciseCatalog(
  overrides: ExerciseCatalogOverrides = EMPTY_EXERCISE_CATALOG_OVERRIDES,
): ResolvedExerciseCatalog {
  const byNormalizedName = new Map<string, CatalogExercise>();
  const aliasToCanonicalKey = new Map<string, string>();

  const register = (
    id: string,
    canonicalName: string,
    primaryGroup: MuscleGroup,
    secondaryGroups: MuscleGroup[],
    isCustom: boolean,
  ) => {
    const key = normalizeCatalogKey(canonicalName);
    if (!key) return;
    const override = overrides.groupOverrides[key];
    byNormalizedName.set(key, {
      id,
      canonicalName: canonicalName.trim(),
      normalizedKey: key,
      primaryGroup: override?.primaryGroup ?? primaryGroup,
      secondaryGroups: override?.secondaryGroups ?? secondaryGroups,
      isCustom,
      aliases: [],
    });
  };

  for (const seed of DEFAULT_EXERCISE_CATALOG) {
    register(seed.id, seed.canonicalName, seed.primaryGroup, seed.secondaryGroups, false);
  }

  for (const custom of overrides.customExercises) {
    register(
      custom.id,
      custom.canonicalName,
      custom.primaryGroup,
      custom.secondaryGroups ?? [],
      true,
    );
  }

  for (const [rawAlias, targetCanonical] of Object.entries(overrides.aliases)) {
    const aliasKey = normalizeCatalogKey(rawAlias);
    const targetKey = normalizeCatalogKey(targetCanonical);
    if (!aliasKey || !targetKey || aliasKey === targetKey) continue;
    const target = byNormalizedName.get(targetKey);
    if (!target) continue;
    if (byNormalizedName.has(aliasKey)) continue; // evita ciclo/sobrescrita de exercício canônico
    if (!aliasToCanonicalKey.has(aliasKey)) {
      aliasToCanonicalKey.set(aliasKey, targetKey);
      target.aliases.push(rawAlias.trim());
    }
  }

  const exercises = Array.from(byNormalizedName.values()).sort((a, b) =>
    a.canonicalName.localeCompare(b.canonicalName, "pt-BR"),
  );

  return {
    exercises,
    byNormalizedName,
    aliasToCanonicalKey,
    overrides,
  };
}

export function validateAliasAddition(
  catalog: ResolvedExerciseCatalog,
  targetCanonicalName: string,
  rawAlias: string,
): AliasValidationResult {
  const normalizedAlias = normalizeCatalogKey(rawAlias);
  const targetKey = normalizeCatalogKey(targetCanonicalName);

  if (!normalizedAlias) {
    return { valid: false, error: "Informe um apelido válido." };
  }

  if (normalizedAlias === targetKey) {
    return {
      valid: false,
      error: "O apelido não pode ser igual ao próprio nome do exercício.",
    };
  }

  if (catalog.byNormalizedName.has(normalizedAlias)) {
    const existing = catalog.byNormalizedName.get(normalizedAlias)!;
    return {
      valid: false,
      error: `"${existing.canonicalName}" já é um exercício cadastrado no catálogo (evita ciclos).`,
    };
  }

  const existingTargetKey = catalog.aliasToCanonicalKey.get(normalizedAlias);
  if (existingTargetKey) {
    const owner = catalog.byNormalizedName.get(existingTargetKey);
    return {
      valid: false,
      error: `Este apelido já está vinculado a "${owner?.canonicalName ?? existingTargetKey}".`,
    };
  }

  return { valid: true, normalizedAlias };
}

export function resolveExerciseCanonical(
  rawName: string,
  catalog?: ResolvedExerciseCatalog,
  fallbackClassifier?: (name: string) => MuscleGroup,
): ResolvedExerciseInfo {
  const trimmed = rawName.trim();
  const normalizedKey = normalizeCatalogKey(trimmed);

  if (catalog && normalizedKey) {
    const direct = catalog.byNormalizedName.get(normalizedKey);
    if (direct) {
      return {
        canonicalName: direct.canonicalName,
        normalizedKey: direct.normalizedKey,
        primaryGroup: direct.primaryGroup,
        secondaryGroups: direct.secondaryGroups,
        matchedByCatalog: true,
      };
    }

    const mappedKey = catalog.aliasToCanonicalKey.get(normalizedKey);
    if (mappedKey) {
      const target = catalog.byNormalizedName.get(mappedKey);
      if (target) {
        return {
          canonicalName: target.canonicalName,
          normalizedKey: target.normalizedKey,
          primaryGroup: target.primaryGroup,
          secondaryGroups: target.secondaryGroups,
          matchedByCatalog: true,
        };
      }
    }
  }

  return {
    canonicalName: trimmed,
    normalizedKey,
    primaryGroup: fallbackClassifier ? fallbackClassifier(trimmed) : "Outros / Geral",
    secondaryGroups: [],
    matchedByCatalog: false,
  };
}

export function suggestExercisesForQuery(
  query: string,
  catalog: ResolvedExerciseCatalog,
  limit = 6,
): CatalogExercise[] {
  const normalized = normalizeCatalogKey(query);
  if (normalized.length < 2) return [];

  const exactPrefix: CatalogExercise[] = [];
  const partial: CatalogExercise[] = [];

  for (const exercise of catalog.exercises) {
    const matchesNamePrefix = exercise.normalizedKey.startsWith(normalized);
    const matchesName = exercise.normalizedKey.includes(normalized);
    const matchesAlias = exercise.aliases.some((alias) =>
      normalizeCatalogKey(alias).includes(normalized),
    );

    if (matchesNamePrefix) {
      exactPrefix.push(exercise);
    } else if (matchesName || matchesAlias) {
      partial.push(exercise);
    }
  }

  return [...exactPrefix, ...partial].slice(0, Math.max(1, limit));
}

export function extractLineAtCursor(
  text: string,
  cursorIndex: number,
): { lineText: string; lineStart: number; lineEnd: number; isSeriesLine: boolean } {
  const safeCursor = Math.max(0, Math.min(text.length, cursorIndex));
  const lineStart = text.lastIndexOf("\n", safeCursor - 1) + 1;
  const nextNewline = text.indexOf("\n", safeCursor);
  const lineEnd = nextNewline === -1 ? text.length : nextNewline;
  const lineText = text.slice(lineStart, lineEnd);
  const isSeriesLine = /^\s*\d+\s*x/i.test(lineText);

  return { lineText, lineStart, lineEnd, isSeriesLine };
}
