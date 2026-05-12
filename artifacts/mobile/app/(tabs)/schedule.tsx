import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useSessions } from "@/hooks/useSessions";
import { annulerSeance, createSeance, reserverSeance } from "@/lib/sessions-api";
import type { Indisponibilite, Seance } from "@/lib/types";

const BACKGROUND = "#0B0B0F";
const CARD = "#131317";
const PRIMARY = "#FF6A00";
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const TIME_PRESETS = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "12:00",
  "14:00",
  "17:00",
  "18:00",
];
const DURATION_PRESETS = [30, 45, 60, 90];

type GroupedSeances = Array<{ dateKey: string; label: string; seances: Seance[] }>;

type CreateForm = {
  titre: string;
  jour_prevu: string;
  heure_debut: string;
  heure_fin: string;
};

function safeText(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

function getStartDate(seance: Seance): Date | null {
  const raw = seance.starts_at ?? seance.start ?? null;
  if (raw) {
    const date = new Date(raw);
    if (!Number.isNaN(date.getTime())) return date;
  }

  const day = seance.date ?? seance.jour_prevu;
  if (!day) return null;
  const time = seance.heure_debut ?? seance.start_time ?? "00:00";
  const date = new Date(`${day}T${time}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getDateKey(seance: Seance): string {
  const date = getStartDate(seance);
  if (date) return date.toISOString().slice(0, 10);
  return seance.date ?? seance.jour_prevu ?? "non-planifie";
}

function getIndispoDateKey(indisponibilite: Indisponibilite): string {
  const raw = indisponibilite.starts_at ?? indisponibilite.date ?? indisponibilite.jour_prevu;
  if (!raw) return "non-planifie";
  const date = raw.includes("T") ? new Date(raw) : new Date(`${raw}T00:00:00`);
  return Number.isNaN(date.getTime()) ? raw : date.toISOString().slice(0, 10);
}

function formatDateLabel(dateKey: string): string {
  if (dateKey === "non-planifie") return "À planifier";
  const date = new Date(`${dateKey}T00:00:00`);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  if (date.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (date.toDateString() === tomorrow.toDateString()) return "Demain";

  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

function formatTime(seance: Seance): string {
  const date = getStartDate(seance);
  if (date) return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return safeText(seance.heure_debut) || "--:--";
}

function formatDuration(seance: Seance): string {
  if (typeof seance.duration_minutes === "number") return `${seance.duration_minutes} min`;
  if (safeText(seance.duration)) return safeText(seance.duration);
  if (seance.heure_debut && seance.heure_fin) return `${seance.heure_debut.slice(0, 5)} - ${seance.heure_fin.slice(0, 5)}`;
  return "Durée libre";
}

function getTitle(seance: Seance): string {
  return safeText(seance.titre) || safeText(seance.title) || safeText(seance.name) || "Séance ATHLO";
}

function getPerson(seance: Seance, isCoach: boolean): string {
  if (isCoach) {
    return safeText(seance.client_name) || safeText(seance.athlete?.name) || safeText(seance.client?.name) || "Athlète à définir";
  }
  return safeText(seance.coach_name) || safeText(seance.coach?.name) || "Coach ATHLO";
}

function getStatus(seance: Seance): "upcoming" | "completed" | "missed" | "cancelled" {
  const status = safeText(seance.status || seance.mon_statut).toLowerCase();
  if (seance.est_completee || status.includes("present") || status.includes("complete")) return "completed";
  if (status.includes("absent") || status.includes("rate") || status.includes("raté")) return "missed";
  if (status.includes("annul")) return "cancelled";
  return "upcoming";
}

function getStatusLabel(status: ReturnType<typeof getStatus>): string {
  if (status === "completed") return "Complétée";
  if (status === "missed") return "Ratée";
  if (status === "cancelled") return "Annulée";
  return "À venir";
}

function getOwnInscriptionId(seance: Seance): number | null {
  const direct = seance.participants?.find((participant) => safeText(participant.statut).toUpperCase() === safeText(seance.mon_statut).toUpperCase());
  const fallback = seance.participants?.[0];
  const id = Number(direct?.id ?? fallback?.id);
  return Number.isFinite(id) ? id : null;
}

function groupSeancesByDate(seances: Seance[]): GroupedSeances {
  const map = new Map<string, Seance[]>();

  seances.forEach((seance) => {
    const key = getDateKey(seance);
    map.set(key, [...(map.get(key) ?? []), seance]);
  });

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, items]) => ({
      dateKey,
      label: formatDateLabel(dateKey),
      seances: items.sort((a, b) => formatTime(a).localeCompare(formatTime(b))),
    }));
}

function getWeekDates() {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7));

  return DAYS.map((day, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      day,
      number: date.getDate(),
      key: date.toISOString().slice(0, 10),
      isToday: date.toDateString() === today.toDateString(),
    };
  });
}

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDatePreset(daysToAdd: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysToAdd);
  return toDateInputValue(date);
}

function addMinutesToTime(time: string, minutes: number): string {
  const [hoursRaw, minutesRaw] = time.split(":");
  const hours = Number(hoursRaw);
  const baseMinutes = Number(minutesRaw);
  if (!Number.isFinite(hours) || !Number.isFinite(baseMinutes)) return "";
  const total = hours * 60 + baseMinutes + minutes;
  const nextHours = Math.floor(total / 60) % 24;
  const nextMinutes = total % 60;
  return `${String(nextHours).padStart(2, "0")}:${String(nextMinutes).padStart(2, "0")}`;
}

function getSelectedDuration(form: CreateForm): number | null {
  if (!form.heure_debut || !form.heure_fin) return null;
  const [startHour, startMinute] = form.heure_debut.split(":").map(Number);
  const [endHour, endMinute] = form.heure_fin.split(":").map(Number);
  if (![startHour, startMinute, endHour, endMinute].every(Number.isFinite)) return null;
  return endHour * 60 + endMinute - (startHour * 60 + startMinute);
}

function SkeletonList() {
  return (
    <>
      <View style={styles.skeleton} />
      <View style={styles.skeleton} />
      <View style={styles.skeleton} />
    </>
  );
}

export default function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isCoach = user?.userType === "coach";
  const { seances, indisponibilites, isLoading, error, refetch } = useSessions();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState<CreateForm>({ titre: "", jour_prevu: "", heure_debut: "", heure_fin: "" });

  const weekDates = useMemo(() => getWeekDates(), []);
  const visibleSeances = selectedDate ? seances.filter((seance) => getDateKey(seance) === selectedDate) : seances;
  const visibleIndispos = selectedDate ? indisponibilites.filter((item) => getIndispoDateKey(item) === selectedDate) : indisponibilites;
  const grouped = useMemo(() => groupSeancesByDate(visibleSeances), [visibleSeances]);
  const datesWithEvents = new Set([...seances.map(getDateKey), ...indisponibilites.map(getIndispoDateKey)]);

  const handleReserve = (seance: Seance) => {
    Alert.alert("Réserver la séance", `Confirmer la réservation de “${getTitle(seance)}” ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Réserver",
        onPress: () => {
          void runAction(async () => reserverSeance(Number(seance.id)));
        },
      },
    ]);
  };

  const handleCancel = (seance: Seance) => {
    const inscriptionId = getOwnInscriptionId(seance);
    if (!inscriptionId) {
      setActionError("Impossible d'annuler : inscription introuvable pour cette séance.");
      return;
    }

    Alert.alert("Annuler la réservation", `Annuler ta réservation pour “${getTitle(seance)}” ?`, [
      { text: "Garder", style: "cancel" },
      {
        text: "Annuler",
        style: "destructive",
        onPress: () => {
          void runAction(async () => annulerSeance(inscriptionId));
        },
      },
    ]);
  };

  const runAction = async (action: () => Promise<void>) => {
    setIsSubmitting(true);
    setActionError(null);
    try {
      await action();
      await refetch();
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : "Action impossible pour le moment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreate = async () => {
    setIsSubmitting(true);
    setActionError(null);
    try {
      await createSeance({ ...form, est_collective: false, capacite_max: 1 });
      setForm({ titre: "", jour_prevu: "", heure_debut: "", heure_fin: "" });
      setShowCreateForm(false);
      await refetch();
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : "Création impossible pour le moment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>{isCoach ? "Agenda coach" : "Planning athlète"}</Text>
          <Text style={styles.headerTitle}>Planning</Text>
        </View>
        {isCoach ? (
          <Pressable onPress={() => setShowCreateForm((value) => !value)} style={styles.addButton}>
            <Feather name="plus" size={20} color="#FFFFFF" />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.calendar}>
        <View style={styles.weekRow}>
          {weekDates.map((item) => {
            const selected = selectedDate === item.key;
            const hasEvent = datesWithEvents.has(item.key);
            return (
              <Pressable key={item.key} onPress={() => setSelectedDate(selected ? null : item.key)} style={[styles.dayCell, selected && styles.dayCellSelected, item.isToday && !selected && styles.dayCellToday]}>
                <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{item.day}</Text>
                <Text style={[styles.dayNumber, selected && styles.dayTextSelected]}>{item.number}</Text>
                {hasEvent && !selected ? <View style={styles.dayDot} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
        {showCreateForm ? (
          <View style={styles.createForm}>
            <Text style={styles.formTitle}>Créer une séance</Text>
            <TextInput placeholder="Titre" placeholderTextColor="#6B7280" value={form.titre} onChangeText={(titre) => setForm((value) => ({ ...value, titre }))} style={styles.input} />
            <TextInput placeholder="Date YYYY-MM-DD" placeholderTextColor="#6B7280" value={form.jour_prevu} onChangeText={(jour_prevu) => setForm((value) => ({ ...value, jour_prevu }))} style={styles.input} />
            <View style={styles.quickRow}>
              <Pressable onPress={() => setForm((value) => ({ ...value, jour_prevu: getDatePreset(0) }))} style={styles.quickChip}>
                <Text style={styles.quickChipText}>Aujourd'hui</Text>
              </Pressable>
              <Pressable onPress={() => setForm((value) => ({ ...value, jour_prevu: getDatePreset(1) }))} style={styles.quickChip}>
                <Text style={styles.quickChipText}>Demain</Text>
              </Pressable>
              <Pressable onPress={() => setForm((value) => ({ ...value, jour_prevu: getDatePreset(7) }))} style={styles.quickChip}>
                <Text style={styles.quickChipText}>+7 jours</Text>
              </Pressable>
            </View>
            <View style={styles.inputRow}>
              <TextInput placeholder="Début HH:MM" placeholderTextColor="#6B7280" value={form.heure_debut} onChangeText={(heure_debut) => setForm((value) => ({ ...value, heure_debut }))} style={[styles.input, { flex: 1 }]} />
              <TextInput placeholder="Fin HH:MM" placeholderTextColor="#6B7280" value={form.heure_fin} onChangeText={(heure_fin) => setForm((value) => ({ ...value, heure_fin }))} style={[styles.input, { flex: 1 }]} />
            </View>
            <View style={styles.quickRow}>
              {TIME_PRESETS.map((preset) => (
                <Pressable key={preset.start} onPress={() => setForm((value) => ({ ...value, heure_debut: preset.start, heure_fin: preset.end }))} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>{preset.start}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable disabled={isSubmitting} onPress={() => void handleCreate()} style={styles.createSubmit}>
              <Text style={styles.createSubmitText}>{isSubmitting ? "Création..." : "Créer"}</Text>
            </Pressable>
          </View>
        ) : null}

        {actionError ? <View style={styles.errorCard}><Text style={styles.errorText}>{actionError}</Text></View> : null}
        {isLoading ? <SkeletonList /> : null}
        {!isLoading && error ? <View style={styles.errorCard}><Text style={styles.errorTitle}>Erreur planning</Text><Text style={styles.errorText}>{error}</Text><Pressable onPress={() => void refetch()} style={styles.retryButton}><Text style={styles.retryText}>Réessayer</Text></Pressable></View> : null}
        {!isLoading && !error && grouped.length === 0 && visibleIndispos.length === 0 ? <EmptyState /> : null}

        {!isLoading && !error ? grouped.map((group) => (
          <View key={group.dateKey}>
            <Text style={styles.dateTitle}>{group.label}</Text>
            {group.seances.map((seance) => <SeanceCard key={String(seance.id)} seance={seance} isCoach={isCoach} isSubmitting={isSubmitting} onReserve={handleReserve} onCancel={handleCancel} />)}
          </View>
        )) : null}

        {!isLoading && !error && visibleIndispos.length > 0 ? (
          <View>
            <Text style={styles.dateTitle}>Indisponibilités</Text>
            {visibleIndispos.map((item) => <IndisponibiliteCard key={String(item.id)} indisponibilite={item} />)}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function SeanceCard({ seance, isCoach, isSubmitting, onReserve, onCancel }: { seance: Seance; isCoach: boolean; isSubmitting: boolean; onReserve: (seance: Seance) => void; onCancel: (seance: Seance) => void }) {
  const status = getStatus(seance);
  const isRegistered = Boolean(seance.est_inscrit || seance.mon_statut);

  return (
    <View style={styles.sessionCard}>
      <View style={styles.cardGlow} />
      <View style={[styles.statusBadge, status === "completed" && styles.statusCompleted, (status === "cancelled" || status === "missed") && styles.statusDanger]}>
        <Text style={[styles.statusText, status === "completed" && styles.statusCompletedText, (status === "cancelled" || status === "missed") && styles.statusDangerText]}>{getStatusLabel(status)}</Text>
      </View>
      <Text style={styles.timeText}>{formatTime(seance)}</Text>
      <Text style={styles.durationText}>{formatDuration(seance)}</Text>
      <Text style={styles.sessionTitle}>{getTitle(seance)}</Text>
      <View style={styles.personRow}>
        <Feather name="user" size={12} color="#6B7280" />
        <Text style={styles.personText}>{getPerson(seance, isCoach)}</Text>
      </View>
      {!isCoach && status === "upcoming" ? (
        <View style={styles.actionRow}>
          {isRegistered ? <Pressable disabled={isSubmitting} onPress={() => onCancel(seance)} style={styles.cancelButton}><Text style={styles.cancelText}>Annuler</Text></Pressable> : null}
          {!isRegistered ? <Pressable disabled={isSubmitting} onPress={() => onReserve(seance)} style={styles.reserveButton}><Text style={styles.reserveText}>Réserver</Text></Pressable> : null}
        </View>
      ) : null}
    </View>
  );
}

function IndisponibiliteCard({ indisponibilite }: { indisponibilite: Indisponibilite }) {
  const title = safeText(indisponibilite.titre) || safeText(indisponibilite.title) || "Indisponible";
  const start = safeText(indisponibilite.heure_debut) || "--:--";
  const end = safeText(indisponibilite.heure_fin) || "--:--";

  return (
    <View style={styles.unavailableCard}>
      <Feather name="slash" size={18} color="#6B7280" />
      <View style={{ flex: 1 }}>
        <Text style={styles.unavailableTitle}>{title}</Text>
        <Text style={styles.unavailableText}>{formatDateLabel(getIndispoDateKey(indisponibilite))} • {start.slice(0, 5)} - {end.slice(0, 5)}</Text>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyCard}>
      <Feather name="calendar" size={46} color={PRIMARY} />
      <Text style={styles.emptyTitle}>Aucune séance</Text>
      <Text style={styles.emptyText}>Ton planning apparaîtra ici dès qu’une séance sera prévue.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BACKGROUND },
  header: { paddingHorizontal: 20, paddingBottom: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { color: "#6B7280", fontSize: 10, fontWeight: "900", letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 },
  headerTitle: { color: "#FFFFFF", fontSize: 32, fontWeight: "900", fontStyle: "italic" },
  addButton: { width: 44, height: 44, borderRadius: 16, backgroundColor: PRIMARY, alignItems: "center", justifyContent: "center" },
  calendar: { marginHorizontal: 20, padding: 14, backgroundColor: CARD, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", borderRadius: 24, marginBottom: 10 },
  weekRow: { flexDirection: "row", justifyContent: "space-between" },
  dayCell: { alignItems: "center", justifyContent: "center", minWidth: 40, paddingVertical: 10, borderRadius: 16, gap: 4 },
  dayCellSelected: { backgroundColor: PRIMARY },
  dayCellToday: { backgroundColor: "rgba(255,106,0,0.10)" },
  dayText: { color: "#6B7280", fontSize: 11, fontWeight: "800" },
  dayNumber: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  dayTextSelected: { color: "#FFFFFF" },
  dayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: PRIMARY },
  scroll: { paddingHorizontal: 20 },
  dateTitle: { color: PRIMARY, textTransform: "uppercase", letterSpacing: 2.5, fontSize: 12, fontWeight: "900", marginTop: 24, marginBottom: 12, marginLeft: 8 },
  sessionCard: { backgroundColor: CARD, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", borderRadius: 24, padding: 20, marginBottom: 16, position: "relative", overflow: "hidden" },
  cardGlow: { position: "absolute", right: -40, bottom: -40, width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,106,0,0.07)" },
  timeText: { color: "#FFFFFF", fontSize: 22, fontWeight: "900", marginBottom: 2 },
  durationText: { color: "#9CA3AF", fontSize: 12, fontWeight: "800", marginBottom: 12 },
  sessionTitle: { color: "#D1D5DB", fontSize: 14, fontWeight: "700", marginBottom: 14, maxWidth: "72%" },
  personRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  personText: { color: "#6B7280", fontSize: 12, fontWeight: "800" },
  statusBadge: { position: "absolute", top: 20, right: 20, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: "rgba(255,255,255,0.10)" },
  statusText: { color: "#FFFFFF", fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1.2 },
  statusCompleted: { backgroundColor: "rgba(34,197,94,0.10)", borderWidth: 1, borderColor: "rgba(34,197,94,0.20)" },
  statusCompletedText: { color: "#4ADE80" },
  statusDanger: { backgroundColor: "rgba(239,68,68,0.10)", borderWidth: 1, borderColor: "rgba(239,68,68,0.20)" },
  statusDangerText: { color: "#F87171" },
  actionRow: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 12, marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.05)" },
  reserveButton: { backgroundColor: PRIMARY, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  reserveText: { color: "#FFFFFF", fontWeight: "900" },
  cancelButton: { backgroundColor: "transparent", borderWidth: 1, borderColor: "rgba(239,68,68,0.50)", paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  cancelText: { color: "#EF4444", fontWeight: "900" },
  unavailableCard: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: "rgba(19,19,23,0.50)", borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.10)", borderRadius: 18, padding: 16, marginBottom: 12 },
  unavailableTitle: { color: "#9CA3AF", fontSize: 14, fontWeight: "900" },
  unavailableText: { color: "#6B7280", fontSize: 12, fontWeight: "700", marginTop: 3 },
  skeleton: { height: 128, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 24, marginBottom: 16 },
  errorCard: { backgroundColor: "rgba(239,68,68,0.10)", borderWidth: 1, borderColor: "rgba(239,68,68,0.20)", borderRadius: 16, padding: 16, marginBottom: 16, gap: 8 },
  errorTitle: { color: "#FFFFFF", fontWeight: "900" },
  errorText: { color: "#FCA5A5", fontSize: 13, lineHeight: 18, fontWeight: "700" },
  retryButton: { alignSelf: "flex-start", backgroundColor: PRIMARY, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  retryText: { color: "#FFFFFF", fontWeight: "900" },
  emptyCard: { alignItems: "center", justifyContent: "center", backgroundColor: CARD, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", borderRadius: 24, padding: 30, marginTop: 26, gap: 10 },
  emptyTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  emptyText: { color: "#6B7280", fontSize: 13, fontWeight: "700", textAlign: "center" },
  createForm: { backgroundColor: CARD, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", borderRadius: 24, padding: 16, marginBottom: 18, gap: 10 },
  formTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "900", marginBottom: 4 },
  input: { color: "#FFFFFF", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontWeight: "700" },
  inputRow: { flexDirection: "row", gap: 10 },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickChip: { backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  quickChipText: { color: "#D1D5DB", fontSize: 11, fontWeight: "900" },
  createSubmit: { backgroundColor: PRIMARY, borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  createSubmitText: { color: "#FFFFFF", fontWeight: "900" },
});
