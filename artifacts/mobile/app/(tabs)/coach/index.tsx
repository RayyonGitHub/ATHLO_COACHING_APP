import { router } from "expo-router";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import { SafeAreaView } from "react-native-safe-area-context";

import { NotificationBell } from "@/components/NotificationBell";
import { useAuth } from "@/context/AuthContext";
import { useDashboard } from "@/hooks/useDashboard";
import { useCoachNotifications } from "@/hooks/useNotifications";
import type { Client, CoachProfile, Seance } from "@/lib/types";

const SCREEN_W = Dimensions.get("window").width;
const CHART_W = SCREEN_W - 48; // px-6 both sides

// --- Skeleton ---

function Skeleton({ w, h, className }: { w?: number | `${number}%`; h: number; className?: string }) {
  const anim = useRef(new Animated.Value(0.4)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [anim]);

  return (
    <Animated.View
      style={{
        width: w ?? "100%",
        height: h,
        borderRadius: 10,
        backgroundColor: "#2D2D2D",
        opacity: anim,
      }}
      className={className}
    />
  );
}

function KpiSkeleton() {
  return (
    <View className="flex-row gap-3 mb-6">
      {[0, 1, 2].map((i) => (
        <View key={i} className="flex-1 bg-card rounded-2xl p-4 border border-border">
          <Skeleton h={12} w={60} className="mb-3" />
          <Skeleton h={28} w={48} />
        </View>
      ))}
    </View>
  );
}

// --- KPI card ---

interface KpiCardProps {
  label: string;
  value: string;
  borderColor: string;
  icon: string;
}

function KpiCard({ label, value, borderColor, icon }: KpiCardProps) {
  return (
    <View
      className="flex-1 bg-card rounded-2xl p-4 border border-border"
      style={{ borderLeftWidth: 3, borderLeftColor: borderColor }}
    >
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text className="text-xs text-gray-500 uppercase font-bold mt-2 mb-1">{label}</Text>
      <Text className="text-2xl font-black text-white">{value}</Text>
    </View>
  );
}

// --- Client card ---

function ClientCard({ client }: { client: Client }) {
  const initials =
    (client.prenom?.[0] ?? "").toUpperCase() +
    (client.nom?.[0] ?? "").toUpperCase() || "?";

  return (
    <View className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      <View className="w-10 h-10 rounded-full bg-[#2D2D2D] items-center justify-center mr-3">
        <Text className="text-white font-black text-sm">{initials}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">
          {client.prenom} {client.nom}
        </Text>
        <Text className="text-gray-500 text-xs mt-0.5">{client.email}</Text>
      </View>
    </View>
  );
}

// --- Seance row ---

function SeanceRow({ seance }: { seance: Seance }) {
  return (
    <View className="flex-row items-center bg-card border border-border rounded-xl px-4 py-3 mb-2">
      <View className="w-1 h-10 rounded-full bg-primary mr-3" />
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">{seance.titre}</Text>
        {(seance.athlete_prenom || seance.athlete_nom) && (
          <Text className="text-gray-500 text-xs mt-0.5">
            {seance.athlete_prenom} {seance.athlete_nom}
          </Text>
        )}
      </View>
      {seance.heure_prevue && (
        <Text className="text-primary text-xs font-semibold">{seance.heure_prevue}</Text>
      )}
    </View>
  );
}

// --- Error block ---

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="bg-card border border-border rounded-2xl p-6 items-center mb-4">
      <Text className="text-white font-semibold mb-1">Impossible de charger</Text>
      <Text className="text-gray-500 text-xs text-center mb-4">{message}</Text>
      <Pressable onPress={onRetry} className="bg-primary rounded-xl px-6 py-2">
        <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
      </Pressable>
    </View>
  );
}

// --- Main ---

export default function CoachDashboard() {
  const { user, profile, logout } = useAuth();
  const coach = profile as CoachProfile | null;
  const { analytics, clients, seances, isLoading, error, refetch } = useDashboard();
  const { unreadCount: notifCount } = useCoachNotifications();

  const firstName =
    coach?.prenom?.trim() ||
    user?.name?.split(" ")[0] ||
    "COACH";

  const today = new Date().toISOString().split("T")[0];
  const todaySeances = seances.filter((s) => s.jour_prevu === today);

  const isProfileIncomplete = !coach?.prenom?.trim() || !coach?.nom?.trim();

  // Chart data
  const chartLabels = analytics?.chart_data?.map((p) => p.label) ?? [];
  const chartValues = analytics?.chart_data?.map((p) => p.value) ?? [];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor="#FF6B00"
            colors={["#FF6B00"]}
          />
        }
      >
        <View className="px-6 pt-6 pb-8">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-white font-black italic uppercase tracking-tighter text-3xl flex-1">
              BONJOUR {firstName.toUpperCase()}
            </Text>
            <View className="flex-row items-center gap-3">
              <NotificationBell count={notifCount} target="/(tabs)/coach/notifications" />
              <Image
                source={require("../../../assets/logo.png")}
                style={{ width: 36, height: 36 }}
                resizeMode="contain"
              />
            </View>
          </View>
          <Text className="text-gray-400 mt-1 mb-6">Tableau de bord coach</Text>

          {/* Incomplete profile banner */}
          {isProfileIncomplete && (
            <Pressable
              onPress={() => router.push("/(tabs)/coach/settings")}
              className="flex-row items-center bg-primary/15 border border-primary/40 rounded-2xl px-4 py-3 mb-6"
            >
              <View className="flex-1">
                <Text className="text-primary font-black italic uppercase tracking-tighter text-sm">
                  COMPLÉTEZ VOTRE PROFIL
                </Text>
                <Text className="text-primary/70 text-xs mt-0.5">
                  Ajoutez votre nom et vos infos pour apparaître dans l'annuaire
                </Text>
              </View>
              <Text className="text-primary text-lg ml-2">→</Text>
            </Pressable>
          )}

          {/* KPIs */}
          {isLoading ? (
            <KpiSkeleton />
          ) : error ? (
            <ErrorBlock message={error} onRetry={refetch} />
          ) : analytics ? (
            <View className="flex-row gap-3 mb-6">
              <KpiCard
                label="Athlètes"
                value={String(analytics.total_athletes)}
                borderColor="#6366F1"
                icon="👥"
              />
              <KpiCard
                label="Assiduité"
                value={`${analytics.completion_rate}%`}
                borderColor="#22C55E"
                icon="✅"
              />
              <KpiCard
                label="Revenus"
                value={`${analytics.total_volume}€`}
                borderColor="#FF6B00"
                icon="💰"
              />
            </View>
          ) : null}

          {/* Chart */}
          {!isLoading && !error && analytics && chartValues.length > 0 && (
            <View className="bg-card border border-border rounded-2xl p-4 mb-6 overflow-hidden">
              <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-4">
                SÉANCES — 7 DERNIERS JOURS
              </Text>
              <LineChart
                data={{
                  labels: chartLabels,
                  datasets: [{ data: chartValues.length ? chartValues : [0] }],
                }}
                width={CHART_W - 32}
                height={160}
                withDots
                withInnerLines={false}
                withOuterLines={false}
                withShadow={false}
                chartConfig={{
                  backgroundColor: "#1E1E1E",
                  backgroundGradientFrom: "#1E1E1E",
                  backgroundGradientTo: "#1E1E1E",
                  decimalPlaces: 0,
                  color: () => "#FF6B00",
                  labelColor: () => "#6B7280",
                  propsForDots: {
                    r: "4",
                    strokeWidth: "2",
                    stroke: "#FF6B00",
                  },
                  fillShadowGradient: "#FF6B00",
                  fillShadowGradientOpacity: 0.12,
                }}
                bezier
                style={{ borderRadius: 12, marginLeft: -16 }}
              />
            </View>
          )}

          {/* Séances du jour */}
          <View className="mb-6">
            <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
              SÉANCES DU JOUR
            </Text>
            {isLoading ? (
              <>
                <Skeleton h={56} className="mb-2" />
                <Skeleton h={56} className="mb-2" />
              </>
            ) : error ? null : todaySeances.length === 0 ? (
              <View className="bg-card border border-border rounded-2xl p-6 items-center">
                <Text className="text-4xl mb-2">📅</Text>
                <Text className="text-gray-400 text-sm">Aucune séance aujourd'hui</Text>
              </View>
            ) : (
              todaySeances.map((s) => <SeanceRow key={s.id} seance={s} />)
            )}
          </View>

          {/* Clients récents */}
          <View className="mb-6">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                CLIENTS RÉCENTS
              </Text>
              <Pressable onPress={() => router.push("/(tabs)/coach/clients")} hitSlop={12}>
                <Text className="text-primary text-xs font-bold uppercase">Gérer →</Text>
              </Pressable>
            </View>
            {isLoading ? (
              <>
                <Skeleton h={64} className="mb-2" />
                <Skeleton h={64} className="mb-2" />
                <Skeleton h={64} className="mb-2" />
              </>
            ) : error ? null : clients.length === 0 ? (
              <Pressable
                onPress={() => router.push("/(tabs)/coach/clients")}
                className="bg-card border border-border rounded-2xl p-6 items-center"
              >
                <Text className="text-4xl mb-2">👤</Text>
                <Text className="text-white font-semibold text-sm mb-1">Aucun client pour l'instant</Text>
                <Text className="text-primary text-xs font-bold uppercase mt-1">+ Inviter un client</Text>
              </Pressable>
            ) : (
              <>
                {clients.slice(0, 5).map((c) => (
                  <ClientCard key={c.id} client={c} />
                ))}
                <Pressable
                  onPress={() => router.push("/(tabs)/coach/clients")}
                  className="bg-card border border-border rounded-2xl py-3.5 items-center mt-1"
                >
                  <Text className="text-primary font-semibold text-sm">
                    {clients.length > 5
                      ? `Voir tous les clients (${clients.length})`
                      : "Gérer mes clients"}
                  </Text>
                </Pressable>
              </>
            )}
          </View>

          {/* Logout */}
          <Pressable
            onPress={logout}
            className="bg-card border border-border rounded-xl py-3.5 items-center"
          >
            <Text className="text-gray-400 font-semibold">Se déconnecter</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
