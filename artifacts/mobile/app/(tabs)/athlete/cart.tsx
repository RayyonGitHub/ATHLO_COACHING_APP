import { router } from "expo-router";
import React from "react";
import {
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCart } from "@/context/CartContext";
import type { CartItem } from "@/lib/types";

// ---------------------------------------------------------------------------
// Cart item row
// ---------------------------------------------------------------------------

function CartItemRow({
  item,
  onIncrement,
  onDecrement,
  onRemove,
}: {
  item: CartItem;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
}) {
  const prix = parseFloat(item.product.prix);
  const isPhysical = item.product.type_produit === "PHYSIQUE";
  return (
    <View className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      {item.product.image ? (
        <Image
          source={{ uri: item.product.image }}
          style={{ width: 64, height: 64, borderRadius: 12, marginRight: 12 }}
          resizeMode="cover"
        />
      ) : (
        <View
          className="bg-[#2D2D2D] rounded-xl items-center justify-center mr-3"
          style={{ width: 64, height: 64 }}
        >
          <Text style={{ fontSize: 24 }}>📦</Text>
        </View>
      )}

      <View className="flex-1">
        <Text className="text-white font-semibold text-sm" numberOfLines={2}>
          {item.product.nom}
        </Text>
        <Text className="text-primary font-black text-base mt-0.5">
          {(prix * item.quantite).toFixed(2)}€
        </Text>
        <Text className="text-gray-500 text-xs">{prix.toFixed(2)}€ / unité</Text>

        {/* Quantity controls */}
        <View className="flex-row items-center mt-2 gap-3">
          <Pressable
            onPress={onDecrement}
            className="w-7 h-7 bg-[#2D2D2D] rounded-full items-center justify-center"
          >
            <Text className="text-white font-bold" style={{ lineHeight: 18 }}>
              −
            </Text>
          </Pressable>
          <Text className="text-white font-bold text-sm w-6 text-center">
            {item.quantite}
          </Text>
          <Pressable
            onPress={onIncrement}
            disabled={isPhysical && item.quantite >= item.product.stock}
            className="w-7 h-7 bg-[#2D2D2D] rounded-full items-center justify-center"
            style={{ opacity: isPhysical && item.quantite >= item.product.stock ? 0.4 : 1 }}
          >
            <Text className="text-white font-bold" style={{ lineHeight: 18 }}>
              +
            </Text>
          </Pressable>
        </View>
      </View>

      <Pressable onPress={onRemove} hitSlop={8} className="ml-2 p-1">
        <Text className="text-gray-500 text-lg">✕</Text>
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function CartScreen() {
  const {
    cart,
    addToCart,
    removeItemCompletely,
    decrementQuantity,
    subTotal,
    shippingFee,
    cartTotal,
    hasPhysicalProduct,
  } = useCart();

  if (cart.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="px-6 pt-6 pb-3">
          <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
            MON PANIER
          </Text>
        </View>
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-5xl mb-4">🛒</Text>
          <Text className="text-white font-semibold mb-2">
            Votre panier est vide
          </Text>
          <Text className="text-gray-500 text-sm text-center mb-6">
            Découvrez nos produits dans la boutique
          </Text>
          <Pressable
            onPress={() => router.push("/(tabs)/athlete/shop" as never)}
            className="bg-primary rounded-xl px-6 py-3"
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text
              className="text-white font-black uppercase text-sm text-center px-2"
              style={{ flexShrink: 1, lineHeight: 18 }}
            >
              Voir la boutique
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          MON PANIER
        </Text>
      </View>

      <FlatList
        data={cart}
        keyExtractor={(item) => String(item.product.id)}
        renderItem={({ item }) => (
          <CartItemRow
            item={item}
            onIncrement={() => addToCart(item.product)}
            onDecrement={() => decrementQuantity(item.product.id)}
            onRemove={() => removeItemCompletely(item.product.id)}
          />
        )}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 4,
          paddingBottom: 240,
        }}
      />

      {/* Fixed footer */}
      <View className="absolute bottom-0 left-0 right-0 bg-card border-t border-border px-6 pt-4 pb-8">
        <View className="flex-row justify-between mb-2">
          <Text className="text-gray-400 text-sm">Sous-total</Text>
          <Text className="text-white font-semibold text-sm">
            {subTotal.toFixed(2)}€
          </Text>
        </View>
        <View className="flex-row justify-between mb-3">
          <Text className="text-gray-400 text-sm">Livraison</Text>
          <Text className="text-white font-semibold text-sm">
            {hasPhysicalProduct ? `${shippingFee.toFixed(2)}€` : "Non requise"}
          </Text>
        </View>
        <View className="flex-row justify-between mb-4 border-t border-border pt-3">
          <Text className="text-white font-black text-base">TOTAL</Text>
          <Text className="text-primary font-black text-xl">
            {cartTotal.toFixed(2)}€
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/(tabs)/athlete/checkout" as never)}
          className="bg-primary rounded-xl py-4 items-center"
          style={{ minHeight: 52, justifyContent: "center" }}
        >
          <Text
            className="text-white font-black uppercase text-sm text-center px-2"
            style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
          >
            Passer commande
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
