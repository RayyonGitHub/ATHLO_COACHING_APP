import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AthloCard } from "@/components/ui/AthloCard";
import { AthloBadge } from "@/components/ui/AthloBadge";
import { AthloProgressBar } from "@/components/ui/AthloProgressBar";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const AVATAR_COLOR = "#FF6A00";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const isCoach = user?.userType === "coach";
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [workoutReminders, setWorkoutReminders] = useState(true);

  async function handleLogout() {
    await logout();
    router.replace("/(auth)/login");
  }

  const initials = user?.name?.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() ?? "A";

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0), paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.profileHero}>
        <View style={[styles.bigAvatar, { backgroundColor: `${AVATAR_COLOR}20` }]}>
          <Text style={[styles.bigInitials, { color: AVATAR_COLOR }]}>{initials}</Text>
        </View>
        <Text style={[styles.userName, { color: colors.foreground }]}>{user?.name ?? "User"}</Text>
        <Text style={[styles.userEmail, { color: colors.mutedForeground }]}>{user?.email}</Text>

        {isCoach && user?.specialties && (
          <View style={styles.specialtyRow}>
            {user.specialties.map((s) => (
              <AthloBadge key={s} label={s} />
            ))}
          </View>
        )}

        {isCoach && (
          <View style={styles.statsBar}>
            {[
              { label: "Clients", value: `${user?.clients ?? 24}` },
              { label: "Rating", value: `${user?.rating ?? 4.9}★` },
              { label: "Sessions", value: "312" },
            ].map((s, i) => (
              <View
                key={i}
                style={[
                  styles.statItem,
                  i > 0 && { borderLeftWidth: 1, borderLeftColor: colors.border },
                ]}
              >
                <Text style={[styles.statVal, { color: colors.foreground }]}>{s.value}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {!isCoach && (
        <AthloCard glow style={styles.goalsCard}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Training Goals</Text>
          <View style={{ gap: 14, marginTop: 12 }}>
            <AthloProgressBar label="Weekly Sessions" value={75} sublabel="3/4 done" showPercent />
            <AthloProgressBar label="Monthly Mileage" value={60} sublabel="48/80 km" showPercent color="#8B5CF6" />
            <AthloProgressBar label="Strength Goal" value={88} sublabel="Near PR" showPercent color="#22C55E" />
          </View>
        </AthloCard>
      )}

      <AthloCard style={styles.menuCard} padding={0}>
        <Text style={[styles.menuSection, { color: colors.mutedForeground }]}>Account</Text>
        {[
          { icon: "user" as const, label: "Edit Profile" },
          { icon: "credit-card" as const, label: "Subscription" },
          { icon: "link" as const, label: "Connected Apps" },
          { icon: "shield" as const, label: "Security" },
        ].map((item, i, arr) => (
          <Pressable
            key={item.label}
            style={[
              styles.menuItem,
              {
                borderBottomColor: colors.border,
                borderBottomWidth: i < arr.length - 1 ? 1 : 0,
              },
            ]}
          >
            <View style={[styles.menuIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Feather name={item.icon} size={16} color={colors.primary} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </Pressable>
        ))}
      </AthloCard>

      <AthloCard style={styles.menuCard} padding={0}>
        <Text style={[styles.menuSection, { color: colors.mutedForeground }]}>Notifications</Text>
        <View style={[styles.menuItem, { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
          <View style={[styles.menuIcon, { backgroundColor: `${colors.mutedForeground}15` }]}>
            <Feather name="bell" size={16} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.foreground }]}>Push Notifications</Text>
          <Switch
            value={notifEnabled}
            onValueChange={setNotifEnabled}
            thumbColor={notifEnabled ? colors.primary : colors.mutedForeground}
            trackColor={{ false: colors.border, true: `${colors.primary}50` }}
          />
        </View>
        <View style={styles.menuItem}>
          <View style={[styles.menuIcon, { backgroundColor: `${colors.mutedForeground}15` }]}>
            <Feather name="clock" size={16} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.foreground }]}>Workout Reminders</Text>
          <Switch
            value={workoutReminders}
            onValueChange={setWorkoutReminders}
            thumbColor={workoutReminders ? colors.primary : colors.mutedForeground}
            trackColor={{ false: colors.border, true: `${colors.primary}50` }}
          />
        </View>
      </AthloCard>

      <AthloCard style={styles.menuCard} padding={0}>
        <Text style={[styles.menuSection, { color: colors.mutedForeground }]}>App</Text>
        {[
          { icon: "help-circle" as const, label: "Help & Support" },
          { icon: "info" as const, label: "About ATHLO" },
        ].map((item, i, arr) => (
          <Pressable
            key={item.label}
            style={[
              styles.menuItem,
              { borderBottomColor: colors.border, borderBottomWidth: i < arr.length - 1 ? 1 : 0 },
            ]}
          >
            <View style={[styles.menuIcon, { backgroundColor: `${colors.mutedForeground}15` }]}>
              <Feather name={item.icon} size={16} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </Pressable>
        ))}
      </AthloCard>

      <Pressable
        onPress={handleLogout}
        style={[styles.logoutBtn, { backgroundColor: `${colors.destructive}15`, borderColor: `${colors.destructive}30` }]}
      >
        <Feather name="log-out" size={16} color={colors.destructive} />
        <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign Out</Text>
      </Pressable>

      <Text style={[styles.version, { color: colors.mutedForeground }]}>ATHLO v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  profileHero: { alignItems: "center", paddingTop: 20, paddingBottom: 24 },
  bigAvatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  bigInitials: { fontSize: 32, fontWeight: "700", fontFamily: "Inter_700Bold" },
  userName: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 4 },
  userEmail: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 14 },
  specialtyRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center", marginBottom: 16 },
  statsBar: {
    flexDirection: "row",
    width: "100%",
    borderRadius: 16,
    backgroundColor: "#1A1A22",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#2A2A35",
  },
  statItem: { flex: 1, alignItems: "center", paddingVertical: 14 },
  statVal: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  goalsCard: { marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  menuCard: { marginBottom: 16, overflow: "hidden" },
  menuSection: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
  },
  menuIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  logoutText: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  version: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 12 },
});
