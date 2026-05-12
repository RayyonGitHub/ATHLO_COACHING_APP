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
import { AthloBadge } from "@/components/ui/AthloBadge";
import { AthloProgressBar } from "@/components/ui/AthloProgressBar";
import { SessionCard } from "@/components/ui/SessionCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatWidget } from "@/components/ui/StatWidget";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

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
            {isCoach ? "Coach Dashboard" : "Good morning"}
          </Text>
          <Text style={[styles.userName, { color: colors.foreground }]}>
            {user?.name?.split(" ")[0] ?? "Athlete"} 👋
          </Text>
        </View>
        <Pressable style={[styles.notifBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="bell" size={20} color={colors.foreground} />
          <View style={[styles.notifDot, { backgroundColor: colors.primary }]} />
        </Pressable>
      </View>

      {isCoach ? <CoachDashboard colors={colors} /> : <ClientDashboard colors={colors} />}
    </ScrollView>
  );
}

function CoachDashboard({ colors }: { colors: ReturnType<typeof useColors> }) {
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
              <Text style={[styles.heroLabel, { color: colors.primary }]}>Monthly Revenue</Text>
              <Text style={[styles.heroValue, { color: colors.foreground }]}>$8,340</Text>
              <View style={styles.heroTrend}>
                <Feather name="trending-up" size={14} color="#22C55E" />
                <Text style={[styles.heroTrendText, { color: "#22C55E" }]}>+12% vs last month</Text>
              </View>
            </View>
            <View style={[styles.heroIcon, { backgroundColor: `${colors.primary}20` }]}>
              <Feather name="dollar-sign" size={28} color={colors.primary} />
            </View>
          </View>
        </LinearGradient>
      </AthloCard>

      <View style={styles.statsGrid}>
        <StatWidget label="Active Clients" value="24" icon="users" trend="up" trendValue="+3" />
        <StatWidget label="Sessions Today" value="6" icon="calendar" accent />
      </View>
      <View style={styles.statsGrid}>
        <StatWidget label="Completion Rate" value="91%" icon="check-circle" trend="up" trendValue="4%" />
        <StatWidget label="Avg Rating" value="4.9" icon="star" trend="neutral" />
      </View>

      <SectionHeader title="Today's Sessions" action="View all" />
      <SessionCard title="Power Strength Block" time="7:00 AM" duration="60 min" athleteName="Alex R." type="Strength" status="completed" />
      <SessionCard title="HIIT Circuit" time="10:30 AM" duration="45 min" athleteName="Sarah M." type="HIIT" status="active" />
      <SessionCard title="Endurance Check-In" time="2:00 PM" duration="30 min" athleteName="Jordan K." type="Cardio" />
      <SessionCard title="Evening Strength" time="6:00 PM" duration="55 min" athleteName="Maya P." type="Strength" />

      <SectionHeader title="Client Progress" action="View all" />
      {[
        { name: "Alex Rivera", progress: 68, plan: "Strength" },
        { name: "Sarah Mitchell", progress: 32, plan: "Marathon" },
        { name: "Jordan Kim", progress: 85, plan: "HIIT" },
      ].map((c, i) => (
        <AthloCard key={i} style={styles.clientRow} padding={14}>
          <View style={[styles.clientAvatar, { backgroundColor: `${colors.primary}20` }]}>
            <Text style={[styles.clientInitials, { color: colors.primary }]}>
              {c.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.clientTop}>
              <Text style={[styles.clientName, { color: colors.foreground }]}>{c.name}</Text>
              <AthloBadge label={c.plan} size="sm" />
            </View>
            <AthloProgressBar value={c.progress} showPercent style={{ marginTop: 8 }} />
          </View>
        </AthloCard>
      ))}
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
