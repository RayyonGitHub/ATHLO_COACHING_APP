import { apiRequest } from "@/lib/api";
import type { Exercice, Programme, ProgrammeDetail } from "@/lib/types";

type PaginatedResponse<T> = {
  results: T[];
};

function toArray<T>(data: T[] | PaginatedResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

export async function fetchProgrammes(): Promise<Programme[]> {
  const data = await apiRequest<Programme[] | PaginatedResponse<Programme>>("/api/programmes/");
  return toArray(data);
}

export function fetchProgrammeDetail(id: number): Promise<ProgrammeDetail> {
  return apiRequest<ProgrammeDetail>(`/api/programmes/${id}/`);
}

export async function fetchExercices(): Promise<Exercice[]> {
  const data = await apiRequest<Exercice[] | PaginatedResponse<Exercice>>("/api/exercices/");
  return toArray(data);
}
