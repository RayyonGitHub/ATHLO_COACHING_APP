import { useCallback, useEffect, useState } from "react";

import { fetchPlans, fetchRecipes } from "@/lib/nutrition-api";
import type { NutritionPlan, Recipe } from "@/lib/types";

export function useNutrition() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const p = await fetchPlans();
      setPlans(p);
      fetchRecipes().then(setRecipes).catch(() => setRecipes([]));
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { recipes, plans, isLoading, error, refetch: load };
}
