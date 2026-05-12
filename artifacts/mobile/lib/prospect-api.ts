import { apiRequest, type JsonValue } from "@/lib/api";
import type {
  ProspectActivationPayload,
  ProspectActivationResponse,
  ProspectCheckoutSession,
  ProspectOfferType,
  PublicCoach,
} from "@/lib/types";

export function fetchPublicCoaches(): Promise<PublicCoach[]> {
  return apiRequest<PublicCoach[]>("/api/prospects/coachs/", { authenticated: false });
}

export function startProspectCheckout(coachId: string | number, offerType: ProspectOfferType): Promise<ProspectCheckoutSession> {
  return apiRequest<ProspectCheckoutSession>("/api/prospects/checkout/pay/", {
    method: "POST",
    body: {
      coach_id: String(coachId),
      offer_type: offerType,
    },
  });
}

export function activateProspectAthlete(payload: ProspectActivationPayload): Promise<ProspectActivationResponse> {
  const body: { [key: string]: JsonValue } = {
    checkout_token: payload.checkout_token,
    prenom: payload.prenom,
    nom: payload.nom,
  };

  if (payload.telephone !== undefined) body.telephone = payload.telephone;
  if (payload.age !== undefined) body.age = payload.age;
  if (payload.taille !== undefined) body.taille = payload.taille;
  if (payload.poids !== undefined) body.poids = payload.poids;
  if (payload.genre !== undefined) body.genre = payload.genre;
  if (payload.niveau_activite !== undefined) body.niveau_activite = payload.niveau_activite;
  if (payload.poids_cible !== undefined) body.poids_cible = payload.poids_cible;
  if (payload.type_entrainement !== undefined) body.type_entrainement = payload.type_entrainement;
  if (payload.objectifs_sportifs !== undefined) body.objectifs_sportifs = payload.objectifs_sportifs;
  if (payload.pathologies_blessures !== undefined) body.pathologies_blessures = payload.pathologies_blessures;
  if (payload.consentement_rgpd !== undefined) body.consentement_rgpd = payload.consentement_rgpd;

  return apiRequest<ProspectActivationResponse>("/api/prospects/checkout/activate-athlete/", {
    method: "POST",
    body,
  });
}
