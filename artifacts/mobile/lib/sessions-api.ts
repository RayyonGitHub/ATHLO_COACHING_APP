import api from "./api";
import type {
  CalendarEvent,
  Indisponibilite,
  SeanceDetail,
  SeanceType,
} from "./types";

export function fetchCoachCalendar(coachId: number): Promise<CalendarEvent[]> {
  return api.get(`/api/calendar/coach/${coachId}/`);
}

export function fetchAthleteCalendarSeances(): Promise<SeanceDetail[]> {
  return api.get("/api/seances/");
}

export function createSeance(data: {
  titre: string;
  est_collective?: boolean;
  commentaire_coach?: string;
  capacite_max?: number;
  jour_prevu?: string;
  heure_debut?: string;
  heure_fin?: string;
}): Promise<CalendarEvent> {
  return api.post("/api/seances/", data);
}

export function updateSeance(
  id: number,
  data: Partial<{
    titre: string;
    commentaire_coach: string;
    jour_prevu: string;
    heure_debut: string;
    heure_fin: string;
    est_completee: boolean;
    capacite_max: number;
  }>
): Promise<CalendarEvent> {
  return api.patch(`/api/seances/${id}/`, data);
}

export function deleteSeance(id: number): Promise<void> {
  return api.delete<void>(`/api/seances/${id}/`);
}

export function reserverSeance(seanceId: number): Promise<void> {
  return api.post<void>(`/api/inscriptions/reserver/${seanceId}/`);
}

export function annulerReservation(inscriptionId: number): Promise<void> {
  return api.post<void>(`/api/inscriptions/annuler/${inscriptionId}/`);
}

export function removeParticipant(inscriptionId: number): Promise<void> {
  return api.delete<void>(`/api/inscriptions/${inscriptionId}/`);
}

export function addParticipant(
  seanceId: number,
  clientId: number
): Promise<{ message: string; statut: string; inscription_id: number }> {
  return api.post(`/api/inscriptions/coach/inscrire/${seanceId}/`, { client_id: clientId });
}

export function updateInscriptionStatus(
  inscriptionId: number,
  statut: string
): Promise<void> {
  return api.patch<void>(`/api/inscriptions/${inscriptionId}/status/`, { statut });
}

export function fetchIndisponibilites(): Promise<Indisponibilite[]> {
  return api.get("/api/indisponibilites/");
}

export function createIndisponibilite(data: {
  jour_prevu: string;
  heure_debut: string;
  heure_fin: string;
  est_conge?: boolean;
  titre?: string;
}): Promise<Indisponibilite> {
  return api.post("/api/indisponibilites/", data);
}
