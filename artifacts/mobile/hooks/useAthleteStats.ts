import { useCallback, useEffect, useState } from "react";

import { fetchAthleteStats } from "@/lib/athlete-api";
import { fetchActivities } from "@/lib/integrations-api";
import type { AthleteStats, ExternalActivity } from "@/lib/types";


export interface CardioPoint {
  label: string;
  value: number;
}

function buildCardioChartData(activities: ExternalActivity[]): CardioPoint[] {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const dateStr = d.toISOString().split("T")[0] ?? "";
    const label = d
      .toLocaleDateString("fr-FR", { weekday: "short" })
      .slice(0, 3);
    const km = activities
      .filter((a) => a.date.startsWith(dateStr))
      .reduce((sum, a) => sum + a.distance / 1000, 0);
    return { label, value: parseFloat(km.toFixed(1)) };
  });
}

export function useAthleteStats() {
  const [stats, setStats] = useState<AthleteStats | null>(null);
  const [activities, setActivities] = useState<ExternalActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsResult, activitiesResult] = await Promise.allSettled([
        fetchAthleteStats(),
        fetchActivities(),
      ]);

      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value);
      } else {
        setError(
          (statsResult.reason as { message?: string })?.message ??
            "Erreur de chargement"
        );
      }

      if (activitiesResult.status === "fulfilled") {
        setActivities(activitiesResult.value);
      }
      // Strava failure is non-fatal — user may not have connected it
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cardioChartData = buildCardioChartData(activities);

  return { stats, activities, cardioChartData, isLoading, error, refetch: load };
}
