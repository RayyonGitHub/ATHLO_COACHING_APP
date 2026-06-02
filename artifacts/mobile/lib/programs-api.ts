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

export function updateProgramme(
  id: number,
  data: { titre?: string; description?: string; athlete?: number | null }
): Promise<Programme> {
  return api.patch<Programme>(`/api/programmes/${id}/`, data);
}

export function deleteProgramme(id: number): Promise<void> {
  return api.delete<void>(`/api/programmes/${id}/`);
}

export function fetchProgrammeDetail(id: number): Promise<ProgrammeDetail> {
  return api.get<ProgrammeDetail>(`/api/programmes/${id}/`).then((p) => ({
    ...p,
    seances: p.seances?.map(normalizeSeanceDetail) ?? [],
  }));
}

export function fetchSeanceDetail(id: number): Promise<SeanceDetail> {
  return api.get<SeanceDetail>(`/api/seances/${id}/`).then(normalizeSeanceDetail);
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

function normalizeSeanceDetail(seance: SeanceDetail): SeanceDetail {
  if (!seance.exercices_details?.length || !seance.exercices?.length) return seance;
  return {
    ...seance,
    exercices_details: seance.exercices_details.map((detail) => {
      const current = detail.exercice_nom?.trim();
      if (current && !/^exercice\s*\d*$/i.test(current)) return detail;
      const exerciceId = typeof detail.exercice === "number" ? detail.exercice : (detail as any).exercice?.id;
      const fallback = seance.exercices?.find((item) => item.id === detail.id || item.ordre === detail.ordre || item.exercice_id === exerciceId)?.nom;
      return fallback ? { ...detail, exercice_nom: fallback } : detail;
    }),
  };
}
