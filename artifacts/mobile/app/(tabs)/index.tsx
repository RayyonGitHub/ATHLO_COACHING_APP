import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AthloCard } from "@/components/ui/AthloCard";
import { AthloProgressBar } from "@/components/ui/AthloProgressBar";
import { SessionCard } from "@/components/ui/SessionCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatWidget } from "@/components/ui/StatWidget";
import { useAuth } from "@/context/AuthContext";
import { useDashboard } from "@/hooks/useDashboard";
import { useColors } from "@/hooks/useColors";
import type { Client, CoachAnalytics, Seance } from "@/lib/types";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/(auth)/login");
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return null;
  }

  const isCoach = user?.userType === "coach";

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.scroll,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
          paddingBottom: insets.bottom + 100,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {isCoach ? "Espace Coach" : "Good morning"}
          </Text>
          {isCoach ? (
            <View style={styles.coachNameRow}>
              <View style={styles.coachNameIcon}>
                <Feather name="zap" size={16} color="#FF6A00" />
              </View>
              <Text style={[styles.userName, { color: colors.foreground }]}>
                {user?.name?.split(" ")[0] ?? "Coach"}
              </Text>
            </View>
          ) : (
            <Text style={[styles.userName, { color: colors.foreground }]}>
              {user?.name?.split(" ")[0] ?? "Athlete"} 👋
            </Text>
          )}
        </View>
        <Pressable style={[styles.notifBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="bell" size={20} color={colors.foreground} />
          <View style={[styles.notifDot, { backgroundColor: colors.primary }]} />
        </Pressable>
      </View>

      {isCoach ? <CoachDashboard /> : <ClientDashboard colors={colors} />}
    </ScrollView>
  );
}

function safeText(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

function getClientName(client: Client | null | undefined): string {
  if (!client) return "Client ATHLO";
  const fullName = `${safeText(client.first_name)} ${safeText(client.last_name)}`.trim();
  return fullName || safeText(client.name) || safeText(client.email) || "Client ATHLO";
}

function getSeanceClientName(seance: Seance): string {
  return getClientName(seance.client ?? seance.athlete);
}

function getSeanceTitle(seance: Seance): string {
  return safeText(seance.title) || safeText(seance.name) || "Séance ATHLO";
}

function getSeanceTime(seance: Seance): string {
  const dateValue = safeText(seance.starts_at) || safeText(seance.start_time) || safeText(seance.date);
  if (!dateValue) return "Horaire à confirmer";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function getDuration(seance: Seance): string {
  if (typeof seance.duration_minutes === "number") return `${seance.duration_minutes} min`;
  return safeText(seance.duration) || "Durée à confirmer";
}

function isTodaySeance(seance: Seance): boolean {
  const dateValue = safeText(seance.starts_at) || safeText(seance.start_time) || safeText(seance.date);
  if (!dateValue) return false;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return true;
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

function isHighlightedSeance(seance: Seance): boolean {
  const status = safeText(seance.status).toLowerCase();
  return status === "active" || status === "in_progress" || status === "ongoing" || status === "imminent";
}

function getActiveClientsCount(analytics: CoachAnalytics | null, clients: Client[]): number {
  if (typeof analytics?.active_clients_count === "number") return analytics.active_clients_count;
  if (typeof analytics?.clients_count === "number") return analytics.clients_count;
  return clients.filter((client) => safeText(client.status).toLowerCase() !== "inactive").length;
}

function getSessionsTodayCount(analytics: CoachAnalytics | null, seances: Seance[]): number {
  if (typeof analytics?.sessions_today_count === "number") return analytics.sessions_today_count;
  if (typeof analytics?.seances_today_count === "number") return analytics.seances_today_count;
  return seances.filter(isTodaySeance).length;
}

function getRevenue(analytics: CoachAnalytics | null): string {
  const value = analytics?.monthly_revenue ?? analytics?.revenue;
  if (typeof value !== "number") return "—";
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
}

function getCompletionRate(analytics: CoachAnalytics | null): string {
  if (typeof analytics?.completion_rate !== "number") return "—";
  return `${Math.round(analytics.completion_rate)}%`;
}

function getTodayLabel(): string {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
}

function LoadingSkeleton() {
  return (
    <>
      <View style={styles.kpiGrid}>
        <View style={styles.skeletonCard} />
        <View style={styles.skeletonCard} />
        <View style={styles.skeletonCard} />
      </View>
      <View style={styles.skeletonLine} />
      <View style={styles.skeletonRow} />
      <View style={styles.skeletonRow} />
    </>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.errorCard}>
      <Feather name="alert-triangle" size={20} color="#EF4444" />
      <View style={{ flex: 1 }}>
        <Text style={styles.errorCardTitle}>Erreur de chargement</Text>
        <Text style={styles.errorCardText}>{message}</Text>
      </View>
      <Pressable onPress={onRetry} style={styles.retryButton}>
        <Text style={styles.retryButtonText}>Réessayer</Text>
      </Pressable>
    </View>
  );
}

function KpiCard({ icon, value, label, helper }: { icon: keyof typeof Feather.glyphMap; value: string; label: string; helper: string }) {
  return (
    <View style={styles.kpiCard}>
      <View style={styles.kpiIcon}>
        <Feather name={icon} size={20} color="#FF6A00" />
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiHelper}>{helper}</Text>
    </View>
  );
}

function CoachDashboard() {
  const { analytics, clients, seances, isLoading, error, refetch } = useDashboard();
  const { user } = useAuth();
  const firstName = user?.name?.split(" ")[0] ?? "Coach";
  const todaySeances = seances.filter(isTodaySeance);
  const visibleTodaySeances = todaySeances.slice(0, 4);
  const notifications = analytics?.notifications ?? [];
  const activeClientsCount = getActiveClientsCount(analytics, clients);
  const sessionsTodayCount = getSessionsTodayCount(analytics, seances);

  if (isLoading) {
    return (
      <>
        <Text style={styles.coachTitle}>Bonjour, {firstName}</Text>
        <LoadingSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Text style={styles.coachTitle}>Bonjour, {firstName}</Text>
        <ErrorCard message={error} onRetry={() => void refetch()} />
      </>
    );
  }

  return (
    <>
      <View style={styles.coachHero}>
        <LinearGradient
          colors={["rgba(255,106,0,0.32)", "rgba(19,19,23,0.98)", "rgba(11,11,15,1)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.coachHeroGradient}
        >
          <View style={styles.heroGlowOne} />
          <View style={styles.heroGlowTwo} />

          <View style={styles.coachHeroTop}>
            <View style={styles.coachBadge}>
              <View style={styles.coachBadgeDot} />
              <Text style={styles.coachBadgeText}>Coach Pro</Text>
            </View>
            <Pressable onPress={() => void refetch()} style={styles.refreshButton}>
              <Feather name="refresh-cw" size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          <Text style={styles.heroDate}>{getTodayLabel()}</Text>
          <Text style={styles.coachHeroTitle}>Bonjour, {firstName}</Text>
          <Text style={styles.coachHeroText}>
            {sessionsTodayCount > 0
              ? `Tu as ${sessionsTodayCount} séance${sessionsTodayCount > 1 ? "s" : ""} à piloter aujourd'hui.`
              : "Journée légère. Prépare tes clients pour la prochaine performance."}
          </Text>

          <View style={styles.heroMiniStats}>
            <View style={styles.heroMiniStat}>
              <Text style={styles.heroMiniValue}>{activeClientsCount}</Text>
              <Text style={styles.heroMiniLabel}>clients</Text>
            </View>
            <View style={styles.heroMiniDivider} />
            <View style={styles.heroMiniStat}>
              <Text style={styles.heroMiniValue}>{sessionsTodayCount}</Text>
              <Text style={styles.heroMiniLabel}>séances</Text>
            </View>
            <View style={styles.heroMiniDivider} />
            <View style={styles.heroMiniStat}>
              <Text style={styles.heroMiniValue}>{getCompletionRate(analytics)}</Text>
              <Text style={styles.heroMiniLabel}>complétion</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <Text style={styles.coachSectionTitle}>Statistiques Business</Text>
      <View style={styles.kpiGrid}>
        <KpiCard icon="dollar-sign" value={getRevenue(analytics)} label="Revenus" helper="Ce mois" />
        <KpiCard icon="users" value={`${activeClientsCount}`} label="Clients actifs" helper={`${clients.length} au total`} />
        <KpiCard icon="calendar" value={`${sessionsTodayCount}`} label="Séances" helper={getCompletionRate(analytics)} />
      </View>

      <Text style={styles.coachSectionTitle}>Planning d'aujourd'hui</Text>
      {todaySeances.length === 0 ? (
        <View style={styles.emptyCard}>
          <Feather name="moon" size={28} color="#6B7280" />
          <Text style={styles.emptyText}>Journée off. Aucune séance prévue.</Text>
        </View>
      ) : (
        visibleTodaySeances.map((seance) => {
          const highlighted = isHighlightedSeance(seance);
          return (
            <View key={String(seance.id)} style={[styles.seanceRow, highlighted && styles.seanceRowHighlighted]}>
              <View style={[styles.seanceAccent, highlighted && styles.seanceAccentHot]} />
              <View style={{ flex: 1 }}>
                <View style={styles.seanceTitleRow}>
                  <Text style={styles.seanceTitle}>{getSeanceTitle(seance)}</Text>
                  {highlighted ? <Text style={styles.liveBadge}>LIVE</Text> : null}
                </View>
                <Text style={styles.seanceMeta}>{getSeanceClientName(seance)} • {getDuration(seance)}</Text>
              </View>
              <Text style={styles.seanceTime}>{getSeanceTime(seance)}</Text>
            </View>
          );
        })
      )}
      {todaySeances.length > visibleTodaySeances.length ? (
        <Text style={styles.moreText}>+{todaySeances.length - visibleTodaySeances.length} autre(s) séance(s) aujourd'hui</Text>
      ) : null}

      <Text style={styles.coachSectionTitle}>Notifications récentes</Text>
      {notifications.length === 0 ? (
        <View style={styles.emptyCard}>
          <Feather name="bell-off" size={28} color="#6B7280" />
          <Text style={styles.emptyText}>Aucune notification récente.</Text>
        </View>
      ) : (
        notifications.map((notification, index) => (
          <View key={`${notification}-${index}`} style={styles.notificationRow}>
            <Feather name="bell" size={16} color="#FF6A00" />
            <Text style={styles.notificationText}>{notification}</Text>
          </View>
        ))
      )}
    </>
  );
}

function ClientDashboard({ colors }: { colors: ReturnType<typeof useColors> }) {
  return (
    <>
      <AthloCard glow style={styles.heroBanner} padding={0}>
        <LinearGradient
          colors={["#FF6A0020", "#1A1A22"]}
          style={styles.heroBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.heroContent}>
            <View>
              <Text style={[styles.heroLabel, { color: colors.primary }]}>Today's Workout</Text>
              <Text style={[styles.heroValue, { color: colors.foreground }]}>Upper Body Power</Text>
              <Text style={[styles.heroSub, { color: colors.mutedForeground }]}>
                Day 24 • 55 min • 5 exercises
              </Text>
            </View>
            <Pressable style={[styles.startBtn, { backgroundColor: colors.primary }]}>
              <Feather name="play" size={20} color="#FFF" />
            </Pressable>
          </View>
        </LinearGradient>
      </AthloCard>

      <View style={styles.statsGrid}>
        <StatWidget label="Week Streak" value="12" icon="zap" accent trend="up" trendValue="+2" />
        <StatWidget label="This Week" value="3/4" icon="check-circle" />
      </View>
      <View style={styles.statsGrid}>
        <StatWidget label="Total Sessions" value="86" icon="activity" trend="up" trendValue="+6" />
        <StatWidget label="PRs Set" value="14" icon="award" trend="up" trendValue="+1" />
      </View>

      <SectionHeader title="My Plan" action="View full" />
      <AthloCard style={{ marginBottom: 12 }}>
        <View style={styles.planHeader}>
          <Text style={[styles.planTitle, { color: colors.foreground }]}>12-Week Strength Foundation</Text>
          <Text style={[styles.planWeek, { color: colors.primary }]}>Week 8/12</Text>
        </View>
        <Text style={[styles.planCoach, { color: colors.mutedForeground }]}>with Marcus Chen</Text>
        <AthloProgressBar value={68} showPercent style={{ marginTop: 14 }} />
      </AthloCard>

      <SectionHeader title="Health Stats" />
      <View style={styles.statsGrid}>
        <AthloCard style={styles.healthCard} padding={16}>
          <Feather name="heart" size={20} color="#EF4444" />
          <Text style={[styles.healthVal, { color: colors.foreground }]}>72</Text>
          <Text style={[styles.healthLabel, { color: colors.mutedForeground }]}>Resting HR</Text>
        </AthloCard>
        <AthloCard style={styles.healthCard} padding={16}>
          <Feather name="zap" size={20} color={colors.primary} />
          <Text style={[styles.healthVal, { color: colors.foreground }]}>2,840</Text>
          <Text style={[styles.healthLabel, { color: colors.mutedForeground }]}>Calories</Text>
        </AthloCard>
      </View>

      <SectionHeader title="Upcoming Sessions" action="View all" />
      <SessionCard title="Upper Body Power" time="Today 7:00 AM" duration="55 min" type="Strength" />
      <SessionCard title="Rest & Recovery" time="Tomorrow" duration="30 min" type="Recovery" />
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 2 },
  userName: { fontSize: 24, fontWeight: "700", fontFamily: "Inter_700Bold" },
  coachNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  coachNameIcon: {
    width: 32,
    height: 32,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,106,0,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,106,0,0.20)",
  },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    position: "relative",
  },
  notifDot: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  heroBanner: { marginBottom: 16, overflow: "hidden" },
  heroBg: { padding: 22 },
  heroContent: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroLabel: { fontSize: 12, fontFamily: "Inter_500Medium", letterSpacing: 0.5, marginBottom: 6 },
  heroValue: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 6 },
  heroSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  heroTrend: { flexDirection: "row", alignItems: "center", gap: 4 },
  heroTrendText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  startBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FF6A00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  statsGrid: { flexDirection: "row", gap: 12, marginBottom: 12 },
  coachTitle: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "900",
    fontStyle: "italic",
    marginBottom: 24,
  },
  coachHero: {
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    marginBottom: 4,
  },
  coachHeroGradient: {
    minHeight: 250,
    padding: 22,
    position: "relative",
  },
  heroGlowOne: {
    position: "absolute",
    top: -54,
    right: -42,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255,106,0,0.18)",
  },
  heroGlowTwo: {
    position: "absolute",
    bottom: -72,
    left: -48,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  coachHeroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 28,
  },
  coachBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  coachBadgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF6A00",
  },
  coachBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  heroDate: {
    color: "#FF6A00",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 3,
    fontWeight: "900",
    marginBottom: 8,
  },
  coachHeroTitle: {
    color: "#FFFFFF",
    fontSize: 34,
    lineHeight: 38,
    fontWeight: "900",
    fontStyle: "italic",
    marginBottom: 8,
  },
  coachHeroText: {
    color: "#9CA3AF",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "700",
    maxWidth: 310,
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  heroMiniStats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(11,11,15,0.42)",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  heroMiniStat: { flex: 1 },
  heroMiniValue: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
  },
  heroMiniLabel: {
    color: "#9CA3AF",
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.4,
    marginTop: 4,
    textAlign: "center",
  },
  heroMiniDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  coachSectionTitle: {
    color: "#6B7280",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 3,
    fontWeight: "800",
    marginTop: 24,
    marginBottom: 16,
  },
  kpiGrid: { flexDirection: "row", gap: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 20,
    marginBottom: 4,
  },
  kpiIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,106,0,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,106,0,0.16)",
  },
  kpiValue: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", marginTop: 8 },
  kpiLabel: {
    color: "#6B7280",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 2,
    fontWeight: "800",
    marginTop: 4,
  },
  kpiHelper: {
    color: "#9CA3AF",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 8,
  },
  skeletonCard: {
    flex: 1,
    height: 118,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
  },
  skeletonLine: {
    height: 18,
    width: "58%",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    marginTop: 28,
    marginBottom: 16,
  },
  skeletonRow: {
    height: 76,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    marginBottom: 12,
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(239,68,68,0.10)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.20)",
    borderRadius: 16,
    padding: 16,
  },
  errorCardTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", marginBottom: 2 },
  errorCardText: { color: "#FCA5A5", fontSize: 12, lineHeight: 17 },
  retryButton: {
    borderRadius: 14,
    backgroundColor: "#FF6A00",
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  retryButtonText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 24,
    gap: 10,
  },
  emptyText: { color: "#6B7280", fontSize: 14, textAlign: "center", fontWeight: "700" },
  seanceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  seanceAccent: {
    width: 4,
    alignSelf: "stretch",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  seanceAccentHot: { backgroundColor: "#FF6A00" },
  seanceRowHighlighted: {
    borderColor: "#FF6A00",
    backgroundColor: "rgba(255,106,0,0.05)",
  },
  seanceTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  seanceTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  seanceMeta: { color: "#6B7280", fontSize: 12, fontWeight: "700", marginTop: 4 },
  seanceTime: { color: "#FF6A00", fontSize: 13, fontWeight: "900" },
  liveBadge: {
    color: "#FFFFFF",
    backgroundColor: "#FF6A00",
    overflow: "hidden",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  moreText: {
    color: "#9CA3AF",
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 4,
  },
  notificationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  notificationText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", flex: 1 },
  clientRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 10 },
  clientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  clientInitials: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold" },
  clientTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  clientName: { fontSize: 14, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  planHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  planTitle: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold", flex: 1, marginRight: 8 },
  planWeek: { fontSize: 14, fontWeight: "700", fontFamily: "Inter_700Bold" },
  planCoach: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
  healthCard: { flex: 1, gap: 6 },
  healthVal: { fontSize: 24, fontWeight: "700", fontFamily: "Inter_700Bold" },
  healthLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
