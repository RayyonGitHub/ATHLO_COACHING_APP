import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { useCoachSalles } from "@/hooks/useCoachSalles";
import { getCoachTarifs } from "@/lib/coach-tarifs";
import { updateCoachProfile } from "@/lib/profile-api";
import { createStripeConnectAccount, createPlatformSubscription, syncStripeConnectStatus } from "@/lib/stripe-api";
import type { CoachProfile } from "@/lib/types";

WebBrowser.maybeCompleteAuthSession();

function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-4">
      {children}
    </Text>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  keyboardType = "default",
  autoCapitalize = "sentences",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  autoCapitalize?: "none" | "sentences" | "words";
}) {
  return (
    <View className="mb-3">
      <Text className="text-gray-400 text-xs mb-1.5">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? label}
        placeholderTextColor="#6B7280"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
      />
    </View>
  );
}

function NumericField({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix: string;
}) {
  return (
    <View className="mb-3">
      <Text className="text-gray-400 text-xs mb-1.5">{label}</Text>
      <View className="flex-row items-center bg-card-alt rounded-xl border border-border">
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder="0"
          placeholderTextColor="#6B7280"
          keyboardType="numeric"
          className="flex-1 px-3 py-3 text-white text-sm"
        />
        <Text className="text-gray-500 text-sm pr-3">{suffix}</Text>
      </View>
    </View>
  );
}

function Initials({ prenom, nom }: { prenom: string; nom: string }) {
  const p = prenom.trim()[0]?.toUpperCase() ?? "";
  const n = nom.trim()[0]?.toUpperCase() ?? "";
  return (
    <View className="w-20 h-20 rounded-full bg-primary items-center justify-center self-center mb-6">
      <Text className="text-white font-black text-2xl">
        {p || n ? `${p}${n}` : "?"}
      </Text>
    </View>
  );
}

export default function CoachSettings() {
  const { profile, logout, refreshProfile } = useAuth();
  const { stripe_connect } = useLocalSearchParams<{ stripe_connect?: string }>();
  const stripeParamHandled = useRef(false);
  const stripeFlowRef = useRef<"connect" | "subscription" | null>(null);
  const coach = profile as CoachProfile | null;

  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [specialite, setSpecialite] = useState("");
  const [ville, setVille] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [abonnement, setAbonnement] = useState("");
  const [pack, setPack] = useState("");
  const [seance, setSeance] = useState("");
  const [villeSearch, setVilleSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isStripeLoading, setIsStripeLoading] = useState(false);
  const {
    selectedSalleIds,
    sallesDisponibles,
    villeCoach,
    isLoading: isLoadingSalles,
    isSaving: isSavingSalles,
    error: sallesError,
    toggleSalle,
    save: saveSalles,
    refetch: refetchSalles,
  } = useCoachSalles(villeSearch);

  const isPremium = coach?.platform_plan === "premium";
  const isStripeComplete = coach?.stripe_onboarding_complete ?? false;

  const selectedSalles = useMemo(
    () => sallesDisponibles.filter((s) => selectedSalleIds.includes(s.id)),
    [sallesDisponibles, selectedSalleIds]
  );

  // Handle deep link return from Stripe flows
  useEffect(() => {
    if (!stripe_connect || stripeParamHandled.current) return;
    stripeParamHandled.current = true;
    const sync = async () => {
      if (stripe_connect === "success") {
        await syncStripeConnectStatus();
        await refreshProfile();
        Alert.alert("Stripe connecté !", "Votre compte Stripe est configuré. Vous pouvez maintenant inviter des clients.");
      } else if (stripe_connect === "subscription_success") {
        await refreshProfile();
        Alert.alert("Plan Premium activé !", "Votre abonnement Premium est actif. Profitez de 0% de commission.");
      } else if (stripe_connect === "refresh") {
        Alert.alert("Session expirée", "Votre session d'onboarding a expiré. Veuillez relancer la configuration.");
      }
    };
    void sync();
  }, [stripe_connect, refreshProfile]);

  useEffect(() => {
    const sub = Linking.addEventListener("url", ({ url }) => {
      if (!url.includes("stripe_connect=")) return;
      WebBrowser.dismissBrowser();
      const status = url.includes("stripe_connect=success") ? "success" : url.includes("stripe_connect=subscription_success") ? "subscription_success" : url.includes("stripe_connect=refresh") ? "refresh" : "";
      setIsStripeLoading(false);
      stripeFlowRef.current = null;
      if (status === "success") void syncStripeConnectStatus().then(refreshProfile);
      else if (status === "subscription_success") void refreshProfile();
    });
    return () => sub.remove();
  }, [refreshProfile]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active" || !stripeFlowRef.current) return;
      const flow = stripeFlowRef.current;
      stripeFlowRef.current = null;
      setIsStripeLoading(false);
      void (flow === "connect" ? syncStripeConnectStatus().then(refreshProfile) : refreshProfile());
    });
    return () => sub.remove();
  }, [refreshProfile]);

  useEffect(() => {
    if (!coach) return;
    setPrenom(coach.prenom ?? "");
    setNom(coach.nom ?? "");
    setEmail(coach.email ?? "");
    setTelephone(coach.telephone ?? "");
    setSpecialite(coach.specialite ?? "");
    setVille(coach.ville ?? "");
    setTagsInput(
      Array.isArray(coach.specialites_tags)
        ? coach.specialites_tags.join(", ")
        : ""
    );
    const tarifs = getCoachTarifs(coach);
    setAbonnement(tarifs.abonnement != null ? String(tarifs.abonnement) : "");
    setPack(tarifs.pack != null ? String(tarifs.pack) : "");
    setSeance(tarifs.seance != null ? String(tarifs.seance) : "");
    setVilleSearch(coach.ville ?? "");
  }, [coach]);

  async function handleSaveSalles() {
    try {
      await saveSalles();
      await refreshProfile();
      Alert.alert("Succès", "Salles affiliées mises à jour.");
    } catch {
      Alert.alert("Erreur", "Impossible d'enregistrer les salles affiliées.");
    }
  }

  async function handleStripeSetup() {
    setIsStripeLoading(true);
    stripeFlowRef.current = "connect";
    try {
      const { checkout_url } = await createStripeConnectAccount();
      void WebBrowser.openBrowserAsync(checkout_url).catch(() => {});
      setIsStripeLoading(false);
    } catch (err) {
      stripeFlowRef.current = null;
      Alert.alert("Erreur", (err as { message?: string })?.message ?? "Impossible d'ouvrir Stripe.");
      setIsStripeLoading(false);
    }
  }

  async function handleSubscription() {
    setIsStripeLoading(true);
    stripeFlowRef.current = "subscription";
    try {
      const { checkout_url } = await createPlatformSubscription();
      void WebBrowser.openBrowserAsync(checkout_url).catch(() => {});
      setIsStripeLoading(false);
    } catch (err) {
      stripeFlowRef.current = null;
      Alert.alert("Erreur", (err as { message?: string })?.message ?? "Impossible d'ouvrir Stripe.");
      setIsStripeLoading(false);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      const specialites_tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const offres_tarifs = {
        abonnement: abonnement ? parseFloat(abonnement.replace(",", ".")) : undefined,
        pack: pack ? parseFloat(pack.replace(",", ".")) : undefined,
        seance: seance ? parseFloat(seance.replace(",", ".")) : undefined,
      };

      await updateCoachProfile({
        prenom,
        nom,
        email,
        telephone,
        specialite,
        ville,
        specialites_tags,
        offres_tarifs,
      });
      await refreshProfile();
      Alert.alert("Succès", "Profil mis à jour avec succès !");
    } catch {
      Alert.alert("Erreur", "Impossible de sauvegarder les modifications.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="px-6 pt-6">
            <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-6">
              PARAMÈTRES
            </Text>

            <Initials prenom={prenom} nom={nom} />

            {/* Profil */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <SectionTitle>MON PROFIL</SectionTitle>

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Field label="Prénom" value={prenom} onChange={setPrenom} autoCapitalize="words" />
                </View>
                <View className="flex-1">
                  <Field label="Nom" value={nom} onChange={setNom} autoCapitalize="words" />
                </View>
              </View>

              <Field label="Email" value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <Field label="Téléphone" value={telephone} onChange={setTelephone} keyboardType="phone-pad" autoCapitalize="none" />
              <Field label="Spécialité principale" value={specialite} onChange={setSpecialite} placeholder="ex: Musculation, Running…" />
              <Field label="Ville" value={ville} onChange={setVille} autoCapitalize="words" />

              <View className="mb-3">
                <Text className="text-gray-400 text-xs mb-1.5">
                  Tags spécialités{" "}
                  <Text className="text-gray-600">(séparés par des virgules)</Text>
                </Text>
                <TextInput
                  value={tagsInput}
                  onChangeText={setTagsInput}
                  placeholder="Musculation, Cardio, Nutrition…"
                  placeholderTextColor="#6B7280"
                  className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
                />
              </View>
            </View>

            {/* Tarifs */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <SectionTitle>MES TARIFS</SectionTitle>
              <NumericField label="Abonnement mensuel" value={abonnement} onChange={setAbonnement} suffix="€/mois" />
              <NumericField label="Pack 10 séances" value={pack} onChange={setPack} suffix="€" />
              <NumericField label="Séance unique" value={seance} onChange={setSeance} suffix="€" />
            </View>

            {/* Salles affiliées */}
            <Card style={{ marginBottom: 16 }}>
              <SectionTitle>SALLES AFFILIÉES</SectionTitle>

              {!villeCoach ? (
                <Input
                  label="Filtrer par ville"
                  value={villeSearch}
                  onChangeText={setVilleSearch}
                  placeholder="Ex: Amiens"
                  autoCapitalize="words"
                  containerStyle={{ marginBottom: 10 }}
                />
              ) : (
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10, gap: 8 }}>
                  <Text style={{ color: "#9CA3AF", fontSize: 12 }}>Ville coach:</Text>
                  <Badge label={villeCoach} variant="accent" size="sm" />
                </View>
              )}

              {selectedSalles.length > 0 ? (
                <View style={{ marginBottom: 10 }}>
                  <Text style={{ color: "#9CA3AF", fontSize: 12, marginBottom: 6 }}>
                    Salles sélectionnées ({selectedSalles.length})
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {selectedSalles.map((salle) => (
                      <Badge key={`selected-${salle.id}`} label={salle.nom} variant="accent" size="sm" />
                    ))}
                  </View>
                </View>
              ) : null}

              {isLoadingSalles ? (
                <View style={{ paddingVertical: 20, alignItems: "center" }}>
                  <ActivityIndicator color="#FF6B00" />
                </View>
              ) : sallesDisponibles.length === 0 ? (
                <EmptyState
                  icon="business-outline"
                  title="Aucune salle disponible"
                  subtitle="Aucune salle trouvée pour la ville sélectionnée."
                  ctaLabel="Recharger"
                  onCta={() => void refetchSalles(villeSearch)}
                />
              ) : (
                <View style={{ gap: 8 }}>
                  {sallesDisponibles.map((salle) => {
                    const selected = selectedSalleIds.includes(salle.id);
                    return (
                      <Card
                        key={salle.id}
                        variant={selected ? "highlighted" : "default"}
                        onPress={() => toggleSalle(salle.id)}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          backgroundColor: selected ? "rgba(255,107,0,0.08)" : "#111318",
                        }}
                      >
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>{salle.nom}</Text>
                            <Text style={{ color: "#9CA3AF", fontSize: 12, marginTop: 2 }}>{salle.adresse}</Text>
                            <Text style={{ color: "#6B7280", fontSize: 11, marginTop: 2 }}>{salle.ville}</Text>
                          </View>
                          <Badge
                            label={selected ? "sélectionnée" : "non sélectionnée"}
                            variant={selected ? "success" : "default"}
                            size="sm"
                          />
                        </View>
                      </Card>
                    );
                  })}
                </View>
              )}

              {sallesError ? (
                <Text style={{ color: "#F87171", marginTop: 10, fontSize: 12 }}>{sallesError}</Text>
              ) : null}

              <View style={{ marginTop: 12 }}>
                <Button
                  label={isSavingSalles ? "ENREGISTREMENT..." : "ENREGISTRER LES SALLES"}
                  onPress={() => void handleSaveSalles()}
                  loading={isSavingSalles}
                  disabled={isLoadingSalles}
                  fullWidth
                />
              </View>
            </Card>

            {/* Stripe & Paiements */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <SectionTitle>STRIPE & PAIEMENTS</SectionTitle>

              {/* Plan badge */}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <Text style={{ color: "#6B7280", fontSize: 12 }}>Plan actuel</Text>
                <View
                  style={{
                    backgroundColor: isPremium ? "rgba(255,107,0,0.1)" : "#1A1A1A",
                    borderWidth: 1,
                    borderColor: isPremium ? "rgba(255,107,0,0.3)" : "#2A2A2A",
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ color: isPremium ? "#FF6B00" : "#6B7280", fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {isPremium ? "PREMIUM" : "GRATUIT"}
                  </Text>
                </View>
              </View>

              {/* Stripe account status */}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isStripeComplete ? "#22C55E" : "#F59E0B" }} />
                <Text style={{ color: "#9CA3AF", fontSize: 12, flex: 1 }}>
                  {isStripeComplete ? "Compte Stripe connecté" : "Compte Stripe non configuré"}
                </Text>
              </View>

              {!isPremium && isStripeComplete && (
                <View
                  style={{
                    backgroundColor: "rgba(255,107,0,0.06)",
                    borderWidth: 1,
                    borderColor: "rgba(255,107,0,0.2)",
                    borderRadius: 10,
                    padding: 10,
                    marginBottom: 12,
                  }}
                >
                  <Text style={{ color: "#FF6B00", fontSize: 11, fontWeight: "700" }}>
                    Plan Gratuit — 10% de commission sur chaque paiement
                  </Text>
                  <Text style={{ color: "#9CA3AF", fontSize: 11, marginTop: 3 }}>
                    Passez à Premium à 29€/mois pour 0% de commission
                  </Text>
                </View>
              )}

              {!isStripeComplete ? (
                <Pressable
                  onPress={handleStripeSetup}
                  disabled={isStripeLoading}
                  style={{
                    backgroundColor: isStripeLoading ? "rgba(255,107,0,0.4)" : "#FF6B00",
                    borderRadius: 12,
                    paddingVertical: 14,
                    alignItems: "center",
                  }}
                >
                  {isStripeLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={{ color: "#FFFFFF", fontWeight: "900", fontSize: 13, textTransform: "uppercase", letterSpacing: 0.5, fontStyle: "italic" }}>
                      Configurer Stripe
                    </Text>
                  )}
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleSubscription}
                  disabled={isStripeLoading}
                  style={{
                    backgroundColor: isStripeLoading ? "#1A1A1A" : isPremium ? "#1A1A1A" : "rgba(255,107,0,0.1)",
                    borderWidth: 1,
                    borderColor: isPremium ? "#2A2A2A" : "rgba(255,107,0,0.3)",
                    borderRadius: 12,
                    paddingVertical: 14,
                    alignItems: "center",
                  }}
                >
                  {isStripeLoading ? (
                    <ActivityIndicator color="#FF6B00" size="small" />
                  ) : (
                    <Text style={{ color: isPremium ? "#9CA3AF" : "#FF6B00", fontWeight: "700", fontSize: 13 }}>
                      {isPremium ? "Gérer mon abonnement" : "Passer Premium — 29€/mois"}
                    </Text>
                  )}
                </Pressable>
              )}
            </View>

            {/* Compte */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-6">
              <SectionTitle>COMPTE</SectionTitle>
              <Pressable
                onPress={() => router.push("/(auth)/change-password")}
                className="bg-card-alt border border-border rounded-xl py-3.5 items-center mb-3"
              >
                <Text className="text-white font-semibold text-sm">
                  Changer le mot de passe
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void logout()}
                className="bg-red-900/30 border border-red-800/50 rounded-xl py-3.5 items-center"
              >
                <Text className="text-red-400 font-semibold text-sm">
                  Se déconnecter
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handleSave}
              disabled={isSaving}
              className={`bg-primary rounded-xl py-4 items-center ${isSaving ? "opacity-60" : ""}`}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text
                  className="text-white font-black uppercase text-sm text-center px-2"
                  style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                >
                  Sauvegarder infos coach
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
