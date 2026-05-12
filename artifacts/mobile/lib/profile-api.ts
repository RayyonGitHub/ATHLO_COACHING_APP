import { apiRequest } from "@/lib/api";
import type { AthleteProfile, CoachProfile, ProspectProfile } from "@/lib/types";

export function fetchCoachProfile(): Promise<CoachProfile> {
  return apiRequest<CoachProfile>("/api/coach/me/");
}

export function fetchAthleteProfile(): Promise<AthleteProfile> {
  return apiRequest<AthleteProfile>("/api/athlete/me/");
}

export function fetchProspectProfile(): Promise<ProspectProfile> {
  return apiRequest<ProspectProfile>("/api/prospect/me/");
}
