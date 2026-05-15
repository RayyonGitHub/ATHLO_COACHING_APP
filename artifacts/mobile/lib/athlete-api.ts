import { api } from "./api";
import type { AthleteDashboardStats, AthleteStats, Programme, SeanceDetail } from "./types";

export function fetchAthleteDashboardStats(): Promise<AthleteDashboardStats> {
  return api.get<AthleteDashboardStats>("/api/athlete/dashboard-stats/");
}

export function fetchAthleteSeances(): Promise<SeanceDetail[]> {
  return api.get<SeanceDetail[]>("/api/seances/");
}

export function fetchAthleteProgrammes(): Promise<Programme[]> {
  return api.get<Programme[]>("/api/programmes/");
}

export function marquerSeanceRatee(seanceId: number): Promise<void> {
  return api.post<void>(`/api/seances/${seanceId}/ratee/`);
}

export function fetchAthleteStats(): Promise<AthleteStats> {
  return api.get<AthleteStats>("/api/athlete/stats/");
}
