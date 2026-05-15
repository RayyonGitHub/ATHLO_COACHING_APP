import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import {
  fetchCoachCalendar,
  fetchIndisponibilites,
} from "@/lib/sessions-api";
import type { CalendarEvent, CoachProfile, Indisponibilite } from "@/lib/types";

export function useSessions() {
  const { profile } = useAuth();
  const coachId = (profile as CoachProfile | null)?.id ?? null;

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [indispos, setIndispos] = useState<Indisponibilite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!coachId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [evts, dispos] = await Promise.all([
        fetchCoachCalendar(coachId),
        fetchIndisponibilites(),
      ]);
      setEvents(evts);
      setIndispos(dispos);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ?? "Erreur de chargement"
      );
    } finally {
      setIsLoading(false);
    }
  }, [coachId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { events, indispos, isLoading, error, refetch };
}
