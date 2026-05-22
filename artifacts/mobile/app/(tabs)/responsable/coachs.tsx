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

import { useResponsableSupervision } from "@/hooks/useResponsable";
import type { CoachSupervision } from "@/lib/responsable-api";

// ─── Activity color mapping (backend sends CSS class names) ──────────────────

function activityColor(indexColor: string): string {
  if (indexColor.includes("ff7351")) return "#FF7351";
  if (indexColor.includes("ff915a")) return "#FF915A";
  if (indexColor.includes("acaab0")) return "#ACAAB0";
  return "#48474C";
}

// ─── Coach row ────────────────────────────────────────────────────────────────

function CoachRow({ coach }: { coach: CoachSupervision }) {
  const color = activityColor(coach.index_color);

  return (
    <View
      style={{
        backgroundColor: "#1F1F25",
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: "#FF915A20",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#FF915A", fontWeight: "900", fontSize: 16 }}>
            {coach.nom.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#FCF8FE", fontWeight: "800", fontSize: 15 }}>{coach.nom}</Text>
          <Text style={{ color, fontSize: 12, fontWeight: "700", marginTop: 1 }}>
            {coach.index_text}
          </Text>
        </View>
        <Text style={{ color: "#FCF8FE", fontWeight: "900", fontSize: 16 }}>
          {coach.revenus_generes.toLocaleString("fr-FR")} €
        </Text>
      </View>

      {/* Stats row */}
      <View style={{ flexDirection: "row", gap: 16 }}>
        <View>
          <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.8 }}>
            Séances (mois)
          </Text>
          <Text style={{ color: "#FCF8FE", fontWeight: "800", fontSize: 16, marginTop: 2 }}>
            {coach.seances_mois}
          </Text>
        </View>
        <View>
          <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.8 }}>
            Aujourd'hui
          </Text>
          <Text style={{ color: coach.seances_jour > 0 ? "#FF915A" : "#FCF8FE", fontWeight: "800", fontSize: 16, marginTop: 2 }}>
            {coach.seances_jour}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.8 }}>
            Occupation
          </Text>
          <View style={{ height: 6, backgroundColor: "#131317", borderRadius: 3, marginTop: 6, overflow: "hidden" }}>
            <View
              style={{
                width: `${Math.min(100, coach.taux_occupation)}%`,
                height: "100%",
                backgroundColor: color,
                borderRadius: 3,
              }}
            />
          </View>
          <Text style={{ color: "#ACAAB0", fontSize: 10, marginTop: 2 }}>
            {coach.taux_occupation}%
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function CoachsScreen() {
  const { data, isLoading, error, refetch } = useResponsableSupervision();

  if (isLoading && !data) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#FF915A", fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.5 }}>
            Chargement de la supervision…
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
            {error ?? "Erreur de chargement."}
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

  const { kpis, coachs, salle_nom } = data;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#FF915A" />}
      >
        {/* Header */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ color: "#ACAAB0", fontSize: 11, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase" }}>
            Supervision des Coachs — {salle_nom}
          </Text>
          <Text style={{ color: "#FCF8FE", fontSize: 24, fontWeight: "900", marginTop: 4 }}>
            Performances & Activité
          </Text>
        </View>

        {/* KPI cards */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 20 }}>
          <View style={{ flex: 1, backgroundColor: "#131317", borderRadius: 16, padding: 16 }}>
            <Ionicons name="people-outline" size={20} color="#ACAAB0" />
            <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8, marginTop: 8 }}>
              Coachs affiliés
            </Text>
            <Text style={{ color: "#FCF8FE", fontSize: 28, fontWeight: "900", marginTop: 4 }}>
              {kpis.total_coachs}
            </Text>
          </View>
          <View style={{ flex: 1, backgroundColor: "#131317", borderRadius: 16, padding: 16 }}>
            <Ionicons name="flash-outline" size={20} color="#FF915A" />
            <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8, marginTop: 8 }}>
              Actifs aujourd'hui
            </Text>
            <Text style={{ color: "#FCF8FE", fontSize: 28, fontWeight: "900", marginTop: 4 }}>
              {kpis.coachs_actifs_jour}
            </Text>
          </View>
        </View>

        {/* Revenus mois */}
        <View
          style={{
            backgroundColor: "#131317",
            borderRadius: 16,
            padding: 16,
            marginBottom: 20,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Ionicons name="card-outline" size={24} color="#FF915A" />
          <View>
            <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 }}>
              Revenus générés (mois en cours)
            </Text>
            <Text style={{ color: "#FF915A", fontSize: 26, fontWeight: "900", marginTop: 2 }}>
              {kpis.total_commissions.toLocaleString("fr-FR")} €
            </Text>
          </View>
        </View>

        {/* Coach list */}
        <Text style={{ color: "#FCF8FE", fontSize: 16, fontWeight: "800", marginBottom: 12 }}>
          Supervision Active
        </Text>

        {coachs.length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 40 }}>
            <Ionicons name="person-outline" size={48} color="#1F1F25" />
            <Text style={{ color: "#ACAAB0", marginTop: 12, fontWeight: "600" }}>
              Aucun coach affilié à cette salle.
            </Text>
          </View>
        ) : (
          coachs.map((coach) => <CoachRow key={coach.id} coach={coach} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
