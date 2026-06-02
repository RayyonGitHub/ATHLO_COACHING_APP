import { useStripe } from "@stripe/stripe-react-native";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";

import { createPaymentIntent } from "@/lib/shop-api";
import type { CartItem } from "@/lib/types";

interface DeliveryInfo {
  nom: string;
  adresse: string;
  ville: string;
  codePostal: string;
  telephone?: string;
}

interface Props {
  cart: CartItem[];
  cartTotal: number;
  shippingFee: number;
  deliveryInfo: DeliveryInfo;
  disabled: boolean;
  clearCart: () => void;
  onSuccess: () => void;
  onError: (msg: string) => void;
}

export function StripePayButton({
  cart,
  cartTotal,
  shippingFee,
  deliveryInfo,
  disabled,
  clearCart,
  onSuccess,
  onError,
}: Props) {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [isLoading, setIsLoading] = useState(false);

  const handlePay = useCallback(async () => {
    setIsLoading(true);
    try {
      const { clientSecret } = await createPaymentIntent(cart, shippingFee);

      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: clientSecret,
        merchantDisplayName: "ATHLO",
        defaultBillingDetails: {
          name: deliveryInfo.nom,
          phone: deliveryInfo.telephone || undefined,
          address: {
            line1: deliveryInfo.adresse,
            city: deliveryInfo.ville,
            postalCode: deliveryInfo.codePostal,
            country: "FR",
          },
        },
        returnURL: "athlo://stripe-redirect",
      });

      if (initError) {
        onError(initError.message);
        return;
      }

      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        if (presentError.code !== "Canceled") {
          onError(presentError.message);
        }
        return;
      }

      onSuccess();
      clearCart();
    } catch (err) {
      onError(
        (err as { message?: string })?.message ?? "Paiement impossible."
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    cart,
    shippingFee,
    deliveryInfo,
    initPaymentSheet,
    presentPaymentSheet,
    clearCart,
    onSuccess,
    onError,
  ]);

  return (
    <Pressable
      onPress={() => void handlePay()}
      disabled={disabled || isLoading}
      className={`bg-primary rounded-xl py-4 items-center ${
        disabled || isLoading ? "opacity-60" : ""
      }`}
      style={{ minHeight: 52, justifyContent: "center" }}
    >
      {isLoading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text
          className="text-white font-black uppercase text-sm text-center px-2"
          style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
        >
          PAYER {cartTotal.toFixed(2)}€
        </Text>
      )}
    </Pressable>
  );
}
