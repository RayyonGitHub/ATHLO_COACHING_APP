import { StripeProvider } from "@stripe/stripe-react-native";
import React from "react";
import { View } from "react-native";

export function StripeWrapper({ children }: { children: React.ReactNode }) {
  return (
    <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_KEY ?? ""}>
      <View style={{ flex: 1 }}>{children}</View>
    </StripeProvider>
  );
}
