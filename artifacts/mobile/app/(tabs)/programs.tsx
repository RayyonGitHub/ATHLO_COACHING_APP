import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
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
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const PROGRAMS = [
  {
    id: "1",
    title: "12-Week Strength Foundation",
    weeks: 12,
    sessions: 4,
    level: "Intermediate",
    assignedTo: ["Alex R.", "Jordan K."],
    description: "Progressive overload strength program with compound movements",
    tags: ["Strength", "Hypertrophy"],
    completion: 68,
  },
  {
    id: "2",
    title: "Marathon Prep Plan",
    weeks: 16,
    sessions: 5,
    level: "Advanced",
    assignedTo: ["Sarah M."],
    description: "High-mileage endurance building for race day performance",
    tags: ["Cardio", "Endurance"],
    completion: 32,
  },
  {
    id: "3",
    title: "HIIT & Fat Loss Protocol",
    weeks: 8,
    sessions: 3,
    level: "Beginner",
    assignedTo: ["Maya P.", "Tom B.", "Lisa K."],
    description: "Metabolic conditioning with interval training and nutrition guidance",
    tags: ["HIIT", "Fat Loss"],
    completion: 85,
  },
];

const MY_PLANS = [
  {
    id: "4",
    title: "12-Week Strength Foundation",
    coach: "Marcus Chen",
    week: 8,
    totalWeeks: 12,
    nextSession: "Upper Body — Today 7 AM",
    tags: ["Strength"],
    completion: 68,
  },
];

const EXERCISES = [
  { name: "Barbell Back Squat", sets: "4", reps: "6-8", rest: "3 min", muscle: "Legs" },
  { name: "Romanian Deadlift", sets: "3", reps: "8-10", rest: "2 min", muscle: "Posterior" },
  { name: "Bench Press", sets: "4", reps: "6-8", rest: "3 min", muscle: "Chest" },
  { name: "Pull-Ups", sets: "3", reps: "Max", rest: "2 min", muscle: "Back" },
  { name: "Overhead Press", sets: "3", reps: "8-10", rest: "2 min", muscle: "Shoulders" },
];

export default function ProgramsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isCoach = user?.userType === "coach";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {isCoach ? "Programs" : "My Plans"}
        </Text>
        {isCoach && (
          <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]}>
            <Feather name="plus" size={20} color="#FFF" />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {isCoach ? <CoachPrograms colors={colors} /> : <ClientPlans colors={colors} />}
      </ScrollView>
    </View>
  );
}

function CoachPrograms({ colors }: { colors: ReturnType<typeof useColors> }) {
  return (
    <>
      <SectionHeader title="Your Programs" action="New Program" />
      {PROGRAMS.map((p) => (
        <Pressable
          key={p.id}
          style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, marginBottom: 14 })}
        >
          <AthloCard>
            <View style={styles.progHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.progTitle, { color: colors.foreground }]}>{p.title}</Text>
                <Text style={[styles.progDesc, { color: colors.mutedForeground }]}>
                  {p.description}
                </Text>
              </View>
            </View>
            <View style={styles.tagRow}>
              {p.tags.map((t) => (
                <AthloBadge key={t} label={t} size="sm" />
              ))}
              <AthloBadge label={p.level} color="#8B5CF6" size="sm" />
            </View>
            <View style={styles.progMeta}>
              <View style={styles.metaItem}>
                <Feather name="calendar" size={13} color={colors.mutedForeground} />
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                  {p.weeks} weeks
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Feather name="zap" size={13} color={colors.mutedForeground} />
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                  {p.sessions}x/week
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Feather name="users" size={13} color={colors.mutedForeground} />
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                  {p.assignedTo.length} athletes
                </Text>
              </View>
            </View>
            <AthloProgressBar
              value={p.completion}
              label="Avg. completion"
              showPercent
              style={{ marginTop: 12 }}
            />
          </AthloCard>
        </Pressable>
      ))}

      <SectionHeader title="Exercise Library" />
      {EXERCISES.map((e, i) => (
        <AthloCard key={i} style={styles.exerciseCard} padding={14}>
          <View style={styles.exerciseRow}>
            <View style={[styles.exIcon, { backgroundColor: `${colors.primary}20` }]}>
              <Feather name="activity" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.exName, { color: colors.foreground }]}>{e.name}</Text>
              <Text style={[styles.exMuscle, { color: colors.mutedForeground }]}>{e.muscle}</Text>
            </View>
            <View style={styles.exStats}>
              <Text style={[styles.exStatVal, { color: colors.foreground }]}>{e.sets}</Text>
              <Text style={[styles.exStatLabel, { color: colors.mutedForeground }]}>sets</Text>
            </View>
            <View style={styles.exStats}>
              <Text style={[styles.exStatVal, { color: colors.foreground }]}>{e.reps}</Text>
              <Text style={[styles.exStatLabel, { color: colors.mutedForeground }]}>reps</Text>
            </View>
          </View>
        </AthloCard>
      ))}
    </>
  );
}

function ClientPlans({ colors }: { colors: ReturnType<typeof useColors> }) {
  return (
    <>
      {MY_PLANS.map((p) => (
        <AthloCard key={p.id} glow style={styles.myPlan}>
          <View style={styles.planHeader}>
            <View>
              <Text style={[styles.planTitle, { color: colors.foreground }]}>{p.title}</Text>
              <Text style={[styles.planCoach, { color: colors.mutedForeground }]}>
                by {p.coach}
              </Text>
            </View>
            <Text style={[styles.weekBadge, { color: colors.primary }]}>
              Week {p.week}/{p.totalWeeks}
            </Text>
          </View>
          <AthloProgressBar value={p.completion} showPercent style={{ marginVertical: 16 }} />
          <AthloCard style={styles.nextSessionBox} padding={12}>
            <Feather name="zap" size={14} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.nextLabel, { color: colors.mutedForeground }]}>Next session</Text>
              <Text style={[styles.nextVal, { color: colors.foreground }]}>{p.nextSession}</Text>
            </View>
            <Feather name="arrow-right" size={16} color={colors.primary} />
          </AthloCard>
        </AthloCard>
      ))}

      <SectionHeader title="Today's Workout" />
      <AthloCard style={{ marginBottom: 12 }}>
        <Text style={[styles.workoutTitle, { color: colors.foreground }]}>
          Upper Body Power — Day 24
        </Text>
        {EXERCISES.slice(2).map((e, i) => (
          <View key={i} style={[styles.exListItem, { borderTopColor: colors.border, borderTopWidth: i === 0 ? 1 : 0 }]}>
            <Text style={[styles.exListName, { color: colors.foreground }]}>{e.name}</Text>
            <Text style={[styles.exListMeta, { color: colors.mutedForeground }]}>
              {e.sets} × {e.reps}
            </Text>
          </View>
        ))}
      </AthloCard>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  headerTitle: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold" },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 20 },
  progHeader: { flexDirection: "row", gap: 12, marginBottom: 12 },
  progTitle: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 4 },
  progDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
  progMeta: { flexDirection: "row", gap: 16 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  exerciseCard: { marginBottom: 8 },
  exerciseRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  exIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  exName: { fontSize: 14, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  exMuscle: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  exStats: { alignItems: "center", minWidth: 32 },
  exStatVal: { fontSize: 14, fontWeight: "700", fontFamily: "Inter_700Bold" },
  exStatLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  myPlan: { marginBottom: 16 },
  planHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  planTitle: { fontSize: 17, fontWeight: "700", fontFamily: "Inter_700Bold" },
  planCoach: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 3 },
  weekBadge: { fontSize: 13, fontWeight: "700", fontFamily: "Inter_700Bold" },
  nextSessionBox: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "transparent", borderRadius: 10 },
  nextLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  nextVal: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  workoutTitle: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 14 },
  exListItem: { paddingVertical: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  exListName: { fontSize: 14, fontFamily: "Inter_500Medium" },
  exListMeta: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
