import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAlunos } from "@/services/apiAlunos";
import { getWorkouts, type WorkoutWithDetails } from "@/services/apiWorkouts";
import {
  computeDashboardOverview,
  type DashboardOverview,
} from "@/lib/dashboardMetrics";

export interface Metrics {
  overview: DashboardOverview;
  totalStudents: number;
  activeStudents: number;
  pausedStudents: number;
  inactiveStudents: number;
  sessionsLast7Days: number;
  sessionsPrev7Days: number;
  sessionsDelta7d: number;
  engagedActiveStudents7d: number;
  adherenceRate7d: number;
  attentionStudentCount: number;
  loading: boolean;
}

export const useMetrics = (): Metrics => {
  const { data: students = [], isLoading: loadingStudents } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
    retry: 0,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  const { data: workouts = [], isLoading: loadingWorkouts } = useQuery({
    queryKey: ["workouts"],
    queryFn: getWorkouts,
    retry: 0,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  const overview = useMemo(
    () => computeDashboardOverview(students, workouts),
    [students, workouts],
  );

  return {
    overview,
    totalStudents: overview.portfolio.total,
    activeStudents: overview.portfolio.active,
    pausedStudents: overview.portfolio.paused,
    inactiveStudents: overview.portfolio.inactive,
    sessionsLast7Days: overview.sessionsLast7Days,
    sessionsPrev7Days: overview.sessionsPrev7Days,
    sessionsDelta7d: overview.sessionsDelta7d,
    engagedActiveStudents7d: overview.engagedActiveStudents7d,
    adherenceRate7d: overview.adherenceRate7d,
    attentionStudentCount: overview.attentionStudentCount,
    loading: loadingStudents || loadingWorkouts,
  };
};

export function getStudentTotalLifetimeVolume(
  workouts: WorkoutWithDetails[],
): number {
  return Math.round(
    workouts.reduce((sum, w) => sum + (w.volume_total || 0), 0),
  );
}
