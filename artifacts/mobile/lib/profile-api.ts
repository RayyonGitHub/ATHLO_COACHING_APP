import api from "@/lib/api";
import type {
  CoachProfile,
  AthleteProfile,
  ProspectProfile,
  ResponsableProfile,
  IntegrationStatus,
  Salle,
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

export async function fetchResponsableProfile(): Promise<ResponsableProfile> {
  const raw = await api.get<{
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    telephone: string;
    salle_nom: string;
  }>("/api/responsable/me/");
  return {
    id: raw.id,
    email: raw.email,
    prenom: raw.first_name,
    nom: raw.last_name,
    role: "responsable",
    salle_nom: raw.salle_nom,
  };
}

export async function updateCoachProfile(
  data: Partial<CoachProfile>
): Promise<CoachProfile> {
  return api.patch<CoachProfile>("/api/coach/me/", data);
}

export async function fetchCoachAvailableSalles(ville?: string): Promise<Salle[]> {
  const query = ville?.trim() ? `?ville=${encodeURIComponent(ville.trim())}` : "";
  return api.get<Salle[]>(`/api/coach/salles-disponibles/${query}`);
}

export async function fetchProspectSalles(): Promise<Salle[]> {
  return api.get<Salle[]>("/api/prospects/salles/");
}

export async function updateCoachSalles(salles: number[]): Promise<CoachProfile> {
  return api.patch<CoachProfile>("/api/coach/me/", { salles });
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
