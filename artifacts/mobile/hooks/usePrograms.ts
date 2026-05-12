import { useCallback, useEffect, useState } from "react";
import { fetchProgrammes } from "@/lib/programs-api";
import type { Programme } from "@/lib/types";

type ProgramsState = {
  programmes: Programme[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Impossible de charger les programmes.";
}

export function usePrograms(): ProgramsState {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await fetchProgrammes();
      setProgrammes(data);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
      setProgrammes([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { programmes, isLoading, error, refetch };
}
