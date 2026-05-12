import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import type { UserProfile } from "@/lib/types";

const BACKGROUND = "#0B0B0F";
const CARD = "#131317";
const PRIMARY = "#FF6A00";

type InfoRow = {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
};

function safeText(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

function getDisplayName(profile: UserProfile | null): string {
  if (!profile) return "Profil ATHLO";
  const firstName = safeText(profile.first_name);
  const lastName = safeText(profile.last_name);
  const fullName = `${firstName} ${lastName}`.trim();
  return fullName || safeText(profile.email) || "Profil ATHLO";
}

function isProfileIncomplete(profile: UserProfile | null): boolean {
  if (!profile) return true;
  return !safeText(profile.first_name).trim() || !safeText(profile.last_name).trim();
}

function getInfoRows(profile: UserProfile): InfoRow[] {
  const rows: InfoRow[] = [
    { icon: "mail", label: "Email", value: safeText(profile.email) || "Non renseigné" },
    { icon: "map-pin", label: "Ville", value: safeText(profile.city) || "Non renseignée" },
    { icon: "phone", label: "Téléphone", value: safeText(profile.phone) || "Non renseigné" },
  ];

  if (profile.role === "coach") {
    rows.push({ icon: "star", label: "Note", value: typeof profile.rating === "number" ? `${profile.rating}` : "Non renseignée" });
    rows.push({ icon: "users", label: "Clients", value: typeof profile.clients_count === "number" ? `${profile.clients_count}` : "0" });
  }

  if (profile.role === "athlete") {
    rows.push({ icon: "activity", label: "Niveau", value: safeText(profile.level) || "Non renseigné" });
  }

  if (profile.role === "prospect") {
    rows.push({ icon: "target", label: "Objectif", value: safeText(profile.objective) || "Non renseigné" });
  }

  return rows;
}

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { profile, profileLoading, profileError, refreshProfile, logout } = useAuth();

  useEffect(() => {
    if (!profile && !profileLoading) {
      void refreshProfile();
    }
  }, [profile, profileLoading, refreshProfile]);

  async function handleLogout() {
    await logout();
  }

  if (profileLoading && !profile) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={PRIMARY} size="large" />
      </View>
    );
  }

  if (profileError && !profile) {
    return (
      <View style={[styles.centerState, styles.errorState]}>
        <Feather name="alert-triangle" size={32} color={PRIMARY} />
        <Text style={styles.errorTitle}>Profil indisponible</Text>
        <Text style={styles.errorText}>{profileError}</Text>
        <Pressable onPress={() => void refreshProfile()} style={styles.retryButton}>
          <Text style={styles.retryText}>Réessayer</Text>
        </Pressable>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.centerState, styles.errorState]}>
        <Feather name="user-x" size={32} color={PRIMARY} />
        <Text style={styles.errorTitle}>Aucun profil trouvé</Text>
        <Text style={styles.errorText}>Connectez-vous avec un compte ATHLO valide.</Text>
      </View>
    );
  }

  const displayName = getDisplayName(profile);
  const incomplete = isProfileIncomplete(profile);
  const rows = getInfoRows(profile);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: insets.top + (Platform.OS === "web" ? 48 : 24), paddingBottom: insets.bottom + 96 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.avatarOuter}>
          {profile.avatar ? (
            <Image source={{ uri: profile.avatar }} style={styles.avatarImage} />
          ) : (
            <Feather name="user" size={40} color={PRIMARY} />
          )}
        </View>
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.roleBadge}>{profile.role}</Text>
      </View>

      {incomplete ? (
        <Pressable onPress={() => router.push("/(tabs)/profile")} style={styles.incompleteBanner}>
          <Feather name="alert-circle" size={20} color={PRIMARY} />
          <Text style={styles.incompleteText}>Complétez votre profil</Text>
          <Feather name="chevron-right" size={18} color="#FFFFFF" />
        </Pressable>
      ) : null}

      <View style={styles.infoCard}>
        <Text style={styles.cardLabel}>Infos perso</Text>
        {rows.map((row) => (
          <View key={row.label} style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Feather name={row.icon} size={18} color={PRIMARY} />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoLabel}>{row.label}</Text>
              <Text style={styles.infoValue}>{row.value}</Text>
            </View>
          </View>
        ))}
      </View>

      <Pressable onPress={handleLogout} style={styles.logoutButton}>
        <Feather name="log-out" size={18} color="#EF4444" />
        <Text style={styles.logoutText}>Déconnexion</Text>
      </Pressable>
    </ScrollView>
  );
}

export default ProfileScreen;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BACKGROUND },
  scroll: { paddingHorizontal: 20 },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BACKGROUND,
    padding: 24,
  },
  errorState: { gap: 14 },
  errorTitle: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", fontStyle: "italic", textAlign: "center" },
  errorText: { color: "#9CA3AF", fontSize: 14, textAlign: "center", lineHeight: 20 },
  retryButton: {
    marginTop: 8,
    backgroundColor: PRIMARY,
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  retryText: { color: "#FFFFFF", fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  header: { alignItems: "center" },
  avatarOuter: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: PRIMARY,
    padding: 4,
    backgroundColor: CARD,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%", borderRadius: 44 },
  name: {
    color: "#FFFFFF",
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "900",
    fontStyle: "italic",
    marginTop: 16,
    textAlign: "center",
  },
  roleBadge: {
    color: PRIMARY,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 4,
    fontWeight: "800",
    marginTop: 4,
  },
  incompleteBanner: {
    backgroundColor: "rgba(255, 106, 0, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(255, 106, 0, 0.20)",
    padding: 16,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 8,
    gap: 12,
  },
  incompleteText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", flex: 1 },
  infoCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 24,
    padding: 24,
    marginTop: 32,
    gap: 24,
  },
  cardLabel: {
    color: "#6B7280",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 2,
    fontWeight: "800",
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(255, 106, 0, 0.10)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  infoTextWrap: { flex: 1, gap: 3 },
  infoLabel: {
    color: "#6B7280",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 2,
    fontWeight: "800",
  },
  infoValue: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  logoutButton: {
    marginTop: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.20)",
    backgroundColor: "rgba(239, 68, 68, 0.05)",
    gap: 10,
  },
  logoutText: { color: "#EF4444", fontWeight: "800", fontSize: 15 },
});
