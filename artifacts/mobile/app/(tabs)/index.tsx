import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useAthleteDashboard } from "@/hooks/useAthleteDashboard";
import { useDashboard } from "@/hooks/useDashboard";
import { useColors } from "@/hooks/useColors";
import { activateProspectAthlete, fetchPublicCoaches, startProspectCheckout } from "@/lib/prospect-api";
import type { AthleteDashboardStats, AthleteStats, Client, CoachAnalytics, Programme, ProspectCheckoutSession, ProspectOfferType, PublicCoach, Seance } from "@/lib/types";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/(auth)/login");
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return null;
  }

  const isCoach = user?.userType === "coach";
  const isProspect = user?.role === "prospect";
  const firstName = getFirstName(profile?.first_name, user?.name, isCoach ? "Coach" : "Athlete");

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
          {isCoach ? (
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Espace Coach</Text>
          ) : null}
          {isCoach ? (
            <View style={styles.coachNameRow}>
              <View style={styles.coachNameIcon}>
                <Feather name="zap" size={16} color="#FF6A00" />
              </View>
              <Text style={[styles.userName, { color: colors.foreground }]}>
                {firstName}
              </Text>
            </View>
          ) : (
            <View style={styles.athleteNameRow}>
              <View style={styles.athleteNameIcon}>
                <Feather name="activity" size={16} color="#FF6A00" />
              </View>
              <Text style={[styles.userName, { color: colors.foreground }]}>
                {firstName}
              </Text>
            </View>
          )}
        </View>
        <Pressable style={[styles.notifBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="bell" size={20} color={colors.foreground} />
          <View style={[styles.notifDot, { backgroundColor: colors.primary }]} />
        </Pressable>
      </View>

      {isCoach ? <CoachDashboard /> : isProspect ? <ProspectDashboard /> : <ClientDashboard />}
    </ScrollView>
  );
}

function safeText(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

function getFirstName(profileFirstName: string | null | undefined, userName: string | null | undefined, fallback: string): string {
  const fromProfile = safeText(profileFirstName).trim();
  if (fromProfile) return fromProfile;

  const fromUser = safeText(userName).trim();
  if (fromUser && !fromUser.includes("@")) return fromUser.split(" ")[0] ?? fallback;

  return fallback;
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
  const { user, profile } = useAuth();
  const firstName = getFirstName(profile?.first_name, user?.name, "Coach");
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

function getProgrammeTitle(programme: Programme | null | undefined): string {
  return safeText(programme?.title) || safeText(programme?.name) || "Programme ATHLO";
}

function getProgrammeProgress(programme: Programme | null | undefined, dashboardStats: AthleteDashboardStats | null): number {
  const value = programme?.progress ?? programme?.completion_percentage ?? programme?.completed_percentage ?? dashboardStats?.programme_progress ?? 0;
  return typeof value === "number" ? Math.min(Math.max(Math.round(value), 0), 100) : 0;
}

function getCurrentProgramme(programmes: Programme[]): Programme | null {
  return programmes.find((programme) => programme.is_current || safeText(programme.status).toLowerCase() === "active") ?? programmes[0] ?? null;
}

function getUpcomingSeances(seances: Seance[]): Seance[] {
  const now = new Date();
  const limit = new Date();
  limit.setDate(limit.getDate() + 7);

  return seances
    .filter((seance) => {
      const dateValue = safeText(seance.starts_at) || safeText(seance.start_time) || safeText(seance.date);
      if (!dateValue) return false;
      const date = new Date(dateValue);
      if (Number.isNaN(date.getTime())) return true;
      return date >= now && date <= limit;
    })
    .sort((first, second) => {
      const firstDate = new Date(safeText(first.starts_at) || safeText(first.start_time) || safeText(first.date)).getTime();
      const secondDate = new Date(safeText(second.starts_at) || safeText(second.start_time) || safeText(second.date)).getTime();
      return (Number.isNaN(firstDate) ? 0 : firstDate) - (Number.isNaN(secondDate) ? 0 : secondDate);
    });
}

function getSeanceDateLabel(seance: Seance): string {
  const dateValue = safeText(seance.starts_at) || safeText(seance.start_time) || safeText(seance.date);
  if (!dateValue) return "À planifier";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

function getAthleteMetric(dashboardStats: AthleteDashboardStats | null, stats: AthleteStats | null, keys: Array<keyof AthleteDashboardStats | keyof AthleteStats>): number | null {
  for (const key of keys) {
    const dashboardValue = dashboardStats?.[key as keyof AthleteDashboardStats];
    if (typeof dashboardValue === "number") return dashboardValue;
    const statsValue = stats?.[key as keyof AthleteStats];
    if (typeof statsValue === "number") return statsValue;
  }
  return null;
}

function AthleteSkeleton() {
  return (
    <>
      <View style={styles.athleteSkeletonHero} />
      <View style={styles.athleteSkeletonCard} />
      <View style={styles.athleteStatsGrid}>
        <View style={styles.athleteSkeletonMini} />
        <View style={styles.athleteSkeletonMini} />
        <View style={styles.athleteSkeletonMini} />
        <View style={styles.athleteSkeletonMini} />
      </View>
    </>
  );
}

function AthleteStatCard({ icon, value, label }: { icon: keyof typeof Feather.glyphMap; value: string; label: string }) {
  return (
    <View style={styles.athleteStatCard}>
      <Feather name={icon} size={20} color="#FF6A00" />
      <Text style={styles.athleteStatValue}>{value}</Text>
      <Text style={styles.athleteStatLabel}>{label}</Text>
    </View>
  );
}

const OFFER_LABELS: Record<ProspectOfferType, string> = {
  seance: "Seance",
  pack: "Pack",
  abonnement: "Abonnement",
};

function getCoachName(coach: PublicCoach): string {
  return safeText(coach.full_name) || `${safeText(coach.prenom)} ${safeText(coach.nom)}`.trim() || "Coach ATHLO";
}

function getOfferPrice(coach: PublicCoach, offer: ProspectOfferType): number | null {
  const value = coach.tarifs?.[offer];
  return typeof value === "number" ? value : null;
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim().replace(",", ".");
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function ProspectDashboard() {
  const { user, profile, updateUser } = useAuth();
  const firstName = getFirstName(profile?.first_name, user?.name, "Sportif");
  const [coaches, setCoaches] = useState<PublicCoach[]>([]);
  const [selectedCoach, setSelectedCoach] = useState<PublicCoach | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<ProspectOfferType>("abonnement");
  const [checkout, setCheckout] = useState<ProspectCheckoutSession | null>(null);
  const [form, setForm] = useState({
    prenom: safeText(profile?.first_name) || safeText(user?.name).split(" ")[0] || "",
    nom: safeText(profile?.last_name) || safeText(user?.name).split(" ").slice(1).join(" ") || "",
    telephone: "",
    age: "",
    taille: "",
    poids: "",
    objectifs_sportifs: "",
  });
  const [isLoadingCoaches, setIsLoadingCoaches] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prospectError, setProspectError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadCoaches() {
      setIsLoadingCoaches(true);
      setProspectError(null);
      try {
        const loadedCoaches = await fetchPublicCoaches();
        if (mounted) setCoaches(loadedCoaches);
      } catch (error) {
        if (mounted) setProspectError(error instanceof Error ? error.message : "Impossible de charger les coachs.");
      } finally {
        if (mounted) setIsLoadingCoaches(false);
      }
    }

    void loadCoaches();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleStartCheckout(coach: PublicCoach, offer: ProspectOfferType) {
    setSelectedCoach(coach);
    setSelectedOffer(offer);
    setProspectError(null);
    setIsSubmitting(true);

    try {
      const session = await startProspectCheckout(coach.id, offer);
      setCheckout(session);
    } catch (error) {
      setCheckout(null);
      setProspectError(error instanceof Error ? error.message : "Impossible de preparer le paiement.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleActivateAthlete() {
    if (!checkout) return;
    if (!form.prenom.trim() || !form.nom.trim()) {
      setProspectError("Prenom et nom sont obligatoires.");
      return;
    }

    setProspectError(null);
    setIsSubmitting(true);

    try {
      await activateProspectAthlete({
        checkout_token: checkout.checkout_token,
        prenom: form.prenom.trim(),
        nom: form.nom.trim(),
        telephone: form.telephone.trim(),
        age: parseOptionalNumber(form.age),
        taille: parseOptionalNumber(form.taille),
        poids: parseOptionalNumber(form.poids),
        genre: "M",
        niveau_activite: "1.55",
        type_entrainement: "Musculation",
        objectifs_sportifs: form.objectifs_sportifs.trim(),
        consentement_rgpd: true,
      });

      await updateUser({ role: "athlete", userType: "client", name: `${form.prenom.trim()} ${form.nom.trim()}`.trim() });
      router.replace("/(tabs)/athlete");
    } catch (error) {
      setProspectError(error instanceof Error ? error.message : "Impossible d'activer le profil athlete.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <View style={styles.athleteTopHero}>
        <LinearGradient
          colors={["rgba(255,106,0,0.28)", "rgba(19,19,23,1)", "rgba(11,11,15,1)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.athleteTopHeroGradient}
        >
          <View style={styles.athleteGlowOne} />
          <View style={styles.athleteGlowTwo} />
          <View style={styles.athleteHeroTopRow}>
            <View style={styles.athleteModeBadge}>
              <View style={styles.athleteModeDot} />
              <Text style={styles.athleteModeText}>Prospect Mode</Text>
            </View>
            <View style={styles.athleteEnergyIcon}>
              <Feather name="search" size={18} color="#FF6A00" />
            </View>
          </View>

          <Text style={styles.athleteHeroDate}>{getTodayLabel()}</Text>
          <Text style={styles.athleteTopTitle}>Salut, {firstName}</Text>
          <Text style={styles.athleteTopSubtitle}>
            Trouve un coach et active ton espace athlete pour debloquer tes programmes et statistiques.
          </Text>
        </LinearGradient>
      </View>

      {prospectError ? <ErrorCard message={prospectError} onRetry={() => setProspectError(null)} /> : null}

      {checkout && selectedCoach ? (
        <View style={styles.prospectCheckoutCard}>
          <Text style={styles.prospectSectionTitle}>Activation athlete</Text>
          <Text style={styles.prospectCheckoutText}>
            {getCoachName(selectedCoach)} - {checkout.offer.label} ({checkout.offer.price} EUR)
          </Text>
          <View style={styles.prospectFormGrid}>
            <TextInput placeholder="Prenom" placeholderTextColor="#6B7280" value={form.prenom} onChangeText={(prenom) => setForm((value) => ({ ...value, prenom }))} style={styles.prospectInput} />
            <TextInput placeholder="Nom" placeholderTextColor="#6B7280" value={form.nom} onChangeText={(nom) => setForm((value) => ({ ...value, nom }))} style={styles.prospectInput} />
            <TextInput placeholder="Telephone" placeholderTextColor="#6B7280" value={form.telephone} onChangeText={(telephone) => setForm((value) => ({ ...value, telephone }))} style={styles.prospectInput} />
            <TextInput placeholder="Age" placeholderTextColor="#6B7280" value={form.age} onChangeText={(age) => setForm((value) => ({ ...value, age }))} keyboardType="numeric" style={styles.prospectInput} />
            <TextInput placeholder="Taille cm" placeholderTextColor="#6B7280" value={form.taille} onChangeText={(taille) => setForm((value) => ({ ...value, taille }))} keyboardType="numeric" style={styles.prospectInput} />
            <TextInput placeholder="Poids kg" placeholderTextColor="#6B7280" value={form.poids} onChangeText={(poids) => setForm((value) => ({ ...value, poids }))} keyboardType="numeric" style={styles.prospectInput} />
            <TextInput placeholder="Objectif sportif" placeholderTextColor="#6B7280" value={form.objectifs_sportifs} onChangeText={(objectifs_sportifs) => setForm((value) => ({ ...value, objectifs_sportifs }))} style={[styles.prospectInput, styles.prospectInputFull]} />
          </View>
          <Pressable disabled={isSubmitting} onPress={() => void handleActivateAthlete()} style={[styles.prospectPrimaryButton, isSubmitting && styles.disabledButton]}>
            {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.prospectPrimaryText}>Activer mon profil athlete</Text>}
          </Pressable>
          <Pressable disabled={isSubmitting} onPress={() => setCheckout(null)} style={styles.prospectSecondaryButton}>
            <Text style={styles.prospectSecondaryText}>Changer d'offre</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text style={styles.prospectSectionTitle}>Choisir un coach</Text>
          {isLoadingCoaches ? (
            <View style={styles.athleteEmptyHero}>
              <ActivityIndicator color="#FF6A00" />
              <Text style={styles.athleteEmptyText}>Chargement des coachs...</Text>
            </View>
          ) : coaches.length === 0 ? (
            <View style={styles.athleteEmptyHero}>
              <Feather name="user-plus" size={30} color="#FF6A00" />
              <Text style={styles.athleteEmptyTitle}>Aucun coach disponible</Text>
              <Text style={styles.athleteEmptyText}>Ajoute un coach cote backend pour tester le parcours.</Text>
            </View>
          ) : (
            coaches.map((coach) => (
              <View key={String(coach.id)} style={styles.prospectCoachCard}>
                <View style={styles.prospectCoachHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.prospectCoachName}>{getCoachName(coach)}</Text>
                    <Text style={styles.prospectCoachMeta}>
                      {safeText(coach.ville) || "Ville non renseignee"} - {typeof coach.note === "number" ? `${coach.note}/5` : "Nouveau coach"}
                    </Text>
                  </View>
                  <Feather name="star" size={20} color="#FF6A00" />
                </View>
                {coach.specialites?.length ? (
                  <Text style={styles.prospectCoachSpecs}>{coach.specialites.slice(0, 3).join(" / ")}</Text>
                ) : null}
                <View style={styles.prospectOfferRow}>
                  {(["seance", "pack", "abonnement"] as ProspectOfferType[]).map((offer) => {
                    const price = getOfferPrice(coach, offer);
                    return (
                      <Pressable key={offer} disabled={isSubmitting || price === null} onPress={() => void handleStartCheckout(coach, offer)} style={[styles.prospectOfferButton, price === null && styles.disabledButton]}>
                        <Text style={styles.prospectOfferLabel}>{OFFER_LABELS[offer]}</Text>
                        <Text style={styles.prospectOfferPrice}>{price === null ? "-" : `${price} EUR`}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </>
      )}
    </>
  );
}

function ClientDashboard() {
  const { user, profile } = useAuth();
  const { dashboardStats, stats, programmes, seances, isLoading, error, refetch } = useAthleteDashboard(user?.role === "athlete");
  const firstName = getFirstName(profile?.first_name, user?.name, "Athlète");
  const currentProgramme = getCurrentProgramme(programmes);
  const programmeProgress = getProgrammeProgress(currentProgramme, dashboardStats);
  const upcomingSeances = getUpcomingSeances(seances);
  const nextSeance = upcomingSeances[0] ?? null;
  const sessionsThisWeek = getAthleteMetric(dashboardStats, stats, ["sessions_this_week", "seances_this_week"]) ?? 0;
  const calories = getAthleteMetric(dashboardStats, stats, ["calories", "calories_burned"]) ?? 0;
  const weight = getAthleteMetric(dashboardStats, stats, ["current_weight", "weight"]);
  const streak = getAthleteMetric(dashboardStats, stats, ["streak_days", "personal_records"]) ?? 0;

  if (isLoading) {
    return (
      <>
        <Text style={styles.athleteTitle}>Salut, {firstName} !</Text>
        <AthleteSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Text style={styles.athleteTitle}>Salut, {firstName} !</Text>
        <ErrorCard message={error} onRetry={() => void refetch()} />
      </>
    );
  }

  return (
    <>
      <View style={styles.athleteTopHero}>
        <LinearGradient
          colors={["rgba(255,106,0,0.28)", "rgba(19,19,23,1)", "rgba(11,11,15,1)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.athleteTopHeroGradient}
        >
          <View style={styles.athleteGlowOne} />
          <View style={styles.athleteGlowTwo} />
          <View style={styles.athleteHeroTopRow}>
            <View style={styles.athleteModeBadge}>
              <View style={styles.athleteModeDot} />
              <Text style={styles.athleteModeText}>Athlete Mode</Text>
            </View>
            <View style={styles.athleteEnergyIcon}>
              <Feather name="zap" size={18} color="#FF6A00" />
            </View>
          </View>

          <Text style={styles.athleteHeroDate}>{getTodayLabel()}</Text>
          <Text style={styles.athleteTopTitle}>Salut, {firstName}</Text>
          <Text style={styles.athleteTopSubtitle}>
            {nextSeance ? "Prêt pour ta prochaine séance ?" : "Garde le rythme, la suite arrive."}
          </Text>
        </LinearGradient>
      </View>

      {nextSeance ? (
        <View style={styles.athleteHeroCard}>
          <Text style={styles.athleteHeroDate}>{getSeanceDateLabel(nextSeance)}</Text>
          <Text style={styles.athleteHeroTitle}>{getSeanceTitle(nextSeance)}</Text>
          <Text style={styles.athleteHeroMeta}>{getDuration(nextSeance)} • {getProgrammeTitle(nextSeance.programme ?? currentProgramme)}</Text>
          <Pressable style={styles.athleteStartButton}>
            <Text style={styles.athleteStartText}>Démarrer</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.athleteEmptyHero}>
          <Feather name="clock" size={30} color="#FF6A00" />
          <Text style={styles.athleteEmptyTitle}>Ton coach prépare la suite...</Text>
          <Text style={styles.athleteEmptyText}>Aucune prochaine séance disponible pour le moment.</Text>
        </View>
      )}

      <View style={styles.programmeCard}>
        <View style={styles.programmeHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.programmeLabel}>Programme actuel</Text>
            <Text style={styles.programmeTitle}>{getProgrammeTitle(currentProgramme)}</Text>
          </View>
          <Text style={styles.programmePercent}>{programmeProgress}%</Text>
        </View>
        <View style={styles.programmeTrack}>
          <View style={[styles.programmeFill, { width: `${programmeProgress}%` }]} />
        </View>
      </View>

      <View style={styles.athleteStatsGrid}>
        <AthleteStatCard icon="check-circle" value={`${sessionsThisWeek}`} label="Séances semaine" />
        <AthleteStatCard icon="zap" value={`${calories}`} label="Calories" />
        <AthleteStatCard icon="activity" value={weight === null ? "—" : `${weight} kg`} label="Poids" />
        <AthleteStatCard icon="award" value={`${streak}`} label="Série / PR" />
      </View>

      <Text style={styles.athleteSectionTitle}>Séances à venir</Text>
      {upcomingSeances.length === 0 ? (
        <View style={styles.athleteEmptyHero}>
          <Feather name="calendar" size={28} color="#FF6A00" />
          <Text style={styles.athleteEmptyTitle}>Ton coach prépare la suite...</Text>
          <Text style={styles.athleteEmptyText}>Aucune séance prévue dans les 7 prochains jours.</Text>
        </View>
      ) : (
        upcomingSeances.slice(0, 5).map((seance) => (
          <View key={String(seance.id)} style={styles.athleteSeanceRow}>
            <View>
              <Text style={styles.athleteSeanceTitle}>{getSeanceTitle(seance)}</Text>
              <Text style={styles.athleteSeanceMeta}>{getSeanceDateLabel(seance)} • {getDuration(seance)}</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#6B7280" />
          </View>
        ))
      )}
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
  athleteNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  athleteNameIcon: {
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
  athleteTitle: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "900",
    fontStyle: "italic",
    marginBottom: 24,
  },
  athleteTopHero: {
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,106,0,0.22)",
    marginBottom: 24,
  },
  athleteTopHeroGradient: {
    minHeight: 178,
    padding: 20,
    position: "relative",
  },
  athleteGlowOne: {
    position: "absolute",
    top: -50,
    right: -42,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255,106,0,0.18)",
  },
  athleteGlowTwo: {
    position: "absolute",
    bottom: -70,
    left: -48,
    width: 165,
    height: 165,
    borderRadius: 82,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  athleteHeroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  athleteModeBadge: {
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
  athleteModeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF6A00",
  },
  athleteModeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  athleteEnergyIcon: {
    width: 44,
    height: 44,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  athleteTopTitle: {
    color: "#FFFFFF",
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "900",
    fontStyle: "italic",
    marginBottom: 6,
  },
  athleteTopSubtitle: {
    color: "#9CA3AF",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "700",
    maxWidth: 320,
  },
  athleteHeroStats: {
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
  athleteHeroStat: { flex: 1 },
  athleteHeroStatValue: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
  },
  athleteHeroStatLabel: {
    color: "#9CA3AF",
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.4,
    marginTop: 4,
    textAlign: "center",
  },
  athleteHeroDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  athleteHeroCard: {
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,106,0,0.30)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
  },
  athleteHeroDate: {
    color: "#FF6A00",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 2,
    marginBottom: 8,
  },
  athleteHeroTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    marginBottom: 12,
  },
  athleteHeroMeta: { color: "#9CA3AF", fontSize: 13, fontWeight: "700", marginBottom: 14 },
  athleteStartButton: {
    backgroundColor: "#FF6A00",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 2,
  },
  athleteStartText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  programmeCard: {
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
  },
  programmeHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  programmeLabel: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 2,
    marginBottom: 6,
  },
  programmeTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  programmePercent: { color: "#FF6A00", fontSize: 18, fontWeight: "900" },
  programmeTrack: {
    height: 8,
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 999,
    marginTop: 16,
    overflow: "hidden",
  },
  programmeFill: {
    height: "100%",
    backgroundColor: "#FF6A00",
    borderRadius: 999,
  },
  athleteStatsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  athleteStatCard: {
    width: "48%",
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  athleteStatValue: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", marginTop: 10 },
  athleteStatLabel: {
    color: "#6B7280",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.8,
    fontWeight: "900",
    marginTop: 4,
  },
  athleteSectionTitle: {
    color: "#6B7280",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 3,
    fontWeight: "900",
    marginBottom: 16,
  },
  athleteSeanceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#131317",
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    gap: 12,
  },
  athleteSeanceTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  athleteSeanceMeta: { color: "#6B7280", fontSize: 12, fontWeight: "700", marginTop: 4 },
  athleteEmptyHero: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    gap: 8,
  },
  athleteEmptyTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "900", textAlign: "center" },
  athleteEmptyText: { color: "#6B7280", fontSize: 13, fontWeight: "700", textAlign: "center", lineHeight: 18 },
  prospectSectionTitle: {
    color: "#6B7280",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 3,
    fontWeight: "900",
    marginBottom: 16,
  },
  prospectCoachCard: {
    backgroundColor: "#131317",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 18,
    marginBottom: 14,
  },
  prospectCoachHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  prospectCoachName: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
  },
  prospectCoachMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  prospectCoachSpecs: {
    color: "#9CA3AF",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 14,
  },
  prospectOfferRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  prospectOfferButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 14,
    backgroundColor: "rgba(255,106,0,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,106,0,0.24)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  prospectOfferLabel: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  prospectOfferPrice: {
    color: "#FF6A00",
    fontSize: 12,
    fontWeight: "900",
    marginTop: 4,
  },
  prospectCheckoutCard: {
    backgroundColor: "#131317",
    borderWidth: 1,
    borderColor: "rgba(255,106,0,0.22)",
    borderRadius: 22,
    padding: 18,
    marginBottom: 24,
  },
  prospectCheckoutText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 16,
  },
  prospectFormGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  prospectInput: {
    width: "48%",
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "#0B0B0F",
    color: "#FFFFFF",
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: "700",
  },
  prospectInputFull: {
    width: "100%",
  },
  prospectPrimaryButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: "#FF6A00",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  prospectPrimaryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },
  prospectSecondaryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  prospectSecondaryText: {
    color: "#FF6A00",
    fontSize: 13,
    fontWeight: "900",
  },
  disabledButton: {
    opacity: 0.55,
  },
  athleteSkeletonHero: {
    height: 182,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    marginBottom: 24,
  },
  athleteSkeletonCard: {
    height: 112,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    marginBottom: 24,
  },
  athleteSkeletonMini: {
    width: "48%",
    height: 112,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    marginBottom: 14,
  },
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
