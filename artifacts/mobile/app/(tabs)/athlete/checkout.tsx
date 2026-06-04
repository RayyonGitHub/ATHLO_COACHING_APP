import { router } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StripePayButton } from "@/components/StripePayButton";
import { useCart } from "@/context/CartContext";

export default function CheckoutScreen() {
  const { cart, subTotal, shippingFee, cartTotal, clearCart, hasPhysicalProduct } = useCart();
  const hasNutrition = cart.some((item) => item.product.categorie_nom?.toLowerCase().includes("nutrition"));

  const [nom, setNom] = useState("");
  const [adresse, setAdresse] = useState("");
  const [ville, setVille] = useState("");
  const [codePostal, setCodePostal] = useState("");
  const [telephone, setTelephone] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isFormValid =
    (!hasPhysicalProduct ||
      (nom.trim() !== "" &&
        adresse.trim() !== "" &&
        ville.trim() !== "" &&
        codePostal.trim() !== "")) &&
    cart.length > 0;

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
              <Pressable
                onPress={() => router.back()}
                hitSlop={12}
                className="mr-4"
              >
                <Text className="text-primary text-2xl">←</Text>
              </Pressable>
              <Text className="text-white font-black italic uppercase tracking-tighter text-2xl">
                {hasPhysicalProduct ? "LIVRAISON" : "VALIDATION"}
              </Text>
            </View>

            {error && (
              <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
                <Text className="text-red-400 text-sm">{error}</Text>
              </View>
            )}

            {hasPhysicalProduct ? (
              <>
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

              </>
            ) : (
              <View className="bg-card border border-border rounded-2xl p-4 mb-6">
                <Text className="text-white font-semibold text-sm">
                  Aucune livraison nécessaire
                </Text>
                <Text className="text-gray-500 text-xs mt-1.5">
                  Vos produits numériques seront disponibles après paiement.
                </Text>
              </View>
            )}

            {/* Récapitulatif */}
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
                <Text className="text-gray-400 text-xs">Sous-total</Text>
                <Text className="text-white text-xs font-semibold">{subTotal.toFixed(2)}€</Text>
              </View>
              <View className="flex-row justify-between mt-1.5">
                <Text className="text-gray-400 text-xs">Frais de livraison</Text>
                <Text className="text-white text-xs font-semibold">
                  {hasPhysicalProduct ? `+ ${shippingFee.toFixed(2)}€` : "Non requise"}
                </Text>
              </View>
              <View className="flex-row justify-between mt-3 pt-3 border-t border-border">
                <Text className="text-white font-black text-sm">TOTAL</Text>
                <Text className="text-primary font-black text-lg">
                  {cartTotal.toFixed(2)}€
                </Text>
              </View>
            </View>

            {!isFormValid && (
              <Text className="text-gray-500 text-xs text-center mb-3">
                {hasPhysicalProduct
                  ? "Remplissez tous les champs obligatoires pour continuer"
                  : "Votre panier doit contenir au moins un article"}
              </Text>
            )}

            <StripePayButton
              cart={cart}
              cartTotal={cartTotal}
              shippingFee={shippingFee}
              deliveryInfo={{ nom, adresse, ville, codePostal, telephone }}
              disabled={!isFormValid}
              clearCart={clearCart}
              onSuccess={() => router.replace((hasNutrition ? "/(tabs)/athlete/nutrition" : "/(tabs)/athlete/invoices") as never)}
              onError={(msg: string) => setError(msg)}
            />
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
