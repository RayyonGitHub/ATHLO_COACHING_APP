import { api } from "./api";
import type { OfferType } from "./types";

export interface AthleteTopUpOffer {
  type: OfferType;
  label: string;
  price: number;
  credits: number;
}

export async function createStripeConnectAccount(): Promise<{ checkout_url: string }> {
  return api.post<{ checkout_url: string }>("/api/stripe/connect-onboarding/", { platform: "mobile" });
}

export async function createPlatformSubscription(): Promise<{ checkout_url: string }> {
  return api.post<{ checkout_url: string }>("/api/stripe/create-subscription/", { platform: "mobile" });
}

export async function syncStripeConnectStatus(): Promise<{ stripe_onboarding_complete: boolean }> {
  return api.post<{ stripe_onboarding_complete: boolean }>("/api/stripe/connect-status/");
}

export async function createAthleteTopUpIntent(
  offerType: OfferType
): Promise<{ client_secret: string; offer: AthleteTopUpOffer }> {
  return api.post<{ client_secret: string; offer: AthleteTopUpOffer }>(
    "/api/athlete/topup/create-intent/",
    { offer_type: offerType }
  );
}

export async function confirmAthleteTopUp(paymentIntentId: string): Promise<{
  message: string;
  seances_restantes: number;
  contrat?: {
    type: string | null;
    date_expiration: string | null;
    seances_restantes: number | null;
  };
}> {
  return api.post<{
    message: string;
    seances_restantes: number;
    contrat?: {
      type: string | null;
      date_expiration: string | null;
      seances_restantes: number | null;
    };
  }>("/api/athlete/topup/confirm/", { payment_intent_id: paymentIntentId });
}
