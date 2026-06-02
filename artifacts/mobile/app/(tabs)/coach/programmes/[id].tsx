import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { fetchClients } from "@/lib/clients-api";
import {
  createSeance,
  deleteProgramme,
  fetchProgrammeDetail,
  planifierSeance,
  updateProgramme,
} from "@/lib/programs-api";
import { addParticipant } from "@/lib/sessions-api";
import type { Client, ProgrammeDetail, SeanceDetail } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDateFR(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toTimeString(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${min}`;
}

// ─── Cross-platform date/time field ──────────────────────────────────────────

function DateTimeField({
  label,
  value,
  mode,
  minimumDate,
  onChange,
}: {
  label: string;
  value: Date;
  mode: "date" | "time";
  minimumDate?: Date;
  onChange: (d: Date) => void;
}) {
  const [open, setOpen] = useState(false);
  const [webText, setWebText] = useState(
    mode === "date" ? toDateString(value) : toTimeString(value)
  );

  const display =
    mode === "date"
      ? value.toLocaleDateString("fr-FR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : toTimeString(value);

  const handleWebBlur = () => {
    if (mode === "date") {
      const parsed = new Date(webText + "T00:00:00");
      if (!isNaN(parsed.getTime())) onChange(parsed);
    } else {
      const parts = webText.split(":");
      const h = parseInt(parts[0] ?? "0", 10);
      const m = parseInt(parts[1] ?? "0", 10);
      if (!isNaN(h) && !isNaN(m)) {
        const d = new Date(value);
        d.setHours(h, m, 0, 0);
        onChange(d);
      }
    }
  };

  if (Platform.OS === "web") {
    return (
      <View className="mb-4">
        <Text className="text-gray-400 text-xs mb-2">{label}</Text>
        <TextInput
          value={webText}
          onChangeText={setWebText}
          onBlur={handleWebBlur}
          placeholder={mode === "date" ? "AAAA-MM-JJ" : "HH:MM"}
          placeholderTextColor="#6B7280"
          style={{
            backgroundColor: "#2D2D2D",
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 12,
            color: "#fff",
            fontSize: 14,
            borderWidth: 1,
            borderColor: "#3D3D3D",
          }}
        />
      </View>
    );
  }

  return (
    <View className="mb-4">
      <Text className="text-gray-400 text-xs mb-2">{label}</Text>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        className={`bg-[#2D2D2D] border rounded-xl px-4 py-3 ${
          open ? "border-primary" : "border-[#3D3D3D]"
        }`}
      >
        <Text className="text-white text-sm">{display}</Text>
      </Pressable>
      {open && (
        <DateTimePicker
          value={value}
          mode={mode}
          display={Platform.OS === "ios" ? (mode === "date" ? "inline" : "spinner") : "default"}
          minimumDate={minimumDate}
          is24Hour
          onChange={(_event: DateTimePickerEvent, selected?: Date) => {
            if (Platform.OS === "android") setOpen(false);
            if (selected) onChange(selected);
          }}
          themeVariant="dark"
        />
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Seance row
// ---------------------------------------------------------------------------

function SeanceRow({
  seance,
  onPlanifier,
  onManageExercices,
  onInscrire,
}: {
  seance: SeanceDetail;
  onPlanifier: () => void;
  onManageExercices: () => void;
  onInscrire: () => void;
}) {
  const isPlanned = !!seance.jour_prevu && seance.jour_prevu !== "1970-01-01";
  const isDone = seance.statut === "terminee" || seance.statut === "done";
  const isMissed = seance.statut === "ratee" || seance.statut === "missed";

  const statusColor = isDone
    ? "#22C55E"
    : isMissed
    ? "#EF4444"
    : isPlanned
    ? "#FF6B00"
    : "#6B7280";

  const statusLabel = isDone
    ? "Terminée"
    : isMissed
    ? "Ratée"
    : isPlanned
    ? "Planifiée"
    : "Non planifiée";

  const exoCount = seance.exercices?.length ?? 0;

  return (
    <View className="bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      <View className="flex-row items-center">
        <View
          className="w-2.5 h-2.5 rounded-full mr-3"
          style={{ backgroundColor: statusColor }}
        />
        <View className="flex-1">
          <Text className="text-white font-semibold text-sm">{seance.titre}</Text>
          {isPlanned && seance.jour_prevu && (
            <Text className="text-gray-500 text-xs mt-0.5">
              {formatDateFR(seance.jour_prevu)}
              {seance.heure_debut
                ? `  •  ${seance.heure_debut}–${seance.heure_fin ?? "?"}`
                : ""}
            </Text>
          )}
        </View>
        <View
          className="rounded-lg px-2 py-0.5"
          style={{ backgroundColor: statusColor + "20" }}
        >
          <Text style={{ color: statusColor, fontSize: 10, fontWeight: "700" }}>
            {statusLabel}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-2 mt-3">
        <Pressable
          onPress={onManageExercices}
          className="flex-1 bg-[#2D2D2D] border border-[#3D3D3D] rounded-xl px-3 py-2 flex-row items-center"
          style={{ minHeight: 38 }}
        >
          <Text className="text-gray-400 text-xs flex-1" numberOfLines={1}>
            {exoCount > 0 ? `${exoCount} exercice${exoCount > 1 ? "s" : ""}` : "Ajouter exercices"}
          </Text>
          <Text className="text-primary text-xs">→</Text>
        </Pressable>
        {!isDone && !isMissed && (
          <Pressable
            onPress={onPlanifier}
            className="bg-primary/20 border border-primary/40 rounded-xl px-3 py-2"
          >
            <Text className="text-primary text-xs font-bold">Planifier</Text>
          </Pressable>
        )}
        {isPlanned && !isDone && !isMissed && (
          <Pressable
            onPress={onInscrire}
            className="bg-[#6366F1]/20 border border-[#6366F1]/40 rounded-xl px-3 py-2"
          >
            <Text style={{ color: "#6366F1", fontSize: 12, fontWeight: "700" }}>Inscrire</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function ProgrammeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const programmeId = Number(id);

  const [programme, setProgramme] = useState<ProgrammeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Planification state
  const [selectedSeance, setSelectedSeance] = useState<SeanceDetail | null>(null);
  const [planDate, setPlanDate] = useState(new Date());
  const [planDebut, setPlanDebut] = useState<Date>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d;
  });
  const [planFin, setPlanFin] = useState<Date>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2, 0, 0, 0);
    return d;
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Création séance state
  const [newSeanceTitre, setNewSeanceTitre] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [inscriptionSeance, setInscriptionSeance] = useState<SeanceDetail | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [addingClientId, setAddingClientId] = useState<number | null>(null);
  const [addParticipantError, setAddParticipantError] = useState<string | null>(null);
  const addingRef = useRef(false);

  const [editTitre, setEditTitre] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editClientId, setEditClientId] = useState<number | null>(null);
  const [editSearch, setEditSearch] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdatingProgramme, setIsUpdatingProgramme] = useState(false);
  const [isDeletingProgramme, setIsDeletingProgramme] = useState(false);

  const sheetRef = useRef<BottomSheet>(null);
  const createSheetRef = useRef<BottomSheet>(null);
  const inscriptionSheetRef = useRef<BottomSheet>(null);
  const programmeSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["55%", "75%"], []);
  const createSnapPoints = useMemo(() => ["50%", "70%"], []);
  const inscriptionSnapPoints = useMemo(() => ["60%", "90%"], []);
  const programmeSnapPoints = useMemo(() => ["60%", "90%"], []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchProgrammeDetail(programmeId);
      setProgramme(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, [programmeId]);

  useEffect(() => {
    load();
  }, [load]);

  const openPlanSheet = useCallback((seance: SeanceDetail) => {
    setSelectedSeance(seance);
    setSaveError(null);
    sheetRef.current?.expand();
  }, []);

  const handleSave = useCallback(async () => {
    if (!selectedSeance) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await planifierSeance(selectedSeance.id, {
        titre: selectedSeance.titre,
        jour_prevu: toDateString(planDate),
        heure_debut: toTimeString(planDebut),
        heure_fin: toTimeString(planFin),
      });
      sheetRef.current?.close();
      load();
    } catch (err) {
      setSaveError(
        (err as { message?: string })?.message ?? "Erreur lors de la planification."
      );
    } finally {
      setIsSaving(false);
    }
  }, [selectedSeance, planDate, planDebut, planFin, load]);

  const openCreateSheet = useCallback(() => {
    setNewSeanceTitre("");
    setCreateError(null);
    createSheetRef.current?.expand();
  }, []);

  const handleCreateSeance = useCallback(async () => {
    if (!newSeanceTitre.trim()) {
      setCreateError("Le titre est requis.");
      return;
    }
    setIsCreating(true);
    setCreateError(null);
    try {
      await createSeance({ titre: newSeanceTitre.trim(), programme: programmeId });
      createSheetRef.current?.close();
      load();
    } catch (err) {
      setCreateError(
        (err as { message?: string })?.message ?? "Erreur lors de la création."
      );
    } finally {
      setIsCreating(false);
    }
  }, [newSeanceTitre, programmeId, load]);

  const openInscription = useCallback(async (seance: SeanceDetail) => {
    setInscriptionSeance(seance);
    setClientSearch("");
    setAddParticipantError(null);
    if (clients.length === 0) {
      try {
        const data = await fetchClients();
        setClients(data);
      } catch { /* ignore */ }
    }
    inscriptionSheetRef.current?.expand();
  }, [clients]);

  const handleAddParticipant = useCallback(async (client: Client) => {
    if (!inscriptionSeance || addingRef.current) return;
    addingRef.current = true;
    setAddingClientId(client.id);
    setAddParticipantError(null);
    try {
      await addParticipant(inscriptionSeance.id, client.id);
      inscriptionSheetRef.current?.close();
    } catch (err) {
      setAddParticipantError(
        (err as { message?: string })?.message ?? "Impossible d'ajouter le participant."
      );
    } finally {
      addingRef.current = false;
      setAddingClientId(null);
    }
  }, [inscriptionSeance]);

  const openProgrammeSheet = useCallback(async () => {
    if (!programme) return;
    setEditTitre(programme.titre ?? "");
    setEditDescription(programme.description ?? "");
    setEditClientId(programme.athlete?.id ?? null);
    setEditSearch("");
    setEditError(null);
    if (clients.length === 0) {
      try {
        const data = await fetchClients();
        setClients(data);
      } catch {
        /* ignore */
      }
    }
    programmeSheetRef.current?.expand();
  }, [programme, clients]);

  const handleUpdateProgramme = useCallback(async () => {
    if (!programme) return;
    if (!editTitre.trim()) {
      setEditError("Le titre est requis.");
      return;
    }
    setIsUpdatingProgramme(true);
    setEditError(null);
    try {
      await updateProgramme(programme.id, {
        titre: editTitre.trim(),
        description: editDescription.trim() || undefined,
        athlete: editClientId,
      });
      programmeSheetRef.current?.close();
      load();
    } catch (err) {
      setEditError(
        (err as { message?: string })?.message ?? "Impossible de mettre à jour."
      );
    } finally {
      setIsUpdatingProgramme(false);
    }
  }, [programme, editTitre, editDescription, editClientId, load]);

  const handleDeleteProgramme = useCallback(() => {
    if (!programme || isDeletingProgramme) return;
    Alert.alert(
      "Supprimer le programme",
      "Toutes les séances associées seront supprimées.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            setIsDeletingProgramme(true);
            try {
              await deleteProgramme(programme.id);
              router.push("/(tabs)/coach/programmes" as never);
            } catch (err) {
              setEditError(
                (err as { message?: string })?.message ?? "Suppression impossible."
              );
            } finally {
              setIsDeletingProgramme(false);
            }
          },
        },
      ]
    );
  }, [programme, isDeletingProgramme]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.prenom?.toLowerCase().includes(q) ||
        c.nom?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  const filteredEditClients = useMemo(() => {
    const q = editSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.prenom?.toLowerCase().includes(q) ||
        c.nom?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
    );
  }, [clients, editSearch]);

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
      <View className="flex-row items-center px-6 pt-6 pb-4">
        <Pressable
          onPress={() => router.push("/(tabs)/coach/programmes" as never)}
          className="mr-4"
          hitSlop={12}
        >
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <Text
          className="text-white font-black italic uppercase tracking-tighter text-2xl flex-1"
          numberOfLines={1}
        >
          {programme?.titre ?? "PROGRAMME"}
        </Text>
        {programme && (
          <Pressable onPress={openProgrammeSheet} hitSlop={10}>
            <Ionicons name="create-outline" size={20} color="#FF6B00" />
          </Pressable>
        )}
      </View>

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
          <Pressable onPress={load} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={programme?.seances ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <SeanceRow
              seance={item}
              onPlanifier={() => openPlanSheet(item)}
              onManageExercices={() =>
                router.push(`/(tabs)/coach/seances/${item.id}` as never)
              }
              onInscrire={() => openInscription(item)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          ListHeaderComponent={
            programme ? (
              <View className="mb-4">
                {programme.description ? (
                  <Text className="text-gray-400 text-sm mb-3">
                    {programme.description}
                  </Text>
                ) : null}
                {programme.athlete && (
                  <View className="flex-row items-center bg-card border border-border rounded-xl px-3 py-2 mb-4">
                    <View className="w-8 h-8 rounded-full bg-primary/20 items-center justify-center mr-2">
                      <Text className="text-primary font-black text-xs">
                        {(programme.athlete.prenom?.[0] ?? "").toUpperCase()}
                        {(programme.athlete.nom?.[0] ?? "").toUpperCase()}
                      </Text>
                    </View>
                    <Text className="text-white text-sm font-semibold">
                      {programme.athlete.prenom} {programme.athlete.nom}
                    </Text>
                  </View>
                )}
                <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
                  SÉANCES ({programme.seances?.length ?? 0})
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-4xl mb-3">📅</Text>
              <Text className="text-gray-400 text-sm">
                Aucune séance dans ce programme
              </Text>
            </View>
          }
        />
      )}

      {/* FAB: créer une séance */}
      {!isLoading && !error && (
        <Pressable
          onPress={openCreateSheet}
          style={{ position: "absolute", bottom: 24, right: 24 }}
          className="w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg"
        >
          <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>
            +
          </Text>
        </Pressable>
      )}

      {/* Création séance BottomSheet */}
      <BottomSheet
        ref={createSheetRef}
        index={-1}
        snapPoints={createSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-5">
            NOUVELLE SÉANCE
          </Text>

          {createError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{createError}</Text>
            </View>
          )}

          <View className="mb-5">
            <Text className="text-gray-400 text-xs mb-1.5">Titre *</Text>
            <BottomSheetTextInput
              value={newSeanceTitre}
              onChangeText={setNewSeanceTitre}
              placeholder="ex: Séance Push J1"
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

          <Pressable
            onPress={handleCreateSeance}
            disabled={isCreating}
            className={`bg-primary rounded-xl py-4 items-center ${isCreating ? "opacity-60" : ""}`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isCreating ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                Créer la séance
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Planification BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
            PLANIFIER LA SÉANCE
          </Text>
          {selectedSeance && (
            <Text className="text-gray-400 text-sm mb-5">
              {selectedSeance.titre}
            </Text>
          )}

          {saveError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{saveError}</Text>
            </View>
          )}

          <DateTimeField
            label="Date"
            value={planDate}
            mode="date"
            minimumDate={new Date()}
            onChange={setPlanDate}
          />

          <DateTimeField
            label="Heure de début"
            value={planDebut}
            mode="time"
            onChange={setPlanDebut}
          />

          <DateTimeField
            label="Heure de fin"
            value={planFin}
            mode="time"
            onChange={setPlanFin}
          />

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            className={`bg-primary rounded-xl py-4 items-center ${isSaving ? "opacity-60" : ""}`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                Confirmer la planification
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Inscription BottomSheet */}
      <BottomSheet
        ref={inscriptionSheetRef}
        index={-1}
        snapPoints={inscriptionSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <View style={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 4 }}>
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
            INSCRIRE UN CLIENT
          </Text>
          {inscriptionSeance && (
            <Text className="text-gray-500 text-sm mb-4">{inscriptionSeance.titre}</Text>
          )}
          {addParticipantError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-3">
              <Text className="text-red-400 text-sm">{addParticipantError}</Text>
            </View>
          )}
          <TextInput
            value={clientSearch}
            onChangeText={setClientSearch}
            placeholder="Rechercher un client…"
            placeholderTextColor="#6B7280"
            style={{
              backgroundColor: "#2D2D2D",
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
              color: "#fff",
              fontSize: 14,
              borderWidth: 1,
              borderColor: "#3D3D3D",
              marginBottom: 12,
            }}
          />
        </View>
        <BottomSheetFlatList
          data={filteredClients}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          renderItem={({ item }) => {
            const fullName = `${item.prenom ?? ""} ${item.nom ?? ""}`.trim();
            const initials = ((item.prenom?.[0] ?? "") + (item.nom?.[0] ?? "")).toUpperCase() || "?";
            const isThisLoading = addingClientId === item.id;
            const isAnyLoading = addingClientId !== null;
            return (
              <Pressable
                onPress={() => !isAnyLoading && handleAddParticipant(item)}
                disabled={isAnyLoading}
                style={{ opacity: isAnyLoading && !isThisLoading ? 0.4 : 1 }}
                className="flex-row items-center bg-[#2D2D2D] border border-[#3D3D3D] rounded-xl px-4 py-3 mb-2"
              >
                <View className="w-9 h-9 rounded-xl bg-primary/20 items-center justify-center mr-3">
                  <Text className="text-primary text-xs font-black">{initials}</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-white text-sm font-semibold">{fullName}</Text>
                  <Text className="text-gray-500 text-xs mt-0.5">{item.email}</Text>
                </View>
                {isThisLoading ? (
                  <ActivityIndicator size="small" color="#FF6B00" />
                ) : (
                  <Text className="text-primary text-sm font-bold">+</Text>
                )}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View className="items-center py-8">
              <Text className="text-gray-500 text-sm">
                {clients.length === 0 ? "Chargement…" : "Aucun client trouvé"}
              </Text>
            </View>
          }
        />
      </BottomSheet>

      {/* Modifier programme BottomSheet */}
      <BottomSheet
        ref={programmeSheetRef}
        index={-1}
        snapPoints={programmeSnapPoints}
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
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-5">
            MODIFIER LE PROGRAMME
          </Text>

          {editError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{editError}</Text>
            </View>
          )}

          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Titre *</Text>
            <TextInput
              value={editTitre}
              onChangeText={setEditTitre}
              placeholder="Titre du programme"
              placeholderTextColor="#6B7280"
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

          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Description</Text>
            <TextInput
              value={editDescription}
              onChangeText={setEditDescription}
              placeholder="Description"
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

          <Text className="text-gray-400 text-xs mb-2">Athlète assigné</Text>
          <View style={{ marginBottom: 10 }}>
            <TextInput
              value={editSearch}
              onChangeText={setEditSearch}
              placeholder="Rechercher un client…"
              placeholderTextColor="#6B7280"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
                marginBottom: 8,
              }}
            />
            <Pressable
              onPress={() => setEditClientId(null)}
              className="flex-row items-center bg-card border border-border rounded-xl px-3 py-2 mb-2"
            >
              <Text className="text-gray-400 text-sm">Aucun athlète</Text>
              {editClientId === null && (
                <Ionicons name="checkmark" size={16} color="#FF6B00" style={{ marginLeft: "auto" }} />
              )}
            </Pressable>
            {filteredEditClients.map((client) => (
              <Pressable
                key={client.id}
                onPress={() => setEditClientId(client.id)}
                className="flex-row items-center bg-card border border-border rounded-xl px-3 py-2 mb-2"
              >
                <Text className="text-white text-sm flex-1">
                  {client.prenom} {client.nom}
                </Text>
                {editClientId === client.id && (
                  <Ionicons name="checkmark" size={16} color="#FF6B00" />
                )}
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={handleUpdateProgramme}
            disabled={isUpdatingProgramme || isDeletingProgramme}
            className={`bg-primary rounded-xl py-4 items-center ${isUpdatingProgramme || isDeletingProgramme ? "opacity-60" : ""}`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isUpdatingProgramme ? (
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
            onPress={handleDeleteProgramme}
            disabled={isUpdatingProgramme || isDeletingProgramme}
            className={`border border-red-700/40 rounded-xl py-4 items-center mt-3 ${isUpdatingProgramme || isDeletingProgramme ? "opacity-60" : ""}`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isDeletingProgramme ? (
              <ActivityIndicator color="#EF4444" />
            ) : (
              <Text
                className="text-red-400 font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                Supprimer le programme
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
