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
import { updateProspectProfile } from "@/lib/profile-api";
import type { ProspectProfile } from "@/lib/types";

export default function ProspectSettings() {
  const { profile, logout, refreshProfile } = useAuth();
  const prospect = profile as ProspectProfile | null;

  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (prospect) {
      setPrenom(prospect.prenom ?? "");
      setNom(prospect.nom ?? "");
      setEmail(prospect.email ?? "");
    }
  }, [prospect]);

  async function handleSave() {
    setIsSaving(true);
    try {
      await updateProspectProfile({ prenom, nom, email });
      await refreshProfile();
      Alert.alert("Succès", "Profil mis à jour.");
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
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="px-6 py-6">
            {/* ATHLO wordmark */}
            <View style={{ flexDirection: "row", alignItems: "baseline", marginBottom: 6 }}>
              <Text style={{ color: "#FFFFFF", fontWeight: "900", fontSize: 28, fontStyle: "italic", textTransform: "uppercase", letterSpacing: -1.5 }}>
                ATHL
              </Text>
              <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 28, fontStyle: "italic", textTransform: "uppercase", letterSpacing: -1.5 }}>
                O
              </Text>
            </View>
            <Text style={{ color: "#6B7280", fontWeight: "700", textTransform: "uppercase", letterSpacing: 2, fontSize: 10, marginBottom: 20 }}>
              MON ESPACE
            </Text>
            {/* Header */}
            <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-6">
              PARAMÈTRES
            </Text>

            {/* Profil */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-4">
                MON PROFIL
              </Text>

              <View className="flex-row gap-3 mb-3">
                <View className="flex-1">
                  <Text className="text-gray-400 text-xs mb-1.5">Prénom</Text>
                  <TextInput
                    value={prenom}
                    onChangeText={setPrenom}
                    placeholder="Prénom"
                    placeholderTextColor="#6B7280"
                    className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-gray-400 text-xs mb-1.5">Nom</Text>
                  <TextInput
                    value={nom}
                    onChangeText={setNom}
                    placeholder="Nom"
                    placeholderTextColor="#6B7280"
                    className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
                  />
                </View>
              </View>

              <View>
                <Text className="text-gray-400 text-xs mb-1.5">Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="votre@email.com"
                  placeholderTextColor="#6B7280"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
                />
              </View>
            </View>

            {/* Compte */}
            <View className="bg-card rounded-2xl p-4 border border-border mb-6">
              <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-4">
                COMPTE
              </Text>
              <Pressable
                onPress={() => router.push("/(auth)/change-password")}
                className="bg-card-alt border border-border rounded-xl py-3.5 items-center mb-3"
              >
                <Text className="text-white font-semibold text-sm">
                  Changer le mot de passe
                </Text>
              </Pressable>
              <Pressable
                onPress={logout}
                className="bg-red-900/30 border border-red-800/50 rounded-xl py-3.5 items-center"
              >
                <Text className="text-red-400 font-semibold text-sm">
                  Se déconnecter
                </Text>
              </Pressable>
            </View>

            {/* Save */}
            <Pressable
              onPress={handleSave}
              disabled={isSaving}
              className={`bg-primary rounded-xl py-4 items-center ${isSaving ? "opacity-60" : ""}`}
              style={{ minHeight: 52, justifyContent: "center" }}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text
                  className="text-white font-black uppercase text-sm text-center px-2"
                  style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                >
                  Sauvegarder
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
