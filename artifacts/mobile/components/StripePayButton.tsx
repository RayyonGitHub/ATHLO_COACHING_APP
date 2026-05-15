import React from "react";
import { Text, View } from "react-native";

interface Props {
  cartTotal: number;
  disabled?: boolean;
  [key: string]: unknown;
}

export function StripePayButton({ cartTotal }: Props) {
  return (
    <View className="bg-[#2D2D2D] border border-border rounded-xl py-4 items-center">
      <Text className="text-gray-400 font-semibold text-sm">
        Paiement disponible sur l'application mobile
      </Text>
      <Text className="text-gray-600 text-xs mt-1">{cartTotal.toFixed(2)}€</Text>
    </View>
  );
}
