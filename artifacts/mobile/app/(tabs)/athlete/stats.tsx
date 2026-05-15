import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchAthleteStats } from "@/lib/athlete-api";
import type { AthleteStats } from "@/lib/types";

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function Skeleton({ h, w, className }: { h: number; w?: number | `${number}%`; className?: string }) {
  const anim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [anim]);
  return (
    <Animated.View
      style={{ width: w ?? "100%", height: h, borderRadius: 10, backgroundColor: "#2D2D2D", opacity: anim }}
      className={className}
    />
  );
}

// ---------------------------------------------------------------------------
// Summary KPI card
// ---------------------------------------------------------------------------

function KpiCard({
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View
      className="flex-1 bg-card border border-border rounded-2xl p-4"
      style={{ borderTopWidth: 3, borderTopColor: color }}
    >
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text className="text-white font-black text-xl mt-2">{value}</Text>
      <Text className="text-gray-500 text-xs mt-0.5 uppercase font-bold">{label}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Volume history bar chart
// ---------------------------------------------------------------------------

function VolumeBarChart({ data }: { data: { day: string; volume: number }[] }) {
  if (data.length === 0) {
    return (
      <View className="items-center py-8">
        <Text className="text-gray-500 text-sm">Aucune donnée de volume</Text>
      </View>
    );
  }

  const maxVolume = Math.max(...data.map((d) => d.volume), 1);

  return (
    <View className="flex-row items-end justify-between" style={{ height: 120 }}>
      {data.map((point, i) => {
        const pct = point.volume / maxVolume;
        const barH = Math.max(pct * 100, 4);
        return (
          <View key={i} className="flex-1 items-center" style={{ marginHorizontal: 3 }}>
            <Text className="text-gray-400 text-xs mb-1 font-semibold">
              {point.volume > 0 ? `${Math.round(point.volume / 1000)}k` : ""}
            </Text>
            <View
              style={{
                width: "100%",
                height: barH,
                backgroundColor: "#FF6B00",
                borderRadius: 4,
                opacity: 0.85 + 0.15 * pct,
              }}
            />
            <Text className="text-gray-500 text-xs mt-1.5">{point.day}</Text>
          </View>
        );
      })}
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
              <View
                style={{
                  width: `${pct * 100}%`,
                  height: "100%",
                  backgroundColor: color,
                  borderRadius: 9999,
                }}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

function formatVolume(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M kg`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}k kg`;
  return `${v} kg`;
}

export default function AthleteStats() {
  const [stats, setStats] = useState<AthleteStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAthleteStats();
      setStats(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={load}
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
              <Pressable onPress={load} className="bg-primary rounded-xl px-6 py-2">
                <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
              </Pressable>
            </View>
          )}

          {/* Summary KPIs */}
          <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
            RÉSUMÉ
          </Text>
          {isLoading ? (
            <View className="flex-row gap-3 mb-6">
              {[0, 1, 2].map((i) => (
                <View key={i} className="flex-1">
                  <Skeleton h={90} />
                </View>
              ))}
            </View>
          ) : stats ? (
            <View className="flex-row gap-3 mb-6">
              <KpiCard
                icon="🏋️"
                label="Séances"
                value={String(stats.summary.total_sessions)}
                color="#FF6B00"
              />
              <KpiCard
                icon="🔁"
                label="Reps"
                value={
                  stats.summary.total_reps >= 1000
                    ? `${Math.round(stats.summary.total_reps / 1000)}k`
                    : String(stats.summary.total_reps)
                }
                color="#6366F1"
              />
              <KpiCard
                icon="📦"
                label="Volume"
                value={formatVolume(stats.summary.total_volume)}
                color="#22C55E"
              />
            </View>
          ) : null}

          {/* Volume history */}
          <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
            VOLUME HEBDO
          </Text>
          <View className="bg-card border border-border rounded-2xl p-4 mb-6">
            {isLoading ? (
              <Skeleton h={120} />
            ) : stats ? (
              <VolumeBarChart data={stats.volume_history} />
            ) : null}
          </View>

          {/* Muscle distribution */}
          <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
            RÉPARTITION MUSCULAIRE
          </Text>
          <View className="bg-card border border-border rounded-2xl p-4 mb-6">
            {isLoading ? (
              <>
                <Skeleton h={18} className="mb-3" />
                <Skeleton h={18} className="mb-3" />
                <Skeleton h={18} className="mb-3" />
              </>
            ) : stats ? (
              <MuscleDistribution data={stats.muscle_distribution} />
            ) : null}
          </View>

          {/* Empty state when no data at all */}
          {!isLoading && !error && stats &&
            stats.summary.total_sessions === 0 && (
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
