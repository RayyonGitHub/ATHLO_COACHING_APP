import { api } from "./api";
import type { Exercice } from "./types";

export function fetchExercices(): Promise<Exercice[]> {
  return api.get<Exercice[]>("/api/exercices/");
}

export function createExercice(
  data: Omit<Exercice, "id">
): Promise<Exercice> {
  return api.post<Exercice>("/api/exercices/", data);
}
