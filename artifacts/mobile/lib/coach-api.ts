import { apiRequest } from "@/lib/api";
import type { Client, CoachAnalytics, Seance } from "@/lib/types";

type PaginatedResponse<T> = {
  results: T[];
};

function toArray<T>(data: T[] | PaginatedResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

export function fetchCoachAnalytics(): Promise<CoachAnalytics> {
  return apiRequest<CoachAnalytics>("/api/coach/analytics/");
}

export async function fetchClients(): Promise<Client[]> {
  const data = await apiRequest<Client[] | PaginatedResponse<Client>>("/api/clients/");
  return toArray(data);
}

export async function fetchSeances(): Promise<Seance[]> {
  const data = await apiRequest<Seance[] | PaginatedResponse<Seance>>("/api/seances/");
  return toArray(data);
}
