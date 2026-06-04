import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import {
  fetchAthleteDashboardStats,
  fetchAthleteSeances,
  fetchAthleteProgrammes,
} from "@/lib/athlete-api";
import type { AthleteDashboardStats, Programme, SeanceDetail } from "@/lib/types";

interface AthleteDashboardState {
  stats: AthleteDashboardStats | null;
  seances: SeanceDetail[];
  programme: Programme | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (
    value &&
    typeof value === "object" &&
    "results" in value &&
    Array.isArray((value as { results?: unknown }).results)
  ) {
    return (value as { results: T[] }).results;
  }
  return [];
}

export function useAthleteDashboard(): AthleteDashboardState {
  const [stats, setStats] = useState<AthleteDashboardStats | null>(null);
  const [seances, setSeances] = useState<SeanceDetail[]>([]);
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [s, seq, progs] = await Promise.all([
        fetchAthleteDashboardStats(),
        fetchAthleteSeances(),
        fetchAthleteProgrammes(),
      ]);
      setStats(s);
      const safeSeances = asArray<SeanceDetail>(seq);
      const safeProgrammes = asArray<Programme>(progs);
      setSeances(safeSeances);
      setProgramme(safeProgrammes[0] ?? s.programme_actuel ?? null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? "Erreur inconnue";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    load();
  }, [load]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(load, 60_000);
    return () => clearInterval(interval);
  }, [load]);

  // Reload when app comes back to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        load();
      }
    });
    return () => subscription.remove();
  }, [load]);

  // Reload when tab is focused (e.g. coach planned a session and athlete switches tab)
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return { stats, seances, programme, isLoading, error, refetch: load };
}
