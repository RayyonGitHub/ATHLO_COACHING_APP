import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useProspectSalles } from "@/hooks/useProspectSalles";
import type { Salle } from "@/lib/types";

function SalleItem({ salle }: { salle: Salle }) {
  return (
    <View className="bg-card border border-border rounded-3xl p-4 mb-4">
      <View className="flex-row justify-between items-start mb-3">
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text className="text-white font-black text-base">{salle.nom}</Text>
          <Text className="text-gray-400 text-sm mt-2">{salle.adresse}</Text>
          <Text className="text-gray-500 text-xs mt-1 uppercase tracking-[0.3px]">
            {salle.ville}
          </Text>
        </View>
        {salle.distance_km != null ? (
          <View className="bg-orange-700/15 rounded-full px-3 py-1">
            <Text className="text-orange-300 text-xs font-semibold">
              {salle.distance_km.toFixed(1)} km
            </Text>
          </View>
        ) : null}
      </View>
      <Pressable
        onPress={() => router.push(`/(tabs)/prospect?ville=${encodeURIComponent(salle.ville)}`)}
        className="mt-2 rounded-2xl bg-primary px-4 py-3"
      >
        <Text className="text-white font-black text-sm uppercase tracking-[0.4px]">
          Explorer les coachs
        </Text>
      </Pressable>
    </View>
  );
}

export default function ProspectSallesScreen() {
  const { salles, isLoading, error, refetch } = useProspectSalles();
  const [searchQuery, setSearchQuery] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const filteredSalles = useMemo(() => {
    if (!searchQuery.trim()) return salles;
    const query = searchQuery.toLowerCase();
    return salles.filter(
      (salle) =>
        salle.nom.toLowerCase().includes(query) ||
        salle.ville.toLowerCase().includes(query) ||
        salle.adresse.toLowerCase().includes(query)
    );
  }, [searchQuery, salles]);

  const handleLocate = useCallback(async () => {
    setGeoLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      });
    } catch {
      // ignore location errors and keep the list available
    } finally {
      setGeoLoading(false);
    }
  }, []);

  useEffect(() => {
    void handleLocate();
  }, [handleLocate]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-2xl">
          SALLES
        </Text>
        <Text className="text-gray-400 mt-1">
          Liste des salles proches de chez toi.
        </Text>
      </View>

      <View className="px-6 mb-4">
        <View className="bg-card rounded-3xl border border-border p-4">
          <View className="flex-row items-center gap-3 mb-3">
            <Ionicons name="search-outline" size={18} color="#6B7280" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Rechercher une salle ou une ville"
              placeholderTextColor="#6B7280"
              className="flex-1 text-white text-sm"
            />
          </View>
          <Pressable
            onPress={handleLocate}
            className="flex-row items-center justify-between rounded-2xl bg-card-alt px-4 py-3"
          >
            <View className="flex-row items-center gap-2">
              <Ionicons
                name={coords ? "location" : "navigate"}
                size={16}
                color={coords ? "#FFB347" : "#9CA3AF"}
              />
              <Text className="text-sm font-semibold text-gray-200">
                {geoLoading
                  ? "Recherche de la position..."
                  : coords
                  ? "Position enregistrée"
                  : "Utiliser ma position"
                }
              </Text>
            </View>
            <Text className="text-xs text-gray-500">
              {coords ? "OK" : "Activable"}
            </Text>
          </Pressable>
        </View>
      </View>

      {error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="cloud-offline-outline" size={52} color="#2D2D2D" />
          <Text className="text-white font-semibold text-base mt-4">
            Impossible de charger les salles
          </Text>
          <Text className="text-gray-400 text-sm mt-2 text-center">
            {error}
          </Text>
          <Pressable
            onPress={refetch}
            className="mt-5 rounded-2xl bg-primary px-6 py-3"
          >
            <Text className="text-white font-black uppercase text-sm">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : (
        <FlatList
          data={filteredSalles}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <SalleItem salle={item} />}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 80 }}
          ListEmptyComponent={
            <View className="items-center pt-20 px-6">
              <Ionicons name="search-outline" size={52} color="#2D2D2D" />
              <Text className="text-white text-base font-semibold mt-4">
                Aucune salle trouvée
              </Text>
              <Text className="text-gray-400 text-sm mt-2 text-center">
                Essayez d'élargir votre recherche ou de réessayer plus tard.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
