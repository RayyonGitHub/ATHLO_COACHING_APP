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

import { useClients } from "@/hooks/useClients";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/clients-api";
import type { Client, CoachProfile, OfferType } from "@/lib/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCENT = "#FF6B00";

const OFFER_TYPES: { value: OfferType; label: string; suffix: string }[] = [
  { value: "seance", label: "Séance", suffix: "" },
  { value: "pack", label: "Pack", suffix: "" },
  { value: "abonnement", label: "Abonnement", suffix: "/mois" },
];

const OFFER_COLORS: Record<string, string> = {
  seance: "#FF6B00",
  pack: "#6366F1",
  abonnement: "#22C55E",
};

const AVATAR_PALETTE = [
  "#FF6B00", "#6366F1", "#22C55E", "#F59E0B",
  "#EC4899", "#06B6D4", "#8B5CF6", "#EF4444",
];

function avatarColor(name: string): string {
  const code = (name.charCodeAt(0) ?? 0) + (name.charCodeAt(1) ?? 0);
  return AVATAR_PALETTE[code % AVATAR_PALETTE.length] ?? ACCENT;
}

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
        marginBottom: 10,
      }}
    />
  );
}

// ─── Client card ──────────────────────────────────────────────────────────────

function ClientCard({ client, index }: { client: Client; index: number }) {
  const initials =
    ((client.prenom?.[0] ?? "") + (client.nom?.[0] ?? "")).toUpperCase() || "?";
  const fullName = `${client.prenom ?? ""} ${client.nom ?? ""}`.trim();
  const accentColor = avatarColor(fullName);
  const offerKey = (client as Client & { offer_type?: string }).offer_type ?? "";
  const offerColor = OFFER_COLORS[offerKey] ?? "#6B7280";
  const isPending = client.invitation_status === "pending";

  const slideAnim = useRef(new Animated.Value(24)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const delay = index * 55;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 320,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, slideAnim, fadeAnim]);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        marginBottom: 10,
      }}
    >
      <Pressable
        onPress={() => router.push(`/(tabs)/coach/clients/${client.id}` as never)}
        style={({ pressed }) => ({
          backgroundColor: pressed ? "#1C1C1C" : "#141414",
          borderRadius: 18,
          borderWidth: 1,
          borderColor: pressed ? accentColor + "40" : "#1E1E1E",
          flexDirection: "row",
          alignItems: "center",
          padding: 16,
          gap: 14,
        })}
      >
        {/* Avatar */}
        <View
          style={{
            width: 50,
            height: 50,
            borderRadius: 16,
            backgroundColor: accentColor + "18",
            borderWidth: 1.5,
            borderColor: accentColor + "35",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              color: accentColor,
              fontSize: 17,
              fontWeight: "900",
              fontStyle: "italic",
              letterSpacing: -0.5,
            }}
          >
            {initials}
          </Text>
        </View>

        {/* Info */}
        <View style={{ flex: 1, gap: 3 }}>
          <Text
            style={{
              color: "#FFFFFF",
              fontWeight: "800",
              fontSize: 14,
              letterSpacing: -0.2,
            }}
          >
            {client.prenom} {client.nom}
          </Text>
          <Text
            style={{ color: "#6B7280", fontSize: 12 }}
            numberOfLines={1}
          >
            {client.email}
          </Text>
          {offerKey ? (
            <View
              style={{
                alignSelf: "flex-start",
                backgroundColor: offerColor + "15",
                borderWidth: 1,
                borderColor: offerColor + "35",
                borderRadius: 6,
                paddingHorizontal: 8,
                paddingVertical: 2,
                marginTop: 3,
              }}
            >
              <Text
                style={{
                  color: offerColor,
                  fontSize: 10,
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                {offerKey}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Right side: pending badge OR arrow */}
        {isPending ? (
          <View
            style={{
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
            }}
          >
            <View
              style={{
                backgroundColor: "rgba(251,191,36,0.12)",
                borderRadius: 8,
                borderWidth: 1,
                borderColor: "rgba(251,191,36,0.3)",
                paddingHorizontal: 8,
                paddingVertical: 5,
                alignItems: "center",
                gap: 3,
              }}
            >
              <Ionicons name="time-outline" size={13} color="#FBBF24" />
              <Text
                style={{
                  color: "#FBBF24",
                  fontSize: 9,
                  fontWeight: "800",
                  textTransform: "uppercase",
                  letterSpacing: 0.3,
                }}
              >
                En attente
              </Text>
            </View>
          </View>
        ) : (
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: "#1E1E1E",
              borderWidth: 1,
              borderColor: "#2A2A2A",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="arrow-forward" size={12} color="#4B5563" />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ClientsScreen() {
  const { clients, isLoading, error, refetch } = useClients();
  const { profile } = useAuth();
  const coach = profile as CoachProfile | null;
  const tarifs = coach?.offres_tarifs ?? {};
  const isStripeReady = coach?.stripe_onboarding_complete ?? false;
  const [search, setSearch] = useState("");

  // Form state
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [offerType, setOfferType] = useState<OfferType>("seance");
  const [price, setPrice] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Auto-fill price when offer type changes
  const getDefaultPrice = useCallback((type: OfferType): string => {
    const val = tarifs[type];
    return val && val > 0 ? String(val) : "";
  }, [tarifs]);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["60%", "85%"], []);

  const showToast = useCallback(
    (msg: string) => {
      setToastMsg(msg);
      Animated.sequence([
        Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(2000),
        Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(() => setToastMsg(null));
    },
    [toastOpacity]
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return clients;
    const q = search.toLowerCase();
    return clients.filter(
      (c) =>
        c.prenom.toLowerCase().includes(q) ||
        c.nom.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const openSheet = useCallback(() => {
    setPrenom("");
    setNom("");
    setEmail("");
    setTelephone("");
    setOfferType("seance");
    setPrice(getDefaultPrice("seance"));
    setFormError(null);
    sheetRef.current?.expand();
  }, [getDefaultPrice]);

  const handleCreate = useCallback(async () => {
    if (!prenom.trim() || !nom.trim() || !email.trim()) {
      setFormError("Prénom, nom et email sont requis.");
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      const parsedPrice = parseFloat(price.replace(",", "."));
      await createClient({
        prenom: prenom.trim(),
        nom: nom.trim(),
        email: email.trim(),
        telephone: telephone.trim() || undefined,
        offer_type: offerType,
        amount: isNaN(parsedPrice) || parsedPrice <= 0 ? undefined : parsedPrice,
      });
      sheetRef.current?.close();
      refetch();
      showToast("Invitation envoyée ✓");
    } catch (err) {
      const msg = (err as { message?: string })?.message ?? "";
      if (msg.toLowerCase().includes("email") && msg.toLowerCase().includes("existe")) {
        setFormError("Cet email est déjà associé à un compte. Utilisez une adresse différente.");
      } else {
        setFormError(msg || "Impossible d'ajouter le client.");
      }
    } finally {
      setIsSaving(false);
    }
  }, [prenom, nom, email, telephone, offerType, price, refetch, showToast]);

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
              CLIENTS
            </Text>
          </View>

          {!isLoading && clients.length > 0 && (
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
                {clients.length}
              </Text>
            </View>
          )}
        </View>

        {/* Search bar */}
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
            placeholder="Rechercher un client…"
            placeholderTextColor="#383838"
            style={{ flex: 1, color: "#FFFFFF", fontSize: 13, fontWeight: "500" }}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} hitSlop={10}>
              <Ionicons name="close-circle" size={16} color="#4B5563" />
            </Pressable>
          )}
        </View>
      </View>

      {/* ─── Stripe banner ───────────────────────────────────────────────── */}
      {!isStripeReady && (
        <Pressable
          onPress={() => router.push("/(tabs)/coach/settings")}
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "rgba(245,158,11,0.08)",
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: "rgba(245,158,11,0.2)",
            paddingHorizontal: 24,
            paddingVertical: 12,
            gap: 10,
          }}
        >
          <Ionicons name="card-outline" size={18} color="#F59E0B" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#F59E0B", fontWeight: "700", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.3 }}>
              Stripe non configuré
            </Text>
            <Text style={{ color: "#9CA3AF", fontSize: 11, marginTop: 2 }}>
              Configurez votre compte Stripe pour inviter des clients →
            </Text>
          </View>
        </Pressable>
      )}

      {/* ─── Content ─────────────────────────────────────────────────────── */}
      {error ? (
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
            style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 15, marginBottom: 8 }}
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
            onPress={refetch}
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
      ) : isLoading ? (
        <View style={{ paddingHorizontal: 24 }}>
          <Skeleton h={82} />
          <Skeleton h={82} />
          <Skeleton h={82} />
          <Skeleton h={82} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <ClientCard client={item} index={index} />
          )}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 4,
            paddingBottom: 110,
          }}
          refreshing={false}
          onRefresh={refetch}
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
                <Ionicons name="people-outline" size={28} color="#4B5563" />
              </View>
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "700",
                  fontSize: 15,
                  marginBottom: 6,
                }}
              >
                {search.trim() ? "Aucun résultat" : "Aucun client"}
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
                  ? `Aucun client ne correspond à "${search}"`
                  : "Invitez votre premier client avec le bouton +"}
              </Text>
            </View>
          }
        />
      )}

      {/* ─── FAB ─────────────────────────────────────────────────────────── */}
      <Pressable
        onPress={isStripeReady ? openSheet : () => router.push("/(tabs)/coach/settings")}
        hitSlop={8}
        style={{
          position: "absolute",
          bottom: 28,
          right: 24,
          width: 52,
          height: 52,
          borderRadius: 16,
          backgroundColor: isStripeReady ? ACCENT : "#2A2A2A",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: isStripeReady ? ACCENT : "transparent",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: isStripeReady ? 0.5 : 0,
          shadowRadius: 18,
          elevation: isStripeReady ? 12 : 0,
          borderWidth: isStripeReady ? 0 : 1,
          borderColor: "#3A3A3A",
        }}
      >
        <Ionicons name={isStripeReady ? "person-add-outline" : "lock-closed-outline"} size={22} color={isStripeReady ? "#FFFFFF" : "#6B7280"} />
      </Pressable>

      {/* ─── Toast ───────────────────────────────────────────────────────── */}
      {toastMsg ? (
        <Animated.View
          style={{
            position: "absolute",
            bottom: 100,
            left: 24,
            right: 24,
            opacity: toastOpacity,
            backgroundColor: "#111111",
            borderWidth: 1,
            borderColor: "#22C55E35",
            borderRadius: 14,
            paddingHorizontal: 16,
            paddingVertical: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: "#22C55E18",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="checkmark" size={16} color="#22C55E" />
          </View>
          <Text style={{ color: "#FFFFFF", fontWeight: "600", fontSize: 13, flex: 1 }}>
            {toastMsg}
          </Text>
        </Animated.View>
      ) : null}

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
              style={{ width: 3, height: 22, backgroundColor: ACCENT, borderRadius: 2 }}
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
              INVITER UN CLIENT
            </Text>
          </View>

          {/* Error */}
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

          {/* Prénom + Nom side by side */}
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={sheetLabel}>Prénom *</Text>
              <TextInput
                value={prenom}
                onChangeText={setPrenom}
                placeholder="Marie"
                placeholderTextColor="#333333"
                style={sheetInput}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={sheetLabel}>Nom *</Text>
              <TextInput
                value={nom}
                onChangeText={setNom}
                placeholder="Martin"
                placeholderTextColor="#333333"
                style={sheetInput}
              />
            </View>
          </View>

          {/* Email */}
          <View style={{ marginBottom: 14 }}>
            <Text style={sheetLabel}>Email *</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="marie@email.com"
              placeholderTextColor="#333333"
              keyboardType="email-address"
              autoCapitalize="none"
              style={sheetInput}
            />
          </View>

          {/* Téléphone */}
          <View style={{ marginBottom: 20 }}>
            <Text style={sheetLabel}>Téléphone</Text>
            <TextInput
              value={telephone}
              onChangeText={setTelephone}
              placeholder="06 12 34 56 78"
              placeholderTextColor="#333333"
              keyboardType="phone-pad"
              style={sheetInput}
            />
          </View>

          {/* Type d'offre */}
          <View style={{ marginBottom: 14 }}>
            <Text style={sheetLabel}>Type d'offre</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              {OFFER_TYPES.map((o) => {
                const active = offerType === o.value;
                const oc = OFFER_COLORS[o.value] ?? "#6B7280";
                const defaultVal = tarifs[o.value];
                const priceStr = defaultVal && defaultVal > 0
                  ? `${defaultVal}€${o.suffix}`
                  : "—";
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => {
                      setOfferType(o.value);
                      setPrice(getDefaultPrice(o.value));
                    }}
                    style={{
                      flex: 1,
                      borderRadius: 12,
                      paddingVertical: 10,
                      paddingHorizontal: 4,
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: active ? oc + "55" : "#242424",
                      backgroundColor: active ? oc + "12" : "#161616",
                      gap: 4,
                    }}
                  >
                    <Text
                      style={{
                        color: active ? oc : "#6B7280",
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      {o.label}
                    </Text>
                    <Text
                      style={{
                        color: active ? oc : "#4B5563",
                        fontSize: 11,
                        fontWeight: "600",
                      }}
                    >
                      {priceStr}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Prix personnalisé */}
          <View style={{ marginBottom: 24 }}>
            <Text style={sheetLabel}>Prix (€)</Text>
            <View style={{ position: "relative" }}>
              <TextInput
                value={price}
                onChangeText={setPrice}
                placeholder={`Tarif par défaut`}
                placeholderTextColor="#333333"
                keyboardType="decimal-pad"
                style={[sheetInput, { paddingRight: 40 }]}
              />
              <View
                style={{
                  position: "absolute",
                  right: 14,
                  top: 0,
                  bottom: 0,
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: "#4B5563", fontSize: 14, fontWeight: "700" }}>€</Text>
              </View>
            </View>
            {tarifs[offerType] ? (
              <Text style={{ color: "#4B5563", fontSize: 11, marginTop: 5 }}>
                Tarif configuré : {tarifs[offerType]}€{OFFER_TYPES.find(o => o.value === offerType)?.suffix ?? ""}
              </Text>
            ) : (
              <Text style={{ color: "#4B5563", fontSize: 11, marginTop: 5 }}>
                Aucun tarif configuré pour ce type — définissez-en un dans votre profil.
              </Text>
            )}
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
                ENVOYER L'INVITATION
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}

// ─── Shared sheet styles ──────────────────────────────────────────────────────

const sheetLabel = {
  color: "#6B7280",
  fontSize: 11,
  fontWeight: "700" as const,
  textTransform: "uppercase" as const,
  letterSpacing: 1,
  marginBottom: 8,
};

const sheetInput = {
  backgroundColor: "#141414",
  borderRadius: 12,
  paddingHorizontal: 14,
  paddingVertical: 14,
  color: "#FFFFFF",
  fontSize: 14,
  fontWeight: "500" as const,
  borderWidth: 1,
  borderColor: "#222222",
} as const;
