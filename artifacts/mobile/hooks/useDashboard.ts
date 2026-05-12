import { useCallback, useEffect, useState } from "react";
import { fetchClients, fetchCoachAnalytics, fetchSeances } from "@/lib/coach-api";
import type { Client, CoachAnalytics, Seance } from "@/lib/types";

type DashboardData = {
  analytics: CoachAnalytics | null;
  clients: Client[];
  seances: Seance[];
};

type DashboardState = DashboardData & {
  data: DashboardData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Impossible de charger le dashboard coach.";
}

export function useDashboard(): DashboardState {
  const [analytics, setAnalytics] = useState<CoachAnalytics | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [seances, setSeances] = useState<Seance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [analyticsData, clientsData, seancesData] = await Promise.all([
        fetchCoachAnalytics(),
        fetchClients(),
        fetchSeances(),
      ]);
      setAnalytics(analyticsData);
      setClients(clientsData);
      setSeances(seancesData);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const data: DashboardData | null = analytics
    ? { analytics, clients, seances }
    : null;

  return {
    data,
    analytics,
    clients,
    seances,
    isLoading,
    error,
    refetch,
  };
}
