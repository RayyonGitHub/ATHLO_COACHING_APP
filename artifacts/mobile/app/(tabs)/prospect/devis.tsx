import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { submitDevis } from "@/lib/marketplace-api";

// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------

const fieldStyle = {
  backgroundColor: "#111111",
  borderWidth: 1,
  borderColor: "#1E1E1E",
  borderRadius: 12,
  paddingHorizontal: 14,
  paddingVertical: 13,
  color: "#fff",
  fontSize: 14,
} as const;

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text
      style={{
        color: "#6B7280",
        fontSize: 11,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 0.6,
        marginBottom: 8,
      }}
    >
      {label}
      {required && <Text style={{ color: "#FF6B00" }}> *</Text>}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// Budget options
// ---------------------------------------------------------------------------

const BUDGET_OPTIONS = [
  "Moins de 50€/mois",
  "50€ – 100€/mois",
  "100€ – 200€/mois",
  "Plus de 200€/mois",
];

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function DevisScreen() {
  const { coachId } = useLocalSearchParams<{ coachId: string }>();
  const { user } = useAuth();

  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [telephone, setTelephone] = useState("");
  const [objectif, setObjectif] = useState("");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!prenom.trim() || !nom.trim() || !email.trim()) {
      setError("Le prénom, le nom et l'email sont requis.");
      return;
    }
    if (!coachId) {
      setError("Coach introuvable.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await submitDevis({
        coach_id: Number(coachId),
        prenom: prenom.trim(),
        nom: nom.trim(),
        email: email.trim(),
        telephone: telephone.trim() || undefined,
        objectifSportif: objectif.trim() || undefined,
        budget: budget || undefined,
        message: message.trim() || undefined,
      });
      setSubmitted(true);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur lors de l'envoi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Success state
  // ---------------------------------------------------------------------------

  if (submitted) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
        <View style={{ alignItems: "center", justifyContent: "center", flex: 1, paddingHorizontal: 32 }}>
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: "rgba(255,107,0,0.12)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 24,
            }}
          >
            <Ionicons name="paper-plane" size={40} color="#FF6B00" />
          </View>

          <Text
            style={{
              color: "#fff",
              fontWeight: "900",
              fontStyle: "italic",
              textTransform: "uppercase",
              fontSize: 24,
              textAlign: "center",
              letterSpacing: -0.5,
              marginBottom: 12,
            }}
          >
            Demande envoyée !
          </Text>

          <Text
            style={{
              color: "#9CA3AF",
              fontSize: 14,
              textAlign: "center",
              lineHeight: 22,
              marginBottom: 36,
            }}
          >
            Votre demande de devis a bien été transmise. Le coach vous contactera prochainement à l'adresse{" "}
            <Text style={{ color: "#FF6B00", fontWeight: "600" }}>{email}</Text>.
          </Text>

          <Pressable
            onPress={() => router.back()}
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 14,
              paddingVertical: 14,
              paddingHorizontal: 32,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Ionicons name="search-outline" size={16} color="#fff" />
            <Text
              style={{
                color: "#fff",
                fontWeight: "900",
                fontSize: 14,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Retour aux coachs
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------------------------
  // Form
  // ---------------------------------------------------------------------------

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 12,
          gap: 14,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: "#fff",
              fontWeight: "900",
              fontStyle: "italic",
              textTransform: "uppercase",
              letterSpacing: -0.5,
              fontSize: 22,
            }}
          >
            DEMANDER UN DEVIS
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
            Gratuit · Sans engagement
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 60, paddingTop: 8 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Info banner */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              backgroundColor: "rgba(255,107,0,0.07)",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: "rgba(255,107,0,0.15)",
              padding: 12,
              marginBottom: 24,
              gap: 10,
            }}
          >
            <Ionicons name="information-circle-outline" size={18} color="#FF6B00" style={{ marginTop: 1 }} />
            <Text style={{ color: "#9CA3AF", fontSize: 12, lineHeight: 18, flex: 1 }}>
              Remplissez ce formulaire et le coach vous répondra directement. Aucun paiement requis.
            </Text>
          </View>

          {/* Coordonnées */}
          <Text
            style={{
              color: "#6B7280",
              fontSize: 11,
              fontWeight: "700",
              textTransform: "uppercase",
              letterSpacing: 0.8,
              marginBottom: 14,
            }}
          >
            Vos coordonnées
          </Text>

          <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <FieldLabel label="Prénom" required />
              <TextInput
                value={prenom}
                onChangeText={setPrenom}
                placeholder="Jean"
                placeholderTextColor="#4B5563"
                style={fieldStyle}
                autoCapitalize="words"
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldLabel label="Nom" required />
              <TextInput
                value={nom}
                onChangeText={setNom}
                placeholder="Dupont"
                placeholderTextColor="#4B5563"
                style={fieldStyle}
                autoCapitalize="words"
              />
            </View>
          </View>

          <View style={{ marginBottom: 14 }}>
            <FieldLabel label="Email" required />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="jean.dupont@email.com"
              placeholderTextColor="#4B5563"
              style={fieldStyle}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={{ marginBottom: 24 }}>
            <FieldLabel label="Téléphone" />
            <TextInput
              value={telephone}
              onChangeText={setTelephone}
              placeholder="+33 6 00 00 00 00"
              placeholderTextColor="#4B5563"
              style={fieldStyle}
              keyboardType="phone-pad"
            />
          </View>

          {/* Besoins */}
          <Text
            style={{
              color: "#6B7280",
              fontSize: 11,
              fontWeight: "700",
              textTransform: "uppercase",
              letterSpacing: 0.8,
              marginBottom: 14,
            }}
          >
            Vos besoins
          </Text>

          <View style={{ marginBottom: 14 }}>
            <FieldLabel label="Objectif sportif" />
            <TextInput
              value={objectif}
              onChangeText={setObjectif}
              placeholder="Ex : perdre du poids, courir un marathon…"
              placeholderTextColor="#4B5563"
              style={[fieldStyle, { height: 72, textAlignVertical: "top" }]}
              multiline
            />
          </View>

          {/* Budget pills */}
          <View style={{ marginBottom: 14 }}>
            <FieldLabel label="Budget mensuel" />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {BUDGET_OPTIONS.map((b) => {
                const active = budget === b;
                return (
                  <Pressable
                    key={b}
                    onPress={() => setBudget(active ? "" : b)}
                    style={{
                      borderRadius: 999,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      backgroundColor: active ? "#FF6B00" : "#111111",
                      borderWidth: 1,
                      borderColor: active ? "#FF6B00" : "#1E1E1E",
                    }}
                  >
                    <Text
                      style={{
                        color: active ? "#fff" : "#6B7280",
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {b}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ marginBottom: 28 }}>
            <FieldLabel label="Message (optionnel)" />
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Parlez-nous de votre situation, vos disponibilités, vos questions…"
              placeholderTextColor="#4B5563"
              style={[fieldStyle, { height: 96, textAlignVertical: "top" }]}
              multiline
            />
          </View>

          {/* Error */}
          {error ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "rgba(239,68,68,0.1)",
                borderRadius: 10,
                padding: 12,
                marginBottom: 16,
                gap: 8,
              }}
            >
              <Ionicons name="alert-circle-outline" size={16} color="#EF4444" />
              <Text style={{ color: "#EF4444", fontSize: 13, flex: 1 }}>{error}</Text>
            </View>
          ) : null}

          {/* Submit */}
          <Pressable
            onPress={handleSubmit}
            disabled={isSubmitting}
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: "center",
              flexDirection: "row",
              justifyContent: "center",
              gap: 8,
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="paper-plane-outline" size={16} color="#fff" />
                <Text
                  style={{
                    color: "#fff",
                    fontWeight: "900",
                    fontSize: 14,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}
                >
                  Envoyer ma demande
                </Text>
              </>
            )}
          </Pressable>

          <Text
            style={{
              color: "#4B5563",
              fontSize: 11,
              textAlign: "center",
              marginTop: 14,
              lineHeight: 17,
            }}
          >
            En soumettant ce formulaire, vous acceptez que vos données soient transmises au coach concerné.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
