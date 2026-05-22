import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useResponsablePlanning } from "@/hooks/useResponsable";
import type { SeancePlanning } from "@/lib/responsable-api";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function formatDateDisplay(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function todayISO(): string {
  return new Date().toISOString().split("T")[0]!;
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0]!;
}

// ─── Seance card ──────────────────────────────────────────────────────────────

function SeanceCard({ seance }: { seance: SeancePlanning }) {
  const isFull = seance.inscrits_count >= seance.capacite_max;
  const pct = seance.capacite_max > 0
    ? Math.min(100, (seance.inscrits_count / seance.capacite_max) * 100)
    : 0;

  return (
    <View
      style={{
        backgroundColor: "#1F1F25",
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        borderLeftWidth: 3,
        borderLeftColor: isFull ? "#FF7351" : "#FF915A",
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#FCF8FE", fontWeight: "800", fontSize: 15 }}>{seance.titre}</Text>
          <Text style={{ color: "#ACAAB0", fontSize: 12, marginTop: 2 }}>{seance.coach_nom}</Text>
        </View>
        {isFull ? (
          <View style={{ backgroundColor: "#FF735120", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ color: "#FF7351", fontSize: 10, fontWeight: "700" }}>COMPLET</Text>
          </View>
        ) : null}
      </View>

      {/* Time + capacity */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginTop: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Ionicons name="time-outline" size={14} color="#ACAAB0" />
          <Text style={{ color: "#ACAAB0", fontSize: 12 }}>
            {seance.heure_debut} – {seance.heure_fin}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Ionicons name="people-outline" size={14} color="#ACAAB0" />
          <Text style={{ color: isFull ? "#FF7351" : "#ACAAB0", fontSize: 12, fontWeight: "600" }}>
            {seance.inscrits_count}/{seance.capacite_max}
          </Text>
        </View>
      </View>

      {/* Fill bar */}
      <View style={{ height: 4, backgroundColor: "#131317", borderRadius: 2, marginTop: 10, overflow: "hidden" }}>
        <View
          style={{
            width: `${pct}%`,
            height: "100%",
            backgroundColor: isFull ? "#FF7351" : "#FF915A",
            borderRadius: 2,
          }}
        />
      </View>
    </View>
  );
}

// ─── Coach section ────────────────────────────────────────────────────────────

function CoachSection({ coachName, seances }: { coachName: string; seances: SeancePlanning[] }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: "#FF915A20",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#FF915A", fontWeight: "900", fontSize: 14 }}>
            {coachName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View>
          <Text style={{ color: "#FCF8FE", fontWeight: "800", fontSize: 14 }}>{coachName}</Text>
          <Text style={{ color: "#ACAAB0", fontSize: 11 }}>{seances.length} séance(s)</Text>
        </View>
      </View>
      {seances.map((s) => (
        <SeanceCard key={s.id} seance={s} />
      ))}
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function PlanningScreen() {
  const [date, setDate] = useState<string>(todayISO());
  const { data, isLoading, error, refetch } = useResponsablePlanning(date);

  // Group by coach
  const grouped: Record<string, SeancePlanning[]> = {};
  data?.seances.forEach((s) => {
    const key = s.coach_nom || "Sans coach";
    if (!grouped[key]) grouped[key] = [];
    grouped[key]!.push(s);
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#FF915A" />}
      >
        {/* Header */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ color: "#ACAAB0", fontSize: 11, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase" }}>
            Planning Global — {data?.salle_nom}
          </Text>
          <Text style={{ color: "#FCF8FE", fontSize: 24, fontWeight: "900", marginTop: 4 }}>
            Timeline d'Activité
          </Text>
        </View>

        {/* Date navigator */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#131317",
            borderRadius: 16,
            padding: 12,
            marginBottom: 20,
          }}
        >
          <TouchableOpacity
            onPress={() => setDate((d) => addDays(d, -1))}
            style={{ padding: 8 }}
          >
            <Ionicons name="chevron-back" size={20} color="#ACAAB0" />
          </TouchableOpacity>

          <View style={{ alignItems: "center" }}>
            <Text style={{ color: "#FCF8FE", fontWeight: "700", fontSize: 14, textTransform: "capitalize" }}>
              {formatDateDisplay(date)}
            </Text>
            {date === todayISO() && (
              <Text style={{ color: "#FF915A", fontSize: 10, fontWeight: "700", marginTop: 2 }}>
                Aujourd'hui
              </Text>
            )}
          </View>

          <TouchableOpacity
            onPress={() => setDate((d) => addDays(d, 1))}
            style={{ padding: 8 }}
          >
            <Ionicons name="chevron-forward" size={20} color="#ACAAB0" />
          </TouchableOpacity>
        </View>

        {/* Today shortcut */}
        {date !== todayISO() && (
          <TouchableOpacity
            onPress={() => setDate(todayISO())}
            style={{
              backgroundColor: "#FF915A20",
              borderRadius: 12,
              paddingVertical: 8,
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <Text style={{ color: "#FF915A", fontWeight: "700", fontSize: 13 }}>
              Revenir à aujourd'hui
            </Text>
          </TouchableOpacity>
        )}

        {/* Content */}
        {error ? (
          <Text style={{ color: "#FF7351", fontWeight: "700", textAlign: "center", marginTop: 40 }}>
            {error}
          </Text>
        ) : isLoading && !data ? (
          <Text style={{ color: "#FF915A", fontWeight: "700", textAlign: "center", marginTop: 40 }}>
            Chargement du planning…
          </Text>
        ) : Object.keys(grouped).length === 0 ? (
          <View style={{ alignItems: "center", marginTop: 60 }}>
            <Ionicons name="calendar-outline" size={48} color="#1F1F25" />
            <Text style={{ color: "#ACAAB0", marginTop: 12, fontWeight: "600" }}>
              Aucune séance planifiée pour cette date.
            </Text>
          </View>
        ) : (
          Object.entries(grouped).map(([coachName, seances]) => (
            <CoachSection key={coachName} coachName={coachName} seances={seances} />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
