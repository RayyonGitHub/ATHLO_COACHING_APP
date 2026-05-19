import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Ionicons } from "@expo/vector-icons";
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
  Animated,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchClients } from "@/lib/clients-api";
import { createProgramme, fetchProgrammes } from "@/lib/programs-api";
import type { Client, Programme } from "@/lib/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCENT = "#FF6B00";
const CARD_PALETTE = ["#FF6B00", "#6366F1", "#22C55E", "#F59E0B", "#EC4899", "#06B6D4"];

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ h }: { h: number }) {
  const anim = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 0.85, duration: 850, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.35, duration: 850, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);
  return (
    <Animated.View
      style={{
        width: "100%",
        height: h,
        borderRadius: 18,
        backgroundColor: "#1A1A1A",
        opacity: anim,
        marginBottom: 12,
      }}
    />
  );
}

// ─── Programme card ───────────────────────────────────────────────────────────

function ProgrammeCard({
  item,
  index,
  onPress,
}: {
  item: Programme;
  index: number;
  onPress: () => void;
}) {
  const accent = CARD_PALETTE[index % CARD_PALETTE.length] ?? ACCENT;
  const slideAnim = useRef(new Animated.Value(28)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const delay = index * 65;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 340,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, slideAnim, fadeAnim]);

  const numLabel = String(index + 1).padStart(2, "0");

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        marginBottom: 12,
      }}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          backgroundColor: pressed ? "#1C1C1C" : "#141414",
          borderRadius: 18,
          borderWidth: 1,
          borderColor: pressed ? accent + "45" : "#222222",
          overflow: "hidden",
        })}
      >
        {/* Top accent line */}
        <View style={{ height: 2, backgroundColor: accent, opacity: 0.65 }} />

        <View style={{ padding: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14 }}>

            {/* Index badge */}
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                backgroundColor: accent + "16",
                borderWidth: 1,
                borderColor: accent + "30",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  color: accent,
                  fontSize: 14,
                  fontWeight: "900",
                  fontStyle: "italic",
                  letterSpacing: -0.5,
                }}
              >
                {numLabel}
              </Text>
            </View>

            {/* Title + description + chips */}
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "900",
                  fontSize: 15,
                  fontStyle: "italic",
                  textTransform: "uppercase",
                  letterSpacing: -0.4,
                  lineHeight: 20,
                }}
                numberOfLines={2}
              >
                {item.titre}
              </Text>
              {item.description ? (
                <Text
                  style={{
                    color: "#6B7280",
                    fontSize: 12,
                    marginTop: 4,
                    lineHeight: 17,
                  }}
                  numberOfLines={2}
                >
                  {item.description}
                </Text>
              ) : null}

              {(item.duree_semaines != null || item.seances_par_semaine != null) && (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                  {item.duree_semaines != null && (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                        backgroundColor: "#1E1E1E",
                        borderRadius: 8,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderWidth: 1,
                        borderColor: "#2A2A2A",
                      }}
                    >
                      <Ionicons name="time-outline" size={11} color="#4B5563" />
                      <Text style={{ color: "#9CA3AF", fontSize: 11, fontWeight: "600" }}>
                        {item.duree_semaines} sem.
                      </Text>
                    </View>
                  )}
                  {item.seances_par_semaine != null && (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                        backgroundColor: "#1E1E1E",
                        borderRadius: 8,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderWidth: 1,
                        borderColor: "#2A2A2A",
                      }}
                    >
                      <Ionicons name="flash-outline" size={11} color="#4B5563" />
                      <Text style={{ color: "#9CA3AF", fontSize: 11, fontWeight: "600" }}>
                        {item.seances_par_semaine}×/sem
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Arrow button */}
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                backgroundColor: "#1E1E1E",
                borderWidth: 1,
                borderColor: "#2A2A2A",
                alignItems: "center",
                justifyContent: "center",
                marginTop: 6,
              }}
            >
              <Ionicons name="arrow-forward" size={13} color="#4B5563" />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// ─── Client selector ──────────────────────────────────────────────────────────

function ClientSelector({
  clients,
  selected,
  onSelect,
}: {
  clients: Client[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}) {
  return (
    <View>
      <Text
        style={{
          color: "#6B7280",
          fontSize: 11,
          fontWeight: "700",
          textTransform: "uppercase",
          letterSpacing: 1,
          marginBottom: 10,
        }}
      >
        Assigner à un athlète
      </Text>

      <Pressable
        onPress={() => onSelect(null)}
        style={{
          paddingHorizontal: 14,
          paddingVertical: 12,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: selected === null ? ACCENT + "55" : "#242424",
          backgroundColor: selected === null ? ACCENT + "10" : "#161616",
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            color: selected === null ? ACCENT : "#6B7280",
            fontSize: 13,
            fontWeight: "600",
          }}
        >
          Aucun athlète
        </Text>
      </Pressable>

      {clients.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => onSelect(c.id)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: selected === c.id ? ACCENT + "55" : "#242424",
            backgroundColor: selected === c.id ? ACCENT + "10" : "#161616",
            marginBottom: 8,
            gap: 12,
          }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: "#242424",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "900" }}>
              {(c.prenom?.[0] ?? "").toUpperCase()}
              {(c.nom?.[0] ?? "").toUpperCase()}
            </Text>
          </View>
          <Text
            style={{
              flex: 1,
              color: selected === c.id ? ACCENT : "#FFFFFF",
              fontSize: 13,
              fontWeight: "600",
            }}
          >
            {c.prenom} {c.nom}
          </Text>
          {selected === c.id && (
            <Ionicons name="checkmark-circle" size={17} color={ACCENT} />
          )}
        </Pressable>
      ))}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function CoachProgrammes() {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Form state
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [selectedClient, setSelectedClient] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Local search (pure UI, no API call)
  const [search, setSearch] = useState("");

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["70%", "90%"], []);

  const load = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      const [progs, cls] = await Promise.all([fetchProgrammes(), fetchClients()]);
      setProgrammes(progs);
      setClients(cls);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ?? "Erreur de chargement"
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openSheet = useCallback(() => {
    setTitre("");
    setDescription("");
    setSelectedClient(null);
    setFormError(null);
    sheetRef.current?.expand();
  }, []);

  const handleCreate = useCallback(async () => {
    if (!titre.trim()) {
      setFormError("Le titre est requis.");
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      await createProgramme({
        titre: titre.trim(),
        description: description.trim() || undefined,
        athlete: selectedClient ?? undefined,
      });
      sheetRef.current?.close();
      load(true);
    } catch (err) {
      setFormError(
        (err as { message?: string })?.message ?? "Impossible de créer le programme."
      );
    } finally {
      setIsSaving(false);
    }
  }, [titre, description, selectedClient, load]);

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

  const filtered = useMemo(
    () =>
      search.trim()
        ? programmes.filter((p) =>
            p.titre.toLowerCase().includes(search.toLowerCase())
          )
        : programmes,
    [programmes, search]
  );

  return (
    <SafeAreaView className="flex-1 bg-background">

      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          <View>
            <Text
              style={{
                color: "#FFFFFF",
                fontWeight: "900",
                fontSize: 28,
                fontStyle: "italic",
                textTransform: "uppercase",
                letterSpacing: -1,
                lineHeight: 30,
              }}
            >
              PROGRAMMES
            </Text>
          </View>

          {!isLoading && programmes.length > 0 && (
            <View
              style={{
                backgroundColor: ACCENT + "16",
                borderWidth: 1,
                borderColor: ACCENT + "32",
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 6,
                marginBottom: 2,
              }}
            >
              <Text
                style={{
                  color: ACCENT,
                  fontSize: 14,
                  fontWeight: "900",
                  fontStyle: "italic",
                }}
              >
                {programmes.length}
              </Text>
            </View>
          )}
        </View>

        {/* Search bar — only shown when there's data */}
        {!isLoading && !error && programmes.length > 0 && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#111111",
              borderWidth: 1,
              borderColor: "#222222",
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingVertical: 11,
              marginTop: 16,
              gap: 10,
            }}
          >
            <Ionicons name="search-outline" size={15} color="#4B5563" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Rechercher un programme…"
              placeholderTextColor="#383838"
              style={{
                flex: 1,
                color: "#FFFFFF",
                fontSize: 13,
                fontWeight: "500",
              }}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={10}>
                <Ionicons name="close-circle" size={16} color="#4B5563" />
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* ─── Content ─────────────────────────────────────────────────────── */}
      {isLoading ? (
        <View style={{ paddingHorizontal: 24 }}>
          <Skeleton h={108} />
          <Skeleton h={90} />
          <Skeleton h={108} />
        </View>
      ) : error ? (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 32,
          }}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 18,
              backgroundColor: "#141414",
              borderWidth: 1,
              borderColor: "#242424",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <Ionicons name="cloud-offline-outline" size={26} color="#4B5563" />
          </View>
          <Text
            style={{
              color: "#FFFFFF",
              fontWeight: "800",
              fontSize: 15,
              marginBottom: 8,
            }}
          >
            Impossible de charger
          </Text>
          <Text
            style={{
              color: "#6B7280",
              fontSize: 13,
              textAlign: "center",
              marginBottom: 24,
              lineHeight: 18,
            }}
          >
            {error}
          </Text>
          <Pressable
            onPress={() => load()}
            style={{
              backgroundColor: ACCENT,
              borderRadius: 12,
              paddingHorizontal: 28,
              paddingVertical: 12,
            }}
          >
            <Text
              style={{
                color: "#FFFFFF",
                fontWeight: "900",
                fontSize: 12,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <ProgrammeCard
              item={item}
              index={index}
              onPress={() =>
                router.push(`/(tabs)/coach/programmes/${item.id}` as never)
              }
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 110 }}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load(true);
          }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 64 }}>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 20,
                  backgroundColor: "#141414",
                  borderWidth: 1,
                  borderColor: "#222222",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <Ionicons name="layers-outline" size={28} color="#4B5563" />
              </View>
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "700",
                  fontSize: 15,
                  marginBottom: 6,
                }}
              >
                {search.trim() ? "Aucun résultat" : "Aucun programme"}
              </Text>
              <Text
                style={{
                  color: "#6B7280",
                  fontSize: 13,
                  textAlign: "center",
                  lineHeight: 18,
                }}
              >
                {search.trim()
                  ? `Aucun programme ne correspond à "${search}"`
                  : "Créez votre premier programme d'entraînement"}
              </Text>
            </View>
          }
        />
      )}

      {/* ─── FAB ─────────────────────────────────────────────────────────── */}
      <Pressable
        onPress={openSheet}
        style={{
          position: "absolute",
          bottom: 28,
          right: 24,
          width: 52,
          height: 52,
          borderRadius: 16,
          backgroundColor: ACCENT,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: ACCENT,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.5,
          shadowRadius: 18,
          elevation: 12,
        }}
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </Pressable>

      {/* ─── Creation BottomSheet ─────────────────────────────────────────── */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#0E0E0E" }}
        handleIndicatorStyle={{ backgroundColor: "#2D2D2D" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        >
          {/* Sheet title */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingTop: 8,
              marginBottom: 24,
            }}
          >
            <View
              style={{
                width: 3,
                height: 22,
                backgroundColor: ACCENT,
                borderRadius: 2,
              }}
            />
            <Text
              style={{
                color: "#FFFFFF",
                fontWeight: "900",
                fontSize: 18,
                fontStyle: "italic",
                textTransform: "uppercase",
                letterSpacing: -0.5,
              }}
            >
              NOUVEAU PROGRAMME
            </Text>
          </View>

          {/* Form error */}
          {formError && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                backgroundColor: "rgba(239,68,68,0.07)",
                borderWidth: 1,
                borderColor: "rgba(239,68,68,0.22)",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                marginBottom: 16,
              }}
            >
              <Ionicons name="alert-circle-outline" size={16} color="#EF4444" />
              <Text style={{ color: "#EF4444", fontSize: 13, flex: 1 }}>
                {formError}
              </Text>
            </View>
          )}

          {/* Titre */}
          <View style={{ marginBottom: 16 }}>
            <Text
              style={{
                color: "#6B7280",
                fontSize: 11,
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: 1,
                marginBottom: 8,
              }}
            >
              Titre *
            </Text>
            <TextInput
              value={titre}
              onChangeText={setTitre}
              placeholder="ex: PPL 12 semaines"
              placeholderTextColor="#333333"
              autoCapitalize="sentences"
              style={{
                backgroundColor: "#141414",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 14,
                color: "#FFFFFF",
                fontSize: 14,
                fontWeight: "500",
                borderWidth: 1,
                borderColor: "#222222",
              }}
            />
          </View>

          {/* Description */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                color: "#6B7280",
                fontSize: 11,
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: 1,
                marginBottom: 8,
              }}
            >
              Description
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Décrivez l'objectif du programme…"
              placeholderTextColor="#333333"
              multiline
              numberOfLines={3}
              style={{
                backgroundColor: "#141414",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 14,
                color: "#FFFFFF",
                fontSize: 14,
                fontWeight: "500",
                borderWidth: 1,
                borderColor: "#222222",
                minHeight: 90,
                textAlignVertical: "top",
              }}
            />
          </View>

          {/* Client selector */}
          <View style={{ marginBottom: 24 }}>
            <ClientSelector
              clients={clients}
              selected={selectedClient}
              onSelect={setSelectedClient}
            />
          </View>

          {/* Submit */}
          <Pressable
            onPress={handleCreate}
            disabled={isSaving}
            style={{
              backgroundColor: isSaving ? ACCENT + "70" : ACCENT,
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: "center",
              shadowColor: ACCENT,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: isSaving ? 0 : 0.35,
              shadowRadius: 14,
              elevation: isSaving ? 0 : 7,
            }}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "900",
                  fontSize: 13,
                  fontStyle: "italic",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                CRÉER LE PROGRAMME
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
