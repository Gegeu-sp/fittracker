import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import type { NormalizedSession } from "@/lib/studentAnalytics";
import { formatDateDisplay } from "@/lib/utils";

export type PhoneSource = "whatsapp" | "telefone" | "none";

export interface ResolvedStudentPhone {
  raw: string | null;
  normalized: string | null;
  display: string | null;
  source: PhoneSource;
}

export interface StudentPhoneCandidate {
  whatsapp?: string | null;
  telefone?: string | null;
}

function formatBrazilianPhoneDisplay(digits: string, fallbackRaw: string): string {
  const local =
    digits.startsWith("55") && (digits.length === 12 || digits.length === 13)
      ? digits.slice(2)
      : digits;

  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return fallbackRaw.trim();
}

export function resolveStudentPhone(
  student?: StudentPhoneCandidate | null,
): ResolvedStudentPhone {
  if (!student) {
    return { raw: null, normalized: null, display: null, source: "none" };
  }

  const candidates: { raw: string; source: Exclude<PhoneSource, "none"> }[] = [];
  if (student.whatsapp && student.whatsapp.trim()) {
    candidates.push({ raw: student.whatsapp.trim(), source: "whatsapp" });
  }
  if (student.telefone && student.telefone.trim()) {
    candidates.push({ raw: student.telefone.trim(), source: "telefone" });
  }

  for (const candidate of candidates) {
    const digits = candidate.raw.replace(/\D/g, "");
    if (digits.length < 8) continue;

    let normalized = digits;
    if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
      normalized = digits;
    } else if (digits.length === 10 || digits.length === 11) {
      normalized = `55${digits}`;
    }

    return {
      raw: candidate.raw,
      normalized,
      display: formatBrazilianPhoneDisplay(normalized, candidate.raw),
      source: candidate.source,
    };
  }

  return { raw: null, normalized: null, display: null, source: "none" };
}

export function buildWhatsAppShareUrl(
  message: string,
  student?: StudentPhoneCandidate | null,
): string {
  const resolved = resolveStudentPhone(student);
  const encoded = encodeURIComponent(message);
  if (resolved.normalized) {
    return `https://wa.me/${resolved.normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function formatSessionShareText(
  studentName: string,
  session: NormalizedSession,
): string {
  const lines: string[] = [
    `💪 *Resumo do Treino*`,
    `👤 Aluno: ${studentName || "Aluno"}`,
    `📅 Data: ${formatDateDisplay(session.date)}`,
  ];

  if (session.tipoTreino) {
    lines.push(`🏷️ Foco: ${session.tipoTreino}`);
  }

  lines.push(
    `📊 ${formatIntegerPtBr(session.exercisesCount)} exercício(s) • ${formatIntegerPtBr(session.setsCount)} série(s) • ${formatIntegerPtBr(session.repsCount)} rep(s)`,
    `🏋️ Volume Total: ${formatKg(session.tonnageKg)}`,
  );

  const telemetryParts: string[] = [];
  if (session.telemetry.hasDuration && session.telemetry.durationMinutes !== null) {
    telemetryParts.push(`Duração: ${session.telemetry.durationMinutes} min`);
  }
  if (session.telemetry.hasHeartRate && session.telemetry.avgHrBpm !== null) {
    telemetryParts.push(`FC média: ${session.telemetry.avgHrBpm} bpm`);
  }
  if (session.telemetry.hasRpe && session.telemetry.rpe !== null) {
    telemetryParts.push(
      session.telemetry.rpeLabel
        ? `PSE: ${session.telemetry.rpe}/10 (${session.telemetry.rpeLabel})`
        : `PSE: ${session.telemetry.rpe}/10`,
    );
  }
  if (telemetryParts.length > 0) {
    lines.push(`⏱️ ${telemetryParts.join(" • ")}`);
  }

  if (session.exercises.length > 0) {
    lines.push("", "*Exercícios:*");
    session.exercises.forEach((exercise, idx) => {
      const setsText = exercise.sets
        .map((s) => `${s.series}×${s.repeticoesRaw}×${formatKg(s.weightKg)}`)
        .join(", ");
      lines.push(`${idx + 1}. ${exercise.name}: ${setsText}`);
    });
  }

  return lines.join("\n");
}
