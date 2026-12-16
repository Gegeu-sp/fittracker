export const STUDENT_OBJECTIVE_OPTIONS = [
  "Hipertrofia",
  "Emagrecimento",
  "Força",
  "Condicionamento Físico",
  "Definição Muscular",
  "Saúde e Bem-Estar",
  "Reabilitação / Prevenção de Lesões",
  "Mobilidade e Flexibilidade",
  "Performance Esportiva",
] as const;

export interface ParsedObjectives {
  selected: string[];
  customText: string;
  allItems: string[];
}

const OBJECTIVE_SPLIT_REGEX = /\s*(?:•|,|;|\r?\n)\s*/;

function normalizeObjectiveText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const CANONICAL_OBJECTIVE_LOOKUP = new Map<string, string>(
  STUDENT_OBJECTIVE_OPTIONS.map((option) => [normalizeObjectiveText(option), option]),
);

function splitTokens(value: string): string[] {
  return value
    .split(OBJECTIVE_SPLIT_REGEX)
    .map((token) => token.trim())
    .filter(Boolean);
}

/**
 * Parses a persisted `alunos.objetivo` text field into canonical catalog
 * selections and preserved custom text while remaining backward-compatible
 * with legacy free-text objectives.
 */
export function parseStudentObjectives(
  raw: string | null | undefined,
): ParsedObjectives {
  if (!raw || !raw.trim()) {
    return {
      selected: [],
      customText: "",
      allItems: [],
    };
  }

  const selectedSet = new Set<string>();
  const customSeen = new Set<string>();
  const customTokens: string[] = [];

  for (const token of splitTokens(raw)) {
    const normalized = normalizeObjectiveText(token);
    if (!normalized) continue;

    const canonical = CANONICAL_OBJECTIVE_LOOKUP.get(normalized);
    if (canonical) {
      selectedSet.add(canonical);
      continue;
    }

    if (!customSeen.has(normalized)) {
      customSeen.add(normalized);
      customTokens.push(token);
    }
  }

  const selected = STUDENT_OBJECTIVE_OPTIONS.filter((option) =>
    selectedSet.has(option),
  );

  return {
    selected,
    customText: customTokens.join(", "),
    allItems: [...selected, ...customTokens],
  };
}

/**
 * Serializes catalog selections and optional custom objectives using `" • "`
 * or returns `null` when empty.
 */
export function serializeStudentObjectives(
  selected: readonly string[],
  customText?: string,
): string | null {
  const selectedCatalogSet = new Set<string>();
  const customSeen = new Set<string>();
  const extraItems: string[] = [];

  const collectToken = (rawToken: string) => {
    const trimmed = rawToken.trim();
    if (!trimmed) return;

    const normalized = normalizeObjectiveText(trimmed);
    if (!normalized) return;

    const canonical = CANONICAL_OBJECTIVE_LOOKUP.get(normalized);
    if (canonical) {
      selectedCatalogSet.add(canonical);
      return;
    }

    if (!customSeen.has(normalized)) {
      customSeen.add(normalized);
      extraItems.push(trimmed);
    }
  };

  for (const item of selected) {
    collectToken(item);
  }

  if (customText && customText.trim()) {
    for (const token of splitTokens(customText)) {
      collectToken(token);
    }
  }

  const orderedItems = [
    ...STUDENT_OBJECTIVE_OPTIONS.filter((option) =>
      selectedCatalogSet.has(option),
    ),
    ...extraItems,
  ];

  return orderedItems.length > 0 ? orderedItems.join(" • ") : null;
}

/**
 * Accent- and case-insensitive substring check against persisted student
 * objectives for list filtering.
 */
export function matchesObjectiveSearch(
  rawObjective: string | null | undefined,
  query: string,
): boolean {
  const normalizedQuery = normalizeObjectiveText(query);
  if (!normalizedQuery) return true;
  if (!rawObjective) return false;

  return normalizeObjectiveText(rawObjective).includes(normalizedQuery);
}
