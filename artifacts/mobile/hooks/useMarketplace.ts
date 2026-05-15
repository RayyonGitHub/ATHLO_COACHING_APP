import { useCallback, useState } from "react";

import { fetchCoachs } from "@/lib/marketplace-api";
import type { CoachCard, CoachSearchParams } from "@/lib/types";

interface MarketplaceState {
  coachs: CoachCard[];
  isLoading: boolean;
  error: string | null;
  search: (params: CoachSearchParams) => Promise<void>;
}

export function useMarketplace(): MarketplaceState {
  const [coachs, setCoachs] = useState<CoachCard[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (params: CoachSearchParams) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchCoachs(params);
      setCoachs(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur inconnue");
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { coachs, isLoading, error, search };
}
