import { useCallback, useEffect, useState } from "react";

import { fetchClients } from "@/lib/clients-api";
import type { Client } from "@/lib/types";

interface ClientsState {
  clients: Client[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useClients(): ClientsState {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchClients();
      setClients(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur inconnue");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { clients, isLoading, error, refetch: load };
}
