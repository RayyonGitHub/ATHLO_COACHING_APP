import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type { ResponsableProfile } from "@/lib/types";

// ─── Section card ──────────────────────────────────────────────────────────────

function SectionCard({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <View style={{ backgroundColor: "#131317", borderRadius: 20, padding: 20, marginBottom: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: "#1F1F25" }}>
        <Ionicons name={icon as any} size={18} color="#FF915A" />
        <Text style={{ color: "#FCF8FE", fontWeight: "800", fontSize: 15 }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

// ─── Input field ──────────────────────────────────────────────────────────────

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText?: (t: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  editable?: boolean;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ color: "#ACAAB0", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? ""}
        placeholderTextColor="#48474C"
        secureTextEntry={secureTextEntry}
        editable={editable}
        style={{
          backgroundColor: editable ? "#0E0E12" : "#131317",
          borderWidth: 1,
          borderColor: "#1F1F25",
          borderRadius: 14,
          padding: 14,
          color: editable ? "#FCF8FE" : "#ACAAB0",
          fontSize: 14,
        }}
      />
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const { user, profile, logout } = useAuth();
  const responsable = profile as ResponsableProfile | null;

  const [form, setForm] = useState({
    first_name: responsable?.prenom ?? "",
    last_name: responsable?.nom ?? "",
    email: responsable?.email ?? user?.email ?? "",
    telephone: "",
  });
  const [passwords, setPasswords] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Load full profile on mount (telephone is not in AnyProfile cache)
  useEffect(() => {
    apiFetch<{
      id: number;
      first_name: string;
      last_name: string;
      email: string;
      telephone: string;
      salle_nom: string;
    }>("/api/responsable/me/")
      .then((data) => {
        setForm({
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          telephone: data.telephone ?? "",
        });
      })
      .catch(() => {/* keep existing values */});
  }, []);

  async function handleSaveProfile() {
    setSavingProfile(true);
    try {
      await apiFetch("/api/responsable/me/", {
        method: "PATCH",
        body: form,
      });
      Alert.alert("Succès", "Profil mis à jour !");
    } catch (err) {
      Alert.alert("Erreur", err instanceof Error ? err.message : "Mise à jour échouée.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePassword() {
    if (passwords.new_password !== passwords.confirm_password) {
      Alert.alert("Erreur", "Les mots de passe ne correspondent pas.");
      return;
    }
    if (!passwords.new_password) {
      Alert.alert("Erreur", "Le nouveau mot de passe est vide.");
      return;
    }
    setSavingPassword(true);
    try {
      await apiFetch("/api/responsable/change-password/", {
        method: "POST",
        body: {
          old_password: passwords.old_password,
          new_password: passwords.new_password,
        },
      });
      setPasswords({ old_password: "", new_password: "", confirm_password: "" });
      Alert.alert("Succès", "Mot de passe modifié !");
    } catch (err) {
      Alert.alert("Erreur", err instanceof Error ? err.message : "Changement de mot de passe échoué.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0E12" }} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {/* Header */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ color: "#FCF8FE", fontSize: 24, fontWeight: "900" }}>Paramètres</Text>
            {responsable?.salle_nom ? (
              <Text style={{ color: "#ACAAB0", fontSize: 13, marginTop: 4 }}>
                Salle : {responsable.salle_nom}
              </Text>
            ) : null}
          </View>

          {/* Profile section */}
          <SectionCard title="Informations Personnelles" icon="person-outline">
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Field
                  label="Prénom"
                  value={form.first_name}
                  onChangeText={(t) => setForm((f) => ({ ...f, first_name: t }))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="Nom"
                  value={form.last_name}
                  onChangeText={(t) => setForm((f) => ({ ...f, last_name: t }))}
                />
              </View>
            </View>
            <Field
              label="Email"
              value={form.email}
              onChangeText={(t) => setForm((f) => ({ ...f, email: t }))}
            />
            <Field
              label="Téléphone"
              value={form.telephone}
              onChangeText={(t) => setForm((f) => ({ ...f, telephone: t }))}
              placeholder="+33 6 00 00 00 00"
            />
            <Field
              label="Salle affiliée"
              value={responsable?.salle_nom ?? "—"}
              editable={false}
            />

            <TouchableOpacity
              onPress={handleSaveProfile}
              disabled={savingProfile}
              style={{
                backgroundColor: savingProfile ? "#48474C" : "#FF915A",
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: "center",
                marginTop: 4,
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>
                {savingProfile ? "Enregistrement…" : "Enregistrer"}
              </Text>
            </TouchableOpacity>
          </SectionCard>

          {/* Password section */}
          <SectionCard title="Modifier le mot de passe" icon="lock-closed-outline">
            <Field
              label="Ancien mot de passe"
              value={passwords.old_password}
              onChangeText={(t) => setPasswords((p) => ({ ...p, old_password: t }))}
              secureTextEntry
            />
            <Field
              label="Nouveau mot de passe"
              value={passwords.new_password}
              onChangeText={(t) => setPasswords((p) => ({ ...p, new_password: t }))}
              secureTextEntry
            />
            <Field
              label="Confirmer le mot de passe"
              value={passwords.confirm_password}
              onChangeText={(t) => setPasswords((p) => ({ ...p, confirm_password: t }))}
              secureTextEntry
            />

            <TouchableOpacity
              onPress={handleSavePassword}
              disabled={savingPassword}
              style={{
                backgroundColor: savingPassword ? "#48474C" : "#1F1F25",
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: "center",
                marginTop: 4,
                borderWidth: 1,
                borderColor: "#FF915A40",
              }}
            >
              <Text style={{ color: savingPassword ? "#ACAAB0" : "#FF915A", fontWeight: "700", fontSize: 15 }}>
                {savingPassword ? "Enregistrement…" : "Changer le mot de passe"}
              </Text>
            </TouchableOpacity>
          </SectionCard>

          {/* Logout */}
          <TouchableOpacity
            onPress={() => {
              Alert.alert("Déconnexion", "Voulez-vous vous déconnecter ?", [
                { text: "Annuler", style: "cancel" },
                { text: "Déconnecter", style: "destructive", onPress: logout },
              ]);
            }}
            style={{
              backgroundColor: "#FF735120",
              borderRadius: 14,
              paddingVertical: 14,
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#FF735140",
            }}
          >
            <Text style={{ color: "#FF7351", fontWeight: "700", fontSize: 15 }}>Se déconnecter</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
