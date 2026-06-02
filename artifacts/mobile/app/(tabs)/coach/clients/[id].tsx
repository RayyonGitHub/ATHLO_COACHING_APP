import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  deleteClient,
  fetchClientDetail,
  fetchClientSeances,
  updateClient,
} from "@/lib/clients-api";
import { NIVEAU_ACTIVITE_LABELS } from "@/lib/types";
import type { ClientDetail, SeanceDetail } from "@/lib/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCENT = "#FF6B00";

const AVATAR_PALETTE = [
  "#FF6B00", "#6366F1", "#22C55E", "#F59E0B",
  "#EC4899", "#06B6D4", "#8B5CF6", "#EF4444",
];

function avatarColor(name: string): string {
  const code = (name.charCodeAt(0) ?? 0) + (name.charCodeAt(1) ?? 0);
  return AVATAR_PALETTE[code % AVATAR_PALETTE.length] ?? ACCENT;
}

const SEANCE_STATUS: Record<string, { label: string; color: string }> = {
  terminee: { label: "Terminée",  color: "#22C55E" },
  done:     { label: "Terminée",  color: "#22C55E" },
  ratee:    { label: "Ratée",     color: "#EF4444" },
  missed:   { label: "Ratée",     color: "#EF4444" },
};

function seanceStatus(statut: string) {
  return SEANCE_STATUS[statut] ?? { label: "Planifiée", color: ACCENT };
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ label, count }: { label: string; count?: number }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: 12,
        marginTop: 24,
      }}
    >
      <View
        style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: ACCENT }}
      />
      <Text
        style={{
          color: "#FFFFFF",
          fontWeight: "900",
          fontSize: 13,
          textTransform: "uppercase",
          letterSpacing: 0.8,
        }}
      >
        {label}
      </Text>
      {count != null && (
        <View
          style={{
            backgroundColor: ACCENT + "18",
            borderRadius: 6,
            paddingHorizontal: 7,
            paddingVertical: 2,
          }}
        >
          <Text style={{ color: ACCENT, fontSize: 10, fontWeight: "800" }}>
            {count}
          </Text>
        </View>
      )}
    </View>
  );
}

// ─── Stat chip ────────────────────────────────────────────────────────────────

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        backgroundColor: "#141414",
        borderWidth: 1,
        borderColor: "#1E1E1E",
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 12,
        alignItems: "center",
        minWidth: 80,
      }}
    >
      <Text
        style={{
          color: ACCENT,
          fontWeight: "900",
          fontSize: 20,
          letterSpacing: -0.5,
          lineHeight: 22,
        }}
      >
        {value}
      </Text>
      <Text
        style={{
          color: "#4B5563",
          fontSize: 10,
          fontWeight: "600",
          textTransform: "uppercase",
          letterSpacing: 0.4,
          marginTop: 4,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </View>
  );
}

// ─── Info row ─────────────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: "#1A1A1A",
      }}
    >
      <Text
        style={{ color: "#6B7280", fontSize: 12, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.3 }}
      >
        {label}
      </Text>
      <Text
        style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600", flexShrink: 1, marginLeft: 16, textAlign: "right" }}
      >
        {value}
      </Text>
    </View>
  );
}

// ─── Séance row ───────────────────────────────────────────────────────────────

function SeanceRow({ seance }: { seance: SeanceDetail }) {
  const { label, color } = seanceStatus(seance.statut);

  const dateStr = seance.jour_prevu
    ? new Date(seance.jour_prevu + "T00:00:00").toLocaleDateString("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    : null;

  const timeStr =
    seance.heure_debut && seance.heure_fin
      ? `${seance.heure_debut.slice(0, 5)} – ${seance.heure_fin.slice(0, 5)}`
      : seance.heure_debut
      ? seance.heure_debut.slice(0, 5)
      : null;

  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: "#141414",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 8,
        overflow: "hidden",
      }}
    >
      <View style={{ width: 3, backgroundColor: color }} />
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 14,
          paddingVertical: 12,
          gap: 10,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13, letterSpacing: -0.1 }}
          >
            {seance.titre}
          </Text>
          {(dateStr || timeStr) && (
            <Text style={{ color: "#4B5563", fontSize: 11, marginTop: 3 }}>
              {[dateStr, timeStr].filter(Boolean).join("  ·  ")}
            </Text>
          )}
        </View>
        <View
          style={{
            backgroundColor: color + "18",
            borderWidth: 1,
            borderColor: color + "35",
            borderRadius: 7,
            paddingHorizontal: 8,
            paddingVertical: 3,
          }}
        >
          <Text
            style={{
              color,
              fontSize: 10,
              fontWeight: "700",
              textTransform: "uppercase",
              letterSpacing: 0.3,
            }}
          >
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const clientId = Number(id);

  const [client, setClient] = useState<ClientDetail | null>(null);
  const [seances, setSeances] = useState<SeanceDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editPrenom, setEditPrenom] = useState("");
  const [editNom, setEditNom] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editTelephone, setEditTelephone] = useState("");
  const [editObjectifs, setEditObjectifs] = useState("");
  const [editEntrainement, setEditEntrainement] = useState("");
  const [editPathologies, setEditPathologies] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editSeances, setEditSeances] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const heroAnim = useRef(new Animated.Value(0)).current;
  const heroSlide = useRef(new Animated.Value(20)).current;
  const editSheetRef = useRef<BottomSheet>(null);
  const editSnapPoints = ["70%", "92%"]; 

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [clientResult, seancesResult] = await Promise.allSettled([
        fetchClientDetail(clientId),
        fetchClientSeances(clientId),
      ]);
      if (clientResult.status === "fulfilled") {
        setClient(clientResult.value);
        Animated.parallel([
          Animated.timing(heroAnim, { toValue: 1, duration: 380, useNativeDriver: true }),
          Animated.timing(heroSlide, { toValue: 0, duration: 380, useNativeDriver: true }),
        ]).start();
      } else {
        throw clientResult.reason;
      }
      if (seancesResult.status === "fulfilled") {
        setSeances(seancesResult.value);
      }
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!client) return;
    setEditPrenom(client.prenom ?? "");
    setEditNom(client.nom ?? "");
    setEditEmail(client.email ?? "");
    setEditTelephone(client.telephone ?? "");
    setEditObjectifs(client.objectifs_sportifs ?? "");
    setEditEntrainement(client.type_entrainement ?? "");
    setEditPathologies(client.pathologies_blessures ?? "");
    setEditTags(client.tags ?? "");
    setEditSeances(
      client.seances_restantes != null ? String(client.seances_restantes) : ""
    );
  }, [client]);

  const openEdit = useCallback(() => {
    if (!client) return;
    setEditError(null);
    editSheetRef.current?.expand();
  }, [client]);

  const handleSave = useCallback(async () => {
    if (!client) return;
    if (!editPrenom.trim() || !editNom.trim() || !editEmail.trim()) {
      setEditError("Prénom, nom et email sont requis.");
      return;
    }
    setIsUpdating(true);
    setEditError(null);
    const seancesValue = parseInt(editSeances, 10);
    try {
      await updateClient(client.id, {
        prenom: editPrenom.trim(),
        nom: editNom.trim(),
        email: editEmail.trim(),
        telephone: editTelephone.trim() || undefined,
        objectifs_sportifs: editObjectifs.trim() || undefined,
        type_entrainement: editEntrainement.trim() || undefined,
        pathologies_blessures: editPathologies.trim() || undefined,
        tags: editTags.trim() || undefined,
        seances_restantes: isNaN(seancesValue) ? undefined : seancesValue,
      });
      editSheetRef.current?.close();
      load();
    } catch (err) {
      setEditError(
        (err as { message?: string })?.message ?? "Impossible de sauvegarder."
      );
    } finally {
      setIsUpdating(false);
    }
  }, [
    client,
    editPrenom,
    editNom,
    editEmail,
    editTelephone,
    editObjectifs,
    editEntrainement,
    editPathologies,
    editTags,
    editSeances,
    load,
  ]);

  const handleDelete = useCallback(() => {
    if (!client || isDeleting) return;
    Alert.alert(
      "Supprimer le client",
      "Cette action supprimera définitivement le client et ses séances.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteClient(client.id);
              router.push("/(tabs)/coach/clients" as never);
            } catch (err) {
              setEditError(
                (err as { message?: string })?.message ?? "Suppression impossible."
              );
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }, [client, isDeleting]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.6} />
    ),
    []
  );

  const fullName = client
    ? `${client.prenom} ${client.nom}`.trim()
    : "";
  const initials = client
    ? ((client.prenom?.[0] ?? "") + (client.nom?.[0] ?? "")).toUpperCase()
    : "?";
  const color = fullName ? avatarColor(fullName) : ACCENT;

  const stats: { label: string; value: string }[] = [];
  if (client) {
    stats.push({ label: "Séances restantes", value: String(client.seances_restantes) });
    if (client.age != null)    stats.push({ label: "Âge",    value: `${client.age} ans` });
    if (client.poids != null)  stats.push({ label: "Poids",  value: `${client.poids} kg` });
    if (client.taille != null) stats.push({ label: "Taille", value: `${client.taille} cm` });
  }

  const hasProfile =
    client &&
    (client.poids_cible != null || client.type_entrainement || client.niveau_activite);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F0F0F" }}>

      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 24,
          paddingTop: 16,
          paddingBottom: 12,
          gap: 14,
        }}
      >
        <Pressable
          onPress={() => router.push("/(tabs)/coach/clients" as never)}
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: "#141414",
            borderWidth: 1,
            borderColor: "#1E1E1E",
            alignItems: "center",
            justifyContent: "center",
          }}
          hitSlop={10}
        >
          <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
        </Pressable>

        <Text
          style={{
            color: "#FFFFFF",
            fontWeight: "900",
            fontSize: 24,
            fontStyle: "italic",
            textTransform: "uppercase",
            letterSpacing: -0.8,
            flex: 1,
          }}
          numberOfLines={1}
        >
          {fullName || "CLIENT"}
        </Text>

        {client && (
          <Pressable onPress={openEdit} hitSlop={8}>
            <Ionicons name="create-outline" size={20} color="#FF6B00" />
          </Pressable>
        )}
      </View>

      {/* ─── States ──────────────────────────────────────────────────────── */}
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={ACCENT} size="large" />
        </View>
      ) : error ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: "#141414",
              borderWidth: 1,
              borderColor: "#1E1E1E",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <Ionicons name="alert-circle-outline" size={26} color="#4B5563" />
          </View>
          <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 15, marginBottom: 6 }}>
            Impossible de charger
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 13, textAlign: "center", marginBottom: 20 }}>
            {error}
          </Text>
          <Pressable
            onPress={load}
            style={{
              backgroundColor: ACCENT,
              borderRadius: 12,
              paddingHorizontal: 24,
              paddingVertical: 12,
            }}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "900", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : client ? (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
        >
          {/* ── Hero card ── */}
          <Animated.View
            style={{
              opacity: heroAnim,
              transform: [{ translateY: heroSlide }],
              backgroundColor: "#0E0E0E",
              borderRadius: 20,
              borderWidth: 1,
              borderColor: "#1A1A1A",
              padding: 20,
              marginBottom: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 16,
            }}
          >
            {/* Avatar */}
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                backgroundColor: color + "22",
                borderWidth: 2,
                borderColor: color + "50",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Text
                style={{
                  color,
                  fontWeight: "900",
                  fontSize: 22,
                  letterSpacing: -0.5,
                }}
              >
                {initials}
              </Text>
            </View>

            {/* Info */}
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "900",
                  fontSize: 17,
                  letterSpacing: -0.3,
                  marginBottom: 3,
                }}
                numberOfLines={1}
              >
                {fullName}
              </Text>
              <Text style={{ color: "#6B7280", fontSize: 12, marginBottom: 2 }}>
                {client.email}
              </Text>
              {!!client.telephone && (
                <Text style={{ color: "#4B5563", fontSize: 12 }}>
                  {client.telephone}
                </Text>
              )}
              {!!client.date_creation && (
                <Text style={{ color: "#3D3D3D", fontSize: 10, marginTop: 6, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.3 }}>
                  Membre depuis{" "}
                  {new Date(client.date_creation).toLocaleDateString("fr-FR", {
                    month: "long",
                    year: "numeric",
                  })}
                </Text>
              )}
            </View>
          </Animated.View>

          {/* ── Stats row ── */}
          {stats.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10, paddingRight: 4 }}
              style={{ marginBottom: 4 }}
            >
              {stats.map((s) => (
                <StatChip key={s.label} label={s.label} value={s.value} />
              ))}
            </ScrollView>
          )}

          {/* ── Profil sportif ── */}
          {hasProfile && (
            <>
              <SectionHeader label="Profil sportif" />
              <View
                style={{
                  backgroundColor: "#141414",
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: "#1E1E1E",
                  paddingHorizontal: 16,
                  paddingTop: 4,
                  paddingBottom: 4,
                }}
              >
                {client.poids_cible != null && (
                  <InfoRow label="Objectif poids" value={`${client.poids_cible} kg`} />
                )}
                {!!client.type_entrainement && (
                  <InfoRow label="Type d'entraînement" value={client.type_entrainement} />
                )}
                {!!client.niveau_activite && (
                  <InfoRow
                    label="Niveau activité"
                    value={NIVEAU_ACTIVITE_LABELS[client.niveau_activite] ?? client.niveau_activite}
                  />
                )}
              </View>
            </>
          )}

          {/* ── Objectifs ── */}
          {!!client.objectifs_sportifs && (
            <>
              <SectionHeader label="Objectifs" />
              <View
                style={{
                  backgroundColor: "#141414",
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: "#1E1E1E",
                  padding: 16,
                }}
              >
                <Text style={{ color: "#9CA3AF", fontSize: 13, lineHeight: 20 }}>
                  {client.objectifs_sportifs}
                </Text>
              </View>
            </>
          )}

          {/* ── Pathologies ── */}
          {!!client.pathologies_blessures && (
            <>
              <SectionHeader label="Pathologies / Blessures" />
              <View
                style={{
                  backgroundColor: "#141414",
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: "rgba(239,68,68,0.18)",
                  padding: 16,
                  flexDirection: "row",
                  gap: 12,
                  alignItems: "flex-start",
                }}
              >
                <Ionicons name="warning-outline" size={16} color="#EF4444" style={{ marginTop: 2 }} />
                <Text style={{ color: "#9CA3AF", fontSize: 13, lineHeight: 20, flex: 1 }}>
                  {client.pathologies_blessures}
                </Text>
              </View>
            </>
          )}

          {/* ── Séances ── */}
          <SectionHeader label="Séances" count={seances.length} />
          {seances.length === 0 ? (
            <View
              style={{
                backgroundColor: "#141414",
                borderRadius: 16,
                borderWidth: 1,
                borderColor: "#1E1E1E",
                alignItems: "center",
                paddingVertical: 32,
                gap: 10,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 13,
                  backgroundColor: "#1A1A1A",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="barbell-outline" size={20} color="#3D3D3D" />
              </View>
              <Text style={{ color: "#4B5563", fontSize: 13 }}>
                Aucune séance planifiée
              </Text>
            </View>
          ) : (
            seances.map((s) => <SeanceRow key={s.id} seance={s} />)
          )}
        </ScrollView>
      ) : null}

      {/* ─── Edit BottomSheet ───────────────────────────────────────── */}
      <BottomSheet
        ref={editSheetRef}
        index={-1}
        snapPoints={editSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#0E0E0E" }}
        handleIndicatorStyle={{ backgroundColor: "#2D2D2D" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}>
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-5">
            MODIFIER LE CLIENT
          </Text>

          {editError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{editError}</Text>
            </View>
          )}

          <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text className="text-gray-400 text-xs mb-1.5">Prénom *</Text>
              <TextInput
                value={editPrenom}
                onChangeText={setEditPrenom}
                placeholder="Prénom"
                placeholderTextColor="#6B7280"
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text className="text-gray-400 text-xs mb-1.5">Nom *</Text>
              <TextInput
                value={editNom}
                onChangeText={setEditNom}
                placeholder="Nom"
                placeholderTextColor="#6B7280"
                style={inputStyle}
              />
            </View>
          </View>

          <View className="mb-3">
            <Text className="text-gray-400 text-xs mb-1.5">Email *</Text>
            <TextInput
              value={editEmail}
              onChangeText={setEditEmail}
              placeholder="email"
              placeholderTextColor="#6B7280"
              keyboardType="email-address"
              autoCapitalize="none"
              style={inputStyle}
            />
          </View>

          <View className="mb-3">
            <Text className="text-gray-400 text-xs mb-1.5">Téléphone</Text>
            <TextInput
              value={editTelephone}
              onChangeText={setEditTelephone}
              placeholder="Téléphone"
              placeholderTextColor="#6B7280"
              keyboardType="phone-pad"
              style={inputStyle}
            />
          </View>

          <View className="mb-3">
            <Text className="text-gray-400 text-xs mb-1.5">Séances restantes</Text>
            <TextInput
              value={editSeances}
              onChangeText={setEditSeances}
              placeholder="0"
              placeholderTextColor="#6B7280"
              keyboardType="numeric"
              style={inputStyle}
            />
          </View>

          <View className="mb-3">
            <Text className="text-gray-400 text-xs mb-1.5">Objectifs sportifs</Text>
            <TextInput
              value={editObjectifs}
              onChangeText={setEditObjectifs}
              placeholder="Objectifs"
              placeholderTextColor="#6B7280"
              multiline
              numberOfLines={2}
              style={{ ...inputStyle, minHeight: 64, textAlignVertical: "top" }}
            />
          </View>

          <View className="mb-3">
            <Text className="text-gray-400 text-xs mb-1.5">Type d'entraînement</Text>
            <TextInput
              value={editEntrainement}
              onChangeText={setEditEntrainement}
              placeholder="Type d'entraînement"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          <View className="mb-3">
            <Text className="text-gray-400 text-xs mb-1.5">Pathologies / blessures</Text>
            <TextInput
              value={editPathologies}
              onChangeText={setEditPathologies}
              placeholder="Pathologies"
              placeholderTextColor="#6B7280"
              multiline
              numberOfLines={2}
              style={{ ...inputStyle, minHeight: 64, textAlignVertical: "top" }}
            />
          </View>

          <View className="mb-5">
            <Text className="text-gray-400 text-xs mb-1.5">Tags</Text>
            <TextInput
              value={editTags}
              onChangeText={setEditTags}
              placeholder="Tags"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          <Pressable
            onPress={handleSave}
            disabled={isUpdating || isDeleting}
            className={`bg-primary rounded-xl py-4 items-center ${isUpdating || isDeleting ? "opacity-60" : ""}`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isUpdating ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                Enregistrer
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleDelete}
            disabled={isUpdating || isDeleting}
            className={`border border-red-700/40 rounded-xl py-4 items-center mt-3 ${isUpdating || isDeleting ? "opacity-60" : ""}`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isDeleting ? (
              <ActivityIndicator color="#EF4444" />
            ) : (
              <Text
                className="text-red-400 font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                Supprimer le client
              </Text>
            )}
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
