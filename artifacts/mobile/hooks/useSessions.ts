import { useCallback, useEffect, useState } from "react";
import { fetchIndisponibilites, fetchSeances } from "@/lib/sessions-api";
import type { Indisponibilite, Seance } from "@/lib/types";

type SessionsState = {
  seances: Seance[];
  indisponibilites: Indisponibilite[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Impossible de charger le planning.";
}

export function useSessions(): SessionsState {
  const [seances, setSeances] = useState<Seance[]>([]);
  const [indisponibilites, setIndisponibilites] = useState<Indisponibilite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const [seancesResult, indisponibilitesResult] = await Promise.allSettled([
      fetchSeances(),
      fetchIndisponibilites(),
    ]);

    if (seancesResult.status === "fulfilled") {
      setSeances(seancesResult.value);
    } else {
      setSeances([]);
      setError(getErrorMessage(seancesResult.reason));
    }

    if (indisponibilitesResult.status === "fulfilled") {
      setIndisponibilites(indisponibilitesResult.value);
    } else {
      setIndisponibilites([]);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { seances, indisponibilites, isLoading, error, refetch };
}
