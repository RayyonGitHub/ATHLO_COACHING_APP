import { useCallback, useEffect, useState } from "react";
import { fetchAthleteDashboardStats, fetchAthleteStats, fetchProgrammes, fetchSeances } from "@/lib/athlete-api";
import type { AthleteDashboardStats, AthleteStats, Programme, Seance } from "@/lib/types";

type AthleteDashboardData = {
  dashboardStats: AthleteDashboardStats | null;
  stats: AthleteStats | null;
  programmes: Programme[];
  seances: Seance[];
};

type AthleteDashboardState = AthleteDashboardData & {
  data: AthleteDashboardData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Impossible de charger le dashboard athlète.";
}

function getRejectedMessages(results: PromiseSettledResult<unknown>[]): string[] {
  return results
    .filter((result): result is PromiseRejectedResult => result.status === "rejected")
    .map((result) => getErrorMessage(result.reason));
}

export function useAthleteDashboard(enabled = true): AthleteDashboardState {
  const [dashboardStats, setDashboardStats] = useState<AthleteDashboardStats | null>(null);
  const [stats, setStats] = useState<AthleteStats | null>(null);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [seances, setSeances] = useState<Seance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled) {
      setDashboardStats(null);
      setStats(null);
      setProgrammes([]);
      setSeances([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const [dashboardStatsResult, statsResult, programmesResult, seancesResult] = await Promise.allSettled([
      fetchAthleteDashboardStats(),
      fetchAthleteStats(),
      fetchProgrammes(),
      fetchSeances(),
    ]);

    if (dashboardStatsResult.status === "fulfilled") {
      setDashboardStats(dashboardStatsResult.value);
    } else {
      setDashboardStats(null);
    }

    if (statsResult.status === "fulfilled") {
      setStats(statsResult.value);
    } else {
      setStats(null);
    }

    if (programmesResult.status === "fulfilled") {
      setProgrammes(programmesResult.value);
    } else {
      setProgrammes([]);
    }

    if (seancesResult.status === "fulfilled") {
      setSeances(seancesResult.value);
    } else {
      setSeances([]);
    }

    const rejectedMessages = getRejectedMessages([dashboardStatsResult, statsResult, programmesResult, seancesResult]);
    setError(programmesResult.status === "rejected" && seancesResult.status === "rejected" ? rejectedMessages.join("\n") : null);
    setIsLoading(false);
  }, [enabled]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const data: AthleteDashboardData | null = dashboardStats || stats || programmes.length > 0 || seances.length > 0
    ? { dashboardStats, stats, programmes, seances }
    : null;

  return {
    data,
    dashboardStats,
    stats,
    programmes,
    seances,
    isLoading,
    error,
    refetch,
  };
}
