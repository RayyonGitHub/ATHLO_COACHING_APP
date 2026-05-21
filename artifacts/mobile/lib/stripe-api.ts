import { api } from "./api";

export async function createStripeConnectAccount(): Promise<{ checkout_url: string }> {
  return api.post<{ checkout_url: string }>("/api/stripe/connect-onboarding/", { platform: "mobile" });
}

export async function createPlatformSubscription(): Promise<{ checkout_url: string }> {
  return api.post<{ checkout_url: string }>("/api/stripe/create-subscription/", { platform: "mobile" });
}

export async function syncStripeConnectStatus(): Promise<{ stripe_onboarding_complete: boolean }> {
  return api.post<{ stripe_onboarding_complete: boolean }>("/api/stripe/connect-status/");
}
