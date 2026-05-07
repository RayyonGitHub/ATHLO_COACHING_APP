import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AthloCard } from "@/components/ui/AthloCard";
import { AthloBadge } from "@/components/ui/AthloBadge";
import { AthleteCard } from "@/components/ui/AthleteCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const CLIENTS = [
  { name: "Alex Rivera", plan: "12-Week Strength", progress: 68, nextSession: "Today 7:00 AM", status: "active" as const },
  { name: "Sarah Mitchell", plan: "Marathon Prep", progress: 32, nextSession: "Tue 6:30 AM", status: "active" as const },
  { name: "Jordan Kim", plan: "HIIT Protocol", progress: 85, nextSession: "Thu 6:00 PM", status: "active" as const },
  { name: "Maya Patel", plan: "Fat Loss Protocol", progress: 55, nextSession: "Fri 2:00 PM", status: "active" as const },
  { name: "Tom Beckett", plan: "Beginner Foundations", progress: 20, nextSession: "Wed 8:00 AM", status: "new" as const },
];

const COACHES = [
  {
    id: "1",
    name: "Marcus Chen",
    specialty: ["Strength", "Nutrition"],
    rating: 4.9,
    clients: 24,
    price: "$180/mo",
    bio: "Elite performance coach. NASM-CPT, 8+ years experience",
    verified: true,
  },
  {
    id: "2",
    name: "Jordan Lee",
    specialty: ["HIIT", "Cardio"],
    rating: 4.8,
    clients: 18,
    price: "$150/mo",
    bio: "Marathon coach. USA Track & Field certified",
    verified: true,
  },
  {
    id: "3",
    name: "Priya Santos",
    specialty: ["Yoga", "Recovery"],
    rating: 4.7,
    clients: 31,
    price: "$120/mo",
    bio: "Holistic wellness & mobility specialist",
    verified: false,
  },
  {
    id: "4",
    name: "Blake Williams",
    specialty: ["Strength", "HIIT"],
    rating: 4.9,
    clients: 42,
    price: "$220/mo",
    bio: "Former D1 athlete. Specializes in peak performance",
    verified: true,
  },
];

const AVATAR_COLORS = ["#FF6A00", "#8B5CF6", "#22C55E", "#3B82F6", "#F59E0B"];

export default function ClientsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isCoach = user?.userType === "coach";
  const [search, setSearch] = useState("");

  const filtered = isCoach
    ? CLIENTS.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
    : COACHES.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.specialty.some((s) => s.toLowerCase().includes(search.toLowerCase()))
      );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {isCoach ? "Clients" : "Coaches"}
        </Text>
        {isCoach && (
          <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]}>
            <Feather name="user-plus" size={18} color="#FFF" />
          </Pressable>
        )}
      </View>

      <View style={[styles.searchWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Feather name="search" size={16} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          placeholder={isCoach ? "Search clients..." : "Find a coach..."}
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Feather name="x" size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {isCoach ? (
          <>
            <AthloCard style={styles.statsRow} padding={16}>
              {[
                { label: "Total Clients", value: "24" },
                { label: "Active", value: "21" },
                { label: "This Month", value: "+3" },
              ].map((s, i) => (
                <View key={i} style={[styles.statItem, i > 0 && { borderLeftWidth: 1, borderLeftColor: colors.border }]}>
                  <Text style={[styles.statVal, { color: i === 2 ? "#22C55E" : colors.foreground }]}>
                    {s.value}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
                </View>
              ))}
            </AthloCard>
            <SectionHeader title={`${filtered.length} athletes`} />
            {(filtered as typeof CLIENTS).map((c, i) => (
              <AthleteCard
                key={i}
                name={c.name}
                plan={c.plan}
                progress={c.progress}
                nextSession={c.nextSession}
                status={c.status}
              />
            ))}
          </>
        ) : (
          <>
            <SectionHeader title="Featured Coaches" />
            {(filtered as typeof COACHES).map((c, i) => (
              <AthloCard key={i} style={styles.coachCard}>
                <View style={styles.coachTop}>
                  <View style={[styles.coachAvatar, { backgroundColor: `${AVATAR_COLORS[i % AVATAR_COLORS.length]}20` }]}>
                    <Text style={[styles.coachInitials, { color: AVATAR_COLORS[i % AVATAR_COLORS.length] }]}>
                      {c.name.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.coachNameRow}>
                      <Text style={[styles.coachName, { color: colors.foreground }]}>{c.name}</Text>
                      {c.verified && (
                        <Feather name="check-circle" size={14} color={colors.primary} />
                      )}
                    </View>
                    <Text style={[styles.coachBio, { color: colors.mutedForeground }]}>{c.bio}</Text>
                  </View>
                  <Text style={[styles.price, { color: colors.primary }]}>{c.price}</Text>
                </View>
                <View style={styles.tagRow}>
                  {c.specialty.map((s) => (
                    <AthloBadge key={s} label={s} size="sm" />
                  ))}
                </View>
                <View style={styles.coachMeta}>
                  <View style={styles.metaItem}>
                    <Feather name="star" size={13} color="#F59E0B" />
                    <Text style={[styles.metaVal, { color: colors.foreground }]}>{c.rating}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="users" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.metaVal, { color: colors.mutedForeground }]}>{c.clients} clients</Text>
                  </View>
                  <Pressable style={[styles.connectBtn, { backgroundColor: colors.primary }]}>
                    <Text style={styles.connectText}>Connect</Text>
                  </Pressable>
                </View>
              </AthloCard>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold" },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  scroll: { paddingHorizontal: 20 },
  statsRow: { flexDirection: "row", marginBottom: 8 },
  statItem: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 4 },
  statVal: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  coachCard: { marginBottom: 14 },
  coachTop: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 12 },
  coachAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  coachInitials: { fontSize: 17, fontWeight: "700", fontFamily: "Inter_700Bold" },
  coachNameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  coachName: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  coachBio: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 16 },
  price: { fontSize: 14, fontWeight: "700", fontFamily: "Inter_700Bold" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
  coachMeta: { flexDirection: "row", alignItems: "center", gap: 16 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaVal: { fontSize: 13, fontFamily: "Inter_500Medium" },
  connectBtn: { marginLeft: "auto", paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 },
  connectText: { color: "#FFF", fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
});
