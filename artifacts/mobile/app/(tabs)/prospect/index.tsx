import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import Slider from "@react-native-community/slider";
import { SafeAreaView } from "react-native-safe-area-context";

import { useMarketplace } from "@/hooks/useMarketplace";
import type { CoachCard, CoachSearchParams, OfferType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const OFFER_OPTIONS: { value: OfferType | "tous"; label: string }[] = [
  { value: "tous", label: "Tous" },
  { value: "seance", label: "Séance" },
  { value: "pack", label: "Pack" },
  { value: "abonnement", label: "Abonnement" },
];

// ---------------------------------------------------------------------------
// Coach card
// ---------------------------------------------------------------------------

function CoachCardItem({ coach }: { coach: CoachCard }) {
  const tarифValues = [
    coach.tarifs.seance,
    coach.tarifs.pack,
    coach.tarifs.abonnement,
  ].filter((v): v is number => v != null);
  const minTarif = tarифValues.length > 0 ? Math.min(...tarифValues) : null;

  return (
    <Pressable
      onPress={() =>
        router.push(`/(tabs)/prospect/checkout?coachId=${coach.id}`)
      }
      className="bg-card border border-border rounded-2xl px-4 py-4 mb-3"
    >
      <View className="flex-row items-center mb-3">
        <View className="w-12 h-12 rounded-full bg-primary/20 items-center justify-center mr-3">
          <Text className="text-primary font-black text-base">
            {(coach.prenom[0] ?? "").toUpperCase()}
            {(coach.nom[0] ?? "").toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-white font-bold text-base" numberOfLines={1}>
            {coach.full_name}
          </Text>
          <Text className="text-gray-400 text-xs">{coach.ville}</Text>
        </View>
        <View className="items-end">
          <View className="flex-row items-center">
            <Text className="text-yellow-400 text-xs mr-0.5">★</Text>
            <Text className="text-white text-sm font-bold">
              {coach.note.toFixed(1)}
            </Text>
          </View>
          <Text className="text-gray-500 text-xs">{coach.avis} avis</Text>
        </View>
      </View>

      {/* Spécialités */}
      {coach.specialites.length > 0 && (
        <View className="flex-row flex-wrap gap-1.5 mb-3">
          {coach.specialites.slice(0, 3).map((s, i) => (
            <View key={i} className="bg-primary/10 rounded-lg px-2 py-0.5">
              <Text className="text-primary text-xs font-semibold">{s}</Text>
            </View>
          ))}
          {coach.specialites.length > 3 && (
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-400 text-xs">
                +{coach.specialites.length - 3}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Tarifs */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row gap-2 flex-wrap">
          {coach.tarifs.seance != null && (
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-300 text-xs">
                Séance {coach.tarifs.seance}€
              </Text>
            </View>
          )}
          {coach.tarifs.pack != null && (
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-300 text-xs">
                Pack {coach.tarifs.pack}€
              </Text>
            </View>
          )}
          {coach.tarifs.abonnement != null && (
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-300 text-xs">
                Abo {coach.tarifs.abonnement}€
              </Text>
            </View>
          )}
        </View>
        {minTarif != null && (
          <Text className="text-primary font-black text-sm">
            dès {minTarif}€
          </Text>
        )}
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function ProspectMarketplace() {
  const { coachs, isLoading, error, search } = useMarketplace();

  // Local search (client-side filter on top of API results)
  const [searchQuery, setSearchQuery] = useState("");

  // Filter state
  const [ville, setVille] = useState("");
  const [specialite, setSpecialite] = useState("");
  const [typeOffre, setTypeOffre] = useState<OfferType | "tous">("tous");
  const [noteMin, setNoteMin] = useState(0);
  const [prixMax, setPrixMax] = useState(200);
  const [distanceMax, setDistanceMax] = useState(50);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["70%", "95%"], []);

  const buildParams = useCallback((): CoachSearchParams => {
    const params: CoachSearchParams = {};
    if (ville.trim()) params.ville = ville.trim();
    if (specialite.trim()) params.specialite = specialite.trim();
    if (typeOffre !== "tous") params.type_offre = typeOffre;
    if (noteMin > 0) params.note_min = noteMin;
    if (prixMax < 200) params.prix_max = prixMax;
    if (coords) {
      params.lat = coords.lat;
      params.lng = coords.lng;
      params.distance_max = distanceMax;
    }
    return params;
  }, [ville, specialite, typeOffre, noteMin, prixMax, distanceMax, coords]);

  useEffect(() => {
    search({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyFilters = useCallback(() => {
    sheetRef.current?.close();
    search(buildParams());
  }, [search, buildParams]);

  const handleResetFilters = useCallback(() => {
    setVille("");
    setSpecialite("");
    setTypeOffre("tous");
    setNoteMin(0);
    setPrixMax(200);
    setDistanceMax(50);
    setCoords(null);
  }, []);

  const handleGeolocate = useCallback(async () => {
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
      // silently ignore geolocation errors
    } finally {
      setGeoLoading(false);
    }
  }, []);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return coachs;
    const q = searchQuery.toLowerCase();
    return coachs.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.ville.toLowerCase().includes(q) ||
        c.specialites.some((s) => s.toLowerCase().includes(q))
    );
  }, [coachs, searchQuery]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.6}
      />
    ),
    []
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-4">
          TROUVER UN COACH
        </Text>

        <View className="flex-row gap-2">
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Nom, ville, spécialité…"
            placeholderTextColor="#6B7280"
            style={{
              flex: 1,
              backgroundColor: "#1E1E1E",
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 10,
              color: "#fff",
              fontSize: 14,
              borderWidth: 1,
              borderColor: "#2D2D2D",
            }}
          />
          <Pressable
            onPress={() => sheetRef.current?.expand()}
            className="bg-card border border-border rounded-xl px-4 items-center justify-center"
            hitSlop={8}
          >
            <Text className="text-primary font-bold text-xs">FILTRES</Text>
          </Pressable>
        </View>
      </View>

      {error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable
            onPress={() => search({})}
            className="bg-primary rounded-xl px-6 py-2"
          >
            <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
          </Pressable>
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <CoachCardItem coach={item} />}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 4,
            paddingBottom: 40,
          }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🔍</Text>
              <Text className="text-white font-semibold mb-1">Aucun coach trouvé</Text>
              <Text className="text-gray-500 text-sm text-center">
                Essayez de modifier vos filtres
              </Text>
              <Pressable
                onPress={() => {
                  handleResetFilters();
                  search({});
                }}
                className="mt-4 bg-card border border-border rounded-xl px-4 py-2"
              >
                <Text className="text-gray-400 text-sm">
                  Réinitialiser les filtres
                </Text>
              </Pressable>
            </View>
          }
        />
      )}

      {/* Filters BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          <View className="flex-row items-center justify-between mb-6">
            <Text className="text-white font-black italic uppercase tracking-tighter text-xl">
              FILTRES
            </Text>
            <Pressable onPress={handleResetFilters}>
              <Text className="text-gray-400 text-sm">Réinitialiser</Text>
            </Pressable>
          </View>

          {/* Ville */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Ville</Text>
            <TextInput
              value={ville}
              onChangeText={setVille}
              placeholder="ex: Paris, Lyon…"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          {/* Spécialité */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Spécialité</Text>
            <TextInput
              value={specialite}
              onChangeText={setSpecialite}
              placeholder="ex: Musculation, Yoga…"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          {/* Type d'offre */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-2">Type d'offre</Text>
            <View className="flex-row flex-wrap gap-2">
              {OFFER_OPTIONS.map((o) => {
                const active = typeOffre === o.value;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => setTypeOffre(o.value)}
                    className="px-3 py-2 rounded-xl border"
                    style={{
                      borderColor: active ? "#FF6B00" : "#3D3D3D",
                      backgroundColor: active ? "#FF6B0020" : "#2D2D2D",
                    }}
                  >
                    <Text
                      className="text-xs font-bold"
                      style={{ color: active ? "#FF6B00" : "#9CA3AF" }}
                    >
                      {o.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Note minimale */}
          <View className="mb-4">
            <View className="flex-row justify-between mb-1">
              <Text className="text-gray-400 text-xs">Note minimale</Text>
              <Text className="text-white text-xs font-bold">
                {noteMin === 0 ? "Toutes" : `★ ${noteMin.toFixed(1)}+`}
              </Text>
            </View>
            <Slider
              minimumValue={0}
              maximumValue={5}
              step={0.5}
              value={noteMin}
              onValueChange={setNoteMin}
              minimumTrackTintColor="#FF6B00"
              maximumTrackTintColor="#3D3D3D"
              thumbTintColor="#FF6B00"
            />
          </View>

          {/* Prix max */}
          <View className="mb-4">
            <View className="flex-row justify-between mb-1">
              <Text className="text-gray-400 text-xs">Prix max / séance</Text>
              <Text className="text-white text-xs font-bold">
                {prixMax >= 200 ? "Illimité" : `${prixMax}€`}
              </Text>
            </View>
            <Slider
              minimumValue={10}
              maximumValue={200}
              step={5}
              value={prixMax}
              onValueChange={setPrixMax}
              minimumTrackTintColor="#FF6B00"
              maximumTrackTintColor="#3D3D3D"
              thumbTintColor="#FF6B00"
            />
          </View>

          {/* Géolocalisation */}
          <View className="mb-6">
            <Text className="text-gray-400 text-xs mb-2">Proximité</Text>
            <Pressable
              onPress={handleGeolocate}
              className="flex-row items-center justify-center rounded-xl py-3 border gap-2"
              style={{
                borderColor: coords ? "#FF6B00" : "#3D3D3D",
                backgroundColor: coords ? "#FF6B0015" : "#2D2D2D",
              }}
            >
              {geoLoading ? (
                <ActivityIndicator size="small" color="#FF6B00" />
              ) : (
                <>
                  <Text style={{ fontSize: 14 }}>📍</Text>
                  <Text
                    className="text-xs font-bold"
                    style={{ color: coords ? "#FF6B00" : "#9CA3AF" }}
                  >
                    {coords ? "Position activée" : "Utiliser ma position"}
                  </Text>
                </>
              )}
            </Pressable>

            {coords ? (
              <View className="mt-3">
                <View className="flex-row justify-between mb-1">
                  <Text className="text-gray-400 text-xs">Rayon de recherche</Text>
                  <Text className="text-white text-xs font-bold">{distanceMax} km</Text>
                </View>
                <Slider
                  minimumValue={5}
                  maximumValue={100}
                  step={5}
                  value={distanceMax}
                  onValueChange={setDistanceMax}
                  minimumTrackTintColor="#FF6B00"
                  maximumTrackTintColor="#3D3D3D"
                  thumbTintColor="#FF6B00"
                />
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={handleApplyFilters}
            className="bg-primary rounded-xl py-4 items-center"
          >
            <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
              APPLIQUER LES FILTRES
            </Text>
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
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
