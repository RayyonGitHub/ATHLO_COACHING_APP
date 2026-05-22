import { useCallback, useEffect, useMemo, useState } from "react";

import {
  fetchCoachAvailableSalles,
  fetchCoachProfile,
  updateCoachSalles,
} from "@/lib/profile-api";
import type { Salle } from "@/lib/types";

interface UseCoachSallesResult {
  selectedSalleIds: number[];
  sallesDisponibles: Salle[];
  villeCoach: string;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  refetch: (villeFallback?: string) => Promise<void>;
  toggleSalle: (id: number) => void;
  setSelectedSalleIds: (ids: number[]) => void;
  save: () => Promise<void>;
}

export function useCoachSalles(villeSearch?: string): UseCoachSallesResult {
  const [selectedSalleIds, setSelectedSalleIds] = useState<number[]>([]);
  const [sallesDisponibles, setSallesDisponibles] = useState<Salle[]>([]);
  const [villeCoach, setVilleCoach] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const queryVille = useMemo(() => villeSearch?.trim() ?? "", [villeSearch]);

  const load = useCallback(
    async (villeFallback?: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const profile = await fetchCoachProfile();
        setSelectedSalleIds(profile.salles ?? []);
        setVilleCoach(profile.ville ?? "");

        const effectiveVille = (profile.ville ?? "").trim() || villeFallback?.trim() || queryVille;
        const salles = await fetchCoachAvailableSalles(effectiveVille || undefined);
        setSallesDisponibles(salles);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Impossible de charger les salles.");
      } finally {
        setIsLoading(false);
      }
    },
    [queryVille]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSalle = useCallback((id: number) => {
    setSelectedSalleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const save = useCallback(async () => {
    setIsSaving(true);
    setError(null);
    try {
      const updated = await updateCoachSalles(selectedSalleIds);
      setSelectedSalleIds(updated.salles ?? selectedSalleIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer les salles.");
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, [selectedSalleIds]);

  return {
    selectedSalleIds,
    sallesDisponibles,
    villeCoach,
    isLoading,
    isSaving,
    error,
    refetch: load,
    toggleSalle,
    setSelectedSalleIds,
    save,
  };
}
