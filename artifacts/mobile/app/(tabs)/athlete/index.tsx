import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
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

import { NotificationBell } from "@/components/NotificationBell";
import { SectionHeader } from "@/components/SectionHeader";
import { useAuth } from "@/context/AuthContext";
import { useDrawer } from "@/context/DrawerContext";
import { useAthleteDashboard } from "@/hooks/useAthleteDashboard";
import { useAthleteNotifications } from "@/hooks/useNotifications";
import { marquerSeanceRatee } from "@/lib/athlete-api";
import type { AthleteProfile, SeanceDetail, StatsSemaine } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

interface SessionStatus {
  isToday: boolean;
  canStart: boolean;
  isMissed: boolean;
}

function checkSessionStatus(seance: SeanceDetail, now: Date): SessionStatus {
  const todayStr = now.toISOString().split("T")[0];
  const isToday = seance.jour_prevu === todayStr;

  if (!isToday) return { isToday: false, canStart: false, isMissed: false };

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = seance.heure_debut ? parseMinutes(seance.heure_debut) : null;
  const endMinutes = seance.heure_fin ? parseMinutes(seance.heure_fin) : null;

  const isMissed = endMinutes !== null && nowMinutes > endMinutes;
  const canStart = startMinutes !== null && nowMinutes >= startMinutes && !isMissed;

  return { isToday, canStart, isMissed };
}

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
// SessionHeroCard
// ---------------------------------------------------------------------------

function SessionHeroCard({
  seance,
  now,
  onMissed,
  canUseCredits,
  onTopUp,
  creditsLeft,
}: {
  seance: SeanceDetail | null;
  now: Date;
  onMissed: (id: number) => void;
  canUseCredits: boolean;
  onTopUp: () => void;
  creditsLeft?: number | null;
}) {
  if (!seance) {
    return (
      <View className="bg-card border border-border rounded-2xl p-6 items-center mb-4">
        <Ionicons name="barbell-outline" size={48} color="#FF6B00" style={{ marginBottom: 12 }} />
        <Text className="text-white font-semibold">Aucune séance planifiée</Text>
        <Text className="text-gray-500 text-xs mt-1 text-center">
          Votre prochain entraînement apparaîtra ici
        </Text>
      </View>
    );
  }

  const { isToday, canStart, isMissed } = checkSessionStatus(seance, now);
  const days = daysUntil(seance.jour_prevu);
  const isBlocked = canStart && !canUseCredits;

  const borderColor = canStart ? "#FF6B00" : isMissed ? "#6B7280" : "#6366F1";

  return (
    <View
      className="bg-card rounded-2xl p-5 border border-border mb-4"
      style={{ borderLeftWidth: 3, borderLeftColor: borderColor, borderTopWidth: 1.5, borderTopColor: borderColor + "60" }}
    >
      {/* Badge statut */}
      <View className="flex-row items-center mb-3">
        {canStart && (
          <View className="bg-primary/20 border border-primary/40 rounded-full px-3 py-0.5 mr-2">
            <Text className="text-primary text-xs font-bold uppercase">Maintenant</Text>
          </View>
        )}
        {isMissed && (
          <View className="bg-gray-800 border border-gray-600 rounded-full px-3 py-0.5 mr-2">
            <Text className="text-gray-400 text-xs font-bold uppercase">Passée</Text>
          </View>
        )}
        {!isToday && days > 0 && (
          <View className="bg-indigo-900/30 border border-indigo-700/40 rounded-full px-3 py-0.5 mr-2">
            <Text className="text-indigo-400 text-xs font-bold uppercase">
              Dans {days} jour{days > 1 ? "s" : ""}
            </Text>
          </View>
        )}
        {!isToday && days < 0 && (
          <View className="bg-gray-800 border border-gray-600 rounded-full px-3 py-0.5 mr-2">
            <Text className="text-gray-400 text-xs font-bold uppercase">Passée</Text>
          </View>
        )}
      </View>

      {/* Titre + programme */}
      <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-1">
        {seance.titre}
      </Text>
      {seance.programme_titre && (
        <Text className="text-gray-500 text-xs mb-3">{seance.programme_titre}</Text>
      )}

      {/* Date + horaires */}
      <View className="flex-row items-center gap-4 mb-4">
        <View className="flex-row items-center">
          <Ionicons name="calendar-outline" size={12} color="#6B7280" style={{ marginRight: 4 }} />
          <Text className="text-gray-400 text-xs capitalize">{formatDate(seance.jour_prevu)}</Text>
        </View>
        {(seance.heure_debut || seance.heure_fin) && (
          <View className="flex-row items-center">
            <Ionicons name="time-outline" size={12} color="#6B7280" style={{ marginRight: 4 }} />
            <Text className="text-gray-400 text-xs">
              {seance.heure_debut ?? "?"} – {seance.heure_fin ?? "?"}
            </Text>
          </View>
        )}
      </View>

      {/* CTA */}
      {canStart && !isBlocked && (
        <Pressable
          onPress={() => router.push(`/(tabs)/athlete/workout/${seance.id}` as never)}
          className="bg-primary rounded-xl py-3.5 items-center"
          style={{
            minHeight: 48,
            justifyContent: "center",
            shadowColor: "#FF6B00",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.45,
            shadowRadius: 14,
            elevation: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="flash" size={14} color="#fff" />
            <Text
              className="text-white font-black uppercase text-sm text-center px-2"
              style={{ flexShrink: 1, lineHeight: 18 }}
            >
              Commencer la séance
            </Text>
          </View>
        </Pressable>
      )}

      {isBlocked && (
        <View>
          <View className="bg-orange-900/20 border border-orange-700/50 rounded-xl px-4 py-3 mb-3">
            <Text className="text-orange-300 text-xs font-bold uppercase">Crédits épuisés</Text>
            <Text className="text-orange-200/80 text-xs mt-1">
              Vous n'avez plus de séance disponible{typeof creditsLeft === "number" ? ` (reste ${creditsLeft}).` : "."}
            </Text>
          </View>
          <Pressable
            onPress={onTopUp}
            className="bg-primary rounded-xl py-3.5 items-center"
            style={{ minHeight: 48, justifyContent: "center" }}
          >
            <Text
              className="text-white font-black uppercase text-sm text-center px-2"
              style={{ flexShrink: 1, lineHeight: 18 }}
            >
              Renouveler maintenant
            </Text>
          </Pressable>
        </View>
      )}

      {isMissed && (
        <Pressable
          onPress={() => onMissed(seance.id)}
          className="bg-card-alt border border-border rounded-xl py-3.5 items-center"
        >
          <Text className="text-gray-400 font-semibold text-sm">
            Marquer comme ratée
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// DailyGoalsWidget
// ---------------------------------------------------------------------------

function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(value / max, 1) : 0;
  return (
    <View className="h-2 bg-[#2D2D2D] rounded-full overflow-hidden">
      <View style={{ width: `${pct * 100}%`, height: "100%", backgroundColor: color, borderRadius: 9999 }} />
    </View>
  );
}

function DailyGoalsWidget({ stats }: { stats: StatsSemaine }) {
  const goals = [
    {
      label: "Séances cette semaine",
      value: stats.seances_faites,
      max: stats.seances_total || 4,
      color: "#FF6B00",
      unit: `${stats.seances_faites}/${stats.seances_total || 4}`,
    },
    {
      label: "Volume hebdo",
      value: stats.volume_total,
      max: 10000,
      color: "#6366F1",
      unit: `${stats.volume_total} kg`,
    },
    {
      label: "Streak actif",
      value: stats.streak,
      max: 7,
      color: "#22C55E",
      unit: `${stats.streak} jour${stats.streak > 1 ? "s" : ""}`,
    },
  ];

  return (
    <View className="bg-card border border-border rounded-2xl p-4 mb-4">
      <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-4">
        OBJECTIFS DU JOUR
      </Text>
      {goals.map((g) => {
        const pct = g.max > 0 ? Math.min(Math.round((g.value / g.max) * 100), 100) : 0;
        return (
          <View key={g.label} className="mb-3">
            <View className="flex-row justify-between items-baseline mb-1.5">
              <Text className="text-gray-400 text-xs">{g.label}</Text>
              <View className="flex-row items-center gap-2">
                <Text className="text-gray-500 text-xs">{g.unit}</Text>
                <Text style={{ color: g.color, fontSize: 10, fontWeight: "900" }}>
                  {pct}%
                </Text>
              </View>
            </View>
            <ProgressBar value={g.value} max={g.max} color={g.color} />
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// HealthStatsWidget
// ---------------------------------------------------------------------------

function HealthStatsWidget({ stats }: { stats: StatsSemaine }) {
  const items = [
    { iconName: "barbell-outline" as const, label: "Séances", value: `${stats.seances_faites}/${stats.seances_total || "—"}`, color: "#FF6B00" },
    { iconName: "flame" as const, label: "Streak", value: `${stats.streak}j`, color: "#F59E0B" },
    { iconName: "cube-outline" as const, label: "Volume", value: `${stats.volume_total}kg`, color: "#6366F1" },
  ];

  return (
    <View className="bg-card border border-border rounded-2xl p-4 mb-4">
      <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-4">
        STATS DE LA SEMAINE
      </Text>
      <View className="flex-row gap-3">
        {items.map((item) => (
          <View
            key={item.label}
            className="flex-1 bg-[#2D2D2D] rounded-xl p-3 items-center"
            style={{ borderTopWidth: 2, borderTopColor: item.color }}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: item.color + "20",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name={item.iconName} size={20} color={item.color} />
            </View>
            <Text className="text-white font-black text-xl mt-2">{item.value}</Text>
            <Text className="text-gray-500 text-xs mt-0.5">{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main dashboard
// ---------------------------------------------------------------------------

export default function AthleteDashboard() {
  const { user, profile } = useAuth();
  const athlete = profile as AthleteProfile | null;
  const { stats, seances, isLoading, error, refetch } = useAthleteDashboard();
  const { unreadCount: notifCount, refetch: refetchNotifs } = useAthleteNotifications();

  useFocusEffect(useCallback(() => { void refetchNotifs(); }, [refetchNotifs]));
  const { openDrawer } = useDrawer();

  // Clock — updates every 10s
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);

  // Mark session as missed
  const [markingMissed, setMarkingMissed] = useState(false);
  const handleMissed = useCallback(async (id: number) => {
    setMarkingMissed(true);
    try {
      await marquerSeanceRatee(id);
      refetch();
    } catch {
      // ignore — no alert, just silent fail
    } finally {
      setMarkingMissed(false);
    }
  }, [refetch]);

  const firstName = athlete?.prenom?.trim() || user?.name?.split(" ")[0] || "ATHLÈTE";
  const isProfileIncomplete = !athlete?.prenom?.trim() || !athlete?.nom?.trim();
  const creditsLeft = athlete?.seances_restantes ?? null;
  const hasCredits = typeof creditsLeft === "number" ? creditsLeft > 0 : true;

  const timeStr = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  // Find prochaine séance: from stats first, else first upcoming from seances list
  const prochaineSeance =
    stats?.prochaine_seance ??
    seances
      .filter((s) => !s.est_completee && s.jour_prevu >= now.toISOString().split("T")[0])
      .sort((a, b) => a.jour_prevu.localeCompare(b.jour_prevu))[0] ??
    null;

  const defaultStats: StatsSemaine = {
    seances_faites: 0,
    seances_total: 4,
    streak: 0,
    volume_total: 0,
  };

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
          <View className="flex-row items-center gap-3 mb-1">
            {/* Hamburger — left */}
            <Pressable
              onPress={openDrawer}
              hitSlop={10}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: "#1C1C1C",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: "#333333",
              }}
            >
              <Ionicons name="menu-outline" size={19} color="#9CA3AF" />
            </Pressable>

            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: "#4B5563",
                  fontSize: 11,
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: 2,
                  marginBottom: 2,
                }}
              >
                Bonjour,
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontWeight: "900",
                    fontSize: 26,
                    fontStyle: "italic",
                    textTransform: "uppercase",
                    letterSpacing: -0.8,
                    lineHeight: 30,
                  }}
                >
                  {firstName.toUpperCase()}
                </Text>
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: "#22C55E",
                    marginBottom: 2,
                  }}
                />
              </View>
            </View>

            <NotificationBell count={notifCount} target="/(tabs)/athlete/notifications" />
          </View>
          <View className="flex-row items-center gap-2 mt-1 mb-6">
            <Text className="text-gray-400 text-sm">{timeStr}</Text>
            <Text className="text-gray-600 text-sm">·</Text>
            <Text className="text-gray-500 text-sm capitalize">
              {now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </Text>
          </View>

          {/* Profil incomplet */}
          {isProfileIncomplete && (
            <Pressable
              onPress={() => router.push("/(tabs)/athlete/settings")}
              className="flex-row items-center bg-primary/15 border border-primary/40 rounded-2xl px-4 py-3 mb-6"
            >
              <View className="flex-1">
                <Text className="text-primary font-black italic uppercase tracking-tighter text-sm">
                  COMPLÉTEZ VOTRE PROFIL
                </Text>
                <Text className="text-primary/70 text-xs mt-0.5">
                  Renseignez vos informations pour personnaliser votre expérience
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#FF6B00" />
            </Pressable>
          )}

          {/* Erreur */}
          {error && !isLoading && (
            <View className="bg-card border border-border rounded-2xl p-5 items-center mb-4">
              <Text className="text-white font-semibold mb-1">Impossible de charger</Text>
              <Text className="text-gray-500 text-xs text-center mb-4">{error}</Text>
              <Pressable onPress={refetch} className="bg-primary rounded-xl px-6 py-2">
                <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
              </Pressable>
            </View>
          )}

          {/* Prochaine séance */}
          <SectionHeader title="PROCHAINE SÉANCE" />
          {isLoading ? (
            <>
              <Skeleton h={160} className="mb-4" />
            </>
          ) : markingMissed ? (
            <View className="bg-card border border-border rounded-2xl p-6 items-center mb-4">
              <ActivityIndicator color="#FF6B00" />
              <Text className="text-gray-400 text-xs mt-2">Mise à jour…</Text>
            </View>
          ) : (
            <SessionHeroCard
              seance={prochaineSeance ?? null}
              now={now}
              onMissed={handleMissed}
              canUseCredits={hasCredits}
              onTopUp={() => router.push("/(tabs)/athlete/topup")}
              creditsLeft={creditsLeft}
            />
          )}

          <Pressable
            onPress={() => router.push("/(tabs)/athlete/topup")}
            className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-6"
          >
            <View className="flex-1">
              <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                Renouveler mes séances
              </Text>
              <Text className="text-gray-500 text-xs mt-1">
                {typeof creditsLeft === "number"
                  ? `Crédits restants : ${creditsLeft}`
                  : "Acheter une séance, un pack ou un abonnement"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#FF6B00" />
          </Pressable>

          {/* Objectifs */}
          <SectionHeader title="OBJECTIFS" />
          {isLoading ? (
            <Skeleton h={140} className="mb-4" />
          ) : (
            <DailyGoalsWidget stats={stats?.stats_semaine ?? defaultStats} />
          )}

          {/* Stats santé */}
          <SectionHeader title="CETTE SEMAINE" />
          {isLoading ? (
            <Skeleton h={100} className="mb-4" />
          ) : (
            <HealthStatsWidget stats={stats?.stats_semaine ?? defaultStats} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
