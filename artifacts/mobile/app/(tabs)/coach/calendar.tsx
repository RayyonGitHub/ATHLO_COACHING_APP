import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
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
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { CalendarList } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSessions } from "@/hooks/useSessions";
import { fetchClients } from "@/lib/clients-api";
import {
  addParticipant,
  createIndisponibilite,
  createSeance,
  deleteSeance,
  removeParticipant,
  updateSeance,
  updateInscriptionStatus,
} from "@/lib/sessions-api";
import type {
  CalendarEvent,
  Client,
  Indisponibilite,
  Inscription,
  InscriptionStatut,
  SeanceType,
} from "@/lib/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const TODAY = new Date().toISOString().split("T")[0];
const ACCENT = "#FF6B00";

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

const INSCRIPTION_STATUSES: InscriptionStatut[] = ["CONFIRME", "ATTENTE", "ABSENT"];

const CALENDAR_THEME = {
  backgroundColor: "transparent",
  calendarBackground: "transparent",
  textSectionTitleColor: "#3D3D3D",
  selectedDayBackgroundColor: ACCENT,
  selectedDayTextColor: "#ffffff",
  todayTextColor: ACCENT,
  todayBackgroundColor: "transparent",
  dayTextColor: "#D1D5DB",
  textDisabledColor: "#2A2A2A",
  dotColor: ACCENT,
  selectedDotColor: "#ffffff",
  arrowColor: ACCENT,
  disabledArrowColor: "#2A2A2A",
  monthTextColor: "#FFFFFF",
  indicatorColor: ACCENT,
  textMonthFontWeight: "900" as const,
  textMonthFontStyle: "italic" as const,
  textDayFontSize: 13,
  textMonthFontSize: 16,
  textDayHeaderFontSize: 10,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

// ─── Cross-platform date/time field ──────────────────────────────────────────

function DateTimeField({
  label,
  value,
  mode,
  minimumDate,
  onChange,
  flex,
}: {
  label: string;
  value: Date;
  mode: "date" | "time";
  minimumDate?: Date;
  onChange: (d: Date) => void;
  flex?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [webText, setWebText] = useState(
    mode === "date" ? toDateString(value) : toTimeString(value)
  );

  // Sync webText when the parent resets value (e.g. opening the form for a new date)
  const prevValue = useRef<Date | null>(null);
  if (prevValue.current !== value) {
    prevValue.current = value;
    const next = mode === "date" ? toDateString(value) : toTimeString(value);
    if (next !== webText) setWebText(next);
  }

  const display =
    mode === "date"
      ? value.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })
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

  const containerStyle = flex ? { flex: 1 } : {};

  if (Platform.OS === "web") {
    return (
      <View style={[containerStyle, { marginBottom: 14 }]}>
        <Text style={fieldLabel}>{label}</Text>
        <TextInput
          value={webText}
          onChangeText={setWebText}
          onBlur={handleWebBlur}
          placeholder={mode === "date" ? "AAAA-MM-JJ" : "HH:MM"}
          placeholderTextColor="#333333"
          style={sheetInput}
        />
      </View>
    );
  }

  return (
    <View style={[containerStyle, { marginBottom: 14 }]}>
      <Text style={fieldLabel}>{label}</Text>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={{
          backgroundColor: "#141414",
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 13,
          borderWidth: 1,
          borderColor: open ? ACCENT + "80" : "#222222",
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "500" }}>
          {display}
        </Text>
      </Pressable>
      {open && (
        <DateTimePicker
          value={value}
          mode={mode}
          display={
            Platform.OS === "ios"
              ? mode === "date"
                ? "inline"
                : "spinner"
              : "default"
          }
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

// ─── Types ────────────────────────────────────────────────────────────────────

type DayItem =
  | { kind: "event"; data: CalendarEvent }
  | { kind: "indispo"; data: Indisponibilite };

// ─── Day event row ────────────────────────────────────────────────────────────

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
      style={({ pressed }) => ({
        flexDirection: "row",
        backgroundColor: pressed ? "#1C1C1C" : "#141414",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 8,
        overflow: "hidden",
      })}
    >
      {/* Left accent strip */}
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
            style={{
              color: "#FFFFFF",
              fontWeight: "700",
              fontSize: 13,
              letterSpacing: -0.1,
            }}
          >
            {titre}
          </Text>
          {time && (
            <Text
              style={{ color: "#6B7280", fontSize: 11, marginTop: 3 }}
            >
              {time}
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

        {item.kind === "event" && (
          <Ionicons name="arrow-forward" size={12} color="#3D3D3D" />
        )}
      </View>
    </Pressable>
  );
}

// ─── Participant row ──────────────────────────────────────────────────────────

function ParticipantRow({
  inscription,
  onRemove,
  onStatusChange,
  isUpdating,
}: {
  inscription: Inscription;
  onRemove: () => void;
  onStatusChange: (statut: InscriptionStatut) => void;
  isUpdating: boolean;
}) {
  const color = INSCRIPTION_COLOR[inscription.statut] ?? "#6B7280";
  const label = INSCRIPTION_LABEL[inscription.statut] ?? inscription.statut;
  const initials = inscription.client_name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#141414",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 8,
        gap: 12,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 11,
          backgroundColor: "#242424",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "900" }}>
          {initials}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13 }}>
          {inscription.client_name}
        </Text>
        <Text style={{ color, fontSize: 11, marginTop: 2 }}>{label}</Text>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
          {INSCRIPTION_STATUSES.map((statut) => {
            const active = inscription.statut === statut;
            const statusColor = INSCRIPTION_COLOR[statut] ?? "#6B7280";
            return (
              <Pressable
                key={statut}
                onPress={() => !active && !isUpdating && onStatusChange(statut)}
                disabled={active || isUpdating}
                style={{
                  borderRadius: 8,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  backgroundColor: active ? statusColor + "25" : "#1E1E1E",
                  borderWidth: 1,
                  borderColor: active ? statusColor + "60" : "#2A2A2A",
                  opacity: isUpdating && !active ? 0.5 : 1,
                }}
              >
                <Text style={{ color: active ? statusColor : "#6B7280", fontSize: 10, fontWeight: "700" }}>
                  {INSCRIPTION_LABEL[statut] ?? statut}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Pressable
        onPress={onRemove}
        style={{
          backgroundColor: "rgba(239,68,68,0.08)",
          borderWidth: 1,
          borderColor: "rgba(239,68,68,0.22)",
          borderRadius: 8,
          paddingHorizontal: 10,
          paddingVertical: 5,
        }}
      >
        <Text style={{ color: "#EF4444", fontSize: 11, fontWeight: "700" }}>
          Retirer
        </Text>
      </Pressable>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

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
  const [capaciteMax, setCapaciteMax] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [clients, setClients] = useState<Client[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [addingClientId, setAddingClientId] = useState<number | null>(null);
  const [addParticipantError, setAddParticipantError] = useState<string | null>(null);
  const addingRef = useRef(false);
  const [updatingInscriptionId, setUpdatingInscriptionId] = useState<number | null>(null);

  const detailSheetRef = useRef<BottomSheet>(null);
  const createSheetRef = useRef<BottomSheet>(null);
  const addParticipantSheetRef = useRef<BottomSheet>(null);
  const detailSnapPoints = useMemo(() => ["55%", "85%"], []);
  const createSnapPoints = useMemo(() => ["65%", "90%"], []);
  const addParticipantSnapPoints = useMemo(() => ["60%", "90%"], []);

  // ─── Computed ──────────────────────────────────────────────────────────────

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
        color: EVENT_TYPE_COLOR[evt.type as SeanceType] ?? ACCENT,
      });
    });

    indispos.forEach((indispo) => {
      const day = indispo.jour_prevu;
      const color = indispo.est_conge
        ? EVENT_TYPE_COLOR.conge
        : EVENT_TYPE_COLOR.indisponibilite;
      if (!marks[day]) marks[day] = { dots: [] };
      marks[day].dots.push({ key: `indispo_${indispo.id}`, color });
    });

    if (!marks[selectedDate]) marks[selectedDate] = { dots: [] };
    marks[selectedDate].selected = true;
    marks[selectedDate].selectedColor = ACCENT;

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

  // ─── Handlers ──────────────────────────────────────────────────────────────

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

  const handleRemoveParticipant = useCallback(
    async (inscriptionId: number) => {
      try {
        await removeParticipant(inscriptionId);
        setSelectedEvent((prev) =>
          prev
            ? {
                ...prev,
                participants: (prev.participants ?? []).filter(
                  (i) => i.id !== inscriptionId
                ),
              }
            : prev
        );
      } catch {
        /* silent */
      }
    },
    []
  );

  const openCreate = useCallback((dateStr: string) => {
    setEditingEvent(null);
    setCreateType("individuelle");
    setTitre("");
    setFormDesc("");
    setCreateDate(new Date(dateStr + "T00:00:00"));
    const debut = new Date(); debut.setHours(debut.getHours() + 1, 0, 0, 0); setCreateDebut(debut);
    const fin = new Date(); fin.setHours(fin.getHours() + 2, 0, 0, 0); setCreateFin(fin);
    setCapaciteMax("");
    setFormError(null);
    createSheetRef.current?.expand();
  }, []);

  const openEdit = useCallback((event: CalendarEvent) => {
    setEditingEvent(event);
    setCreateType(event.is_collective ? "collective" : "individuelle");
    setTitre(event.title);
    setFormDesc("");
    setCapaciteMax(event.capacite_max ? String(event.capacite_max) : "");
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
    setFormError(null);
    detailSheetRef.current?.close();
    setTimeout(() => createSheetRef.current?.expand(), 300);
  }, []);

  const handleSave = useCallback(async () => {
    const isIndispo = createType === "indisponibilite" || createType === "conge";
    if (!isIndispo && !titre.trim()) {
      setFormError("Le titre est requis.");
      return;
    }
    const capacityValue = createType === "collective" ? parseInt(capaciteMax, 10) : null;
    const capacity =
      capacityValue && !isNaN(capacityValue) ? Math.max(1, capacityValue) : undefined;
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
          capacite_max: capacity,
        });
      } else {
        await createSeance({
          titre: titre.trim(),
          est_collective: createType === "collective",
          commentaire_coach: formDesc.trim() || undefined,
          jour_prevu: toDateString(createDate),
          heure_debut: toTimeString(createDebut),
          heure_fin: toTimeString(createFin),
          capacite_max: capacity,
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

  const openAddParticipant = useCallback(async () => {
    setClientSearch("");
    setAddParticipantError(null);
    if (clients.length === 0) {
      try {
        const data = await fetchClients();
        setClients(data);
      } catch {
        /* ignore — list will be empty */
      }
    }
    addParticipantSheetRef.current?.expand();
  }, [clients]);

  const handleAddParticipant = useCallback(async (client: Client) => {
    if (!selectedEvent || addingRef.current) return;
    addingRef.current = true;
    setAddingClientId(client.id);
    setAddParticipantError(null);
    try {
      const result = await addParticipant(selectedEvent.id, client.id);
      const fullName = `${client.prenom ?? ""} ${client.nom ?? ""}`.trim();
      const newInscription: Inscription = {
        id: result.inscription_id,
        client_id: client.id,
        client_name: fullName,
        statut: result.statut ?? "CONFIRME",
      };
      setSelectedEvent((prev) =>
        prev
          ? {
              ...prev,
              participants: [...(prev.participants ?? []), newInscription],
              nombre_inscrits: (prev.nombre_inscrits ?? 0) + 1,
            }
          : prev
      );
      refetch();
    } catch (err) {
      setAddParticipantError(
        (err as { message?: string })?.message ?? "Impossible d'ajouter le participant."
      );
    } finally {
      addingRef.current = false;
      setAddingClientId(null);
    }
  }, [selectedEvent, refetch]);

  const handleUpdateParticipantStatus = useCallback(
    async (inscriptionId: number, statut: InscriptionStatut) => {
      if (updatingInscriptionId) return;
      setUpdatingInscriptionId(inscriptionId);
      try {
        await updateInscriptionStatus(inscriptionId, statut);
        setSelectedEvent((prev) =>
          prev
            ? {
                ...prev,
                participants: (prev.participants ?? []).map((p) =>
                  p.id === inscriptionId ? { ...p, statut } : p
                ),
              }
            : prev
        );
        refetch();
      } catch {
        /* silent */
      } finally {
        setUpdatingInscriptionId(null);
      }
    },
    [updatingInscriptionId, refetch]
  );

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

  const isIndispoForm = createType === "indisponibilite" || createType === "conge";

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView className="flex-1 bg-background">

      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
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
            AGENDA
          </Text>

          {isLoading && <ActivityIndicator color={ACCENT} size="small" />}
        </View>

        {/* Legend chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 4 }}
        >
          {SEANCE_TYPES.map((t) => (
            <View
              key={t.value}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                backgroundColor: t.color + "14",
                borderWidth: 1,
                borderColor: t.color + "30",
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <View
                style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.color }}
              />
              <Text
                style={{
                  color: t.color,
                  fontSize: 11,
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: 0.4,
                }}
              >
                {t.label}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* ─── Calendar ────────────────────────────────────────────────────── */}
      <View
        style={{
          marginHorizontal: 16,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: "#1A1A1A",
          backgroundColor: "#0E0E0E",
          overflow: "hidden",
        }}
      >
        <CalendarList
          current={selectedDate}
          pastScrollRange={6}
          futureScrollRange={12}
          calendarHeight={330}
          markingType="multi-dot"
          markedDates={markedDates}
          onDayPress={(day) => setSelectedDate(day.dateString)}
          theme={CALENDAR_THEME}
          showScrollIndicator={false}
          style={{ maxHeight: 330 }}
        />
      </View>

      {/* ─── Day section ─────────────────────────────────────────────────── */}
      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 16 }}>
        {/* Date label */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <View
            style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: ACCENT }}
          />
          <Text
            style={{
              color: "#FFFFFF",
              fontWeight: "800",
              fontSize: 13,
              textTransform: "capitalize",
              letterSpacing: -0.2,
            }}
          >
            {formatDayFR(selectedDate)}
          </Text>
          {selectedDayItems.length > 0 && (
            <View
              style={{
                backgroundColor: ACCENT + "18",
                borderRadius: 6,
                paddingHorizontal: 7,
                paddingVertical: 2,
              }}
            >
              <Text
                style={{ color: ACCENT, fontSize: 10, fontWeight: "800" }}
              >
                {selectedDayItems.length}
              </Text>
            </View>
          )}
        </View>

        {error ? (
          <View style={{ alignItems: "center", paddingVertical: 16 }}>
            <Text style={{ color: "#6B7280", fontSize: 13, marginBottom: 12 }}>
              {error}
            </Text>
            <Pressable
              onPress={refetch}
              style={{
                backgroundColor: ACCENT,
                borderRadius: 10,
                paddingHorizontal: 20,
                paddingVertical: 10,
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 12,
                  fontWeight: "900",
                  textTransform: "uppercase",
                }}
              >
                Réessayer
              </Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={selectedDayItems}
            keyExtractor={(item, idx) =>
              item.kind === "event"
                ? `evt_${item.data.id}`
                : `indispo_${item.data.id}_${idx}`
            }
            renderItem={({ item }) => (
              <DayEventRow
                item={item}
                onPress={() => {
                  if (item.kind === "event") openDetail(item.data);
                }}
              />
            )}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View
                style={{
                  alignItems: "center",
                  paddingVertical: 32,
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: "#141414",
                    borderWidth: 1,
                    borderColor: "#1E1E1E",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12,
                  }}
                >
                  <Ionicons name="calendar-outline" size={22} color="#3D3D3D" />
                </View>
                <Text style={{ color: "#4B5563", fontSize: 13 }}>
                  Aucun événement ce jour
                </Text>
              </View>
            }
          />
        )}
      </View>

      {/* ─── FAB ─────────────────────────────────────────────────────────── */}
      <Pressable
        onPress={() => openCreate(selectedDate)}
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

      {/* ─── Detail BottomSheet ───────────────────────────────────────────── */}
      <BottomSheet
        ref={detailSheetRef}
        index={-1}
        snapPoints={detailSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#0E0E0E" }}
        handleIndicatorStyle={{ backgroundColor: "#2D2D2D" }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          {selectedEvent && (
            <>
              {/* Event header */}
              <View style={{ paddingTop: 8, marginBottom: 16 }}>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 }}
                >
                  <View
                    style={{
                      width: 3,
                      height: 22,
                      backgroundColor:
                        EVENT_TYPE_COLOR[selectedEvent.type as SeanceType] ?? ACCENT,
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
                      flex: 1,
                    }}
                  >
                    {selectedEvent.title}
                  </Text>
                </View>
                <Text style={{ color: "#6B7280", fontSize: 12, textTransform: "capitalize" }}>
                  {formatDayFR(eventDay(selectedEvent))}
                  {eventTime(selectedEvent) ? `  ·  ${eventTime(selectedEvent)}` : ""}
                </Text>
              </View>

              {/* Tabs */}
              <View
                style={{ flexDirection: "row", gap: 8, marginBottom: 20 }}
              >
                {(["details", "participants"] as const).map((tab) => {
                  const active = detailTab === tab;
                  return (
                    <Pressable
                      key={tab}
                      onPress={() => setDetailTab(tab)}
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 12,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: active ? ACCENT + "55" : "#1E1E1E",
                        backgroundColor: active ? ACCENT + "10" : "#141414",
                      }}
                    >
                      <Text
                        style={{
                          color: active ? ACCENT : "#6B7280",
                          fontSize: 11,
                          fontWeight: "700",
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        {tab === "details"
                          ? "Détails"
                          : `Participants (${selectedEvent.nombre_inscrits ?? 0})`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {detailTab === "details" && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                  {(() => {
                    const color =
                      EVENT_TYPE_COLOR[selectedEvent.type as SeanceType] ?? "#6B7280";
                    const label =
                      EVENT_TYPE_LABEL[selectedEvent.type as SeanceType] ?? selectedEvent.type;
                    return (
                      <View
                        style={{
                          backgroundColor: color + "15",
                          borderWidth: 1,
                          borderColor: color + "35",
                          borderRadius: 8,
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                        }}
                      >
                        <Text
                          style={{ color, fontSize: 12, fontWeight: "700" }}
                        >
                          {label}
                        </Text>
                      </View>
                    );
                  })()}
                  {selectedEvent.est_completee && (
                    <View
                      style={{
                        backgroundColor: "#22C55E15",
                        borderWidth: 1,
                        borderColor: "#22C55E35",
                        borderRadius: 8,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                      }}
                    >
                      <Text
                        style={{ color: "#22C55E", fontSize: 12, fontWeight: "700" }}
                      >
                        Terminée
                      </Text>
                    </View>
                  )}
                  {selectedEvent.is_collective && selectedEvent.capacite_max && (
                    <View
                      style={{
                        backgroundColor: "#141414",
                        borderWidth: 1,
                        borderColor: "#1E1E1E",
                        borderRadius: 8,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                      }}
                    >
                      <Text style={{ color: "#9CA3AF", fontSize: 12, fontWeight: "600" }}>
                        {selectedEvent.nombre_inscrits ?? 0}/{selectedEvent.capacite_max} places
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {detailTab === "participants" && (
                <View>
                  {/* Add participant button */}
                  <Pressable
                    onPress={openAddParticipant}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 7,
                      backgroundColor: ACCENT + "14",
                      borderWidth: 1,
                      borderColor: ACCENT + "40",
                      borderRadius: 12,
                      paddingVertical: 11,
                      marginBottom: 14,
                    }}
                  >
                    <Ionicons name="person-add-outline" size={15} color={ACCENT} />
                    <Text style={{ color: ACCENT, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.4 }}>
                      Ajouter un participant
                    </Text>
                  </Pressable>

                  {(selectedEvent.participants ?? []).length === 0 ? (
                    <View style={{ alignItems: "center", paddingVertical: 24 }}>
                      <Text style={{ color: "#4B5563", fontSize: 13 }}>
                        Aucun participant
                      </Text>
                    </View>
                  ) : (
                    (selectedEvent.participants ?? []).map((inscription) => (
                      <ParticipantRow
                        key={inscription.id}
                        inscription={inscription}
                        onRemove={() => handleRemoveParticipant(inscription.id)}
                        onStatusChange={(statut) => handleUpdateParticipantStatus(inscription.id, statut)}
                        isUpdating={updatingInscriptionId === inscription.id}
                      />
                    ))
                  )}
                </View>
              )}

              {/* Actions */}
              {!selectedEvent.est_completee && (
                <View
                  style={{ flexDirection: "row", gap: 10, marginTop: 20 }}
                >
                  <Pressable
                    onPress={() => openEdit(selectedEvent)}
                    style={{
                      flex: 1,
                      backgroundColor: "#141414",
                      borderWidth: 1,
                      borderColor: "#242424",
                      borderRadius: 12,
                      paddingVertical: 13,
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontSize: 12,
                        fontWeight: "700",
                        textTransform: "uppercase",
                        letterSpacing: 0.3,
                      }}
                    >
                      Modifier
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleDelete}
                    disabled={isDeleting}
                    style={{
                      flex: 1,
                      backgroundColor: "rgba(239,68,68,0.07)",
                      borderWidth: 1,
                      borderColor: "rgba(239,68,68,0.22)",
                      borderRadius: 12,
                      paddingVertical: 13,
                      alignItems: "center",
                      opacity: isDeleting ? 0.6 : 1,
                    }}
                  >
                    {isDeleting ? (
                      <ActivityIndicator color="#EF4444" size="small" />
                    ) : (
                      <Text
                        style={{
                          color: "#EF4444",
                          fontSize: 12,
                          fontWeight: "700",
                          textTransform: "uppercase",
                          letterSpacing: 0.3,
                        }}
                      >
                        Supprimer
                      </Text>
                    )}
                  </Pressable>
                </View>
              )}
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>

      {/* ─── Create / Edit BottomSheet ────────────────────────────────────── */}
      <BottomSheet
        ref={createSheetRef}
        index={-1}
        snapPoints={createSnapPoints}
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
              {editingEvent ? "MODIFIER LA SÉANCE" : "NOUVEL ÉVÉNEMENT"}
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

          {/* Type selector */}
          {!editingEvent && (
            <View style={{ marginBottom: 16 }}>
              <Text style={fieldLabel}>Type</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {SEANCE_TYPES.map((t) => {
                  const active = createType === t.value;
                  return (
                    <Pressable
                      key={t.value}
                      onPress={() => setCreateType(t.value)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: active ? t.color + "55" : "#222222",
                        backgroundColor: active ? t.color + "12" : "#141414",
                      }}
                    >
                      <Text
                        style={{
                          color: active ? t.color : "#6B7280",
                          fontSize: 12,
                          fontWeight: "700",
                        }}
                      >
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Titre */}
          {!isIndispoForm && (
            <View style={{ marginBottom: 14 }}>
              <Text style={fieldLabel}>Titre *</Text>
              <TextInput
                value={titre}
                onChangeText={setTitre}
                placeholder="ex: Séance Push"
                placeholderTextColor="#333333"
                style={sheetInput}
              />
            </View>
          )}

          {/* Notes */}
          {!isIndispoForm && (
            <View style={{ marginBottom: 14 }}>
              <Text style={fieldLabel}>Notes coach</Text>
              <TextInput
                value={formDesc}
                onChangeText={setFormDesc}
                placeholder="Instructions, objectifs…"
                placeholderTextColor="#333333"
                multiline
                numberOfLines={2}
                style={{ ...sheetInput, minHeight: 64, textAlignVertical: "top" }}
              />
            </View>
          )}

          {!isIndispoForm && createType === "collective" && (
            <View style={{ marginBottom: 14 }}>
              <Text style={fieldLabel}>Capacité max</Text>
              <TextInput
                value={capaciteMax}
                onChangeText={setCapaciteMax}
                placeholder="ex: 12"
                placeholderTextColor="#333333"
                keyboardType="numeric"
                style={sheetInput}
              />
            </View>
          )}

          {/* Date */}
          <DateTimeField
            label="Date"
            value={createDate}
            mode="date"
            minimumDate={new Date()}
            onChange={setCreateDate}
          />

          {/* Heure début / fin side by side */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <DateTimeField
              label={isIndispoForm ? "De" : "Début"}
              value={createDebut}
              mode="time"
              onChange={setCreateDebut}
              flex
            />
            <DateTimeField
              label={isIndispoForm ? "À" : "Fin"}
              value={createFin}
              mode="time"
              onChange={setCreateFin}
              flex
            />
          </View>

          {/* Submit */}
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            style={{
              backgroundColor: isSaving ? ACCENT + "70" : ACCENT,
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: "center",
              marginTop: 8,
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
                {editingEvent ? "ENREGISTRER" : "CRÉER"}
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>

      {/* ─── Add participant BottomSheet ──────────────────────────────────── */}
      <BottomSheet
        ref={addParticipantSheetRef}
        index={-1}
        snapPoints={addParticipantSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#0E0E0E" }}
        handleIndicatorStyle={{ backgroundColor: "#2D2D2D" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        {/* Sheet title */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: 16,
          }}
        >
          <View style={{ width: 3, height: 22, backgroundColor: ACCENT, borderRadius: 2 }} />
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
            AJOUTER UN PARTICIPANT
          </Text>
        </View>

        {/* Error */}
        {addParticipantError && (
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
              marginHorizontal: 24,
              marginBottom: 12,
            }}
          >
            <Ionicons name="alert-circle-outline" size={16} color="#EF4444" />
            <Text style={{ color: "#EF4444", fontSize: 13, flex: 1 }}>
              {addParticipantError}
            </Text>
          </View>
        )}

        {/* Search */}
        <View style={{ paddingHorizontal: 24, paddingBottom: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#141414",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: "#222222",
              paddingHorizontal: 12,
              gap: 8,
            }}
          >
            <Ionicons name="search-outline" size={16} color="#4B5563" />
            <TextInput
              value={clientSearch}
              onChangeText={setClientSearch}
              placeholder="Rechercher un client…"
              placeholderTextColor="#333333"
              style={{
                flex: 1,
                color: "#FFFFFF",
                fontSize: 14,
                paddingVertical: 12,
              }}
            />
          </View>
        </View>

        {/* Client list */}
        <BottomSheetFlatList
          data={filteredClients}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          renderItem={({ item }) => {
            const fullName = `${item.prenom ?? ""} ${item.nom ?? ""}`.trim();
            const initials = ((item.prenom?.[0] ?? "") + (item.nom?.[0] ?? "")).toUpperCase() || "?";
            const alreadyIn = (selectedEvent?.participants ?? []).some((p) => p.client_id === item.id);
            const isThisLoading = addingClientId === item.id;
            const isAnyLoading = addingClientId !== null;
            return (
              <Pressable
                onPress={() => !alreadyIn && !isAnyLoading && handleAddParticipant(item)}
                disabled={alreadyIn || isAnyLoading}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: pressed ? "#1C1C1C" : "#141414",
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: alreadyIn ? ACCENT + "30" : "#1E1E1E",
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  marginBottom: 8,
                  gap: 12,
                  opacity: alreadyIn || (isAnyLoading && !isThisLoading) ? 0.4 : 1,
                })}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 11,
                    backgroundColor: ACCENT + "20",
                    borderWidth: 1,
                    borderColor: ACCENT + "40",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Text style={{ color: ACCENT, fontSize: 13, fontWeight: "900" }}>
                    {initials}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13 }}>
                    {fullName}
                  </Text>
                  <Text style={{ color: "#4B5563", fontSize: 11, marginTop: 2 }}>
                    {item.email}
                  </Text>
                </View>
                {alreadyIn ? (
                  <Ionicons name="checkmark-circle" size={18} color={ACCENT} />
                ) : isThisLoading ? (
                  <ActivityIndicator size="small" color={ACCENT} />
                ) : (
                  <Ionicons name="add-circle-outline" size={18} color="#4B5563" />
                )}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 32 }}>
              <Text style={{ color: "#4B5563", fontSize: 13 }}>
                {clients.length === 0 ? "Chargement…" : "Aucun client trouvé"}
              </Text>
            </View>
          }
        />
      </BottomSheet>
    </SafeAreaView>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const fieldLabel = {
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
