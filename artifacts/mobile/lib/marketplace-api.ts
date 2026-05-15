import api from "./api";
import type { CoachCard, CoachSearchParams } from "./types";

export function fetchCoachs(params: CoachSearchParams = {}): Promise<CoachCard[]> {
  const query = new URLSearchParams();
  if (params.ville) query.set("ville", params.ville);
  if (params.specialite) query.set("specialite", params.specialite);
  if (params.prix_max != null) query.set("prix_max", String(params.prix_max));
  if (params.type_offre && params.type_offre !== "tous") query.set("type_offre", params.type_offre);
  if (params.note_min != null) query.set("note_min", String(params.note_min));
  if (params.lat != null) query.set("lat", String(params.lat));
  if (params.lng != null) query.set("lng", String(params.lng));
  if (params.distance_max != null) query.set("distance_max", String(params.distance_max));

  const qs = query.toString();
  return api.get<CoachCard[]>(`/api/prospects/coachs/${qs ? `?${qs}` : ""}`);
}
