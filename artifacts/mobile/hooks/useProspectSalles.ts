import { useCallback, useEffect, useState } from "react";

import { fetchProspectSalles } from "@/lib/profile-api";
import type { Salle } from "@/lib/types";

interface UseProspectSallesResult {
  salles: Salle[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useProspectSalles(): UseProspectSallesResult {
  const [salles, setSalles] = useState<Salle[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchProspectSalles();
      setSalles(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Impossible de charger les salles.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    salles,
    isLoading,
    error,
    refetch: load,
  };
}
