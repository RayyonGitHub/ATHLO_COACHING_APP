import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAthleteDashboard } from "@/hooks/useAthleteDashboard";
import { useAthleteStats } from "@/hooks/useAthleteStats";
import type {
  AthleteDashboardStats,
  AthletePersonalRecord,
  AthleteRecentSession,
  AthleteStats,
  ExternalActivity,
  SeanceDetail,
  StatsSemaine,
} from "@/lib/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const W = Dimensions.get("window").width;
const ACCENT = "#FF6B00";

const TABS = ["Progress", "Workouts", "Activities"] as const;
type Tab = (typeof TABS)[number];

type StatsErrorBoundaryProps = { children: React.ReactNode };
type StatsErrorBoundaryState = { hasError: boolean };

class StatsErrorBoundary extends React.Component<StatsErrorBoundaryProps, StatsErrorBoundaryState> {
  state: StatsErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): StatsErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
            <Ionicons name="warning-outline" size={44} color="#FF6B00" />
            <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 18, marginTop: 14 }}>
              Stats indisponibles
            </Text>
            <Text style={{ color: "#6B7280", textAlign: "center", marginTop: 8, lineHeight: 20 }}>
              Certaines donnees de performance sont incompletes. Revenez plus tard ou synchronisez vos activites.
            </Text>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

const CAT_COLOR: Record<string, string> = {
  FORCE: "#FF6B00",
  CARDIO: "#22C55E",
  SOUPLESSE: "#6366F1",
  ALTERO: "#F59E0B",
  GYM: "#EC4899",
};
const CAT_ICON: Record<string, React.ComponentProps<typeof Ionicons>["name"]> = {
  FORCE: "barbell-outline",
  CARDIO: "walk-outline",
  SOUPLESSE: "body-outline",
  ALTERO: "barbell",
  GYM: "fitness-outline",
};
const CARD_ACCENTS = [ACCENT, "#6366F1", "#22C55E", "#F59E0B", "#EC4899", "#06B6D4"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toFiniteNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (
    value &&
    typeof value === "object" &&
    "results" in value &&
    Array.isArray((value as { results?: unknown }).results)
  ) {
    return (value as { results: T[] }).results;
  }
  return [];
}

function fmtVol(v: number): string {
  const safe = toFiniteNumber(v);
  if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(1)}M`;
  if (safe >= 1_000) return `${Math.round(safe / 1_000)}k`;
  return String(safe);
}

function fmtDuration(sec: number): string {
  const safe = toFiniteNumber(sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  if (h > 0) return `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}`;
  return `${m}min`;
}

function fmtPace(distM: number, durS: number): string {
  if (distM <= 0 || durS <= 0) return "—";
  const secPerKm = toFiniteNumber(durS) / (toFiniteNumber(distM) / 1000);
  if (!Number.isFinite(secPerKm)) return "0'00\"";
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}'${String(s).padStart(2, "0")}"`;
}

function dateToStr(d: Date): string {
  return d.toISOString().split("T")[0] ?? "";
}

function getThisWeekMon(): Date {
  const today = new Date();
  const dow = today.getDay(); // 0=Sun
  const mon = new Date(today);
  mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
  mon.setHours(0, 0, 0, 0);
  return mon;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ h, r = 14 }: { h: number; r?: number }) {
  const anim = useRef(new Animated.Value(0.3)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 0.8, duration: 900, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.3, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);
  return (
    <Animated.View
      style={{ height: h, borderRadius: r, backgroundColor: "#1C1C1C", opacity: anim }}
    />
  );
}

// ─── Top tab bar ──────────────────────────────────────────────────────────────

function TopTabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <View
      style={{
        flexDirection: "row",
        marginHorizontal: 20,
        marginTop: 8,
        marginBottom: 2,
        backgroundColor: "#141414",
        borderRadius: 18,
        padding: 4,
        borderWidth: 1,
        borderColor: "#1E1E1E",
      }}
    >
      {TABS.map((tab) => {
        const isActive = tab === active;
        return (
          <Pressable
            key={tab}
            onPress={() => onChange(tab)}
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: "center",
              borderRadius: 14,
              backgroundColor: isActive ? ACCENT : "transparent",
            }}
          >
            <Text
              style={{
                color: isActive ? "#fff" : "#5A5A5A",
                fontWeight: "900",
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: 0.6,
              }}
            >
              {tab}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROGRESS TAB
// ═══════════════════════════════════════════════════════════════════════════════

function WeeklyStatsStrip({ week }: { week: StatsSemaine }) {
  const rate =
    week.seances_total > 0
      ? Math.round((week.seances_faites / week.seances_total) * 100)
      : 0;

  const items = [
    { iconName: "barbell-outline" as const, iconColor: "#FF6B00", value: `${week.seances_faites}/${week.seances_total}`, label: "Séances" },
    { iconName: "cube-outline" as const, iconColor: "#6366F1", value: `${fmtVol(week.volume_total)} kg`, label: "Volume" },
    { iconName: "flame" as const, iconColor: "#F59E0B", value: `${week.streak}j`, label: "Streak" },
    { iconName: "trending-up-outline" as const, iconColor: "#22C55E", value: week.seances_total > 0 ? `${rate}%` : "—", label: "Assiduité" },
  ];

  return (
    <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
      {items.map((it) => (
        <View
          key={it.label}
          style={{
            flex: 1,
            backgroundColor: "#111",
            borderRadius: 16,
            padding: 10,
            borderWidth: 1,
            borderColor: "#1E1E1E",
            alignItems: "center",
          }}
        >
          <Ionicons name={it.iconName} size={16} color={it.iconColor} style={{ marginBottom: 4 }} />
          <Text
            style={{ color: "#FFF", fontWeight: "900", fontSize: 15, letterSpacing: -0.5 }}
            numberOfLines={1}
          >
            {it.value}
          </Text>
          <Text
            style={{
              color: "#5A5A5A",
              fontSize: 9,
              fontWeight: "800",
              textTransform: "uppercase",
              marginTop: 2,
              letterSpacing: 0.3,
            }}
          >
            {it.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function WeeklyBarChart({ seances }: { seances: SeanceDetail[] }) {
  const mon = getThisWeekMon();
  const DAY_LABELS = ["L", "M", "M", "J", "V", "S", "D"];
  const todayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

  const dayCounts = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const str = dateToStr(d);
    return seances.filter((s) => s.jour_prevu === str && s.est_completee).length;
  });

  const max = Math.max(...dayCounts, 1);
  const total = dayCounts.reduce((a, b) => a + b, 0);

  return (
    <View
      style={{
        backgroundColor: "#111",
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 16,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 14 }}>
        <Text
          style={{
            color: "#5A5A5A",
            fontSize: 10,
            fontWeight: "800",
            textTransform: "uppercase",
            letterSpacing: 0.8,
          }}
        >
          Cette semaine
        </Text>
        <Text style={{ color: ACCENT, fontSize: 10, fontWeight: "900" }}>
          {total} séance{total !== 1 ? "s" : ""}
        </Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "flex-end", height: 80, gap: 5 }}>
        {dayCounts.map((count, i) => {
          const barH = Math.max((count / max) * 60, count > 0 ? 8 : 3);
          const isToday = i === todayIdx;
          const isPast = i < todayIdx;
          const barColor =
            count > 0
              ? isToday
                ? ACCENT
                : isPast
                ? "#2E2E2E"
                : "#232323"
              : "#181818";
          return (
            <View
              key={i}
              style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: 80 }}
            >
              {count > 0 && (
                <Text
                  style={{
                    color: isToday ? ACCENT : "#6B7280",
                    fontSize: 9,
                    fontWeight: "900",
                    marginBottom: 3,
                  }}
                >
                  {count}
                </Text>
              )}
              <View
                style={{
                  width: "100%",
                  height: barH,
                  borderRadius: 5,
                  backgroundColor: barColor,
                }}
              />
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", gap: 5, marginTop: 8 }}>
        {DAY_LABELS.map((lbl, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center" }}>
            <Text
              style={{
                color: i === todayIdx ? ACCENT : "#333",
                fontSize: 9,
                fontWeight: i === todayIdx ? "900" : "700",
              }}
            >
              {lbl}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function StreakGrid({ completedDates }: { completedDates: Set<string> }) {
  const today = new Date();
  const days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - 27 + i);
    return {
      str: dateToStr(d),
      isToday: i === 27,
      day: d.getDate(),
    };
  });
  const weeks = [days.slice(0, 7), days.slice(7, 14), days.slice(14, 21), days.slice(21, 28)];
  const total = days.filter((d) => completedDates.has(d.str)).length;

  return (
    <View
      style={{
        backgroundColor: "#111",
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 16,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <Text
          style={{
            color: "#5A5A5A",
            fontSize: 10,
            fontWeight: "800",
            textTransform: "uppercase",
            letterSpacing: 0.8,
          }}
        >
          Régularité — 28 jours
        </Text>
        <Text style={{ color: ACCENT, fontSize: 10, fontWeight: "900" }}>
          {total} actif{total !== 1 ? "s" : ""}
        </Text>
      </View>

      {/* Day headers */}
      <View style={{ flexDirection: "row", marginBottom: 8 }}>
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ color: "#2E2E2E", fontSize: 9, fontWeight: "700" }}>{d}</Text>
          </View>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={{ flexDirection: "row", marginBottom: 8 }}>
          {week.map((day) => {
            const done = completedDates.has(day.str);
            return (
              <View key={day.str} style={{ flex: 1, alignItems: "center" }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 9,
                    backgroundColor: done ? ACCENT : day.isToday ? "#1C1C1C" : "#0D0D0D",
                    borderWidth: day.isToday ? 1 : 0,
                    borderColor: ACCENT,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={13} color="#fff" />
                  ) : (
                    <Text style={{ color: "#2E2E2E", fontSize: 9, fontWeight: "700" }}>
                      {day.day}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ))}

      <View style={{ flexDirection: "row", gap: 16, marginTop: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: ACCENT }} />
          <Text style={{ color: "#5A5A5A", fontSize: 10 }}>Séance réalisée</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 3,
              backgroundColor: "#1C1C1C",
              borderWidth: 1,
              borderColor: ACCENT,
            }}
          />
          <Text style={{ color: "#5A5A5A", fontSize: 10 }}>Aujourd'hui</Text>
        </View>
      </View>
    </View>
  );
}

function MuscleDistChart({ data }: { data: { name: string; value: number }[] }) {
  const safeData = data.map((d) => ({ ...d, value: Math.max(0, toFiniteNumber(d.value)) }));
  const total = Math.max(1, safeData.reduce((a, d) => a + d.value, 0));
  return (
    <View
      style={{
        backgroundColor: "#111",
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 16,
      }}
    >
      <Text
        style={{
          color: "#5A5A5A",
          fontSize: 10,
          fontWeight: "800",
          textTransform: "uppercase",
          letterSpacing: 0.8,
          marginBottom: 14,
        }}
      >
        Répartition musculaire
      </Text>
      <View style={{ gap: 10 }}>
        {safeData.map((d) => {
          const pct = d.value / total;
          const color = CAT_COLOR[d.name] ?? "#6B7280";
          return (
            <View key={d.name}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  marginBottom: 5,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <Ionicons name={CAT_ICON[d.name] ?? "ribbon-outline"} size={13} color={CAT_COLOR[d.name] ?? "#6B7280"} />
                  <Text style={{ color: "#D1D5DB", fontSize: 12, fontWeight: "700" }}>
                    {d.name}
                  </Text>
                </View>
                <Text style={{ color: "#5A5A5A", fontSize: 11, fontWeight: "700" }}>
                  {Math.round(pct * 100)}%
                </Text>
              </View>
              <View
                style={{
                  height: 6,
                  backgroundColor: "#1A1A1A",
                  borderRadius: 3,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: `${pct * 100}%`,
                    height: "100%",
                    backgroundColor: color,
                    borderRadius: 3,
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function PRRow({ pr, rank }: { pr: AthletePersonalRecord; rank: number }) {
  const color = CAT_COLOR[pr.categorie] ?? "#6B7280";
  const medalColor = rank === 1 ? "#FFD700" : rank === 2 ? "#C0C0C0" : "#CD7F32";
  const bestWeight = toFiniteNumber(pr.best_weight);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 11,
        borderBottomWidth: 1,
        borderBottomColor: "#141414",
        gap: 10,
      }}
    >
      <View style={{ width: 24, alignItems: "center" }}>
        {rank <= 3 ? (
          <Ionicons name="trophy" size={16} color={medalColor} />
        ) : (
          <Text style={{ color: "#2E2E2E", fontSize: 11, fontWeight: "800" }}>
            {String(rank).padStart(2, "0")}
          </Text>
        )}
      </View>

      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: `${color}20`,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={CAT_ICON[pr.categorie] ?? "ribbon-outline"} size={15} color={CAT_COLOR[pr.categorie] ?? "#6B7280"} />
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{ color: "#F1F1F1", fontWeight: "800", fontSize: 13 }}
          numberOfLines={1}
        >
          {pr.exercice}
        </Text>
        <Text
          style={{
            color: "#5A5A5A",
            fontSize: 10,
            fontWeight: "700",
            textTransform: "uppercase",
            marginTop: 1,
          }}
        >
          {pr.categorie}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: `${color}18`,
          borderRadius: 10,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderWidth: 1,
          borderColor: `${color}30`,
          alignItems: "center",
          minWidth: 64,
        }}
      >
        <Text style={{ color, fontWeight: "900", fontSize: 18 }}>
          {bestWeight % 1 === 0 ? bestWeight : bestWeight.toFixed(1)}
          <Text style={{ fontSize: 10, fontWeight: "700" }}> kg</Text>
        </Text>
        <Text style={{ color: "#5A5A5A", fontSize: 9, fontWeight: "700" }}>
          {pr.best_reps} reps max
        </Text>
      </View>
    </View>
  );
}

function ProgressTab({
  stats,
  seances,
  dashStats,
  isLoading,
}: {
  stats: AthleteStats | null;
  seances: SeanceDetail[];
  dashStats: AthleteDashboardStats | null;
  isLoading: boolean;
}) {
  const safeSeances = asArray<SeanceDetail>(seances);
  const muscleDistribution = asArray<{ name: string; value: number }>(stats?.muscle_distribution);
  const personalRecords = asArray<AthletePersonalRecord>(stats?.personal_records);
  const completedDates = useMemo(
    () =>
      new Set(
        safeSeances
          .filter((s) => s.est_completee && s.jour_prevu)
          .map((s) => s.jour_prevu)
      ),
    [safeSeances]
  );

  const week = dashStats?.stats_semaine;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 }}
    >
      {/* All-time headline */}
      <View
        style={{
          backgroundColor: "#111",
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: "#1E1E1E",
          marginBottom: 16,
        }}
      >
        <Text
          style={{
            color: "#5A5A5A",
            fontSize: 10,
            fontWeight: "800",
            textTransform: "uppercase",
            letterSpacing: 0.8,
            marginBottom: 6,
          }}
        >
          Tout le temps
        </Text>
        {isLoading ? (
          <Skeleton h={56} r={10} />
        ) : (
          <>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
              <Text
                style={{ color: "#FFF", fontWeight: "900", fontSize: 38, letterSpacing: -1.5 }}
              >
                {stats?.summary.total_sessions ?? 0}
              </Text>
              <Text style={{ color: "#5A5A5A", fontSize: 14, fontWeight: "700" }}>
                séances réalisées
              </Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                gap: 20,
                marginTop: 10,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: "#1A1A1A",
              }}
            >
              <View>
                <Text style={{ color: ACCENT, fontWeight: "900", fontSize: 20 }}>
                  {fmtVol(stats?.summary.total_volume ?? 0)} kg
                </Text>
                <Text
                  style={{
                    color: "#5A5A5A",
                    fontSize: 9,
                    fontWeight: "800",
                    textTransform: "uppercase",
                  }}
                >
                  Volume total
                </Text>
              </View>
              <View style={{ width: 1, backgroundColor: "#1A1A1A" }} />
              <View>
                <Text style={{ color: "#6366F1", fontWeight: "900", fontSize: 20 }}>
                  {(stats?.summary.total_reps ?? 0) >= 1000
                    ? `${Math.round((stats?.summary.total_reps ?? 0) / 1000)}k`
                    : String(stats?.summary.total_reps ?? 0)}
                </Text>
                <Text
                  style={{
                    color: "#5A5A5A",
                    fontSize: 9,
                    fontWeight: "800",
                    textTransform: "uppercase",
                  }}
                >
                  Reps totales
                </Text>
              </View>
            </View>
          </>
        )}
      </View>

      {/* Weekly summary */}
      <Text
        style={{
          color: "#5A5A5A",
          fontSize: 10,
          fontWeight: "800",
          textTransform: "uppercase",
          letterSpacing: 0.8,
          marginBottom: 10,
        }}
      >
        Cette semaine
      </Text>
      {isLoading ? (
        <View style={{ marginBottom: 16 }}>
          <Skeleton h={72} />
        </View>
      ) : week ? (
        <WeeklyStatsStrip week={week} />
      ) : null}

      {/* Weekly bar chart */}
      {isLoading ? (
        <View style={{ marginBottom: 16 }}>
          <Skeleton h={120} />
        </View>
      ) : (
        <WeeklyBarChart seances={safeSeances} />
      )}

      {/* 28-day streak */}
      {isLoading ? (
        <View style={{ marginBottom: 16 }}>
          <Skeleton h={190} />
        </View>
      ) : (
        <StreakGrid completedDates={completedDates} />
      )}

      {/* Muscle distribution */}
      {!isLoading &&
        muscleDistribution.length > 0 && (
          <MuscleDistChart data={muscleDistribution} />
        )}

      {/* Personal records */}
      {!isLoading &&
        personalRecords.length > 0 && (
          <View
            style={{
              backgroundColor: "#111",
              borderRadius: 20,
              paddingHorizontal: 16,
              paddingBottom: 8,
              borderWidth: 1,
              borderColor: "#1E1E1E",
            }}
          >
            <Text
              style={{
                color: "#5A5A5A",
                fontSize: 10,
                fontWeight: "800",
                textTransform: "uppercase",
                letterSpacing: 0.8,
                paddingTop: 14,
                marginBottom: 4,
              }}
            >
              Records personnels
            </Text>
            {personalRecords.map((pr, i) => (
              <PRRow key={`${pr.exercice}-${i}`} pr={pr} rank={i + 1} />
            ))}
          </View>
        )}

      {/* Empty state */}
      {!isLoading && !stats && (
        <View style={{ alignItems: "center", paddingTop: 60 }}>
          <Ionicons name="bar-chart-outline" size={52} color="#3D3D3D" />
          <Text
            style={{
              color: "#FFF",
              fontWeight: "900",
              fontSize: 18,
              marginTop: 16,
              marginBottom: 8,
            }}
          >
            Pas encore de données
          </Text>
          <Text style={{ color: "#5A5A5A", fontSize: 13, textAlign: "center", lineHeight: 20 }}>
            Complétez vos premières séances{"\n"}pour voir vos statistiques ici
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// WORKOUTS TAB
// ═══════════════════════════════════════════════════════════════════════════════

type DiffFilter = "TOUT" | "FACILE" | "MODÉRÉ" | "INTENSE";

const DIFF_COLORS: Record<DiffFilter, string> = {
  TOUT: "#6B7280",
  FACILE: "#22C55E",
  MODÉRÉ: "#F59E0B",
  INTENSE: "#EF4444",
};
const DIFF_STARS: Record<DiffFilter, string> = {
  TOUT: "•••",
  FACILE: "●○○",
  MODÉRÉ: "●●○",
  INTENSE: "●●●",
};

function getDifficulty(exCount: number): Exclude<DiffFilter, "TOUT"> {
  if (exCount <= 3) return "FACILE";
  if (exCount <= 6) return "MODÉRÉ";
  return "INTENSE";
}

function estimateDuration(exCount: number): string {
  const min = Math.max(20, exCount * 8 + 5);
  if (min >= 60) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `${h}h${m}min` : `${h}h`;
  }
  return `~${min}min`;
}

function getExNames(s: SeanceDetail): string[] {
  if (s.exercices_details?.length) {
    return s.exercices_details.slice(0, 4).map((e) => {
      const names = [e.exercice_nom, (e as any).nom, (e as any).nom_exercice, (e as any).exercice?.nom];
      return names.find((name) => typeof name === "string" && name.trim() && !/^exercice\s*\d*$/i.test(name.trim())) ?? "";
    });
  }
  if (s.exercices?.length) {
    return s.exercices.slice(0, 4).map((e) => e.nom ?? "");
  }
  return [];
}

function WorkoutCard({ seance, accent }: { seance: SeanceDetail; accent: string }) {
  const names = getExNames(seance);
  const exCount =
    names.length ||
    (seance.exercices_details?.length ?? 0) ||
    (seance.exercices?.length ?? 0);
  const diff = getDifficulty(exCount);
  const diffColor = DIFF_COLORS[diff];
  const hasDate = Boolean(seance.jour_prevu);
  const dateLabel = hasDate
    ? new Date(seance.jour_prevu + "T00:00:00").toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "short",
      })
    : "Non planifiée";

  return (
    <View
      style={{
        backgroundColor: "#0D0D0D",
        borderRadius: 22,
        borderWidth: 1,
        borderColor: "#1A1A1A",
        marginBottom: 14,
        overflow: "hidden",
      }}
    >
      {/* Top accent bar */}
      <View style={{ height: 4, backgroundColor: accent }} />

      <View style={{ padding: 16 }}>
        {/* Header row */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 12,
          }}
        >
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text
              style={{
                color: "#FFF",
                fontWeight: "900",
                fontSize: 19,
                letterSpacing: -0.5,
                textTransform: "uppercase",
                fontStyle: "italic",
                lineHeight: 22,
              }}
              numberOfLines={2}
            >
              {seance.titre}
            </Text>
            <Text style={{ color: "#5A5A5A", fontSize: 11, marginTop: 4 }}>{dateLabel}</Text>
          </View>

          {/* Difficulty badge */}
          <View
            style={{
              backgroundColor: `${diffColor}18`,
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderWidth: 1,
              borderColor: `${diffColor}35`,
              alignItems: "center",
              minWidth: 64,
            }}
          >
            <Text
              style={{
                color: diffColor,
                fontSize: 8,
                fontWeight: "900",
                textTransform: "uppercase",
                letterSpacing: 0.6,
              }}
            >
              {diff}
            </Text>
            <Text style={{ color: diffColor, fontSize: 13, fontWeight: "800", marginTop: 2 }}>
              {DIFF_STARS[diff]}
            </Text>
          </View>
        </View>

        {/* Exercise list */}
        {names.length > 0 && (
          <View style={{ gap: 5, marginBottom: 14 }}>
            {names.map((ex, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View
                  style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: accent }}
                />
                <Text style={{ color: "#9CA3AF", fontSize: 12 }} numberOfLines={1}>
                  {ex}
                </Text>
              </View>
            ))}
            {exCount > 4 && (
              <Text style={{ color: "#3D3D3D", fontSize: 11, paddingLeft: 13 }}>
                +{exCount - 4} autres exercices
              </Text>
            )}
          </View>
        )}
        {names.length === 0 && (
          <View
            style={{
              backgroundColor: "#141414",
              borderRadius: 10,
              paddingVertical: 8,
              paddingHorizontal: 12,
              marginBottom: 14,
            }}
          >
            <Text style={{ color: "#3D3D3D", fontSize: 12, fontStyle: "italic" }}>
              Exercices à configurer par le coach
            </Text>
          </View>
        )}

        {/* Footer stats */}
        <View
          style={{
            flexDirection: "row",
            gap: 14,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: "#1A1A1A",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Ionicons name="time-outline" size={13} color="#4B5563" />
            <Text style={{ color: "#9CA3AF", fontSize: 12, fontWeight: "700" }}>
              {estimateDuration(exCount)}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Ionicons name="barbell-outline" size={13} color="#4B5563" />
            <Text style={{ color: "#9CA3AF", fontSize: 12, fontWeight: "700" }}>
              {exCount > 0 ? `${exCount} exercice${exCount > 1 ? "s" : ""}` : "—"}
            </Text>
          </View>
          {seance.heure_debut && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Ionicons name="alarm-outline" size={13} color="#4B5563" />
              <Text style={{ color: "#9CA3AF", fontSize: 12, fontWeight: "700" }}>
                {seance.heure_debut}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function WorkoutsTab({
  seances,
  isLoading,
}: {
  seances: SeanceDetail[];
  isLoading: boolean;
}) {
  const [filter, setFilter] = useState<DiffFilter>("TOUT");
  const FILTERS: DiffFilter[] = ["TOUT", "FACILE", "MODÉRÉ", "INTENSE"];

  const safeSeances = asArray<SeanceDetail>(seances);

  const upcoming = useMemo(
    () =>
      safeSeances
        .filter((s) => !s.est_completee)
        .sort((a, b) => {
          if (!a.jour_prevu && !b.jour_prevu) return 0;
          if (!a.jour_prevu) return 1;
          if (!b.jour_prevu) return -1;
          return a.jour_prevu.localeCompare(b.jour_prevu);
        }),
    [safeSeances]
  );

  const filtered = useMemo(() => {
    if (filter === "TOUT") return upcoming;
    return upcoming.filter((s) => {
      const n = (s.exercices_details?.length ?? 0) || (s.exercices?.length ?? 0);
      return getDifficulty(n) === filter;
    });
  }, [upcoming, filter]);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 }}
    >
      {/* Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
      >
        {FILTERS.map((f) => {
          const isActive = f === filter;
          const color = DIFF_COLORS[f];
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 20,
                backgroundColor: isActive ? color : "#141414",
                borderWidth: 1,
                borderColor: isActive ? color : "#1E1E1E",
              }}
            >
              <Text
                style={{
                  color: isActive ? "#fff" : "#5A5A5A",
                  fontWeight: "900",
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: 0.4,
                }}
              >
                {f}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <View style={{ gap: 14 }}>
          <Skeleton h={200} r={22} />
          <Skeleton h={200} r={22} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={{ alignItems: "center", paddingTop: 60 }}>
          <Ionicons name="barbell-outline" size={52} color="#3D3D3D" />
          <Text
            style={{
              color: "#FFF",
              fontWeight: "900",
              fontSize: 18,
              marginTop: 16,
              marginBottom: 8,
            }}
          >
            {upcoming.length === 0 ? "Aucune séance à venir" : "Aucun résultat"}
          </Text>
          <Text style={{ color: "#5A5A5A", fontSize: 13, textAlign: "center", lineHeight: 20 }}>
            {upcoming.length === 0
              ? "Votre coach n'a pas encore planifié\nde séances"
              : "Essayez un autre filtre de difficulté"}
          </Text>
        </View>
      ) : (
        filtered.map((s, i) => (
          <WorkoutCard
            key={s.id}
            seance={s}
            accent={CARD_ACCENTS[i % CARD_ACCENTS.length] ?? ACCENT}
          />
        ))
      )}
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTIVITIES TAB
// ═══════════════════════════════════════════════════════════════════════════════

function GymActivityCard({ session }: { session: AthleteRecentSession }) {
  const vol = session.volume_total;
  const volStr = vol >= 1000 ? `${Math.round(vol / 1000)}k kg` : vol > 0 ? `${vol} kg` : "—";

  return (
    <View
      style={{
        backgroundColor: "#111",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 12,
        overflow: "hidden",
      }}
    >
      <View style={{ height: 3, backgroundColor: ACCENT }} />
      <View style={{ padding: 14 }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: "#FFF", fontWeight: "900", fontSize: 16, letterSpacing: -0.3 }}
              numberOfLines={1}
            >
              {session.titre}
            </Text>
            <Text style={{ color: "#5A5A5A", fontSize: 11, marginTop: 3 }}>{session.date}</Text>
          </View>
          <View
            style={{
              backgroundColor: `${ACCENT}18`,
              borderRadius: 8,
              paddingHorizontal: 9,
              paddingVertical: 4,
            }}
          >
            <Text style={{ color: ACCENT, fontSize: 9, fontWeight: "900", textTransform: "uppercase" }}>
              MUSCU
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 20 }}>
          <View>
            <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 22 }}>{volStr}</Text>
            <Text
              style={{
                color: "#5A5A5A",
                fontSize: 9,
                fontWeight: "800",
                textTransform: "uppercase",
                marginTop: 2,
              }}
            >
              Volume soulevé
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: "#1A1A1A" }} />
          <View>
            <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 22 }}>
              {session.nb_exercices}
            </Text>
            <Text
              style={{
                color: "#5A5A5A",
                fontSize: 9,
                fontWeight: "800",
                textTransform: "uppercase",
                marginTop: 2,
              }}
            >
              Exercice{session.nb_exercices > 1 ? "s" : ""}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function CardioActivityCard({ activity }: { activity: ExternalActivity }) {
  const distance = toFiniteNumber(activity.distance);
  const duration = toFiniteNumber(activity.duration);
  const km = (distance / 1000).toFixed(2);
  const dur = fmtDuration(duration);
  const pace = fmtPace(distance, duration);
  const typeColor =
    activity.type === "Run"
      ? "#22C55E"
      : activity.type === "Ride"
      ? "#06B6D4"
      : "#6366F1";
  const typeLabel =
    activity.type === "Run"
      ? "COURSE"
      : activity.type === "Ride"
      ? "VÉLO"
      : (activity.type?.toUpperCase() ?? "CARDIO");

  return (
    <View
      style={{
        backgroundColor: "#111",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        marginBottom: 12,
        overflow: "hidden",
      }}
    >
      <View style={{ height: 3, backgroundColor: typeColor }} />
      <View style={{ padding: 14 }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 14,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: "#FFF", fontWeight: "900", fontSize: 16, letterSpacing: -0.3 }}
              numberOfLines={1}
            >
              {activity.name}
            </Text>
            <Text style={{ color: "#5A5A5A", fontSize: 11, marginTop: 3 }}>
              {new Date(activity.date).toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: `${typeColor}18`,
              borderRadius: 8,
              paddingHorizontal: 9,
              paddingVertical: 4,
            }}
          >
            <Text style={{ color: typeColor, fontSize: 9, fontWeight: "900" }}>{typeLabel}</Text>
          </View>
        </View>

        {/* Stats row */}
        <View style={{ flexDirection: "row", gap: 18 }}>
          <View>
            <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 22 }}>{km}</Text>
            <Text
              style={{
                color: "#5A5A5A",
                fontSize: 9,
                fontWeight: "800",
                textTransform: "uppercase",
                marginTop: 2,
              }}
            >
              km
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: "#1A1A1A" }} />
          <View>
            <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 22 }}>{dur}</Text>
            <Text
              style={{
                color: "#5A5A5A",
                fontSize: 9,
                fontWeight: "800",
                textTransform: "uppercase",
                marginTop: 2,
              }}
            >
              Durée
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: "#1A1A1A" }} />
          <View>
            <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 22 }}>{pace}</Text>
            <Text
              style={{
                color: "#5A5A5A",
                fontSize: 9,
                fontWeight: "800",
                textTransform: "uppercase",
                marginTop: 2,
              }}
            >
              Allure /km
            </Text>
          </View>
        </View>

        {activity.elevation != null && activity.elevation > 0 && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 10 }}>
            <Ionicons name="trending-up-outline" size={12} color="#5A5A5A" />
            <Text style={{ color: "#5A5A5A", fontSize: 11 }}>
              {Math.round(activity.elevation)} m D+
            </Text>
          </View>
        )}

        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 }}>
          <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: "#FC4C02" }} />
          <Text style={{ color: "#FC4C02", fontSize: 9, fontWeight: "900", letterSpacing: 0.4 }}>
            STRAVA
          </Text>
        </View>
      </View>
    </View>
  );
}

function ActivitiesTab({
  recentSessions,
  activities,
  isLoading,
}: {
  recentSessions: AthleteRecentSession[];
  activities: ExternalActivity[];
  isLoading: boolean;
}) {
  const [search, setSearch] = useState("");
  const safeRecentSessions = asArray<AthleteRecentSession>(recentSessions);
  const safeActivities = asArray<ExternalActivity>(activities);

  const filteredSessions = useMemo(
    () =>
      safeRecentSessions.filter((s) =>
        String(s.titre ?? "").toLowerCase().includes(search.toLowerCase())
      ),
    [safeRecentSessions, search]
  );

  const filteredActivities = useMemo(
    () =>
      safeActivities.filter((a) =>
        String(a.name ?? "").toLowerCase().includes(search.toLowerCase())
      ),
    [safeActivities, search]
  );

  const hasAny = safeRecentSessions.length > 0 || safeActivities.length > 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 }}
    >
      {/* Search */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#141414",
          borderRadius: 14,
          borderWidth: 1,
          borderColor: "#1E1E1E",
          paddingHorizontal: 12,
          marginBottom: 16,
        }}
      >
        <Ionicons name="search-outline" size={15} color="#3D3D3D" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher une activité…"
          placeholderTextColor="#3D3D3D"
          style={{
            flex: 1,
            color: "#FFF",
            paddingVertical: 11,
            paddingLeft: 8,
            fontSize: 14,
          }}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={15} color="#3D3D3D" />
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <View style={{ gap: 12 }}>
          <Skeleton h={130} r={18} />
          <Skeleton h={130} r={18} />
          <Skeleton h={130} r={18} />
        </View>
      ) : !hasAny ? (
        <View style={{ alignItems: "center", paddingTop: 60 }}>
          <Ionicons name="ribbon-outline" size={52} color="#3D3D3D" />
          <Text
            style={{
              color: "#FFF",
              fontWeight: "900",
              fontSize: 18,
              marginTop: 16,
              marginBottom: 8,
            }}
          >
            Aucune activité
          </Text>
          <Text style={{ color: "#5A5A5A", fontSize: 13, textAlign: "center", lineHeight: 20 }}>
            Complétez une séance pour voir{"\n"}votre historique ici
          </Text>
        </View>
      ) : (
        <>
          {/* Gym sessions */}
          {filteredSessions.length > 0 && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 7,
                  marginBottom: 10,
                }}
              >
                <View
                  style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: ACCENT }}
                />
                <Text
                  style={{
                    color: "#5A5A5A",
                    fontSize: 10,
                    fontWeight: "800",
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                  }}
                >
                  Séances de musculation
                </Text>
              </View>
              {filteredSessions.map((s, i) => (
                <GymActivityCard key={i} session={s} />
              ))}
            </>
          )}

          {/* Cardio activities */}
          {filteredActivities.length > 0 && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 7,
                  marginBottom: 10,
                  marginTop: filteredSessions.length > 0 ? 8 : 0,
                }}
              >
                <View
                  style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: "#FC4C02" }}
                />
                <Text
                  style={{
                    color: "#5A5A5A",
                    fontSize: 10,
                    fontWeight: "800",
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                  }}
                >
                  Activités Strava
                </Text>
              </View>
              {filteredActivities.map((a) => (
                <CardioActivityCard key={a.id} activity={a} />
              ))}
            </>
          )}

          {filteredSessions.length === 0 && filteredActivities.length === 0 && (
            <View style={{ alignItems: "center", paddingTop: 40 }}>
              <Text style={{ color: "#5A5A5A", fontSize: 14 }}>
                Aucun résultat pour « {search} »
              </Text>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════════════════════════════

export default function AthleteStatsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>("Progress");

  const {
    stats,
    activities,
    isLoading: statsLoading,
    refetch: refetchStats,
  } = useAthleteStats();

  const {
    stats: dashStats,
    seances,
    isLoading: dashLoading,
    refetch: refetchDash,
  } = useAthleteDashboard();

  const isLoading = statsLoading || dashLoading;

  const refetch = useCallback(() => {
    void refetchStats();
    refetchDash();
  }, [refetchStats, refetchDash]);

  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  return (
    <StatsErrorBoundary>
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 6,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: "#FFF",
              fontWeight: "900",
              fontSize: 28,
              letterSpacing: -1.2,
              textTransform: "uppercase",
              fontStyle: "italic",
            }}
          >
            ATHL
            <Text style={{ color: ACCENT }}>O</Text>
          </Text>
          <Text style={{ color: "#5A5A5A", fontSize: 11, marginTop: 1 }}>
            Vos performances
          </Text>
        </View>
        <Pressable
          onPress={refetch}
          style={{
            width: 36,
            height: 36,
            borderRadius: 11,
            backgroundColor: "#141414",
            borderWidth: 1,
            borderColor: "#1E1E1E",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="refresh-outline" size={16} color="#5A5A5A" />
        </Pressable>
      </View>

      {/* Tab bar */}
      <TopTabBar active={activeTab} onChange={setActiveTab} />

      {/* Content */}
      {activeTab === "Progress" && (
        <ProgressTab
          stats={stats}
          seances={seances}
          dashStats={dashStats}
          isLoading={isLoading}
        />
      )}
      {activeTab === "Workouts" && (
        <WorkoutsTab seances={seances} isLoading={isLoading} />
      )}
      {activeTab === "Activities" && (
        <ActivitiesTab
          recentSessions={stats?.recent_sessions ?? []}
          activities={activities}
          isLoading={isLoading}
        />
      )}
    </SafeAreaView>
    </StatsErrorBoundary>
  );
}
