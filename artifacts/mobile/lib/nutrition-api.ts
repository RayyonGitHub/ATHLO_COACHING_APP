import api from "@/lib/api";
import type { CreatePlanPayload, CreateRecipePayload, NutritionPlan, Recipe } from "@/lib/types";

export function fetchRecipes(): Promise<Recipe[]> {
  return api.get<Recipe[]>("/api/nutrition/recipes/");
}

export function createRecipe(data: CreateRecipePayload): Promise<Recipe> {
  return api.post<Recipe>("/api/nutrition/recipes/", data);
}

export function fetchPlans(): Promise<NutritionPlan[]> {
  return api.get<NutritionPlan[]>("/api/nutrition/plans/");
}

export function fetchPlan(planId: number): Promise<NutritionPlan> {
  return api.get<NutritionPlan>(`/api/nutrition/plans/${planId}/`);
}

export function createPlanJson(data: CreatePlanPayload): Promise<NutritionPlan> {
  return api.post<NutritionPlan>("/api/nutrition/plans/", data);
}

export function patchPlanImage(planId: number, formData: FormData): Promise<NutritionPlan> {
  return api.patchForm<NutritionPlan>(`/api/nutrition/plans/${planId}/`, formData);
}
