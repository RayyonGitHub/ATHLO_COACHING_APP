import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useResponsableDashboard } from "@/hooks/useResponsable";
import type { DashboardKpis } from "@/lib/responsable-api";

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  icon,
  accent,
  tag,
}: {
  label: string;
  value: string | number;
  icon: string;
  accent: string;
  tag?: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: "46%",
        backgroundColor: "#1F1F25",
        borderRadius: 20,
        padding: 18,
        margin: 4,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View
          style={{
            backgroundColor: accent + "20",
            borderRadius: 12,
            padding: 8,
          }}
        >
          <Ionicons name={icon as any} size={20} color={accent} />
        </View>
        {tag ? (
          <Text style={{ color: accent, fontSize: 10, fontWeight: "700" }}>{tag}</Text>
        ) : null}
      </View>
      <Text style={{ color: "#ACAAB0", fontSize: 11, marginTop: 12, fontWeight: "600" }}>
        {label}
      </Text>
      <Text style={{ color: "#FCF8FE", fontSize: 26, fontWeight: "900", marginTop: 4 }}>
        {value}
      </Text>
    </View>
  );
}

// ─── Occupation ring ──────────────────────────────────────────────────────────

function OccupationCard({ kpis }: { kpis: DashboardKpis }) {
  return (
    <View
      style={{
        backgroundColor: "#131317",
        borderRadius: 24,
        padding: 24,
        marginBottom: 8,
      }}
    >
      <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase" }}>
        Taux d'occupation
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12, gap: 24 }}>
        {/* Big number */}
        <View>
          <Text style={{ color: "#FCF8FE", fontSize: 56, fontWeight: "900", lineHeight: 60 }}>
            {kpis.taux_occupation}
            <Text style={{ color: "#FF915A", fontSize: 28 }}>%</Text>
          </Text>
          <Text style={{ color: "#ACAAB0", fontSize: 12, marginTop: 4 }}>
            {kpis.clients_presents} athlètes présents
          </Text>
        </View>
        {/* Mini stats */}
        <View style={{ flex: 1, gap: 10 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: "#ACAAB0", fontSize: 12 }}>Cours complets</Text>
            <Text style={{ color: kpis.cours_complets > 0 ? "#FF7351" : "#FCF8FE", fontSize: 12, fontWeight: "700" }}>
              {kpis.cours_complets}
            </Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: "#ACAAB0", fontSize: 12 }}>En attente</Text>
            <Text style={{ color: "#FCF8FE", fontSize: 12, fontWeight: "700" }}>
              {kpis.reservations_attente}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ResponsableDashboardScreen() {
  const { user, logout } = useAuth();
  const { data, isLoading, error, refetch } = useResponsableDashboard();

  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  if (isLoading && !data) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#FF915A", fontWeight: "700", letterSpacing: 2, textTransform: "uppercase" }}>
            Chargement du cockpit…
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
            {error ?? "Impossible de charger les données."}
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

  const { kpis, salle_nom } = data;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#FF915A" />}
      >
        {/* Header */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <View>
            <Text style={{ color: "#ACAAB0", fontSize: 12, textTransform: "capitalize" }}>{today}</Text>
            <Text style={{ color: "#FCF8FE", fontSize: 22, fontWeight: "900", marginTop: 2 }}>
              {salle_nom}
            </Text>
            <Text style={{ color: "#ACAAB0", fontSize: 13, marginTop: 2 }}>
              Bonjour, {user?.name}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/responsable/settings")}
            style={{ backgroundColor: "#1F1F25", borderRadius: 12, padding: 10 }}
          >
            <Ionicons name="settings-outline" size={20} color="#ACAAB0" />
          </TouchableOpacity>
        </View>

        {/* Occupation */}
        <OccupationCard kpis={kpis} />

        {/* KPI Grid */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginTop: 8 }}>
          <KpiCard
            label="Séances du jour"
            value={kpis.seances_jour}
            icon="fitness-outline"
            accent="#FF915A"
            tag="Aujourd'hui"
          />
          <KpiCard
            label="Coachs actifs"
            value={kpis.coachs_actifs}
            icon="people-outline"
            accent="#FFC96F"
            tag="En service"
          />
          <KpiCard
            label="Réservations en attente"
            value={kpis.reservations_attente}
            icon="time-outline"
            accent="#ACAAB0"
          />
          <KpiCard
            label="Cours complets"
            value={kpis.cours_complets}
            icon="lock-closed-outline"
            accent={kpis.cours_complets > 0 ? "#FF7351" : "#ACAAB0"}
            tag={kpis.cours_complets > 0 ? "Forte demande" : undefined}
          />
        </View>

        {/* Revenus */}
        <View
          style={{
            backgroundColor: "#131317",
            borderRadius: 24,
            padding: 24,
            marginTop: 12,
          }}
        >
          <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase" }}>
            Revenus locaux (aujourd'hui)
          </Text>
          <Text style={{ color: "#FCF8FE", fontSize: 40, fontWeight: "900", marginTop: 8 }}>
            {kpis.revenus_generes.toLocaleString("fr-FR")} €
          </Text>
          <Text style={{ color: "#ACAAB0", fontSize: 12, marginTop: 4 }}>
            Commandes validées des coachs affiliés
          </Text>
        </View>

        {/* Quick actions */}
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/responsable/planning")}
            style={{ flex: 1, backgroundColor: "#FF915A", borderRadius: 16, paddingVertical: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }}
          >
            <Ionicons name="calendar-outline" size={18} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>Planning</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/responsable/coachs")}
            style={{ flex: 1, backgroundColor: "#1F1F25", borderRadius: 16, paddingVertical: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }}
          >
            <Ionicons name="people-outline" size={18} color="#FCF8FE" />
            <Text style={{ color: "#FCF8FE", fontWeight: "700", fontSize: 14 }}>Coachs</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
