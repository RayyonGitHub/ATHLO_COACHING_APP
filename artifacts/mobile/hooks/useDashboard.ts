import { useCallback, useEffect, useState } from "react";

import { fetchClients } from "@/lib/clients-api";
import { fetchCoachAnalytics, fetchSeances } from "@/lib/coach-api";
import type { Client, CoachAnalytics, Seance } from "@/lib/types";

interface DashboardState {
  analytics: CoachAnalytics | null;
  clients: Client[];
  seances: Seance[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useDashboard(): DashboardState {
  const [analytics, setAnalytics] = useState<CoachAnalytics | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [seances, setSeances] = useState<Seance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [a, c, s] = await Promise.all([
        fetchCoachAnalytics(),
        fetchClients(),
        fetchSeances(),
      ]);
      setAnalytics(a);
      setClients(c);
      setSeances(s);
    } catch (err) {
      const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? "Erreur inconnue";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { analytics, clients, seances, isLoading, error, refetch: load };
}
