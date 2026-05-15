import { useStripe } from "@stripe/stripe-react-native";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCart } from "@/context/CartContext";
import { createPaymentIntent } from "@/lib/shop-api";

export default function CheckoutScreen() {
  const { cart, cartTotal, clearCart } = useCart();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [nom, setNom] = useState("");
  const [adresse, setAdresse] = useState("");
  const [ville, setVille] = useState("");
  const [codePostal, setCodePostal] = useState("");
  const [telephone, setTelephone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = useCallback(async () => {
    if (!nom.trim() || !adresse.trim() || !ville.trim() || !codePostal.trim()) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }
    if (cart.length === 0) {
      setError("Votre panier est vide.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { clientSecret } = await createPaymentIntent(cart);

      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: clientSecret,
        merchantDisplayName: "ATHLO",
        defaultBillingDetails: {
          name: nom.trim(),
          phone: telephone.trim() || undefined,
          address: {
            line1: adresse.trim(),
            city: ville.trim(),
            postalCode: codePostal.trim(),
            country: "FR",
          },
        },
        returnURL: "athlo://stripe-return",
      });

      if (initError) {
        setError(initError.message);
        return;
      }

      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        if (presentError.code !== "Canceled") {
          setError(presentError.message);
        }
        return;
      }

      clearCart();
      router.replace("/(tabs)/athlete/invoices" as never);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ?? "Paiement impossible."
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    nom,
    adresse,
    ville,
    codePostal,
    telephone,
    cart,
    initPaymentSheet,
    presentPaymentSheet,
    clearCart,
  ]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="px-6 pt-6 pb-8">
            {/* Header */}
            <View className="flex-row items-center mb-6">
              <Pressable onPress={() => router.back()} hitSlop={12} className="mr-4">
                <Text className="text-primary text-2xl">←</Text>
              </Pressable>
              <Text className="text-white font-black italic uppercase tracking-tighter text-2xl">
                LIVRAISON
              </Text>
            </View>

            {error && (
              <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
                <Text className="text-red-400 text-sm">{error}</Text>
              </View>
            )}

            {/* Nom */}
            <View className="mb-4">
              <Text className="text-gray-400 text-xs mb-1.5">Nom complet *</Text>
              <TextInput
                value={nom}
                onChangeText={setNom}
                placeholder="ex: Marie Martin"
                placeholderTextColor="#6B7280"
                style={inputStyle}
              />
            </View>

            {/* Adresse */}
            <View className="mb-4">
              <Text className="text-gray-400 text-xs mb-1.5">Adresse *</Text>
              <TextInput
                value={adresse}
                onChangeText={setAdresse}
                placeholder="ex: 12 rue des Lilas"
                placeholderTextColor="#6B7280"
                style={inputStyle}
              />
            </View>

            {/* Ville + Code postal */}
            <View className="flex-row gap-3 mb-4">
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1.5">Ville *</Text>
                <TextInput
                  value={ville}
                  onChangeText={setVille}
                  placeholder="ex: Paris"
                  placeholderTextColor="#6B7280"
                  style={inputStyle}
                />
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1.5">Code postal *</Text>
                <TextInput
                  value={codePostal}
                  onChangeText={setCodePostal}
                  placeholder="75001"
                  placeholderTextColor="#6B7280"
                  keyboardType="numeric"
                  style={inputStyle}
                />
              </View>
            </View>

            {/* Téléphone */}
            <View className="mb-6">
              <Text className="text-gray-400 text-xs mb-1.5">Téléphone</Text>
              <TextInput
                value={telephone}
                onChangeText={setTelephone}
                placeholder="ex: 06 12 34 56 78"
                placeholderTextColor="#6B7280"
                keyboardType="phone-pad"
                style={inputStyle}
              />
            </View>

            {/* Récapitulatif commande */}
            <View className="bg-card border border-border rounded-2xl p-4 mb-6">
              <Text className="text-white font-black italic uppercase tracking-tighter text-sm mb-3">
                RÉCAPITULATIF
              </Text>
              {cart.map((item) => (
                <View
                  key={item.product.id}
                  className="flex-row justify-between mb-1.5"
                >
                  <Text
                    className="text-gray-400 text-xs flex-1"
                    numberOfLines={1}
                  >
                    {item.product.nom} × {item.quantite}
                  </Text>
                  <Text className="text-white text-xs font-semibold ml-2">
                    {(parseFloat(item.product.prix) * item.quantite).toFixed(2)}€
                  </Text>
                </View>
              ))}
              <View className="flex-row justify-between mt-3 pt-3 border-t border-border">
                <Text className="text-white font-black text-sm">TOTAL</Text>
                <Text className="text-primary font-black text-lg">
                  {cartTotal.toFixed(2)}€
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => void handlePay()}
              disabled={isLoading}
              className={`bg-primary rounded-xl py-4 items-center ${
                isLoading ? "opacity-60" : ""
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                  PAYER {cartTotal.toFixed(2)}€
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const inputStyle = {
  backgroundColor: "#2D2D2D",
  borderRadius: 12,
  paddingHorizontal: 12,
  paddingVertical: 12,
  color: "#fff",
  fontSize: 14,
  borderWidth: 1,
  borderColor: "#3D3D3D",
} as const;
