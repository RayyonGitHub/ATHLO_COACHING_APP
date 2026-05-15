import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { updateCoachProfile } from "@/lib/profile-api";
import type { CoachProfile } from "@/lib/types";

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
  const [isSaving, setIsSaving] = useState(false);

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
    const tarifs = coach.offres_tarifs ?? {};
    setAbonnement(tarifs.abonnement != null ? String(tarifs.abonnement) : "");
    setPack(tarifs.pack != null ? String(tarifs.pack) : "");
    setSeance(tarifs.seance != null ? String(tarifs.seance) : "");
  }, [coach]);

  async function handleSave() {
    setIsSaving(true);
    try {
      const specialites_tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const offres_tarifs = {
        abonnement: abonnement ? parseFloat(abonnement) : undefined,
        pack: pack ? parseFloat(pack) : undefined,
        seance: seance ? parseFloat(seance) : undefined,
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
                <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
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
