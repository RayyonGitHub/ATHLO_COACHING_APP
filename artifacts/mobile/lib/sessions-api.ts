import { apiRequest } from "@/lib/api";
import type { Indisponibilite, Seance, SeanceDetail } from "@/lib/types";

type PaginatedResponse<T> = {
  results: T[];
};

export type CreateSeancePayload = {
  titre: string;
  jour_prevu: string;
  heure_debut: string;
  heure_fin: string;
  est_collective?: boolean;
  capacite_max?: number;
};

function toArray<T>(data: T[] | PaginatedResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

export async function fetchSeances(): Promise<Seance[]> {
  const data = await apiRequest<Seance[] | PaginatedResponse<Seance>>("/api/seances/");
  return toArray(data);
}

export function fetchSeanceDetail(id: number): Promise<SeanceDetail> {
  return apiRequest<SeanceDetail>(`/api/seances/${id}/`);
}

export async function fetchIndisponibilites(): Promise<Indisponibilite[]> {
  const data = await apiRequest<Indisponibilite[] | PaginatedResponse<Indisponibilite>>("/api/indisponibilites/");
  return toArray(data);
}

export async function reserverSeance(id: number): Promise<void> {
  await apiRequest<unknown>(`/api/inscriptions/reserver/${id}/`, { method: "POST" });
}

export async function annulerSeance(inscriptionId: number): Promise<void> {
  await apiRequest<unknown>(`/api/inscriptions/annuler/${inscriptionId}/`, { method: "DELETE" });
}

export function createSeance(payload: CreateSeancePayload): Promise<Seance> {
  return apiRequest<Seance>("/api/seances/", { method: "POST", body: payload });
}
