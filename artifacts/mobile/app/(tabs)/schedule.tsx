import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AthloCard } from "@/components/ui/AthloCard";
import { SessionCard } from "@/components/ui/SessionCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useColors } from "@/hooks/useColors";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const today = new Date();
const startOfWeek = new Date(today);
startOfWeek.setDate(today.getDate() - today.getDay() + 1);

function getWeekDates() {
  return DAYS.map((d, i) => {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    return { day: d, date: date.getDate(), isToday: date.toDateString() === today.toDateString() };
  });
}

const SESSIONS_BY_DAY: Record<number, { title: string; time: string; duration: string; type: string; athlete?: string }[]> = {
  1: [
    { title: "Power Strength Block", time: "7:00 AM", duration: "60 min", type: "Strength", athlete: "Alex R." },
    { title: "Mobility & Recovery", time: "5:00 PM", duration: "30 min", type: "Recovery" },
  ],
  2: [
    { title: "HIIT Circuit", time: "6:30 AM", duration: "45 min", type: "HIIT", athlete: "Sarah M." },
  ],
  3: [
    { title: "Endurance Run", time: "7:00 AM", duration: "50 min", type: "Cardio" },
    { title: "Core & Flexibility", time: "6:00 PM", duration: "40 min", type: "Yoga", athlete: "Jordan K." },
  ],
  4: [
    { title: "Upper Body Strength", time: "7:30 AM", duration: "55 min", type: "Strength", athlete: "Alex R." },
  ],
  5: [
    { title: "Sprint Training", time: "6:00 AM", duration: "40 min", type: "HIIT" },
    { title: "Nutrition Consult", time: "2:00 PM", duration: "30 min", type: "Nutrition", athlete: "Maya P." },
  ],
  6: [
    { title: "Long Run", time: "8:00 AM", duration: "75 min", type: "Cardio" },
  ],
  0: [],
};

export default function ScheduleScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const weekDates = getWeekDates();
  const [selectedDay, setSelectedDay] = useState(today.getDay() === 0 ? 6 : today.getDay() - 1);

  const dayIndex = selectedDay === 6 ? 0 : selectedDay + 1;
  const sessions = SESSIONS_BY_DAY[dayIndex] ?? [];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Schedule</Text>
        <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]}>
          <Feather name="plus" size={20} color="#FFF" />
        </Pressable>
      </View>

      <AthloCard style={styles.calendar} padding={16}>
        <View style={styles.weekRow}>
          {weekDates.map((w, i) => (
            <Pressable
              key={i}
              onPress={() => setSelectedDay(i)}
              style={[
                styles.dayCell,
                {
                  backgroundColor:
                    selectedDay === i
                      ? colors.primary
                      : w.isToday
                      ? `${colors.primary}20`
                      : "transparent",
                },
              ]}
            >
              <Text
                style={[
                  styles.dayLabel,
                  {
                    color:
                      selectedDay === i
                        ? "#FFF"
                        : w.isToday
                        ? colors.primary
                        : colors.mutedForeground,
                  },
                ]}
              >
                {w.day}
              </Text>
              <Text
                style={[
                  styles.dateNum,
                  {
                    color: selectedDay === i ? "#FFF" : colors.foreground,
                    fontWeight: w.isToday ? "700" : "500",
                  },
                ]}
              >
                {w.date}
              </Text>
              {(SESSIONS_BY_DAY[dayIndex === 0 ? 0 : i + 1] ?? []).length > 0 && selectedDay !== i && (
                <View style={[styles.dot, { backgroundColor: colors.primary }]} />
              )}
            </Pressable>
          ))}
        </View>
      </AthloCard>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader
          title={`${sessions.length} session${sessions.length !== 1 ? "s" : ""}`}
          action="Add"
        />
        {sessions.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="calendar" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No sessions scheduled
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Tap + to add a session
            </Text>
          </View>
        ) : (
          sessions.map((s, i) => (
            <SessionCard
              key={i}
              title={s.title}
              time={s.time}
              duration={s.duration}
              type={s.type}
              athleteName={s.athlete}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

import { Platform } from "react-native";

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold" },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  calendar: { marginHorizontal: 20, marginBottom: 8 },
  weekRow: { flexDirection: "row", justifyContent: "space-between" },
  dayCell: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
    minWidth: 40,
    gap: 4,
  },
  dayLabel: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 0.3 },
  dateNum: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  dot: { width: 5, height: 5, borderRadius: 3 },
  scroll: { paddingHorizontal: 20 },
  empty: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
