import { apiRequest } from "@/lib/api";
import type { AthleteDashboardStats, AthleteStats, Programme, Seance } from "@/lib/types";

type PaginatedResponse<T> = {
  results: T[];
};

function toArray<T>(data: T[] | PaginatedResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

export function fetchAthleteDashboardStats(): Promise<AthleteDashboardStats> {
  return apiRequest<AthleteDashboardStats>("/api/athlete/dashboard-stats/");
}

export function fetchAthleteStats(): Promise<AthleteStats> {
  return apiRequest<AthleteStats>("/api/athlete/stats/");
}

export async function fetchProgrammes(): Promise<Programme[]> {
  const data = await apiRequest<Programme[] | PaginatedResponse<Programme>>("/api/programmes/");
  return toArray(data);
}

export async function fetchSeances(): Promise<Seance[]> {
  const data = await apiRequest<Seance[] | PaginatedResponse<Seance>>("/api/seances/");
  return toArray(data);
}
