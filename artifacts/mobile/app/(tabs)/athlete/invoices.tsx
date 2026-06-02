import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getStoredToken } from "@/lib/api";
import { fetchOrderHistory } from "@/lib/shop-api";
import type { Order } from "@/lib/types";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

const STATUT_LABELS: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  PAID: { label: "Payée", color: "#22C55E", bg: "#14532D20" },
  EN_ATTENTE: { label: "En attente", color: "#F59E0B", bg: "#78350F20" },
  CONFIRME: { label: "Confirmée", color: "#22C55E", bg: "#14532D20" },
  EXPEDIEE: { label: "Expédiée", color: "#6366F1", bg: "#3730A320" },
  LIVREE: { label: "Livrée", color: "#10B981", bg: "#06573520" },
  ANNULEE: { label: "Annulée", color: "#EF4444", bg: "#7F1D1D20" },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ---------------------------------------------------------------------------
// Order row
// ---------------------------------------------------------------------------

function OrderRow({ order }: { order: Order }) {
  const [downloading, setDownloading] = useState(false);
  const articles = Array.isArray(order.articles) ? order.articles : [];
  const articleTotal = articles.reduce(
    (acc, a) =>
      acc +
      ((parseFloat(a.prix_unitaire ?? "0") || 0) * (a.quantite ?? 0)),
    0
  );
  const orderTotal = parseFloat(order.montant_total) || 0;
  const shippingFee =
    order.shippingFee ?? Math.max(0, orderTotal - articleTotal);
  const hasShippingLine = shippingFee > 0;
  const statut = STATUT_LABELS[order.statut] ?? {
    label: order.statut,
    color: "#6B7280",
    bg: "#1F1F1F",
  };

  const downloadPDF = useCallback(async () => {
    setDownloading(true);
    try {
      const token = await getStoredToken();
      const pdf = order.facture?.pdf_file;
      const url = pdf ? (pdf.startsWith("http") ? pdf : `${BASE_URL}${pdf}`) : `${BASE_URL}/api/athlete/commandes/${order.id}/pdf/`;
      const localUri = `${FileSystem.cacheDirectory ?? ""}facture_${order.id}.pdf`;

      const { uri } = await FileSystem.downloadAsync(url, localUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: order.offre_label ?? `Facture ${order.id}`,
        });
      }
    } catch {
      // silent — download failure does not break UX
    } finally {
      setDownloading(false);
    }
  }, [order.facture?.pdf_file, order.id, order.offre_label]);

  return (
    <View className="bg-card border border-border rounded-2xl px-4 py-4 mb-3">
      <View className="flex-row items-start justify-between mb-2">
        <View>
          <Text className="text-white font-black text-base">
            {order.offre_label ?? articles[0]?.produit_nom ?? "Achat payé"}
          </Text>
          <Text className="text-gray-500 text-xs mt-0.5">
            {formatDate(order.date_commande)}
          </Text>
        </View>
        <View
          className="rounded-full px-3 py-0.5"
          style={{ backgroundColor: statut.bg }}
        >
          <Text className="text-xs font-bold" style={{ color: statut.color }}>
            {statut.label}
          </Text>
        </View>
      </View>

      {/* Articles */}
      {articles.map((a, index) => (
        <View key={a.id ?? index} className="flex-row justify-between mt-1">
          <Text className="text-gray-400 text-xs flex-1" numberOfLines={1}>
            {(a.produit_nom ?? (a as any).produit ?? (a as any).nom ?? "Article")} × {a.quantite}
          </Text>
          <Text className="text-gray-300 text-xs ml-2">
            {((parseFloat(a.prix_unitaire ?? (a as any).prix ?? "0") || 0) * a.quantite).toFixed(2)}€
          </Text>
        </View>
      ))}

      {hasShippingLine && (
        <View className="flex-row justify-between mt-1">
          <Text className="text-gray-400 text-xs">Frais de livraison</Text>
          <Text className="text-white text-xs font-semibold">
            {shippingFee.toFixed(2)}€
          </Text>
        </View>
      )}
      <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-border">
        <Text className="text-primary font-black text-base">
          {orderTotal.toFixed(2)}€
        </Text>
        <Pressable
          onPress={() => void downloadPDF()}
          disabled={downloading}
          className="flex-row items-center bg-[#2D2D2D] rounded-xl px-3 py-2"
        >
          {downloading ? (
            <ActivityIndicator size="small" color="#FF6B00" />
          ) : (
            <Text className="text-primary text-xs font-bold">
              📄 Télécharger
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function InvoicesScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchOrderHistory();
      setOrders(data);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ?? "Erreur de chargement"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          MES COMMANDES
        </Text>
      </View>

      {isLoading && orders.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">
            Impossible de charger
          </Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable
            onPress={() => void load()}
            className="bg-primary rounded-xl px-6 py-2"
          >
            <Text className="text-white font-black text-xs uppercase">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <OrderRow order={item} />}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 4,
            paddingBottom: 100,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => void load()}
              tintColor="#FF6B00"
              colors={["#FF6B00"]}
            />
          }
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">📦</Text>
              <Text className="text-white font-semibold mb-1">
                Aucune commande
              </Text>
              <Text className="text-gray-500 text-sm text-center">
                Vos achats apparaîtront ici
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
