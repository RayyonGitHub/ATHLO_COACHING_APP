import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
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
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchClients } from "@/lib/clients-api";
import { createProgramme, fetchProgrammes } from "@/lib/programs-api";
import type { Client, Programme } from "@/lib/types";

// ---------------------------------------------------------------------------
// Programme card
// ---------------------------------------------------------------------------

function ProgrammeCard({ item, onPress }: { item: Programme; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className="bg-card border border-border rounded-2xl p-4 mb-3"
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1 mr-3">
          <Text className="text-white font-black italic uppercase tracking-tighter text-base">
            {item.titre}
          </Text>
          {item.description ? (
            <Text className="text-gray-500 text-xs mt-1" numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>
        <Text className="text-primary text-lg">→</Text>
      </View>
      <View className="flex-row gap-3 mt-3">
        {item.duree_semaines != null && (
          <View className="bg-[#2D2D2D] rounded-lg px-2.5 py-1">
            <Text className="text-gray-400 text-xs">{item.duree_semaines} sem.</Text>
          </View>
        )}
        {item.seances_par_semaine != null && (
          <View className="bg-[#2D2D2D] rounded-lg px-2.5 py-1">
            <Text className="text-gray-400 text-xs">
              {item.seances_par_semaine}×/sem
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Client selector inside sheet
// ---------------------------------------------------------------------------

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
      <Text className="text-gray-400 text-xs mb-2">Assigner à un athlète</Text>
      <Pressable
        onPress={() => onSelect(null)}
        className={`px-3 py-2 rounded-xl border mb-1.5 ${
          selected === null
            ? "bg-primary/10 border-primary"
            : "bg-[#2D2D2D] border-[#3D3D3D]"
        }`}
      >
        <Text
          className={`text-sm font-semibold ${
            selected === null ? "text-primary" : "text-gray-400"
          }`}
        >
          Aucun athlète
        </Text>
      </Pressable>
      {clients.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => onSelect(c.id)}
          className={`flex-row items-center px-3 py-2.5 rounded-xl border mb-1.5 ${
            selected === c.id
              ? "bg-primary/10 border-primary"
              : "bg-[#2D2D2D] border-[#3D3D3D]"
          }`}
        >
          <View className="w-7 h-7 rounded-full bg-[#3D3D3D] items-center justify-center mr-2">
            <Text className="text-white text-xs font-black">
              {(c.prenom?.[0] ?? "").toUpperCase()}
              {(c.nom?.[0] ?? "").toUpperCase()}
            </Text>
          </View>
          <Text
            className={`text-sm font-semibold flex-1 ${
              selected === c.id ? "text-primary" : "text-white"
            }`}
          >
            {c.prenom} {c.nom}
          </Text>
          {selected === c.id && (
            <Text className="text-primary text-xs ml-1">✓</Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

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
        client_id: selectedClient ?? undefined,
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

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 pt-6 pb-3 flex-row items-center justify-between">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          PROGRAMMES
        </Text>
      </View>

      {/* List */}
      {isLoading ? (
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
            onPress={() => load()}
            className="bg-primary rounded-xl px-6 py-2"
          >
            <Text className="text-white font-black text-xs uppercase">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={programmes}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ProgrammeCard
              item={item}
              onPress={() =>
                router.push(`/(tabs)/coach/programmes/${item.id}` as never)
              }
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load(true);
          }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">📋</Text>
              <Text className="text-white font-semibold mb-1">
                Aucun programme
              </Text>
              <Text className="text-gray-500 text-sm text-center">
                Créez votre premier programme d'entraînement
              </Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={openSheet}
        style={{ position: "absolute", bottom: 24, right: 24 }}
        className="w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg"
      >
        <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>
          +
        </Text>
      </Pressable>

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
            NOUVEAU PROGRAMME
          </Text>

          {formError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{formError}</Text>
            </View>
          )}

          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Titre *</Text>
            <TextInput
              value={titre}
              onChangeText={setTitre}
              placeholder="ex: PPL 12 semaines"
              placeholderTextColor="#6B7280"
              autoCapitalize="sentences"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
              }}
            />
          </View>

          <View className="mb-5">
            <Text className="text-gray-400 text-xs mb-1.5">Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Décrivez l'objectif du programme…"
              placeholderTextColor="#6B7280"
              multiline
              numberOfLines={3}
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
                minHeight: 80,
                textAlignVertical: "top",
              }}
            />
          </View>

          <View className="mb-6">
            <ClientSelector
              clients={clients}
              selected={selectedClient}
              onSelect={setSelectedClient}
            />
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
                CRÉER LE PROGRAMME
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
