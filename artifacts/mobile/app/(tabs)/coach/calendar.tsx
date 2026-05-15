import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { CalendarList } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSessions } from "@/hooks/useSessions";
import {
  createIndisponibilite,
  createSeance,
  deleteSeance,
  removeParticipant,
  updateSeance,
} from "@/lib/sessions-api";
import type {
  CalendarEvent,
  Indisponibilite,
  Inscription,
  SeanceType,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TODAY = new Date().toISOString().split("T")[0];

const EVENT_TYPE_COLOR: Record<SeanceType, string> = {
  individuelle: "#FF6B00",
  collective: "#3B82F6",
  indisponibilite: "#6B7280",
  conge: "#EF4444",
};

const EVENT_TYPE_LABEL: Record<SeanceType, string> = {
  individuelle: "Individuelle",
  collective: "Collective",
  indisponibilite: "Indispo",
  conge: "Congé",
};

const SEANCE_TYPES: { value: SeanceType; label: string; color: string }[] = [
  { value: "individuelle", label: "Individuelle", color: "#FF6B00" },
  { value: "collective", label: "Collective", color: "#3B82F6" },
  { value: "indisponibilite", label: "Indispo", color: "#6B7280" },
  { value: "conge", label: "Congé", color: "#EF4444" },
];

const INSCRIPTION_LABEL: Record<string, string> = {
  CONFIRME: "Confirmé",
  ATTENTE: "En attente",
  ANNULE: "Annulé",
  PRESENT: "Présent",
  ABSENT: "Absent",
};
const INSCRIPTION_COLOR: Record<string, string> = {
  CONFIRME: "#22C55E",
  ATTENTE: "#FF6B00",
  ANNULE: "#EF4444",
  PRESENT: "#22C55E",
  ABSENT: "#6B7280",
};

const CALENDAR_THEME = {
  backgroundColor: "#121212",
  calendarBackground: "#121212",
  textSectionTitleColor: "#6B7280",
  selectedDayBackgroundColor: "#FF6B00",
  selectedDayTextColor: "#ffffff",
  todayTextColor: "#FF6B00",
  todayBackgroundColor: "transparent",
  dayTextColor: "#E5E7EB",
  textDisabledColor: "#374151",
  dotColor: "#FF6B00",
  selectedDotColor: "#ffffff",
  arrowColor: "#FF6B00",
  disabledArrowColor: "#374151",
  monthTextColor: "#ffffff",
  indicatorColor: "#FF6B00",
  textMonthFontWeight: "700" as const,
  textDayFontSize: 14,
  textMonthFontSize: 15,
  textDayHeaderFontSize: 11,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

function formatDayFR(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function eventDay(evt: CalendarEvent): string {
  return evt.start.split("T")[0];
}

function eventTime(evt: CalendarEvent): string | null {
  const startParts = evt.start.split("T");
  if (startParts.length < 2) return null;
  const start = startParts[1].slice(0, 5);
  const endParts = evt.end?.split("T");
  const end = endParts && endParts.length > 1 ? endParts[1].slice(0, 5) : null;
  return end ? `${start} – ${end}` : start;
}

type PickerField = "date" | "debut" | "fin";

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

type DayItem =
  | { kind: "event"; data: CalendarEvent }
  | { kind: "indispo"; data: Indisponibilite };

function DayEventRow({
  item,
  onPress,
}: {
  item: DayItem;
  onPress: () => void;
}) {
  let type: SeanceType;
  let titre: string;
  let time: string | null;

  if (item.kind === "event") {
    type = item.data.type as SeanceType;
    titre = item.data.title;
    time = eventTime(item.data);
  } else {
    type = item.data.est_conge ? "conge" : "indisponibilite";
    titre = item.data.est_conge ? "Congé" : "Indisponibilité";
    time = `${item.data.heure_debut} – ${item.data.heure_fin}`;
  }

  const color = EVENT_TYPE_COLOR[type] ?? "#6B7280";
  const label = EVENT_TYPE_LABEL[type] ?? type;

  return (
    <Pressable
      onPress={item.kind === "event" ? onPress : undefined}
      className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-2"
      style={{ borderLeftWidth: 3, borderLeftColor: color }}
    >
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">{titre}</Text>
        {time && <Text className="text-gray-500 text-xs mt-0.5">{time}</Text>}
      </View>
      <View
        className="rounded-lg px-2 py-0.5 ml-2"
        style={{ backgroundColor: color + "20" }}
      >
        <Text style={{ color, fontSize: 10, fontWeight: "700" }}>{label}</Text>
      </View>
      {item.kind === "event" && (
        <Text className="text-gray-500 text-base ml-2">›</Text>
      )}
    </Pressable>
  );
}

function ParticipantRow({
  inscription,
  onRemove,
}: {
  inscription: Inscription;
  onRemove: () => void;
}) {
  const color = INSCRIPTION_COLOR[inscription.statut] ?? "#6B7280";
  const label = INSCRIPTION_LABEL[inscription.statut] ?? inscription.statut;
  return (
    <View className="flex-row items-center bg-[#2D2D2D] rounded-xl px-4 py-3 mb-2">
      <View className="w-8 h-8 rounded-full bg-[#3D3D3D] items-center justify-center mr-3">
        <Text className="text-white text-xs font-black">
          {inscription.client_name
            .split(" ")
            .map((w) => w[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </Text>
      </View>
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">
          {inscription.client_name}
        </Text>
        <Text style={{ color, fontSize: 11 }}>{label}</Text>
      </View>
      <Pressable
        onPress={onRemove}
        className="bg-red-900/30 border border-red-800 rounded-lg px-2 py-1"
      >
        <Text className="text-red-400 text-xs font-bold">Retirer</Text>
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function CoachCalendar() {
  const { events, indispos, isLoading, error, refetch } = useSessions();

  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [detailTab, setDetailTab] = useState<"details" | "participants">("details");
  const [isDeleting, setIsDeleting] = useState(false);

  // Form state
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [createType, setCreateType] = useState<SeanceType>("individuelle");
  const [titre, setTitre] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [createDate, setCreateDate] = useState(new Date());
  const [createDebut, setCreateDebut] = useState<Date>(() => {
    const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0); return d;
  });
  const [createFin, setCreateFin] = useState<Date>(() => {
    const d = new Date(); d.setHours(d.getHours() + 2, 0, 0, 0); return d;
  });
  const [pickerField, setPickerField] = useState<PickerField | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const detailSheetRef = useRef<BottomSheet>(null);
  const createSheetRef = useRef<BottomSheet>(null);
  const detailSnapPoints = useMemo(() => ["55%", "85%"], []);
  const createSnapPoints = useMemo(() => ["65%", "90%"], []);

  // ---------------------------------------------------------------------------
  // Computed
  // ---------------------------------------------------------------------------

  const markedDates = useMemo(() => {
    const marks: Record<
      string,
      { dots: { key: string; color: string }[]; selected?: boolean; selectedColor?: string }
    > = {};

    events.forEach((evt) => {
      const day = eventDay(evt);
      if (!marks[day]) marks[day] = { dots: [] };
      marks[day].dots.push({
        key: `evt_${evt.id}`,
        color: EVENT_TYPE_COLOR[evt.type as SeanceType] ?? "#FF6B00",
      });
    });

    indispos.forEach((indispo) => {
      const day = indispo.jour_prevu;
      const color = indispo.est_conge ? EVENT_TYPE_COLOR.conge : EVENT_TYPE_COLOR.indisponibilite;
      if (!marks[day]) marks[day] = { dots: [] };
      marks[day].dots.push({ key: `indispo_${indispo.id}`, color });
    });

    if (!marks[selectedDate]) marks[selectedDate] = { dots: [] };
    marks[selectedDate].selected = true;
    marks[selectedDate].selectedColor = "#FF6B00";

    return marks;
  }, [events, indispos, selectedDate]);

  const selectedDayItems = useMemo((): DayItem[] => {
    const evtItems: DayItem[] = events
      .filter((e) => eventDay(e) === selectedDate)
      .map((e) => ({ kind: "event", data: e }));
    const indispoItems: DayItem[] = indispos
      .filter((i) => i.jour_prevu === selectedDate)
      .map((i) => ({ kind: "indispo", data: i }));
    return [...evtItems, ...indispoItems];
  }, [events, indispos, selectedDate]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const openDetail = useCallback((event: CalendarEvent) => {
    setSelectedEvent(event);
    setDetailTab("details");
    detailSheetRef.current?.expand();
  }, []);

  const handleDelete = useCallback(async () => {
    if (!selectedEvent) return;
    setIsDeleting(true);
    try {
      await deleteSeance(selectedEvent.id);
      detailSheetRef.current?.close();
      refetch();
    } catch {
      /* silent */
    } finally {
      setIsDeleting(false);
    }
  }, [selectedEvent, refetch]);

  const handleRemoveParticipant = useCallback(async (inscriptionId: number) => {
    try {
      await removeParticipant(inscriptionId);
      setSelectedEvent((prev) =>
        prev
          ? { ...prev, participants: (prev.participants ?? []).filter((i) => i.id !== inscriptionId) }
          : prev
      );
    } catch {
      /* silent */
    }
  }, []);

  const openCreate = useCallback(() => {
    setEditingEvent(null);
    setCreateType("individuelle");
    setTitre("");
    setFormDesc("");
    setCreateDate(new Date());
    const debut = new Date(); debut.setHours(debut.getHours() + 1, 0, 0, 0); setCreateDebut(debut);
    const fin = new Date(); fin.setHours(fin.getHours() + 2, 0, 0, 0); setCreateFin(fin);
    setPickerField(null);
    setFormError(null);
    createSheetRef.current?.expand();
  }, []);

  const openEdit = useCallback((event: CalendarEvent) => {
    setEditingEvent(event);
    setCreateType(event.is_collective ? "collective" : "individuelle");
    setTitre(event.title);
    setFormDesc("");
    const day = eventDay(event);
    setCreateDate(new Date(day + "T00:00:00"));
    const startTime = event.start.split("T")[1]?.slice(0, 5);
    if (startTime) {
      const [h, m] = startTime.split(":").map(Number);
      const d = new Date(); d.setHours(h, m, 0, 0); setCreateDebut(d);
    }
    const endTime = event.end?.split("T")[1]?.slice(0, 5);
    if (endTime) {
      const [h, m] = endTime.split(":").map(Number);
      const d = new Date(); d.setHours(h, m, 0, 0); setCreateFin(d);
    }
    setPickerField(null);
    setFormError(null);
    detailSheetRef.current?.close();
    setTimeout(() => createSheetRef.current?.expand(), 300);
  }, []);

  const handleDateChange = useCallback(
    (_event: DateTimePickerEvent, selected?: Date) => {
      if (Platform.OS === "android") setPickerField(null);
      if (!selected) return;
      if (pickerField === "date") setCreateDate(selected);
      else if (pickerField === "debut") setCreateDebut(selected);
      else if (pickerField === "fin") setCreateFin(selected);
    },
    [pickerField]
  );

  const handleSave = useCallback(async () => {
    const isIndispo = createType === "indisponibilite" || createType === "conge";
    if (!isIndispo && !titre.trim()) {
      setFormError("Le titre est requis.");
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      if (isIndispo) {
        await createIndisponibilite({
          jour_prevu: toDateString(createDate),
          heure_debut: toTimeString(createDebut),
          heure_fin: toTimeString(createFin),
          est_conge: createType === "conge",
        });
      } else if (editingEvent) {
        await updateSeance(editingEvent.id, {
          titre: titre.trim(),
          commentaire_coach: formDesc.trim() || undefined,
          jour_prevu: toDateString(createDate),
          heure_debut: toTimeString(createDebut),
          heure_fin: toTimeString(createFin),
        });
      } else {
        await createSeance({
          titre: titre.trim(),
          est_collective: createType === "collective",
          commentaire_coach: formDesc.trim() || undefined,
          jour_prevu: toDateString(createDate),
          heure_debut: toTimeString(createDebut),
          heure_fin: toTimeString(createFin),
        });
      }
      createSheetRef.current?.close();
      refetch();
    } catch (err) {
      setFormError(
        (err as { message?: string })?.message ?? "Impossible de sauvegarder."
      );
    } finally {
      setIsSaving(false);
    }
  }, [createType, titre, formDesc, createDate, createDebut, createFin, editingEvent, refetch]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.6} />
    ),
    []
  );

  const isIndispoForm = createType === "indisponibilite" || createType === "conge";

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 pt-6 pb-2 flex-row items-center justify-between">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          CALENDRIER
        </Text>
        {isLoading && <ActivityIndicator color="#FF6B00" size="small" />}
      </View>

      {/* Legend */}
      <View className="flex-row px-6 pb-3 gap-4">
        {SEANCE_TYPES.map((t) => (
          <View key={t.value} className="flex-row items-center gap-1.5">
            <View className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} />
            <Text className="text-gray-500 text-xs">{t.label}</Text>
          </View>
        ))}
      </View>

      {/* CalendarList */}
      <CalendarList
        current={selectedDate}
        pastScrollRange={6}
        futureScrollRange={12}
        calendarHeight={340}
        markingType="multi-dot"
        markedDates={markedDates}
        onDayPress={(day) => setSelectedDate(day.dateString)}
        theme={CALENDAR_THEME}
        showScrollIndicator={false}
        style={{ maxHeight: 340 }}
      />

      {/* Day events */}
      <View className="flex-1 px-6 pt-4">
        <Text className="text-white font-bold text-sm mb-3 capitalize">
          {formatDayFR(selectedDate)}
        </Text>

        {error ? (
          <View className="items-center py-4">
            <Text className="text-gray-500 text-sm mb-2">{error}</Text>
            <Pressable onPress={refetch} className="bg-primary rounded-xl px-4 py-2">
              <Text className="text-white text-xs font-black uppercase">Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={selectedDayItems}
            keyExtractor={(item, idx) =>
              item.kind === "event" ? `evt_${item.data.id}` : `indispo_${item.data.id}_${idx}`
            }
            renderItem={({ item }) => (
              <DayEventRow
                item={item}
                onPress={() => { if (item.kind === "event") openDetail(item.data); }}
              />
            )}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View className="items-center py-8">
                <Text className="text-3xl mb-2">📅</Text>
                <Text className="text-gray-500 text-sm">Aucun événement ce jour</Text>
              </View>
            }
          />
        )}
      </View>

      {/* FAB */}
      <Pressable
        onPress={openCreate}
        style={{ position: "absolute", bottom: 24, right: 24 }}
        className="w-14 h-14 rounded-full bg-primary items-center justify-center"
      >
        <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>+</Text>
      </Pressable>

      {/* ---- Detail BottomSheet ---- */}
      <BottomSheet
        ref={detailSheetRef}
        index={-1}
        snapPoints={detailSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}>
          {selectedEvent && (
            <>
              <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
                {selectedEvent.title}
              </Text>
              <Text className="text-gray-500 text-xs mb-4 capitalize">
                {formatDayFR(eventDay(selectedEvent))}
                {eventTime(selectedEvent) ? `  •  ${eventTime(selectedEvent)}` : ""}
              </Text>

              {/* Tabs */}
              <View className="flex-row gap-2 mb-5">
                {(["details", "participants"] as const).map((tab) => (
                  <Pressable
                    key={tab}
                    onPress={() => setDetailTab(tab)}
                    className={`flex-1 py-2 rounded-xl items-center border ${
                      detailTab === tab ? "bg-primary/10 border-primary" : "bg-[#2D2D2D] border-[#3D3D3D]"
                    }`}
                  >
                    <Text className={`text-xs font-bold uppercase tracking-wide ${detailTab === tab ? "text-primary" : "text-gray-400"}`}>
                      {tab === "details" ? "Détails" : `Participants (${selectedEvent.nombre_inscrits ?? 0})`}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {detailTab === "details" && (
                <View>
                  <View className="flex-row flex-wrap gap-2 mb-4">
                    <View
                      className="rounded-lg px-3 py-1"
                      style={{ backgroundColor: EVENT_TYPE_COLOR[selectedEvent.type as SeanceType] + "20" }}
                    >
                      <Text style={{ color: EVENT_TYPE_COLOR[selectedEvent.type as SeanceType], fontSize: 12, fontWeight: "700" }}>
                        {EVENT_TYPE_LABEL[selectedEvent.type as SeanceType]}
                      </Text>
                    </View>
                    {selectedEvent.est_completee && (
                      <View className="bg-green-900/30 border border-green-800 rounded-lg px-3 py-1">
                        <Text className="text-green-400 text-xs font-bold">Terminée</Text>
                      </View>
                    )}
                    {selectedEvent.is_collective && selectedEvent.capacite_max && (
                      <View className="bg-[#2D2D2D] rounded-lg px-3 py-1">
                        <Text className="text-gray-400 text-xs font-semibold">
                          {selectedEvent.nombre_inscrits ?? 0}/{selectedEvent.capacite_max} places
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {detailTab === "participants" && (
                <View>
                  {(selectedEvent.participants ?? []).length === 0 ? (
                    <View className="items-center py-8">
                      <Text className="text-gray-500 text-sm">Aucun participant</Text>
                    </View>
                  ) : (
                    (selectedEvent.participants ?? []).map((inscription) => (
                      <ParticipantRow
                        key={inscription.id}
                        inscription={inscription}
                        onRemove={() => handleRemoveParticipant(inscription.id)}
                      />
                    ))
                  )}
                </View>
              )}

              {/* Actions */}
              {!selectedEvent.est_completee && (
                <View className="flex-row gap-3 mt-5">
                  <Pressable
                    onPress={() => openEdit(selectedEvent)}
                    className="flex-1 bg-[#2D2D2D] border border-[#3D3D3D] rounded-xl py-3 items-center"
                  >
                    <Text className="text-white text-xs font-bold uppercase">Modifier</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleDelete}
                    disabled={isDeleting}
                    className={`flex-1 bg-red-900/30 border border-red-800 rounded-xl py-3 items-center ${isDeleting ? "opacity-60" : ""}`}
                  >
                    {isDeleting ? (
                      <ActivityIndicator color="#EF4444" size="small" />
                    ) : (
                      <Text className="text-red-400 text-xs font-bold uppercase">Supprimer</Text>
                    )}
                  </Pressable>
                </View>
              )}
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>

      {/* ---- Create / Edit BottomSheet ---- */}
      <BottomSheet
        ref={createSheetRef}
        index={-1}
        snapPoints={createSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}>
          <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-5">
            {editingEvent ? "MODIFIER LA SÉANCE" : "NOUVEL ÉVÉNEMENT"}
          </Text>

          {formError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{formError}</Text>
            </View>
          )}

          {/* Type (disabled when editing) */}
          {!editingEvent && (
            <View className="mb-4">
              <Text className="text-gray-400 text-xs mb-2">Type</Text>
              <View className="flex-row flex-wrap gap-2">
                {SEANCE_TYPES.map((t) => {
                  const active = createType === t.value;
                  return (
                    <Pressable
                      key={t.value}
                      onPress={() => setCreateType(t.value)}
                      className="px-3 py-2 rounded-xl border"
                      style={{
                        borderColor: active ? t.color : "#3D3D3D",
                        backgroundColor: active ? t.color + "20" : "#2D2D2D",
                      }}
                    >
                      <Text className="text-xs font-bold" style={{ color: active ? t.color : "#9CA3AF" }}>
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Titre (seances only) */}
          {!isIndispoForm && (
            <View className="mb-4">
              <Text className="text-gray-400 text-xs mb-1.5">Titre *</Text>
              <TextInput
                value={titre}
                onChangeText={setTitre}
                placeholder="ex: Séance Push"
                placeholderTextColor="#6B7280"
                style={inputStyle}
              />
            </View>
          )}

          {/* Description / notes (seances only) */}
          {!isIndispoForm && (
            <View className="mb-4">
              <Text className="text-gray-400 text-xs mb-1.5">Notes coach</Text>
              <TextInput
                value={formDesc}
                onChangeText={setFormDesc}
                placeholder="Instructions, objectifs…"
                placeholderTextColor="#6B7280"
                multiline
                numberOfLines={2}
                style={{ ...inputStyle, minHeight: 60, textAlignVertical: "top" }}
              />
            </View>
          )}

          {/* Date */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-2">Date</Text>
            <Pressable
              onPress={() => setPickerField(pickerField === "date" ? null : "date")}
              className={`bg-[#2D2D2D] border rounded-xl px-4 py-3 ${pickerField === "date" ? "border-primary" : "border-[#3D3D3D]"}`}
            >
              <Text className="text-white text-sm">
                {createDate.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
              </Text>
            </Pressable>
            {pickerField === "date" && (
              <DateTimePicker
                value={createDate}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                minimumDate={new Date()}
                onChange={handleDateChange}
                themeVariant="dark"
              />
            )}
          </View>

          {/* Heure début / fin */}
          <View className="flex-row gap-3 mb-6">
            <View className="flex-1">
              <Text className="text-gray-400 text-xs mb-2">
                {isIndispoForm ? "De" : "Début"}
              </Text>
              <Pressable
                onPress={() => setPickerField(pickerField === "debut" ? null : "debut")}
                className={`bg-[#2D2D2D] border rounded-xl px-4 py-3 ${pickerField === "debut" ? "border-primary" : "border-[#3D3D3D]"}`}
              >
                <Text className="text-white text-sm">{toTimeString(createDebut)}</Text>
              </Pressable>
              {pickerField === "debut" && (
                <DateTimePicker
                  value={createDebut}
                  mode="time"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  is24Hour
                  onChange={handleDateChange}
                  themeVariant="dark"
                />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-gray-400 text-xs mb-2">
                {isIndispoForm ? "À" : "Fin"}
              </Text>
              <Pressable
                onPress={() => setPickerField(pickerField === "fin" ? null : "fin")}
                className={`bg-[#2D2D2D] border rounded-xl px-4 py-3 ${pickerField === "fin" ? "border-primary" : "border-[#3D3D3D]"}`}
              >
                <Text className="text-white text-sm">{toTimeString(createFin)}</Text>
              </Pressable>
              {pickerField === "fin" && (
                <DateTimePicker
                  value={createFin}
                  mode="time"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  is24Hour
                  onChange={handleDateChange}
                  themeVariant="dark"
                />
              )}
            </View>
          </View>

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            className={`bg-primary rounded-xl py-4 items-center ${isSaving ? "opacity-60" : ""}`}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                {editingEvent ? "ENREGISTRER" : "CRÉER"}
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
