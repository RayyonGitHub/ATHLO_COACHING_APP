import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useRef } from "react";
import {
  Animated,
  Dimensions,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { BarChart } from "react-native-chart-kit";
import { SafeAreaView } from "react-native-safe-area-context";

import { SectionHeader } from "@/components/SectionHeader";
import { muted } from "@/lib/design-tokens";
import { useAthleteStats } from "@/hooks/useAthleteStats";
import type { AthletePersonalRecord, AthleteRecentSession } from "@/lib/types";

const CHART_W = Dimensions.get("window").width - 48;

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function Skeleton({ h, className }: { h: number; className?: string }) {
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
      style={{ width: "100%", height: h, borderRadius: 10, backgroundColor: "#2D2D2D", opacity: anim }}
      className={className}
    />
  );
}

// ---------------------------------------------------------------------------
// KPI card
// ---------------------------------------------------------------------------

function KpiCard({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <View
      className="flex-1 bg-card border border-border rounded-2xl p-4"
      style={{ borderTopWidth: 3, borderTopColor: color }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: muted(color, 0.15),
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 8,
        }}
      >
        <Text style={{ fontSize: 18 }}>{icon}</Text>
      </View>
      <Text className="text-white font-black text-xl">{value}</Text>
      <Text className="text-gray-500 text-xs mt-0.5 uppercase font-bold" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Muscle distribution
// ---------------------------------------------------------------------------

const MUSCLE_COLORS: Record<string, string> = {
  FORCE: "#FF6B00",
  CARDIO: "#22C55E",
  SOUPLESSE: "#6366F1",
  ALTERO: "#F59E0B",
  GYM: "#EC4899",
};

const MUSCLE_ICONS: Record<string, string> = {
  FORCE: "💪",
  CARDIO: "🏃",
  SOUPLESSE: "🧘",
  ALTERO: "🏋️",
  GYM: "🤸",
};

function MuscleDistribution({ data }: { data: { name: string; value: number }[] }) {
  if (data.length === 0) {
    return (
      <View className="items-center py-8">
        <Text className="text-gray-500 text-sm">Aucune donnée musculaire</Text>
      </View>
    );
  }
  const total = data.reduce((acc, d) => acc + d.value, 1);
  return (
    <View className="gap-3">
      {data.map((point) => {
        const pct = point.value / total;
        const color = MUSCLE_COLORS[point.name] ?? "#6B7280";
        const icon = MUSCLE_ICONS[point.name] ?? "🏅";
        return (
          <View key={point.name}>
            <View className="flex-row items-center justify-between mb-1.5">
              <View className="flex-row items-center gap-2">
                <Text style={{ fontSize: 14 }}>{icon}</Text>
                <Text className="text-gray-300 text-sm font-semibold">{point.name}</Text>
              </View>
              <Text className="text-gray-500 text-xs">{Math.round(pct * 100)}%</Text>
            </View>
            <View className="h-2.5 bg-[#2D2D2D] rounded-full overflow-hidden">
              <View style={{ width: `${pct * 100}%`, height: "100%", backgroundColor: color, borderRadius: 9999 }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Personal Records
// ---------------------------------------------------------------------------

const CAT_COLOR: Record<string, string> = {
  FORCE: "#FF6B00",
  CARDIO: "#22C55E",
  SOUPLESSE: "#6366F1",
  ALTERO: "#F59E0B",
  GYM: "#EC4899",
};
const CAT_ICON: Record<string, string> = {
  FORCE: "💪", CARDIO: "🏃", SOUPLESSE: "🧘", ALTERO: "🏋️", GYM: "🤸",
};

function PersonalRecordRow({ item, rank }: { item: AthletePersonalRecord; rank: number }) {
  const color = CAT_COLOR[item.categorie] ?? "#6B7280";
  const icon = CAT_ICON[item.categorie] ?? "🏅";
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#1C1C1C",
        gap: 12,
      }}
    >
      {/* Rank */}
      <View style={{ width: 28, alignItems: "center" }}>
        {rank <= 3 ? (
          <Text style={{ fontSize: 16 }}>
            {rank === 1 ? "🥇" : rank === 2 ? "🥈" : "🥉"}
          </Text>
        ) : (
          <Text style={{ color: "#3D3D3D", fontSize: 12, fontWeight: "800" }}>
            {String(rank).padStart(2, "0")}
          </Text>
        )}
      </View>

      {/* Category icon pill */}
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          backgroundColor: muted(color, 0.15),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 16 }}>{icon}</Text>
      </View>

      {/* Name */}
      <View style={{ flex: 1 }}>
        <Text
          style={{ color: "#F1F1F1", fontWeight: "800", fontSize: 13 }}
          numberOfLines={1}
        >
          {item.exercice}
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 10, marginTop: 2, textTransform: "uppercase", fontWeight: "700" }}>
          {item.categorie}
        </Text>
      </View>

      {/* Best weight badge */}
      <View
        style={{
          backgroundColor: muted(color, 0.12),
          borderRadius: 10,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderWidth: 1,
          borderColor: muted(color, 0.25),
          alignItems: "center",
        }}
      >
        <Text style={{ color, fontWeight: "900", fontSize: 16 }}>
          {item.best_weight % 1 === 0 ? item.best_weight : item.best_weight.toFixed(1)}
          <Text style={{ fontSize: 10, fontWeight: "700" }}>kg</Text>
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 9, fontWeight: "700" }}>
          {item.best_reps} reps
        </Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Recent sessions
// ---------------------------------------------------------------------------

function RecentSessionRow({ item }: { item: AthleteRecentSession }) {
  const vol = item.volume_total;
  const volStr = vol >= 1000 ? `${Math.round(vol / 1000)}k kg` : `${vol} kg`;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#111111",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 8,
        overflow: "hidden",
      }}
    >
      <View style={{ width: 3, alignSelf: "stretch", backgroundColor: "#FF6B00" }} />
      <View style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 10, gap: 2 }}>
        <Text style={{ color: "#F1F1F1", fontWeight: "800", fontSize: 13 }} numberOfLines={1}>
          {item.titre}
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 11 }}>
          {item.nb_exercices} exercice{item.nb_exercices > 1 ? "s" : ""}
        </Text>
      </View>
      <View style={{ alignItems: "flex-end", paddingRight: 12, gap: 2 }}>
        <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 13 }}>{volStr}</Text>
        <Text style={{ color: "#4B5563", fontSize: 10 }}>{item.date}</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatVolume(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M kg`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}k kg`;
  return `${v} kg`;
}

const baseChartConfig = {
  backgroundColor: "#1E1E1E",
  backgroundGradientFrom: "#1E1E1E",
  backgroundGradientTo: "#1E1E1E",
  decimalPlaces: 0,
  labelColor: () => "#6B7280",
} as const;

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function AthleteStatsScreen() {
  const { stats, activities, cardioChartData, isLoading, error, refetch } = useAthleteStats();

  useFocusEffect(useCallback(() => { void refetch(); }, [refetch]));

  const hasCardio = activities.length > 0;
  const totalKm = activities.reduce((sum, a) => sum + a.distance / 1000, 0).toFixed(1);

  const cardioLabels = cardioChartData.map((p) => p.label);
  const cardioValues = cardioChartData.map((p) => p.value);
  const hasCardioData = cardioValues.some((v) => v > 0);

  const prs = stats?.personal_records ?? [];
  const recentSessions = stats?.recent_sessions ?? [];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => void refetch()}
            tintColor="#FF6B00"
            colors={["#FF6B00"]}
          />
        }
      >
        <View className="px-6 pt-6 pb-10">
          <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-1">
            STATISTIQUES
          </Text>
          <Text className="text-gray-400 text-sm mb-6">Vos performances globales</Text>

          {/* Error */}
          {error && !isLoading && (
            <View className="bg-card border border-border rounded-2xl p-6 items-center mb-6">
              <Text className="text-white font-semibold mb-1">Impossible de charger</Text>
              <Text className="text-gray-500 text-xs text-center mb-4">{error}</Text>
              <Pressable onPress={() => void refetch()} className="bg-primary rounded-xl px-6 py-2">
                <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
              </Pressable>
            </View>
          )}

          {/* KPI 2×2 */}
          <SectionHeader title="RÉSUMÉ" />
          {isLoading ? (
            <View className="gap-3 mb-6">
              <View className="flex-row gap-3">
                <View className="flex-1"><Skeleton h={90} /></View>
                <View className="flex-1"><Skeleton h={90} /></View>
              </View>
              <View className="flex-row gap-3">
                <View className="flex-1"><Skeleton h={90} /></View>
                <View className="flex-1"><Skeleton h={90} /></View>
              </View>
            </View>
          ) : stats ? (
            <View className="gap-3 mb-6">
              <View className="flex-row gap-3">
                <KpiCard icon="🏋️" label="Séances" value={String(stats.summary.total_sessions)} color="#FF6B00" />
                <KpiCard icon="📦" label="Volume" value={formatVolume(stats.summary.total_volume)} color="#6366F1" />
              </View>
              <View className="flex-row gap-3">
                <KpiCard
                  icon="🔁"
                  label="Reps totales"
                  value={stats.summary.total_reps >= 1000
                    ? `${Math.round(stats.summary.total_reps / 1000)}k`
                    : String(stats.summary.total_reps)}
                  color="#22C55E"
                />
                <KpiCard
                  icon="🏃"
                  label="Activités Strava"
                  value={hasCardio ? `${totalKm} km` : "—"}
                  color="#FC4C02"
                />
              </View>
            </View>
          ) : null}

          {/* Personal Records */}
          <SectionHeader title="RECORDS PERSONNELS" />
          <View className="bg-card border border-border rounded-2xl px-4 mb-6">
            {isLoading ? (
              <>
                <Skeleton h={54} className="mb-2" />
                <Skeleton h={54} className="mb-2" />
                <Skeleton h={54} />
              </>
            ) : prs.length > 0 ? (
              prs.map((pr, i) => (
                <PersonalRecordRow key={pr.exercice} item={pr} rank={i + 1} />
              ))
            ) : (
              <View className="items-center py-10">
                <Text style={{ fontSize: 36, marginBottom: 8 }}>🏅</Text>
                <Text className="text-gray-400 font-semibold text-sm mb-1">Aucun record encore</Text>
                <Text className="text-gray-600 text-xs text-center">
                  Complétez des séances avec des poids pour voir vos records
                </Text>
              </View>
            )}
          </View>

          {/* Recent sessions */}
          <SectionHeader title="DERNIÈRES SÉANCES" />
          <View className="mb-6">
            {isLoading ? (
              <>
                <Skeleton h={60} className="mb-2" />
                <Skeleton h={60} className="mb-2" />
                <Skeleton h={60} />
              </>
            ) : recentSessions.length > 0 ? (
              recentSessions.map((s, i) => (
                <RecentSessionRow key={i} item={s} />
              ))
            ) : (
              <View className="bg-card border border-border rounded-2xl p-6 items-center">
                <Text className="text-gray-500 text-sm">Aucune séance enregistrée</Text>
              </View>
            )}
          </View>

          {/* Répartition musculaire */}
          <SectionHeader title="RÉPARTITION MUSCULAIRE" />
          <View className="bg-card border border-border rounded-2xl p-4 mb-6">
            {isLoading ? (
              <>
                <Skeleton h={18} className="mb-3" />
                <Skeleton h={18} className="mb-3" />
                <Skeleton h={18} />
              </>
            ) : stats ? (
              <MuscleDistribution data={stats.muscle_distribution} />
            ) : null}
          </View>

          {/* Cardio Strava */}
          <SectionHeader
            title="ACTIVITÉS CARDIO — 7 JOURS"
            right={
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#FC4C02" }} />
                <Text style={{ fontSize: 11, fontWeight: "800", color: "#FC4C02", letterSpacing: 0.3 }}>
                  STRAVA
                </Text>
              </View>
            }
          />
          <View className="bg-card border border-border rounded-2xl p-4 mb-6 overflow-hidden">
            {isLoading ? (
              <Skeleton h={140} />
            ) : hasCardio && hasCardioData ? (
              <BarChart
                data={{
                  labels: cardioLabels,
                  datasets: [{ data: cardioValues }],
                }}
                width={CHART_W - 32}
                height={160}
                yAxisLabel=""
                yAxisSuffix="km"
                chartConfig={{
                  ...baseChartConfig,
                  color: () => "#FC4C02",
                  fillShadowGradient: "#FC4C02",
                  fillShadowGradientOpacity: 0.3,
                }}
                style={{ borderRadius: 12, marginLeft: -16 }}
                withInnerLines={false}
              />
            ) : hasCardio ? (
              <View className="items-center py-10">
                <Text className="text-gray-500 text-sm">Aucune activité cette semaine</Text>
              </View>
            ) : (
              <Pressable
                onPress={() => router.push("/(tabs)/athlete/settings" as never)}
                className="items-center py-8"
              >
                <Text className="text-3xl mb-3">🏃</Text>
                <Text className="text-white font-semibold text-sm mb-1">
                  Connectez Strava
                </Text>
                <Text className="text-gray-500 text-xs text-center mb-3">
                  Synchronisez vos activités cardio pour les voir ici
                </Text>
                <View className="rounded-full px-4 py-1.5 border" style={{ borderColor: "#FC4C02" }}>
                  <Text className="text-xs font-bold" style={{ color: "#FC4C02" }}>
                    Connecter Strava →
                  </Text>
                </View>
              </Pressable>
            )}
          </View>

          {/* Empty state */}
          {!isLoading && !error && stats && stats.summary.total_sessions === 0 && (
            <View className="bg-card border border-border rounded-2xl p-8 items-center">
              <Text className="text-5xl mb-4">📊</Text>
              <Text className="text-white font-semibold mb-1">Pas encore de données</Text>
              <Text className="text-gray-500 text-sm text-center">
                Complétez vos premières séances pour voir vos statistiques
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
