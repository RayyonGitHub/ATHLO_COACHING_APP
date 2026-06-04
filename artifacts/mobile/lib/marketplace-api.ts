import api from "./api";
import type { CoachCard, CoachSearchParams, OfferType } from "./types";

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (
    value &&
    typeof value === "object" &&
    "results" in value &&
    Array.isArray((value as { results?: unknown }).results)
  ) {
    return (value as { results: T[] }).results;
  }
  return [];
}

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
  return api
    .get<CoachCard[] | { results?: CoachCard[] }>(`/api/prospects/coachs/${qs ? `?${qs}` : ""}`)
    .then((data) => asArray<CoachCard>(data));
}

export async function fetchCoachById(id: number): Promise<CoachCard | null> {
  const coaches = await fetchCoachs({});
  return coaches.find((c) => c.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Checkout intent (requires auth as prospect)
// ---------------------------------------------------------------------------

export interface CheckoutIntentResult {
  client_secret: string;
  checkout_token: string;
  coach: CoachCard;
  offer: { type: OfferType; label: string; price: number };
}

export function createCheckoutIntent(
  coachId: number,
  offerType: OfferType,
): Promise<CheckoutIntentResult> {
  return api.post<CheckoutIntentResult>("/api/prospects/checkout/pay/", {
    coach_id: coachId,
    offer_type: offerType,
  });
}

// ---------------------------------------------------------------------------
// Activate athlete after successful payment
// ---------------------------------------------------------------------------

export interface ActivateAthletePayload {
  checkout_token: string;
  prenom: string;
  nom: string;
  telephone?: string;
  objectifs_sportifs?: string;
  type_entrainement?: string;
  consentement_rgpd?: boolean;
}

export interface ActivateAthleteResult {
  token: string;
  refresh: string;
  user: { id: number; email: string; name: string; role: "athlete" };
}

export function activateAthlete(
  payload: ActivateAthletePayload,
): Promise<ActivateAthleteResult> {
  return api.post<ActivateAthleteResult>(
    "/api/prospects/checkout/activate-athlete/",
    { ...payload, platform: "mobile" },
  );
}

// ---------------------------------------------------------------------------
// Devis / contact form (no auth required)
// ---------------------------------------------------------------------------

export interface DevisPayload {
  coach_id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  objectifSportif?: string;
  budget?: string;
  message?: string;
}

export function submitDevis(
  payload: DevisPayload,
): Promise<{ id: number; statut: string }> {
  return api.post<{ id: number; statut: string }>("/api/prospects/devis/", payload);
}

// ---------------------------------------------------------------------------
// Invitation flow (coach → client email link, no auth required)
// ---------------------------------------------------------------------------

export interface InvitationPreviewResult {
  client_secret: string;
  coach: CoachCard;
  offer: { type: OfferType; label: string; price: number };
  email: string;
  phone?: string;
  full_name: string;
  status: "pending" | "paid" | "activated" | "expired" | "cancelled";
  expires_at: string;
}

export function fetchInvitationPreview(
  token: string,
): Promise<InvitationPreviewResult> {
  return api.get<InvitationPreviewResult>(
    `/api/prospects/invitations/checkout/preview/?token=${encodeURIComponent(token)}`,
  );
}

export interface SetInvitationPasswordPayload {
  token: string;
  new_password: string;
  confirm_password: string;
  payment_intent_id?: string;
}

export interface SetInvitationPasswordResult {
  message: string;
  token: string;
  refresh: string;
  user: { id: number; email: string; name: string; role: "athlete" };
}

export function setInvitationPassword(
  payload: SetInvitationPasswordPayload,
): Promise<SetInvitationPasswordResult> {
  return api.post<SetInvitationPasswordResult>(
    "/api/prospects/invitations/set-password/",
    { ...payload, platform: "mobile" },
  );
}
