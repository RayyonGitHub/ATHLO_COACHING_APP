import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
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
  ScrollView,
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
// Search bar
// ---------------------------------------------------------------------------

function SearchBar({
  value,
  onChangeText,
  onPressFilters,
  hasActiveFilters,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onPressFilters: () => void;
  hasActiveFilters: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#1E1E1E",
          borderWidth: 1,
          borderColor: "#2D2D2D",
          borderRadius: 12,
          paddingHorizontal: 14,
          height: 48,
          gap: 10,
        }}
      >
        <Ionicons name="search-outline" size={18} color="#6B7280" />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Nom, ville, spécialité…"
          placeholderTextColor="#6B7280"
          style={{ flex: 1, color: "#fff", fontSize: 14 }}
        />
      </View>
      <Pressable
        onPress={onPressFilters}
        style={{
          height: 48,
          paddingHorizontal: 14,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: hasActiveFilters ? "#FF6B00" : "#2D2D2D",
          flexDirection: "row",
          gap: 6,
        }}
        hitSlop={8}
      >
        <Ionicons
          name="options-outline"
          size={14}
          color={hasActiveFilters ? "#fff" : "#9CA3AF"}
        />
        <Text
          style={{
            color: hasActiveFilters ? "#fff" : "#9CA3AF",
            fontSize: 12,
            fontWeight: "700",
          }}
        >
          FILTRES
        </Text>
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Coach card
// ---------------------------------------------------------------------------

type CoachWithDist = CoachCard & { distance_km?: number | null };

function StarRow({ note, avis }: { note: number; avis: number }) {
  const filled = Math.round(note);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
      {Array.from({ length: 5 }, (_, i) => (
        <Text
          key={i}
          style={{ color: i < filled ? "#FF6B00" : "#374151", fontSize: 13, marginRight: 1 }}
        >
          ★
        </Text>
      ))}
      <Text style={{ color: "#6B7280", fontSize: 11, marginLeft: 6 }}>
        {note.toFixed(1)} ({avis} avis)
      </Text>
    </View>
  );
}

function CoachCardItem({ coach }: { coach: CoachCard }) {
  const c = coach as CoachWithDist;
  const tarifs = coach.tarifs ?? (coach as CoachCard & { offres_tarifs?: CoachCard["tarifs"] }).offres_tarifs ?? {};
  const tarifValues = [
    tarifs.seance,
    tarifs.pack,
    tarifs.abonnement,
  ].filter((v): v is number => v != null);
  const minTarif = tarifValues.length > 0 ? Math.min(...tarifValues) : null;

  return (
    <View
      style={{
        backgroundColor: "#1E1E1E",
        borderWidth: 1,
        borderColor: "#2D2D2D",
        borderRadius: 20,
        padding: 16,
        marginBottom: 12,
        position: "relative",
      }}
    >
      {/* Distance badge — absolute top-right */}
      {c.distance_km != null && (
        <View
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            backgroundColor: "#2D2D2D",
            borderRadius: 999,
            paddingHorizontal: 9,
            paddingVertical: 4,
          }}
        >
          <Text style={{ color: "#9CA3AF", fontSize: 10, fontWeight: "700" }}>
            {c.distance_km.toFixed(1)} km
          </Text>
        </View>
      )}

      {/* Row 1: Avatar + name + specialty badge */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 8,
          paddingRight: c.distance_km != null ? 56 : 0,
        }}
      >
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: "rgba(255,107,0,0.15)",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 17 }}>
            {(coach.prenom[0] ?? "").toUpperCase()}
            {(coach.nom[0] ?? "").toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{ color: "#fff", fontWeight: "900", fontSize: 16 }}
            numberOfLines={1}
          >
            {coach.full_name}
          </Text>
          {coach.specialites[0] ? (
            <View
              style={{
                alignSelf: "flex-start",
                backgroundColor: "rgba(255,107,0,0.15)",
                borderRadius: 6,
                paddingHorizontal: 8,
                paddingVertical: 3,
                marginTop: 5,
              }}
            >
              <Text style={{ color: "#FF6B00", fontSize: 11, fontWeight: "700" }}>
                {coach.specialites[0]}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Row 2: Location + city */}
      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 8, gap: 5 }}
      >
        <Ionicons name="location-outline" size={12} color="#6B7280" />
        <Text style={{ color: "#9CA3AF", fontSize: 12 }}>{coach.ville}</Text>
      </View>

      {/* Row 3: Stars + avis */}
      <StarRow note={coach.note} avis={coach.avis} />

      {/* Row 4: Price + Voir */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text style={{ color: "#9CA3AF", fontSize: 13 }}>
          {minTarif != null ? `À partir de ${minTarif}€` : "Tarifs sur demande"}
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() =>
              router.push(`/(tabs)/prospect/devis?coachId=${coach.id}`)
            }
            style={{
              backgroundColor: "#1A1A1A",
              borderRadius: 10,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderWidth: 1,
              borderColor: "#2D2D2D",
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Ionicons name="mail-outline" size={12} color="#9CA3AF" />
            <Text
              style={{
                color: "#9CA3AF",
                fontWeight: "800",
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Devis
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.push(`/(tabs)/prospect/checkout?coachId=${coach.id}`)
            }
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 10,
              paddingHorizontal: 16,
              paddingVertical: 9,
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Ionicons name="flash" size={12} color="#fff" />
            <Text
              style={{
                color: "#fff",
                fontWeight: "900",
                fontSize: 12,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              S'inscrire
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Section label style (used inside BottomSheet)
// ---------------------------------------------------------------------------

const sectionLabel = {
  color: "#6B7280",
  fontSize: 11,
  fontWeight: "700" as const,
  textTransform: "uppercase" as const,
  letterSpacing: 0.8,
  marginBottom: 10,
};

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function ProspectMarketplace() {
  const { ville: initialVille } = useLocalSearchParams<{ ville?: string }>();
  const { coachs, isLoading, error, search } = useMarketplace();

  // Local search (client-side filter on top of API results)
  const [searchQuery, setSearchQuery] = useState("");

  // Filter state
  const [ville, setVille] = useState(initialVille ?? "");

  useEffect(() => {
    if (initialVille != null) {
      setVille(initialVille);
    }
  }, [initialVille]);
  const [specialite, setSpecialite] = useState("");
  const [typeOffre, setTypeOffre] = useState<OfferType | "tous">("tous");
  const [noteMin, setNoteMin] = useState(0);
  const [prixMax, setPrixMax] = useState(200);
  const [distanceMax, setDistanceMax] = useState(50);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["70%", "95%"], []);

  const hasActiveFilters = useMemo(
    () =>
      ville !== "" ||
      specialite !== "" ||
      typeOffre !== "tous" ||
      noteMin > 0 ||
      prixMax < 200 ||
      coords !== null,
    [ville, specialite, typeOffre, noteMin, prixMax, coords]
  );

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
    search(buildParams());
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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16 }}>
        {/* ATHLO wordmark */}
        <View style={{ flexDirection: "row", alignItems: "baseline", marginBottom: 6 }}>
          <Text style={{ color: "#FFFFFF", fontWeight: "900", fontSize: 28, fontStyle: "italic", textTransform: "uppercase", letterSpacing: -1.5 }}>
            ATHL
          </Text>
          <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 28, fontStyle: "italic", textTransform: "uppercase", letterSpacing: -1.5 }}>
            O
          </Text>
        </View>
        <Text
          style={{
            color: "#6B7280",
            fontWeight: "700",
            textTransform: "uppercase",
            letterSpacing: 2,
            fontSize: 10,
            marginBottom: 20,
          }}
        >
          TROUVE TON COACH
        </Text>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onPressFilters={() => sheetRef.current?.expand()}
          hasActiveFilters={hasActiveFilters}
        />
        <Pressable
          onPress={() => router.push("/(tabs)/prospect/salles")}
          style={{
            marginTop: 16,
            backgroundColor: "#1E1E1E",
            borderWidth: 1,
            borderColor: "#2D2D2D",
            borderRadius: 14,
            paddingVertical: 14,
            alignItems: "center",
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13, textTransform: "uppercase", letterSpacing: 0.8 }}>
            Voir les salles
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      {error ? (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
        >
          <Ionicons
            name="cloud-offline-outline"
            size={48}
            color="#2D2D2D"
            style={{ marginBottom: 16 }}
          />
          <Text style={{ color: "#fff", fontWeight: "600", marginBottom: 8 }}>
            Impossible de charger
          </Text>
          <Text
            style={{
              color: "#6B7280",
              fontSize: 13,
              textAlign: "center",
              marginBottom: 20,
            }}
          >
            {error}
          </Text>
          <Pressable
            onPress={() => search({})}
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 12,
              paddingHorizontal: 24,
              paddingVertical: 10,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "900",
                fontSize: 12,
                textTransform: "uppercase",
              }}
            >
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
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
            paddingBottom: 60,
          }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 80 }}>
              <Ionicons
                name="search-outline"
                size={52}
                color="#2D2D2D"
                style={{ marginBottom: 16 }}
              />
              <Text
                style={{
                  color: "#fff",
                  fontWeight: "600",
                  fontSize: 16,
                  marginBottom: 6,
                }}
              >
                Aucun coach trouvé
              </Text>
              <Text
                style={{
                  color: "#6B7280",
                  fontSize: 13,
                  textAlign: "center",
                  marginBottom: 20,
                }}
              >
                Essayez de modifier vos filtres
              </Text>
              <Pressable
                onPress={() => {
                  handleResetFilters();
                  search({});
                }}
                style={{
                  backgroundColor: "#1E1E1E",
                  borderWidth: 1,
                  borderColor: "#2D2D2D",
                  borderRadius: 12,
                  paddingHorizontal: 18,
                  paddingVertical: 10,
                }}
              >
                <Text style={{ color: "#9CA3AF", fontSize: 13 }}>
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
        handleIndicatorStyle={{
          backgroundColor: "#2D2D2D",
          width: 40,
          height: 4,
          borderRadius: 9999,
        }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        >
          {/* Sheet header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 24,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "900",
                fontStyle: "italic",
                textTransform: "uppercase",
                letterSpacing: -0.5,
                fontSize: 20,
              }}
            >
              FILTRES
            </Text>
            <Pressable onPress={handleResetFilters} hitSlop={10}>
              <Text style={{ color: "#6B7280", fontSize: 13 }}>Réinitialiser</Text>
            </Pressable>
          </View>

          {/* Ville */}
          <View style={{ marginBottom: 20 }}>
            <Text style={sectionLabel}>Ville</Text>
            <TextInput
              value={ville}
              onChangeText={setVille}
              placeholder="ex: Paris, Lyon…"
              placeholderTextColor="#4B5563"
              style={inputStyle}
            />
          </View>

          {/* Spécialité */}
          <View style={{ marginBottom: 20 }}>
            <Text style={sectionLabel}>Spécialité</Text>
            <TextInput
              value={specialite}
              onChangeText={setSpecialite}
              placeholder="ex: Musculation, Yoga…"
              placeholderTextColor="#4B5563"
              style={inputStyle}
            />
          </View>

          {/* Type d'offre — horizontal pills */}
          <View style={{ marginBottom: 20 }}>
            <Text style={sectionLabel}>Type d'offre</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {OFFER_OPTIONS.map((o) => {
                const active = typeOffre === o.value;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => setTypeOffre(o.value)}
                    style={{
                      paddingHorizontal: 18,
                      paddingVertical: 9,
                      borderRadius: 999,
                      backgroundColor: active ? "#FF6B00" : "#2D2D2D",
                    }}
                  >
                    <Text
                      style={{
                        color: active ? "#fff" : "#9CA3AF",
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      {o.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Note minimale */}
          <View style={{ marginBottom: 20 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text style={sectionLabel}>Note minimale</Text>
              <Text style={{ color: "#FF6B00", fontSize: 13, fontWeight: "900" }}>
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
              maximumTrackTintColor="#2D2D2D"
              thumbTintColor="#FF6B00"
            />
          </View>

          {/* Prix max */}
          <View style={{ marginBottom: 20 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text style={sectionLabel}>Prix max / séance</Text>
              <Text style={{ color: "#FF6B00", fontSize: 13, fontWeight: "900" }}>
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
              maximumTrackTintColor="#2D2D2D"
              thumbTintColor="#FF6B00"
            />
          </View>

          {/* Géolocalisation */}
          <View style={{ marginBottom: 28 }}>
            <Text style={sectionLabel}>Proximité</Text>
            <Pressable
              onPress={handleGeolocate}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 12,
                paddingVertical: 13,
                borderWidth: 1,
                borderColor: coords ? "#FF6B00" : "#2D2D2D",
                backgroundColor: coords ? "rgba(255,107,0,0.08)" : "#1A1A1A",
                gap: 8,
              }}
            >
              {geoLoading ? (
                <ActivityIndicator size="small" color="#FF6B00" />
              ) : (
                <>
                  <Ionicons
                    name={coords ? "location" : "location-outline"}
                    size={15}
                    color={coords ? "#FF6B00" : "#9CA3AF"}
                  />
                  <Text
                    style={{
                      color: coords ? "#FF6B00" : "#9CA3AF",
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    {coords ? "Position activée" : "Utiliser ma position"}
                  </Text>
                </>
              )}
            </Pressable>

            {coords ? (
              <View style={{ marginTop: 16 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Text style={sectionLabel}>Rayon de recherche</Text>
                  <Text style={{ color: "#FF6B00", fontSize: 13, fontWeight: "900" }}>
                    {distanceMax} km
                  </Text>
                </View>
                <Slider
                  minimumValue={5}
                  maximumValue={100}
                  step={5}
                  value={distanceMax}
                  onValueChange={setDistanceMax}
                  minimumTrackTintColor="#FF6B00"
                  maximumTrackTintColor="#2D2D2D"
                  thumbTintColor="#FF6B00"
                />
              </View>
            ) : null}
          </View>

          {/* Apply button */}
          <Pressable
            onPress={handleApplyFilters}
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: "center",
              flexDirection: "row",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
            <Text
              style={{
                color: "#fff",
                fontWeight: "900",
                fontSize: 14,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              APPLIQUER LES FILTRES
            </Text>
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}

const inputStyle = {
  backgroundColor: "#1A1A1A",
  borderRadius: 12,
  paddingHorizontal: 14,
  paddingVertical: 12,
  color: "#fff",
  fontSize: 14,
  borderWidth: 1,
  borderColor: "#2D2D2D",
} as const;
