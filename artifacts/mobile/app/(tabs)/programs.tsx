import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import type { Href } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { usePrograms } from "@/hooks/usePrograms";
import type { Programme } from "@/lib/types";

const BACKGROUND = "#0B0B0F";
const CARD = "#131317";
const PRIMARY = "#FF6A00";

function safeText(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

function getProgrammeTitle(programme: Programme): string {
  return safeText(programme.title) || safeText(programme.name) || "Programme ATHLO";
}

function getDuration(programme: Programme): string {
  if (typeof programme.duration_weeks === "number") return `${programme.duration_weeks} semaines`;
  if (typeof programme.weeks === "number") return `${programme.weeks} semaines`;
  return safeText(programme.duration) || "Durée libre";
}

function getSessionsCount(programme: Programme): string {
  const count = programme.sessions_count ?? programme.seances_count;
  return typeof count === "number" ? `${count} séances` : "Séances à définir";
}

function SkeletonList() {
  return (
    <>
      <View style={styles.skeletonCard} />
      <View style={styles.skeletonCard} />
      <View style={styles.skeletonCard} />
    </>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.errorCard}>
      <Feather name="alert-triangle" size={22} color="#EF4444" />
      <View style={{ flex: 1 }}>
        <Text style={styles.errorTitle}>Impossible de charger les programmes</Text>
        <Text style={styles.errorText}>{message}</Text>
      </View>
      <Pressable onPress={onRetry} style={styles.retryButton}>
        <Text style={styles.retryText}>Réessayer</Text>
      </Pressable>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyCard}>
      <Feather name="clipboard" size={34} color={PRIMARY} />
      <Text style={styles.emptyTitle}>Aucun programme</Text>
      <Text style={styles.emptyText}>Les programmes créés par ton coach apparaîtront ici.</Text>
    </View>
  );
}

function ProgrammeCard({ programme, readonly }: { programme: Programme; readonly: boolean }) {
  const id = Number(programme.id);
  const canOpen = Number.isFinite(id);

  return (
    <Pressable
      disabled={!canOpen}
      onPress={() => router.push({ pathname: "/programs/[id]", params: { id: String(id) } } as unknown as Href)}
      style={({ pressed }) => [styles.programmeCard, pressed && styles.pressedCard]}
    >
      <View style={styles.cardGlow} />
      <View style={styles.cardTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.programmeTitle}>{getProgrammeTitle(programme)}</Text>
          <Text style={styles.programmeDescription} numberOfLines={2}>
            {safeText(programme.description) || "Programme personnalisé ATHLO."}
          </Text>
        </View>
        <Feather name={readonly ? "eye" : "edit-3"} size={18} color={PRIMARY} />
      </View>

      <View style={styles.badgeRow}>
        <Text style={styles.badge}>{safeText(programme.level) || "Tous niveaux"}</Text>
        <Text style={styles.badge}>{getDuration(programme)}</Text>
        <Text style={styles.badge}>{getSessionsCount(programme)}</Text>
      </View>
    </Pressable>
  );
}

export default function ProgramsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { programmes, isLoading, error, refetch } = usePrograms();
  const isCoach = user?.userType === "coach";

  return (
    <View style={[styles.root, { backgroundColor: colors.background || BACKGROUND }]}>
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
        <View>
          <Text style={styles.headerEyebrow}>{isCoach ? "Bibliothèque coach" : "Mes entraînements"}</Text>
          <Text style={styles.headerTitle}>Programmes</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
        {isCoach ? (
          <Pressable style={styles.createButton}>
            <Feather name="plus" size={18} color="#FFFFFF" />
            <Text style={styles.createButtonText}>Créer un programme</Text>
          </Pressable>
        ) : null}

        {isLoading ? <SkeletonList /> : null}
        {!isLoading && error ? <ErrorState message={error} onRetry={() => void refetch()} /> : null}
        {!isLoading && !error && programmes.length === 0 ? <EmptyState /> : null}
        {!isLoading && !error
          ? programmes.map((programme) => <ProgrammeCard key={String(programme.id)} programme={programme} readonly={!isCoach} />)
          : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BACKGROUND },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerEyebrow: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 3,
    marginBottom: 8,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "900",
    fontStyle: "italic",
  },
  scroll: { paddingHorizontal: 20 },
  createButton: {
    backgroundColor: PRIMARY,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 24,
  },
  createButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  programmeCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    overflow: "hidden",
    position: "relative",
  },
  pressedCard: { opacity: 0.86 },
  cardGlow: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255,106,0,0.08)",
  },
  cardTopRow: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  programmeTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", marginBottom: 8 },
  programmeDescription: { color: "#9CA3AF", fontSize: 13, lineHeight: 19, fontWeight: "600" },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  badge: {
    color: "#D1D5DB",
    backgroundColor: "rgba(255,255,255,0.05)",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.4,
    fontWeight: "900",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: "hidden",
  },
  skeletonCard: {
    height: 128,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    marginBottom: 16,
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
  errorTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "900", marginBottom: 3 },
  errorText: { color: "#FCA5A5", fontSize: 12, lineHeight: 17 },
  retryButton: { backgroundColor: PRIMARY, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  retryText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 28,
    gap: 10,
  },
  emptyTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  emptyText: { color: "#6B7280", fontSize: 13, fontWeight: "700", textAlign: "center" },
});
