import api from "@/lib/api";
import type { CreatePlanPayload, CreateRecipePayload, NutritionPlan, Recipe } from "@/lib/types";

export function fetchRecipes(): Promise<Recipe[]> {
  return api.get<Recipe[]>("/api/nutrition/recipes/");
}

export function createRecipe(data: CreateRecipePayload): Promise<Recipe> {
  return api.post<Recipe>("/api/nutrition/recipes/", data);
}

export function updateRecipe(
  recipeId: number,
  data: Partial<CreateRecipePayload>
): Promise<Recipe> {
  return api.patch<Recipe>(`/api/nutrition/recipes/${recipeId}/`, data);
}

export function deleteRecipe(recipeId: number): Promise<void> {
  return api.delete<void>(`/api/nutrition/recipes/${recipeId}/`);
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

export function updatePlanJson(
  planId: number,
  data: Partial<CreatePlanPayload>
): Promise<NutritionPlan> {
  return api.patch<NutritionPlan>(`/api/nutrition/plans/${planId}/`, data);
}

export function patchPlanImage(planId: number, formData: FormData): Promise<NutritionPlan> {
  return api.patchForm<NutritionPlan>(`/api/nutrition/plans/${planId}/`, formData);
}

export function deletePlan(planId: number): Promise<void> {
  return api.delete<void>(`/api/nutrition/plans/${planId}/`);
}
