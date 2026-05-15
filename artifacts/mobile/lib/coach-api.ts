import { api } from "./api";
import type { CoachAnalytics, Seance } from "./types";

export function fetchCoachAnalytics(): Promise<CoachAnalytics> {
  return api.get<CoachAnalytics>("/api/coach/analytics/");
}

export function fetchSeances(): Promise<Seance[]> {
  return api.get<Seance[]>("/api/seances/");
}
