import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import React, {
  useCallback,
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
import { createClient } from "@/lib/clients-api";
import type { Client, OfferType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const OFFER_TYPES: { value: OfferType; label: string }[] = [
  { value: "seance", label: "Séance" },
  { value: "pack", label: "Pack" },
  { value: "abonnement", label: "Abonnement" },
];

// ---------------------------------------------------------------------------
// Client row
// ---------------------------------------------------------------------------

function ClientRow({ client }: { client: Client }) {
  const initials =
    ((client.prenom?.[0] ?? "") + (client.nom?.[0] ?? "")).toUpperCase() || "?";

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/coach/clients/${client.id}`)}
      className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-2"
    >
      <View className="w-10 h-10 rounded-full bg-primary/20 items-center justify-center mr-3">
        <Text className="text-primary font-black text-sm">{initials}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">
          {client.prenom} {client.nom}
        </Text>
        <Text className="text-gray-500 text-xs mt-0.5">{client.email}</Text>
        {client.telephone ? (
          <Text className="text-gray-600 text-xs">{client.telephone}</Text>
        ) : null}
      </View>
      <Text className="text-gray-600 text-xl">›</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function ClientsScreen() {
  const { clients, isLoading, error, refetch } = useClients();
  const [search, setSearch] = useState("");

  // Form state
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [offerType, setOfferType] = useState<OfferType>("seance");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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
    setFormError(null);
    sheetRef.current?.expand();
  }, []);

  const handleCreate = useCallback(async () => {
    if (!prenom.trim() || !nom.trim() || !email.trim()) {
      setFormError("Prénom, nom et email sont requis.");
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      await createClient({
        prenom: prenom.trim(),
        nom: nom.trim(),
        email: email.trim(),
        telephone: telephone.trim() || undefined,
        offer_type: offerType,
      });
      sheetRef.current?.close();
      refetch();
      showToast("Invitation envoyée ✓");
    } catch (err) {
      const msg = (err as { message?: string })?.message ?? "";
      // Backend explicitly says email is taken — give a targeted hint
      if (msg.toLowerCase().includes("email") && msg.toLowerCase().includes("existe")) {
        setFormError("Cet email est déjà associé à un compte. Utilisez une adresse différente.");
      } else {
        setFormError(msg || "Impossible d'ajouter le client.");
      }
    } finally {
      setIsSaving(false);
    }
  }, [prenom, nom, email, telephone, offerType, refetch, showToast]);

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
          MES CLIENTS
        </Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher un client…"
          placeholderTextColor="#6B7280"
          style={{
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
      </View>

      {error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={refetch} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <ClientRow client={item} />}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 4,
            paddingBottom: 100,
          }}
          refreshing={isLoading}
          onRefresh={refetch}
          ListEmptyComponent={
            !isLoading ? (
              <View className="items-center py-16">
                <Text className="text-5xl mb-4">👤</Text>
                <Text className="text-white font-semibold mb-1">
                  {search ? "Aucun résultat" : "Aucun client"}
                </Text>
                <Text className="text-gray-500 text-sm text-center">
                  {search
                    ? "Essayez un autre nom ou email"
                    : "Invitez votre premier client avec le bouton +"}
                </Text>
              </View>
            ) : null
          }
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={openSheet}
        style={{ position: "absolute", bottom: 24, right: 24 }}
        className="w-14 h-14 rounded-full bg-primary items-center justify-center"
        hitSlop={8}
      >
        <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>
          +
        </Text>
      </Pressable>

      {/* Toast */}
      {toastMsg ? (
        <Animated.View
          style={{
            position: "absolute",
            bottom: 100,
            left: 24,
            right: 24,
            opacity: toastOpacity,
          }}
          className="bg-[#22C55E] rounded-xl px-4 py-3 items-center"
        >
          <Text className="text-white font-semibold text-sm">{toastMsg}</Text>
        </Animated.View>
      ) : null}

      {/* Creation BottomSheet */}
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
          <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-6">
            INVITER UN CLIENT
          </Text>

          {formError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{formError}</Text>
            </View>
          )}

          {/* Prénom */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Prénom *</Text>
            <TextInput
              value={prenom}
              onChangeText={setPrenom}
              placeholder="ex: Marie"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          {/* Nom */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Nom *</Text>
            <TextInput
              value={nom}
              onChangeText={setNom}
              placeholder="ex: Martin"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          {/* Email */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Email *</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="ex: marie@email.com"
              placeholderTextColor="#6B7280"
              keyboardType="email-address"
              autoCapitalize="none"
              style={inputStyle}
            />
          </View>

          {/* Téléphone */}
          <View className="mb-4">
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

          {/* Type d'offre */}
          <View className="mb-6">
            <Text className="text-gray-400 text-xs mb-2">Type d'offre</Text>
            <View className="flex-row gap-2">
              {OFFER_TYPES.map((o) => {
                const active = offerType === o.value;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => setOfferType(o.value)}
                    className="flex-1 rounded-xl py-2.5 border items-center"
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

          <Pressable
            onPress={handleCreate}
            disabled={isSaving}
            className={`bg-primary rounded-xl py-4 items-center ${isSaving ? "opacity-60" : ""}`}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                ENVOYER L'INVITATION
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
