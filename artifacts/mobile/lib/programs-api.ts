import { api } from "./api";
import type { CreateSeancePayload, Programme, ProgrammeDetail, SeanceDetail, SeanceExerciceInput, SeanceResume } from "./types";

export function fetchProgrammes(): Promise<Programme[]> {
  return api.get<Programme[]>("/api/programmes/");
}

export function createProgramme(data: {
  titre: string;
  description?: string;
  athlete?: number;
}): Promise<Programme> {
  return api.post<Programme>("/api/programmes/", data);
}

export function fetchProgrammeDetail(id: number): Promise<ProgrammeDetail> {
  return api.get<ProgrammeDetail>(`/api/programmes/${id}/`);
}

export function fetchSeanceDetail(id: number): Promise<SeanceDetail> {
  return api.get<SeanceDetail>(`/api/seances/${id}/`);
}

export function fetchSeanceResume(id: number): Promise<SeanceResume> {
  return api.get<SeanceResume>(`/api/seances/${id}/resume/`);
}

export function planifierSeance(
  id: number,
  data: { titre: string; jour_prevu: string; heure_debut: string; heure_fin: string }
): Promise<SeanceDetail> {
  return api.patch<SeanceDetail>(`/api/seances/${id}/`, data);
}

export function createSeance(data: CreateSeancePayload): Promise<SeanceDetail> {
  return api.post<SeanceDetail>("/api/seances/", data);
}

export function updateSeanceExercices(
  seanceId: number,
  exercices: SeanceExerciceInput[],
  titre?: string
): Promise<SeanceDetail> {
  const payload: Record<string, unknown> = { exercices };
  if (titre) payload.titre = titre;
  return api.patch<SeanceDetail>(`/api/seances/${seanceId}/`, payload);
}
