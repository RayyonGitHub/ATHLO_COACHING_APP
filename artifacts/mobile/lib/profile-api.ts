import api from "@/lib/api";
import type {
  CoachProfile,
  AthleteProfile,
  ProspectProfile,
  IntegrationStatus,
} from "@/lib/types";

export async function fetchCoachProfile(): Promise<CoachProfile> {
  return api.get<CoachProfile>("/api/coach/me/");
}

export async function fetchAthleteProfile(): Promise<AthleteProfile> {
  return api.get<AthleteProfile>("/api/athlete/me/");
}

export async function fetchProspectProfile(): Promise<ProspectProfile> {
  return api.get<ProspectProfile>("/api/prospect/me/");
}

export async function updateCoachProfile(
  data: Partial<CoachProfile>
): Promise<CoachProfile> {
  return api.patch<CoachProfile>("/api/coach/me/", data);
}

export async function updateAthleteProfile(
  data: Partial<AthleteProfile>
): Promise<AthleteProfile> {
  return api.patch<AthleteProfile>("/api/athlete/me/", data);
}

export async function updateProspectProfile(data: {
  prenom?: string;
  nom?: string;
  email?: string;
}): Promise<ProspectProfile> {
  return api.patch<ProspectProfile>("/api/prospect/me/", data);
}

export function fetchIntegrationStatus(): Promise<IntegrationStatus> {
  return api.get<IntegrationStatus>("/api/athlete/integrations/status/");
}

export function disconnectStrava(): Promise<void> {
  return api.post<void>("/api/athlete/integrations/strava/disconnect/");
}

export function syncStrava(): Promise<void> {
  return api.post<void>("/api/athlete/integrations/strava/sync/");
}
