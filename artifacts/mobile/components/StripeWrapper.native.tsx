import Constants from "expo-constants";
import React from "react";
import { View } from "react-native";

export function StripeWrapper({ children }: { children: React.ReactNode }) {
  if (Constants.appOwnership === "expo") {
    return <View style={{ flex: 1 }}>{children}</View>;
  }

  const { StripeProvider } = require("@stripe/stripe-react-native");

  return (
    <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_KEY ?? ""} urlScheme="athlo">
      <View style={{ flex: 1 }}>{children}</View>
    </StripeProvider>
  );
}
