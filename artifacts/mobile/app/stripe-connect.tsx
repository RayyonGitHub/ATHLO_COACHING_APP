import { Redirect, useLocalSearchParams } from "expo-router";

export default function StripeConnectRedirect() {
  const params = useLocalSearchParams<{ status?: string; stripe_connect?: string }>();
  const status = params.stripe_connect ?? params.status ?? "success";
  return <Redirect href={`/(tabs)/coach/settings?stripe_connect=${status}`} />;
}
