import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useResponsableStatistiques } from "@/hooks/useResponsable";
import type { TopCoach, HeurePointe } from "@/lib/responsable-api";

// ─── Metric card ──────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub: string;
  accent?: string;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: "#131317", borderRadius: 20, padding: 20 }}>
      <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 }}>
        {label}
      </Text>
      <Text style={{ color: accent ?? "#FCF8FE", fontSize: 36, fontWeight: "900", marginTop: 8 }}>
        {value}
      </Text>
      <Text style={{ color: "#ACAAB0", fontSize: 12, marginTop: 4 }}>{sub}</Text>
    </View>
  );
}

// ─── Top coach row ────────────────────────────────────────────────────────────

function TopCoachRow({ coach, rank }: { coach: TopCoach; rank: number }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: "#1F1F25",
        borderRadius: 14,
        padding: 14,
        marginBottom: 8,
      }}
    >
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
        <Text style={{ color: "#FF915A", fontWeight: "900", fontSize: 14 }}>{rank}</Text>
      </View>
      <Text style={{ flex: 1, color: "#FCF8FE", fontWeight: "700", fontSize: 14 }}>{coach.nom}</Text>
      <Text style={{ color: "#ACAAB0", fontWeight: "700", fontSize: 13 }}>{coach.seances} séances</Text>
    </View>
  );
}

// ─── Peak hour row ────────────────────────────────────────────────────────────

function PeakHourRow({ hp, rank }: { hp: HeurePointe; rank: number }) {
  const barWidths = ["100%", "70%", "45%"] as const;
  const barColors = ["#FF7351", "#FF915A", "#FF915A"];
  const barWidth = barWidths[rank] ?? "40%";
  const barColor = barColors[rank] ?? "#FF915A";

  return (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
        <Text style={{ color: "#FCF8FE", fontWeight: "700", fontSize: 13 }}>
          Créneau de {hp.heure}
        </Text>
        <Text style={{ color: "#ACAAB0", fontSize: 12 }}>{hp.nb_seances} séances</Text>
      </View>
      <View style={{ height: 6, backgroundColor: "#1F1F25", borderRadius: 3, overflow: "hidden" }}>
        <View
          style={{
            width: barWidth as any,
            height: "100%",
            backgroundColor: barColor,
            borderRadius: 3,
          }}
        />
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function StatsScreen() {
  const { data, isLoading, error, refetch } = useResponsableStatistiques();

  if (isLoading && !data) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#FF915A", fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.5 }}>
            Calcul des données…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
          <Text style={{ color: "#FF7351", fontWeight: "700", textAlign: "center" }}>
            {error ?? "Impossible de charger les statistiques."}
          </Text>
          <TouchableOpacity
            onPress={refetch}
            style={{ marginTop: 16, backgroundColor: "#FF915A", borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}
          >
            <Text style={{ color: "#fff", fontWeight: "700" }}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#FF915A" />}
      >
        {/* Header */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ color: "#ACAAB0", fontSize: 11, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase" }}>
            Rapport d'Activité — {data.mois}
          </Text>
          <Text style={{ color: "#FCF8FE", fontSize: 24, fontWeight: "900", marginTop: 4 }}>
            Statistiques d'Exploitation
          </Text>
        </View>

        {/* Top metrics */}
        <View style={{ gap: 8, marginBottom: 20 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <MetricCard
              label="Fréquentation cumulée"
              value={data.frequentation}
              sub="Athlètes ayant participé"
            />
            <MetricCard
              label="Taux de remplissage"
              value={`${data.taux_remplissage}%`}
              sub="Capacité utilisée"
              accent="#FF915A"
            />
          </View>
          <View
            style={{
              backgroundColor: "#131317",
              borderRadius: 20,
              padding: 20,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <Ionicons name="cash-outline" size={24} color="#FCF8FE" />
            <View>
              <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 }}>
                Revenus générés (local)
              </Text>
              <Text style={{ color: "#FCF8FE", fontSize: 28, fontWeight: "900", marginTop: 4 }}>
                {data.revenus_mois.toLocaleString("fr-FR")} €
              </Text>
              <Text style={{ color: "#ACAAB0", fontSize: 12, marginTop: 2 }}>
                Commandes validées ce mois-ci
              </Text>
            </View>
          </View>
        </View>

        {/* Top coachs */}
        <View style={{ backgroundColor: "#131317", borderRadius: 20, padding: 20, marginBottom: 16 }}>
          <Text style={{ color: "#FCF8FE", fontWeight: "800", fontSize: 16, marginBottom: 16 }}>
            Top Coachs (ce mois-ci)
          </Text>
          {data.top_coachs.length === 0 ? (
            <Text style={{ color: "#ACAAB0" }}>Aucune donnée pour ce mois.</Text>
          ) : (
            data.top_coachs.map((coach, i) => (
              <TopCoachRow key={i} coach={coach} rank={i + 1} />
            ))
          )}
        </View>

        {/* Peak hours */}
        <View style={{ backgroundColor: "#131317", borderRadius: 20, padding: 20 }}>
          <Text style={{ color: "#FCF8FE", fontWeight: "800", fontSize: 16, marginBottom: 16 }}>
            Heures de Pointe (Top 3)
          </Text>
          {data.heures_pointe.length === 0 ? (
            <Text style={{ color: "#ACAAB0" }}>Pas de séances prévues ce mois-ci.</Text>
          ) : (
            data.heures_pointe.map((hp, i) => (
              <PeakHourRow key={i} hp={hp} rank={i} />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
