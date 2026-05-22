import { useCallback, useEffect, useState } from "react";

import {
  fetchResponsableDashboard,
  fetchResponsablePlanning,
  fetchResponsableStatistiques,
  fetchResponsableSupervision,
  type DashboardStats,
  type PlanningResponse,
  type StatistiquesResponse,
  type SupervisionResponse,
} from "@/lib/responsable-api";

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

interface DashboardState {
  data: DashboardStats | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useResponsableDashboard(): DashboardState {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchResponsableDashboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de charger le tableau de bord."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, isLoading, error, refetch: load };
}

// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------

interface PlanningState {
  data: PlanningResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useResponsablePlanning(date?: string): PlanningState {
  const [data, setData] = useState<PlanningResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchResponsablePlanning(date);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de charger le planning."
      );
    } finally {
      setIsLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, isLoading, error, refetch: load };
}

// ---------------------------------------------------------------------------
// Supervision Coachs
// ---------------------------------------------------------------------------

interface SupervisionState {
  data: SupervisionResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useResponsableSupervision(): SupervisionState {
  const [data, setData] = useState<SupervisionResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchResponsableSupervision();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de charger la supervision."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, isLoading, error, refetch: load };
}

// ---------------------------------------------------------------------------
// Statistiques
// ---------------------------------------------------------------------------

interface StatistiquesState {
  data: StatistiquesResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useResponsableStatistiques(): StatistiquesState {
  const [data, setData] = useState<StatistiquesResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchResponsableStatistiques();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de charger les statistiques."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, isLoading, error, refetch: load };
}
