import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchCoachById } from "@/lib/marketplace-api";
import type { CoachCard, OfferType } from "@/lib/types";

// Web fallback — Stripe React Native is not available on web.
// Shows the coach's offers so the user can see what's available, then
// prompts them to use the mobile app to complete the payment.

const OFFER_INFO: Record<OfferType, { label: string; subtitle: string; features: string[]; icon: React.ComponentProps<typeof Ionicons>["name"]; tag?: string }> = {
  seance: {
    label: "Séance individuelle",
    subtitle: "Idéal pour commencer ou tester",
    features: ["1 session de 60 min avec votre coach", "Programme adapté à vos objectifs", "Bilan et retours en temps réel"],
    icon: "barbell-outline",
  },
  pack: {
    label: "Pack 10 séances",
    subtitle: "Le meilleur rapport qualité-prix",
    features: ["10 sessions individuelles", "Tarif réduit par rapport à l'unité", "Suivi de progression", "Planning hebdomadaire personnalisé"],
    icon: "layers-outline",
    tag: "POPULAIRE",
  },
  abonnement: {
    label: "Abonnement mensuel",
    subtitle: "Pour progresser sans limite",
    features: ["Séances illimitées sur le mois", "Programme d'entraînement sur mesure", "Suivi nutritionnel inclus", "Messagerie directe avec votre coach"],
    icon: "calendar-outline",
    tag: "COMPLET",
  },
};

function getCoachTarifs(coach?: CoachCard | null): CoachCard["tarifs"] {
  return coach?.tarifs ?? (coach as (CoachCard & { offres_tarifs?: CoachCard["tarifs"] }) | null)?.offres_tarifs ?? {};
}

interface Props {
  coachId: string | undefined;
}

export default function CheckoutFlow({ coachId }: Props) {
  const [coach, setCoach] = useState<CoachCard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!coachId) { setLoading(false); return; }
    fetchCoachById(Number(coachId))
      .then((c) => setCoach(c))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [coachId]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const tarifs = getCoachTarifs(coach);
  const availableOffers = (["seance", "pack", "abonnement"] as OfferType[]).filter(
    (t) => tarifs[t] != null,
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 24, paddingTop: 20, paddingBottom: 16, gap: 14 }}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontWeight: "900", fontStyle: "italic", textTransform: "uppercase", letterSpacing: -0.5, fontSize: 22 }}>
            OFFRES
          </Text>
          {coach && (
            <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
              {coach.full_name}
            </Text>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        {/* Coach card */}
        {coach && (
          <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#111111", borderRadius: 14, borderWidth: 1, borderColor: "#1E1E1E", paddingHorizontal: 16, paddingVertical: 12, marginBottom: 24, gap: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,107,0,0.15)", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 16 }}>
                {(coach.prenom[0] ?? "").toUpperCase()}{(coach.nom[0] ?? "").toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>{coach.full_name}</Text>
              <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
                {coach.specialites[0] ? `${coach.specialites[0]} · ` : ""}{coach.ville}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              <Ionicons name="star" size={12} color="#FF6B00" />
              <Text style={{ color: "#FF6B00", fontWeight: "700", fontSize: 13 }}>{coach.note.toFixed(1)}</Text>
            </View>
          </View>
        )}

        {/* Offers */}
        {availableOffers.map((type) => {
          const info = OFFER_INFO[type];
          const price = tarifs[type];
          return (
            <View
              key={type}
              style={{ backgroundColor: "#111111", borderRadius: 16, borderWidth: 1, borderColor: "#1E1E1E", padding: 16, marginBottom: 12 }}
            >
              <View style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                  <Ionicons name={info.icon} size={22} color="#FF6B00" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 3 }}>
                    <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>{info.label}</Text>
                    {info.tag && (
                      <View style={{ backgroundColor: "#2D2D2D", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                        <Text style={{ color: "#FF6B00", fontSize: 9, fontWeight: "900", letterSpacing: 0.5 }}>{info.tag}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={{ color: "#6B7280", fontSize: 12 }}>{info.subtitle}</Text>
                </View>
                <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 20, marginLeft: 8 }}>
                  {price}€
                </Text>
              </View>
              <View style={{ gap: 6 }}>
                {info.features.map((feat, i) => (
                  <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="checkmark-circle-outline" size={14} color="#374151" />
                    <Text style={{ color: "#6B7280", fontSize: 12, flex: 1 }}>{feat}</Text>
                  </View>
                ))}
              </View>
            </View>
          );
        })}

        {/* Mobile payment prompt */}
        <View style={{ backgroundColor: "rgba(255,107,0,0.07)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,107,0,0.15)", padding: 20, marginTop: 8, alignItems: "center", gap: 12 }}>
          <Ionicons name="phone-portrait-outline" size={32} color="#FF6B00" />
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15, textAlign: "center" }}>
            Paiement disponible sur mobile
          </Text>
          <Text style={{ color: "#9CA3AF", fontSize: 13, textAlign: "center", lineHeight: 20 }}>
            Téléchargez l'application pour payer directement et accéder à votre espace athlète.
          </Text>
        </View>

        <Pressable onPress={() => router.back()} hitSlop={8} style={{ marginTop: 20, alignItems: "center" }}>
          <Text style={{ color: "#6B7280", fontSize: 13 }}>← Retour aux coachs</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
