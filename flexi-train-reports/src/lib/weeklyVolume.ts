export interface WeeklyVolumePoint {
  name: string;
  volume: number;
  fullDate: string;
}

export interface WorkoutVolumeEntry {
  data_treino: string;
  volume_total: number | string | null | undefined;
}

export function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildWeeklyVolumeSeries(
  workouts: WorkoutVolumeEntry[],
  referenceDate: Date = new Date()
): WeeklyVolumePoint[] {
  const volumeByDate = new Map<string, number>();

  for (const workout of workouts) {
    if (!workout.data_treino) continue;
    const dateKey = workout.data_treino.split("T")[0];
    const volume = Number(workout.volume_total);
    if (!Number.isFinite(volume)) continue;
    volumeByDate.set(dateKey, (volumeByDate.get(dateKey) ?? 0) + volume);
  }

  return Array.from({ length: 7 }, (_, index) => {
    const dayDate = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - (6 - index)
    );
    const fullDate = formatLocalIsoDate(dayDate);
    const totalVolume = volumeByDate.get(fullDate) ?? 0;

    return {
      name: dayDate.toLocaleDateString("pt-BR", { weekday: "short" }),
      volume: Math.round(totalVolume),
      fullDate,
    };
  });
}
