import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import {
  disconnectStrava,
  fetchIntegrationStatus,
  syncStrava,
  updateAthleteProfile,
} from "@/lib/profile-api";
import type { AthleteProfile, Genre, NiveauActivite } from "@/lib/types";
import { NIVEAU_ACTIVITE_LABELS } from "@/lib/types";

const STRAVA_CLIENT_ID = process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID ?? "";
const STRAVA_REDIRECT_URI =
  process.env.EXPO_PUBLIC_STRAVA_REDIRECT_URI ?? "https://athlo.duckdns.org/auth/strava/callback";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GENRE_OPTIONS: { value: Genre; label: string }[] = [
  { value: "M", label: "Homme" },
  { value: "F", label: "Femme" },
  { value: "O", label: "Autre" },
];

const ACTIVITE_OPTIONS: { value: NiveauActivite; label: string }[] = [
  { value: "1.2", label: "Sédentaire" },
  { value: "1.375", label: "Légèrement actif" },
  { value: "1.55", label: "Modérément actif" },
  { value: "1.725", label: "Très actif" },
  { value: "1.9", label: "Extrêmement actif" },
];

const ENTRAINEMENT_OPTIONS = ["Musculation", "Cardio", "CrossFit", "Yoga", "Autre"];

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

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
  hint,
  editable = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "numeric" | "decimal-pad";
  autoCapitalize?: "none" | "sentences" | "words";
  hint?: string;
  editable?: boolean;
}) {
  return (
    <View className="mb-3">
      <View className="flex-row justify-between items-baseline mb-1.5">
        <Text className="text-gray-400 text-xs">{label}</Text>
        {hint && <Text className="text-gray-600 text-xs">{hint}</Text>}
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? label}
        placeholderTextColor="#6B7280"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        editable={editable}
        className={`rounded-xl px-3 py-3 text-white text-sm border border-border ${
          editable ? "bg-card-alt" : "bg-card opacity-60"
        }`}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Strava section
// ---------------------------------------------------------------------------

function StravaSection() {
  const [connected, setConnected] = useState<boolean | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    fetchIntegrationStatus()
      .then((s) => setConnected(s?.strava_connected ?? false))
      .catch(() => setConnected(false));
  }, []);

  async function handleConnect() {
    setIsConnecting(true);
    try {
      const authUrl =
        `https://www.strava.com/oauth/authorize` +
        `?client_id=${STRAVA_CLIENT_ID}` +
        `&response_type=code` +
        `&redirect_uri=${encodeURIComponent(STRAVA_REDIRECT_URI)}` +
        `&approval_prompt=force` +
        `&scope=activity:read_all`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, STRAVA_REDIRECT_URI);
      if (result.type === "success") {
        const url = new URL(result.url);
        const code = url.searchParams.get("code");
        if (code) {
          await api.post<void>("/api/athlete/integrations/strava/connect/", { code });
        }
        const s = await fetchIntegrationStatus();
        setConnected(s?.strava_connected ?? false);
      }
    } catch {
      Alert.alert("Erreur", "Impossible de se connecter à Strava.");
    } finally {
      setIsConnecting(false);
    }
  }

  async function handleDisconnect() {
    Alert.alert("Déconnecter Strava", "Voulez-vous vraiment déconnecter Strava ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Déconnecter",
        style: "destructive",
        onPress: async () => {
          setIsDisconnecting(true);
          try {
            await disconnectStrava();
            setConnected(false);
          } catch {
            Alert.alert("Erreur", "Impossible de déconnecter Strava.");
          } finally {
            setIsDisconnecting(false);
          }
        },
      },
    ]);
  }

  async function handleSync() {
    setIsSyncing(true);
    try {
      await syncStrava();
      Alert.alert("Synchronisation", "Activités Strava synchronisées avec succès !");
    } catch {
      Alert.alert("Erreur", "Impossible de synchroniser Strava.");
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <View className="bg-card rounded-2xl p-4 border border-border mb-4">
      <SectionTitle>INTÉGRATIONS</SectionTitle>

      {/* Strava */}
      <View className="bg-card-alt rounded-xl px-4 py-3.5 border border-border mb-2">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white font-semibold text-sm">Strava</Text>
            <Text className="text-gray-500 text-xs mt-0.5">
              {connected == null
                ? "Chargement…"
                : connected
                ? "Connecté"
                : "Non connecté"}
            </Text>
          </View>
          {connected == null ? (
            <ActivityIndicator color="#FF6B00" size="small" />
          ) : connected ? (
            <View className="flex-row gap-2">
              <Pressable
                onPress={handleSync}
                disabled={isSyncing}
                className="bg-card border border-border rounded-lg px-3 py-1.5"
              >
                {isSyncing ? (
                  <ActivityIndicator color="#9CA3AF" size="small" />
                ) : (
                  <Text className="text-gray-400 text-xs font-semibold">Sync</Text>
                )}
              </Pressable>
              <Pressable
                onPress={handleDisconnect}
                disabled={isDisconnecting}
                className="bg-red-900/30 border border-red-800/50 rounded-lg px-3 py-1.5"
              >
                {isDisconnecting ? (
                  <ActivityIndicator color="#F87171" size="small" />
                ) : (
                  <Text className="text-red-400 text-xs font-semibold">Déconnecter</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={handleConnect}
              disabled={isConnecting}
              style={{ backgroundColor: "#FC4C02" }}
              className="rounded-lg px-3 py-1.5"
            >
              {isConnecting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text className="text-white text-xs font-bold">Connecter</Text>
              )}
            </Pressable>
          )}
        </View>
      </View>

      {/* Garmin */}
      <View className="flex-row items-center justify-between bg-card-alt rounded-xl px-4 py-3.5 border border-border opacity-50">
        <View>
          <Text className="text-white font-semibold text-sm">Garmin</Text>
          <Text className="text-gray-500 text-xs mt-0.5">Synchronisation d'activités</Text>
        </View>
        <View className="bg-card border border-border rounded-lg px-3 py-1.5">
          <Text className="text-gray-500 text-xs font-semibold">Bientôt</Text>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function AthleteSettings() {
  const { profile, logout, refreshProfile } = useAuth();
  const athlete = profile as AthleteProfile | null;
  const activeContract = athlete?.contrat?.valide ? athlete.contrat : null;
  const activeContractType = activeContract?.type ?? null;
  const activeContractExpiration = activeContract?.date_expiration
    ? new Date(activeContract.date_expiration).toLocaleDateString("fr-FR")
    : null;
  const contractSummary =
    activeContractType === "ABONNEMENT"
      ? `Abonnement actif jusqu'au ${activeContractExpiration ?? "-"}`
      : `${athlete?.seances_restantes ?? 0} séance(s) disponible(s)`;
  const contractHint =
    activeContractType === "ABONNEMENT"
      ? "Vous pouvez renouveler votre abonnement ou attendre son expiration pour acheter des séances."
      : activeContractType
      ? "Vous pouvez racheter des séances. L'abonnement sera disponible quand vos séances seront terminées."
      : "Achetez une séance, un pack ou un abonnement auprès de votre coach.";

  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [poids, setPoids] = useState("");
  const [taille, setTaille] = useState("");
  const [age, setAge] = useState("");
  const [poidsCible, setPoidsCible] = useState("");
  const [genre, setGenre] = useState<Genre>("M");
  const [niveauActivite, setNiveauActivite] = useState<NiveauActivite>("1.55");
  const [typeEntrainement, setTypeEntrainement] = useState("Musculation");
  const [notificationsActivees, setNotificationsActivees] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!athlete) return;
    setPrenom(athlete.prenom ?? "");
    setNom(athlete.nom ?? "");
    setEmail(athlete.email ?? "");
    setPoids(athlete.poids != null ? String(athlete.poids) : "");
    setTaille(athlete.taille != null ? String(athlete.taille) : "");
    setAge(athlete.age != null ? String(athlete.age) : "");
    setPoidsCible(athlete.poids_cible != null ? String(athlete.poids_cible) : "");
    setGenre((athlete.genre as Genre) ?? "M");
    setNiveauActivite((athlete.niveau_activite as NiveauActivite) ?? "1.55");
    setTypeEntrainement(athlete.type_entrainement ?? "Musculation");
    setNotificationsActivees(athlete.notifications_activees ?? true);
  }, [athlete]);

  async function handleSave() {
    setIsSaving(true);
    try {
      await updateAthleteProfile({
        prenom,
        nom,
        email,
        poids: poids ? parseFloat(poids) : undefined,
        taille: taille ? parseInt(taille, 10) : undefined,
        age: age ? parseInt(age, 10) : undefined,
        poids_cible: poidsCible ? parseFloat(poidsCible) : undefined,
        genre,
        niveau_activite: niveauActivite,
        type_entrainement: typeEntrainement,
        notifications_activees: notificationsActivees,
      });
      await refreshProfile();
      Alert.alert("Succès", "Profil mis à jour avec succès !");
    } catch {
      Alert.alert("Erreur", "Impossible de sauvegarder les modifications.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleLogout() {
    void logout();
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

              <Field
                label="Email"
                value={email}
                onChange={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Field label="Poids" value={poids} onChange={setPoids} keyboardType="decimal-pad" placeholder="70" hint="kg" />
                </View>
                <View className="flex-1">
                  <Field label="Taille" value={taille} onChange={setTaille} keyboardType="numeric" placeholder="175" hint="cm" />
                </View>
                <View className="flex-1">
                  <Field label="Âge" value={age} onChange={setAge} keyboardType="numeric" placeholder="25" hint="ans" />
                </View>
              </View>

              <Field
                label="Poids cible"
                value={poidsCible}
                onChange={setPoidsCible}
                keyboardType="decimal-pad"
                placeholder="65"
                hint="kg"
              />
            </View>

            {/* Morphologie & Objectifs */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <SectionTitle>MORPHOLOGIE & OBJECTIFS</SectionTitle>

              {/* Genre */}
              <View className="mb-3">
                <Text className="text-gray-400 text-xs mb-1.5">Genre</Text>
                <View className="flex-row gap-2">
                  {GENRE_OPTIONS.map((opt) => {
                    const active = opt.value === genre;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setGenre(opt.value)}
                        className={`flex-1 py-2.5 rounded-xl border items-center ${
                          active ? "bg-primary border-primary" : "bg-card-alt border-border"
                        }`}
                      >
                        <Text className={`text-xs font-semibold ${active ? "text-white" : "text-gray-400"}`}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Type entraînement */}
              <View className="mb-3">
                <Text className="text-gray-400 text-xs mb-1.5">Type d'entraînement</Text>
                <View className="flex-row flex-wrap gap-2">
                  {ENTRAINEMENT_OPTIONS.map((opt) => {
                    const active = opt === typeEntrainement;
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => setTypeEntrainement(opt)}
                        className={`px-3 py-2 rounded-xl border ${
                          active ? "bg-primary border-primary" : "bg-card-alt border-border"
                        }`}
                      >
                        <Text className={`text-xs font-semibold ${active ? "text-white" : "text-gray-400"}`}>
                          {opt}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Niveau activité */}
              <View>
                <Text className="text-gray-400 text-xs mb-1.5">Niveau d'activité</Text>
                {ACTIVITE_OPTIONS.map((opt) => {
                  const active = opt.value === niveauActivite;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setNiveauActivite(opt.value)}
                      className={`flex-row items-center px-3 py-2.5 rounded-xl border mb-2 ${
                        active ? "bg-primary/10 border-primary" : "bg-card-alt border-border"
                      }`}
                    >
                      <View
                        className={`w-4 h-4 rounded-full border mr-3 items-center justify-center ${
                          active ? "border-primary" : "border-gray-500"
                        }`}
                      >
                        {active && <View className="w-2 h-2 rounded-full bg-primary" />}
                      </View>
                      <View className="flex-1">
                        <Text className={`text-xs font-semibold ${active ? "text-primary" : "text-white"}`}>
                          {opt.label}
                        </Text>
                        <Text className="text-gray-500 text-xs mt-0.5">
                          {NIVEAU_ACTIVITE_LABELS[opt.value]}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Notifications */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <SectionTitle>NOTIFICATIONS</SectionTitle>
              <View className="flex-row items-center justify-between bg-card-alt rounded-xl px-4 py-3.5 border border-border">
                <View className="flex-1 mr-3">
                  <Text className="text-white font-semibold text-sm">Notifications activées</Text>
                  <Text className="text-gray-500 text-xs mt-0.5">
                    Recevez les rappels de séances et messages
                  </Text>
                </View>
                <Switch
                  value={notificationsActivees}
                  onValueChange={setNotificationsActivees}
                  trackColor={{ false: "#3D3D3D", true: "#FF6B00" }}
                  thumbColor="#fff"
                />
              </View>
            </View>

            {/* Intégrations */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <SectionTitle>ABONNEMENT & SÉANCES</SectionTitle>
              <View className="bg-card-alt rounded-xl px-4 py-3.5 border border-border mb-3">
                <Text className="text-gray-500 text-xs uppercase font-bold">Solde actuel</Text>
                <Text className="text-primary font-black text-xl mt-1">
                  {contractSummary}
                </Text>
                <Text className="text-gray-500 text-xs mt-2">
                  {contractHint}
                </Text>
              </View>
              {!athlete?.coach_stripe_onboarding_complete && (
                <View className="bg-red-900/30 border border-red-800/50 rounded-xl px-4 py-3 mb-3">
                  <Text className="text-red-400 text-xs font-semibold">
                    Paiement indisponible pour ce coach.
                  </Text>
                </View>
              )}
              <Pressable
                onPress={() => router.push("/(tabs)/athlete/topup")}
                disabled={!athlete?.coach}
                className={`bg-primary rounded-xl py-3.5 items-center ${!athlete?.coach ? "opacity-50" : ""}`}
              >
                <Text className="text-white font-black uppercase text-sm">
                  Renouveler / racheter
                </Text>
              </Pressable>
            </View>

            <StravaSection />

            {/* Compte */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-6">
              <SectionTitle>COMPTE</SectionTitle>
              <Pressable
                onPress={() => router.push("/(auth)/change-password")}
                className="bg-card-alt border border-border rounded-xl py-3.5 items-center mb-3"
              >
                <Text className="text-white font-semibold text-sm">Changer le mot de passe</Text>
              </Pressable>
              <Pressable
                onPress={handleLogout}
                className="bg-red-900/30 border border-red-800/50 rounded-xl py-3.5 items-center"
              >
                <Text className="text-red-400 font-semibold text-sm">Se déconnecter</Text>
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
                  SAUVEGARDER LES MODIFICATIONS
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
