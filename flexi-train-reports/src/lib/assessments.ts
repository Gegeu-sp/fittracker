import { formatDecimalPtBr } from "@/lib/numberFormat";
import { formatDateDisplay } from "@/lib/utils";

export interface StudentAssessment {
  id: string;
  user_id: string;
  aluno_id: string;
  data_avaliacao: string;
  peso_kg: number;
  altura_cm: number | null;
  percentual_gordura: number | null;
  torax_cm: number | null;
  cintura_cm: number | null;
  abdomen_cm: number | null;
  quadril_cm: number | null;
  braco_dir_cm: number | null;
  braco_esq_cm: number | null;
  coxa_dir_cm: number | null;
  coxa_esq_cm: number | null;
  panturrilha_dir_cm: number | null;
  panturrilha_esq_cm: number | null;
  foto_frente_path: string | null;
  foto_lado_path: string | null;
  foto_costas_path: string | null;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
}

export type AssessmentMetricKey =
  | "peso_kg"
  | "percentual_gordura"
  | "imc"
  | "cintura_cm"
  | "abdomen_cm"
  | "quadril_cm"
  | "torax_cm"
  | "braco_dir_cm"
  | "braco_esq_cm"
  | "coxa_dir_cm"
  | "coxa_esq_cm"
  | "panturrilha_dir_cm"
  | "panturrilha_esq_cm";

export interface AssessmentMetricMeta {
  key: AssessmentMetricKey;
  label: string;
  unit: string;
}

export const ASSESSMENT_METRIC_OPTIONS: readonly AssessmentMetricMeta[] = [
  { key: "peso_kg", label: "Peso", unit: "kg" },
  { key: "percentual_gordura", label: "% Gordura", unit: "%" },
  { key: "imc", label: "IMC", unit: "" },
  { key: "cintura_cm", label: "Cintura", unit: "cm" },
  { key: "abdomen_cm", label: "Abdômen", unit: "cm" },
  { key: "quadril_cm", label: "Quadril", unit: "cm" },
  { key: "torax_cm", label: "Tórax", unit: "cm" },
  { key: "braco_dir_cm", label: "Braço Direito", unit: "cm" },
  { key: "braco_esq_cm", label: "Braço Esquerdo", unit: "cm" },
  { key: "coxa_dir_cm", label: "Coxa Direita", unit: "cm" },
  { key: "coxa_esq_cm", label: "Coxa Esquerda", unit: "cm" },
  { key: "panturrilha_dir_cm", label: "Panturrilha Dir.", unit: "cm" },
  { key: "panturrilha_esq_cm", label: "Panturrilha Esq.", unit: "cm" },
] as const;

export function computeBmi(
  pesoKg: number | null | undefined,
  alturaCm?: number | null,
): number | null {
  if (
    typeof pesoKg !== "number" ||
    !Number.isFinite(pesoKg) ||
    pesoKg <= 0 ||
    typeof alturaCm !== "number" ||
    !Number.isFinite(alturaCm) ||
    alturaCm <= 0
  ) {
    return null;
  }
  const heightMeters = alturaCm / 100;
  return Math.round((pesoKg / (heightMeters * heightMeters)) * 10) / 10;
}

export function getBmiClassification(bmi: number | null): string | null {
  if (bmi === null || !Number.isFinite(bmi)) return null;
  if (bmi < 18.5) return "Abaixo do peso";
  if (bmi < 25) return "Peso normal";
  if (bmi < 30) return "Sobrepeso";
  if (bmi < 35) return "Obesidade grau I";
  if (bmi < 40) return "Obesidade grau II";
  return "Obesidade grau III";
}

function getMetricValue(
  assessment: StudentAssessment,
  key: AssessmentMetricKey,
): number | null {
  if (key === "imc") {
    return computeBmi(assessment.peso_kg, assessment.altura_cm);
  }
  const raw = assessment[key];
  return typeof raw === "number" && Number.isFinite(raw) ? raw : null;
}

export interface AssessmentComparisonItem {
  key: AssessmentMetricKey;
  label: string;
  unit: string;
  previous: number | null;
  current: number | null;
  delta: number | null;
  formattedDelta: string;
}

export function computeAssessmentDiff(
  previous: StudentAssessment,
  current: StudentAssessment,
): AssessmentComparisonItem[] {
  const items: AssessmentComparisonItem[] = [];

  for (const meta of ASSESSMENT_METRIC_OPTIONS) {
    const prevVal = getMetricValue(previous, meta.key);
    const currVal = getMetricValue(current, meta.key);
    if (prevVal === null && currVal === null) continue;

    const delta =
      prevVal !== null && currVal !== null
        ? Math.round((currVal - prevVal) * 10) / 10
        : null;
    const suffix = meta.unit ? ` ${meta.unit}` : "";
    const formattedDelta =
      delta === null
        ? "—"
        : delta > 0
          ? `+${formatDecimalPtBr(delta, 1)}${suffix}`
          : delta < 0
            ? `${formatDecimalPtBr(delta, 1)}${suffix}`
            : `0,0${suffix}`;

    items.push({
      key: meta.key,
      label: meta.label,
      unit: meta.unit,
      previous: prevVal,
      current: currVal,
      delta,
      formattedDelta,
    });
  }

  return items;
}

export function buildAssessmentChartSeries(
  assessments: StudentAssessment[],
  metricKey: AssessmentMetricKey,
): { date: string; label: string; value: number }[] {
  return [...assessments]
    .sort((a, b) => a.data_avaliacao.localeCompare(b.data_avaliacao))
    .map((item) => {
      const value = getMetricValue(item, metricKey);
      if (value === null) return null;
      return {
        date: item.data_avaliacao,
        label: formatDateDisplay(item.data_avaliacao).slice(0, 5),
        value,
      };
    })
    .filter((pt): pt is { date: string; label: string; value: number } => pt !== null);
}
