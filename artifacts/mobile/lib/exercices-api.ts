import { api } from "./api";
import type { Exercice } from "./types";

export function fetchExercices(): Promise<Exercice[]> {
  return api.get<Exercice[] | { results?: Exercice[] }>("/api/exercices/?page_size=1000").then((r) =>
    Array.isArray(r) ? r : r.results ?? []
  );
}

export function createExercice(
  data: Omit<Exercice, "id">
): Promise<Exercice> {
  return api.post<Exercice>("/api/exercices/", data);
}

export function updateExercice(
  id: number,
  data: Partial<Omit<Exercice, "id">>
): Promise<Exercice> {
  return api.patch<Exercice>(`/api/exercices/${id}/`, data);
}

export function deleteExercice(id: number): Promise<void> {
  return api.delete<void>(`/api/exercices/${id}/`);
}
