import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonKPI, SkeletonList } from "@/components/ui/SkeletonLoader";
import { colors, radius, spacing } from "@/components/ui/design-tokens";
import { useAuth } from "@/context/AuthContext";
import { useDrawer } from "@/context/DrawerContext";
import { useDashboard } from "@/hooks/useDashboard";
import { useCoachNotifications } from "@/hooks/useNotifications";
import type { Client, CoachProfile, Seance } from "@/lib/types";

// ─── Activity bar chart ───────────────────────────────────────────────────────

function ActivityBarChart({
  labels,
  values,
  completionRate,
}: {
  labels: string[];
  values: number[];
  completionRate: number;
}) {
  const total = values.reduce((a, b) => a + b, 0);
  const max = Math.max(...values, 1);
  const peakIdx = values.indexOf(Math.max(...values));
  const rate = isNaN(completionRate) || !isFinite(completionRate) ? 0 : completionRate;

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.xxl,
        padding: spacing.lg,
        marginBottom: spacing.xl,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
        <View>
          <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 }}>
            ACTIVITÉ — 7 DERNIERS JOURS
          </Text>
          <Text style={{ color: colors.textPrimary, fontSize: 26, fontWeight: "900", letterSpacing: -1, marginTop: 2 }}>
            {total}{" "}
            <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: "600", letterSpacing: 0 }}>
              séance{total > 1 ? "s" : ""}
            </Text>
          </Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 }}>
            Assiduité
          </Text>
          <Text style={{ color: colors.accent, fontSize: 20, fontWeight: "900", letterSpacing: -0.5, marginTop: 2 }}>
            {rate}%
          </Text>
        </View>
      </View>

      {/* Bars */}
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 96 }}>
        {values.map((v, i) => {
          const isPeak = i === peakIdx && v > 0;
          const barH = Math.max((v / max) * 72, v > 0 ? 8 : 3);
          return (
            <View key={i} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: 96 }}>
              {v > 0 && (
                <Text style={{ color: isPeak ? colors.accent : colors.textMuted, fontSize: 10, fontWeight: "800", marginBottom: 4 }}>
                  {v}
                </Text>
              )}
              <View
                style={{
                  width: "100%",
                  height: barH,
                  borderRadius: 6,
                  backgroundColor: isPeak ? colors.accent : v > 0 ? "#2A2A2A" : "#1A1A1A",
                  borderWidth: isPeak ? 0 : 1,
                  borderColor: "#232323",
                }}
              />
            </View>
          );
        })}
      </View>

      {/* Day labels */}
      <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
        {labels.map((lbl, i) => {
          const isPeak = i === peakIdx && values[i] > 0;
          return (
            <View key={i} style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ color: isPeak ? colors.accent : colors.textMuted, fontSize: 9, fontWeight: isPeak ? "800" : "600", textTransform: "uppercase" }}>
                {lbl}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Completion bar */}
      <View style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
          <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>
            Taux de complétion
          </Text>
          <Text style={{ color: rate >= 80 ? colors.success : rate >= 50 ? colors.accent : colors.error, fontSize: 10, fontWeight: "800" }}>
            {total === 0 ? "Aucune séance" : rate >= 80 ? "Excellent" : rate >= 50 ? "Bon" : "À améliorer"}
          </Text>
        </View>
        <View style={{ height: 5, backgroundColor: "#1A1A1A", borderRadius: 4, overflow: "hidden" }}>
          <View
            style={{
              height: "100%",
              width: `${Math.min(rate, 100)}%`,
              borderRadius: 4,
              backgroundColor: rate >= 80 ? colors.success : rate >= 50 ? colors.accent : colors.error,
            }}
          />
        </View>
      </View>
    </View>
  );
}

// ─── KPI card ─────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string;
  accentColor: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}

function KpiCard({ label, value, accentColor, icon }: KpiCardProps) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 100,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.xxl,
        padding: spacing.lg,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.xs,
          marginBottom: spacing.xs,
        }}
      >
        <Ionicons name={icon} size={14} color={accentColor} />
        <Text
          style={{
            color: colors.textMuted,
            fontSize: 10,
            fontWeight: "700",
            textTransform: "uppercase",
            letterSpacing: 0.4,
            flex: 1,
          }}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        style={{
          color: colors.textPrimary,
          fontSize: 26,
          fontWeight: "900",
          marginTop: spacing.xs,
          marginBottom: spacing.sm,
          letterSpacing: -1,
        }}
      >
        {value}
      </Text>

      {/* Bottom accent bar */}
      <View
        style={{
          height: 3,
          borderRadius: radius.full,
          backgroundColor: accentColor,
        }}
      />
    </View>
  );
}

// ─── Session row ──────────────────────────────────────────────────────────────

function SeanceRow({ seance }: { seance: Seance }) {
  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: spacing.sm,
        overflow: "hidden",
      }}
    >
      {/* Left orange accent strip */}
      <View style={{ width: 3, backgroundColor: colors.accent }} />

      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.md - 2,
          gap: spacing.sm,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: colors.textPrimary,
              fontWeight: "900",
              fontSize: 14,
            }}
          >
            {seance.titre}
          </Text>
          {(seance.athlete_prenom || seance.athlete_nom) ? (
            <Text
              style={{
                color: colors.textSecondary,
                fontSize: 12,
                marginTop: 2,
              }}
            >
              {seance.athlete_prenom} {seance.athlete_nom}
            </Text>
          ) : null}
        </View>

        {seance.heure_debut ? (
          <View
            style={{
              backgroundColor: colors.cardAlt,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.sm,
              paddingVertical: 4,
            }}
          >
            <Text
              style={{
                color: colors.textSecondary,
                fontSize: 11,
                fontWeight: "700",
              }}
            >
              {seance.heure_debut}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ─── Client row ───────────────────────────────────────────────────────────────

function ClientRow({ client }: { client: Client }) {
  const name = `${client.prenom ?? ""} ${client.nom ?? ""}`.trim();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: spacing.md,
      }}
    >
      <Avatar name={name} size="md" />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: colors.textPrimary,
            fontWeight: "900",
            fontSize: 14,
          }}
        >
          {client.prenom} {client.nom}
        </Text>
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: 12,
            marginTop: 2,
          }}
        >
          {client.email}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </View>
  );
}

// ─── Error block ──────────────────────────────────────────────────────────────

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.xxl,
        padding: spacing.xl,
        alignItems: "center",
        marginBottom: spacing.lg,
      }}
    >
      <Ionicons
        name="cloud-offline-outline"
        size={28}
        color={colors.textMuted}
        style={{ marginBottom: spacing.sm }}
      />
      <Text
        style={{
          color: colors.textPrimary,
          fontWeight: "700",
          fontSize: 14,
          marginBottom: spacing.xs,
        }}
      >
        Impossible de charger
      </Text>
      <Text
        style={{
          color: colors.textSecondary,
          fontSize: 12,
          textAlign: "center",
          marginBottom: spacing.lg,
        }}
      >
        {message}
      </Text>
      <Pressable
        onPress={onRetry}
        style={{
          backgroundColor: colors.accent,
          borderRadius: radius.md,
          paddingHorizontal: spacing.xl,
          paddingVertical: spacing.sm,
        }}
      >
        <Text
          style={{
            color: colors.textPrimary,
            fontWeight: "900",
            fontSize: 12,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Réessayer
        </Text>
      </Pressable>
    </View>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionTitle({
  title,
  right,
}: {
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: spacing.md,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.xs,
        }}
      >
        <View
          style={{
            width: 3,
            height: 14,
            borderRadius: 2,
            backgroundColor: colors.accent,
          }}
        />
        <Text
          style={{
            color: colors.textPrimary,
            fontWeight: "900",
            fontSize: 13,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function CoachDashboard() {
  const { user, profile } = useAuth();
  const coach = profile as CoachProfile | null;
  const { analytics, clients, seances, isLoading, error, refetch } = useDashboard();
  const { unreadCount: notifCount, refetch: refetchNotifs } = useCoachNotifications();

  useFocusEffect(useCallback(() => { void refetchNotifs(); refetch(); }, [refetchNotifs, refetch]));
  const { openDrawer } = useDrawer();

  const firstName =
    coach?.prenom?.trim() ||
    user?.name?.split(" ")[0] ||
    "COACH";

  function formatRevenue(v: number): string {
    if (!isFinite(v) || isNaN(v)) return "0€";
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(".0", "")}M€`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(".0", "")}k€`;
    return `${v}€`;
  }

  const today = new Date().toISOString().split("T")[0];
  const todaySeances = seances.filter((s) => s.jour_prevu === today);

  const isProfileIncomplete = !coach?.prenom?.trim() || !coach?.nom?.trim();

  const chartLabels = analytics?.chart_data?.map((p) => p.label ?? p.day ?? "") ?? [];
  const chartValues = analytics?.chart_data?.map((p) => {
    const v = p.value ?? p.sessions ?? 0;
    return isNaN(v) || !isFinite(v) ? 0 : v;
  }) ?? [];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        <View
          style={{
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.xl,
            paddingBottom: spacing.xxxl,
          }}
        >
          {/* ─── Header ──────────────────────────────────────────────── */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: spacing.xl,
            }}
          >
            {/* Drawer trigger — left */}
            <Pressable
              onPress={openDrawer}
              hitSlop={10}
              style={{
                width: 34,
                height: 34,
                borderRadius: radius.sm,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="menu-outline" size={18} color={colors.textSecondary} />
            </Pressable>

            {/* ATHLO logo — absolutely centered */}
            <View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                alignItems: "center",
              }}
              pointerEvents="none"
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontWeight: "900",
                    fontStyle: "italic",
                    fontSize: 22,
                    letterSpacing: -0.8,
                    textTransform: "uppercase",
                  }}
                >
                  ATHL
                </Text>
                <Text
                  style={{
                    color: colors.accent,
                    fontWeight: "900",
                    fontStyle: "italic",
                    fontSize: 22,
                    letterSpacing: -0.8,
                    textTransform: "uppercase",
                  }}
                >
                  O
                </Text>
              </View>
            </View>

            {/* Right actions */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <Pressable
                onPress={() => router.push("/(tabs)/coach/notifications")}
                hitSlop={8}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: radius.full,
                  backgroundColor: notifCount > 0 ? "rgba(239,68,68,0.12)" : "rgba(255,255,255,0.06)",
                  borderWidth: 1,
                  borderColor: notifCount > 0 ? "rgba(239,68,68,0.25)" : "rgba(255,255,255,0.1)",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                }}
              >
                <Ionicons
                  name="notifications-outline"
                  size={16}
                  color={notifCount > 0 ? colors.error : "#9CA3AF"}
                />
                {notifCount > 0 && (
                  <View
                    style={{
                      position: "absolute",
                      top: -2,
                      right: -2,
                      backgroundColor: colors.error,
                      borderRadius: 8,
                      minWidth: 14,
                      height: 14,
                      alignItems: "center",
                      justifyContent: "center",
                      paddingHorizontal: 2,
                    }}
                  >
                    <Text style={{ color: "#fff", fontSize: 8, fontWeight: "900" }}>
                      {notifCount > 99 ? "99+" : notifCount}
                    </Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.push("/(tabs)/coach/settings")}
                hitSlop={4}
              >
                <Avatar
                  name={`${coach?.prenom ?? ""} ${coach?.nom ?? ""}`.trim()}
                  size="lg"
                  color={colors.accent}
                />
              </Pressable>
            </View>
          </View>

          {/* ─── Stripe setup banner ─────────────────────────────────── */}
          {!isProfileIncomplete && coach && !coach.stripe_onboarding_complete ? (
            <Pressable
              onPress={() => router.push("/(tabs)/coach/settings")}
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "rgba(245,158,11,0.08)",
                borderWidth: 1,
                borderColor: "rgba(245,158,11,0.22)",
                borderRadius: 20,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                marginBottom: spacing.xl,
                gap: spacing.md,
              }}
            >
              <Ionicons name="card-outline" size={18} color="#F59E0B" />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: "#F59E0B",
                    fontWeight: "900",
                    fontSize: 13,
                    textTransform: "uppercase",
                    letterSpacing: 0.3,
                    fontStyle: "italic",
                  }}
                >
                  CONFIGUREZ STRIPE
                </Text>
                <Text style={{ color: "rgba(245,158,11,0.65)", fontSize: 12, marginTop: 2 }}>
                  Connectez votre compte pour accepter les paiements et inviter des clients
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#F59E0B" />
            </Pressable>
          ) : null}

          {/* ─── Profile incomplete banner ────────────────────────────── */}
          {isProfileIncomplete ? (
            <Pressable
              onPress={() => router.push("/(tabs)/coach/settings")}
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "rgba(255,107,0,0.08)",
                borderWidth: 1,
                borderColor: "rgba(255,107,0,0.25)",
                borderRadius: radius.xxl,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                marginBottom: spacing.xl,
                gap: spacing.md,
              }}
            >
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={colors.accent}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: colors.accent,
                    fontWeight: "900",
                    fontSize: 13,
                    textTransform: "uppercase",
                    letterSpacing: 0.3,
                    fontStyle: "italic",
                  }}
                >
                  COMPLÉTEZ VOTRE PROFIL
                </Text>
                <Text
                  style={{
                    color: "rgba(255,107,0,0.65)",
                    fontSize: 12,
                    marginTop: 2,
                  }}
                >
                  Ajoutez votre nom et vos infos pour apparaître dans l'annuaire
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.accent} />
            </Pressable>
          ) : null}

          {/* ─── KPIs ─────────────────────────────────────────────────── */}
          <View style={{ marginBottom: spacing.xl }}>
            {isLoading ? (
              <SkeletonKPI />
            ) : error ? (
              <ErrorBlock message={error} onRetry={refetch} />
            ) : analytics ? (
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <KpiCard
                  label="Athlètes"
                  value={String(analytics.total_athletes ?? 0)}
                  accentColor="#6366F1"
                  icon="people-outline"
                />
                <KpiCard
                  label="Assiduité"
                  value={`${isNaN(analytics.completion_rate) || !isFinite(analytics.completion_rate) ? 0 : analytics.completion_rate}%`}
                  accentColor={colors.success}
                  icon="checkmark-circle-outline"
                />
                <KpiCard
                  label="Revenus"
                  value={formatRevenue(analytics.total_volume ?? 0)}
                  accentColor={colors.accent}
                  icon="cash-outline"
                />
              </View>
            ) : null}
          </View>

          {/* ─── Chart ────────────────────────────────────────────────── */}
          {!isLoading && !error && analytics && chartValues.length > 0 ? (
            <ActivityBarChart
              labels={chartLabels}
              values={chartValues}
              completionRate={analytics.completion_rate}
            />
          ) : null}

          {/* ─── Séances du jour ──────────────────────────────────────── */}
          <View style={{ marginBottom: spacing.xl }}>
            <SectionTitle
              title="SÉANCES DU JOUR"
              right={
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {new Date().toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                  })}
                </Text>
              }
            />

            {isLoading ? (
              <SkeletonList count={2} />
            ) : error ? null : todaySeances.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="Journée libre 🎯"
                subtitle="Aucune séance planifiée aujourd'hui"
              />
            ) : (
              todaySeances.map((s) => <SeanceRow key={s.id} seance={s} />)
            )}
          </View>

          {/* ─── Clients récents ──────────────────────────────────────── */}
          <View style={{ marginBottom: spacing.xl }}>
            <SectionTitle
              title="CLIENTS RÉCENTS"
              right={
                <Pressable
                  onPress={() => router.push("/(tabs)/coach/clients")}
                  hitSlop={12}
                >
                  <Text
                    style={{
                      color: colors.accent,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    Voir tous →
                  </Text>
                </Pressable>
              }
            />

            {isLoading ? (
              <SkeletonList count={3} />
            ) : error ? null : clients.length === 0 ? (
              <Pressable
                onPress={() => router.push("/(tabs)/coach/clients")}
                style={{
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.xxl,
                  padding: spacing.xl,
                  alignItems: "center",
                }}
              >
                <Ionicons
                  name="person-add-outline"
                  size={28}
                  color={colors.textMuted}
                  style={{ marginBottom: spacing.sm }}
                />
                <Text
                  style={{
                    color: colors.textPrimary,
                    fontWeight: "700",
                    fontSize: 14,
                    marginBottom: spacing.xs,
                  }}
                >
                  Aucun client pour l'instant
                </Text>
                <Text
                  style={{
                    color: colors.accent,
                    fontSize: 12,
                    fontWeight: "900",
                    textTransform: "uppercase",
                    letterSpacing: 0.3,
                    marginTop: spacing.xs,
                  }}
                >
                  + Inviter un client
                </Text>
              </Pressable>
            ) : (
              <View
                style={{
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.xxl,
                  paddingHorizontal: spacing.lg,
                }}
              >
                {clients.slice(0, 3).map((c) => (
                  <ClientRow key={c.id} client={c} />
                ))}
              </View>
            )}
          </View>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
