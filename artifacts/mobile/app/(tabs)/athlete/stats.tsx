import { router } from "expo-router";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { BarChart, LineChart } from "react-native-chart-kit";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAthleteStats } from "@/hooks/useAthleteStats";

const SCREEN_W = Dimensions.get("window").width;
const CHART_W = SCREEN_W - 48;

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
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text className="text-white font-black text-xl mt-2">{value}</Text>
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

  const hasCardio = activities.length > 0;
  const totalKm = activities.reduce((sum, a) => sum + a.distance / 1000, 0).toFixed(1);

  const volumeLabels = (stats?.volume_history ?? []).map((p) => p.day);
  const volumeValues = (stats?.volume_history ?? []).map((p) => p.volume);
  const hasVolumeData = volumeValues.some((v) => v > 0);

  const cardioLabels = cardioChartData.map((p) => p.label);
  const cardioValues = cardioChartData.map((p) => p.value);
  const hasCardioData = cardioValues.some((v) => v > 0);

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
          <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
            RÉSUMÉ
          </Text>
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

          {/* Volume history — LineChart avec area fill */}
          <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
            PROGRESSION MUSCU
          </Text>
          <View className="bg-card border border-border rounded-2xl p-4 mb-6 overflow-hidden">
            {isLoading ? (
              <Skeleton h={140} />
            ) : hasVolumeData ? (
              <LineChart
                data={{
                  labels: volumeLabels,
                  datasets: [{ data: volumeValues.length ? volumeValues : [0] }],
                }}
                width={CHART_W - 32}
                height={160}
                withDots
                withInnerLines={false}
                withOuterLines={false}
                withShadow
                bezier
                chartConfig={{
                  ...baseChartConfig,
                  color: () => "#FF6B00",
                  propsForDots: { r: "4", strokeWidth: "2", stroke: "#FF6B00" },
                  fillShadowGradient: "#FF6B00",
                  fillShadowGradientOpacity: 0.15,
                }}
                style={{ borderRadius: 12, marginLeft: -16 }}
              />
            ) : (
              <View className="items-center py-10">
                <Text className="text-gray-500 text-sm">Aucune donnée de volume</Text>
              </View>
            )}
          </View>

          {/* Répartition musculaire */}
          <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
            RÉPARTITION MUSCULAIRE
          </Text>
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
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-white font-black italic uppercase tracking-tighter text-base">
              ACTIVITÉS CARDIO — 7 JOURS
            </Text>
            <View className="flex-row items-center gap-1">
              <View className="w-2 h-2 rounded-full" style={{ backgroundColor: "#FC4C02" }} />
              <Text className="text-xs font-bold" style={{ color: "#FC4C02" }}>STRAVA</Text>
            </View>
          </View>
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
