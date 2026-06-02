import { Ionicons } from "@expo/vector-icons";
import { useStripe } from "@stripe/stripe-react-native";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { fetchCoachById } from "@/lib/marketplace-api";
import type { AthleteProfile, CoachCard, OfferType } from "@/lib/types";
import {
  confirmAthleteTopUp,
  createAthleteTopUpIntent,
} from "@/lib/stripe-api";

const OFFER_LABELS: Record<OfferType, string> = {
  seance: "Seance unique",
  pack: "Pack 10 seances",
  abonnement: "Abonnement mensuel",
};

const OFFER_ICONS: Record<OfferType, React.ComponentProps<typeof Ionicons>["name"]> = {
  seance: "barbell-outline",
  pack: "layers-outline",
  abonnement: "calendar-outline",
};

function extractPaymentIntentId(clientSecret: string) {
  const idx = clientSecret.indexOf("_secret");
  return idx > 0 ? clientSecret.slice(0, idx) : clientSecret;
}

export default function AthleteTopUpScreen() {
  const { profile, refreshProfile } = useAuth();
  const athlete = profile as AthleteProfile | null;
  const coachId = athlete?.coach ?? null;

  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [coach, setCoach] = useState<CoachCard | null>(null);
  const [loadingCoach, setLoadingCoach] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState<OfferType | null>(null);

  useEffect(() => {
    let isMounted = true;
    setLoadingCoach(true);
    setError(null);
    setSuccess(null);

    if (!coachId) {
      setLoadingCoach(false);
      return;
    }

    fetchCoachById(coachId)
      .then((data) => {
        if (isMounted) setCoach(data);
      })
      .catch(() => {
        if (isMounted) setCoach(null);
      })
      .finally(() => {
        if (isMounted) setLoadingCoach(false);
      });

    return () => {
      isMounted = false;
    };
  }, [coachId]);

  const offers = useMemo(() => {
    if (!coach?.tarifs) return [] as OfferType[];
    return (Object.keys(OFFER_LABELS) as OfferType[]).filter(
      (type) => coach.tarifs[type] != null
    );
  }, [coach]);

  const handlePurchase = useCallback(
    async (offerType: OfferType) => {
      setError(null);
      setSuccess(null);
      setIsPaying(offerType);
      try {
        const { client_secret, offer } = await createAthleteTopUpIntent(offerType);

        const { error: initError } = await initPaymentSheet({
          paymentIntentClientSecret: client_secret,
          merchantDisplayName: "ATHLO",
          returnURL: "athlo://stripe-redirect",
        });
        if (initError) {
          throw new Error(initError.message);
        }

        const { error: presentError } = await presentPaymentSheet();
        if (presentError) {
          if (presentError.code !== "Canceled") {
            throw new Error(presentError.message);
          }
          return;
        }

        const paymentIntentId = extractPaymentIntentId(client_secret);
        await confirmAthleteTopUp(paymentIntentId);
        await refreshProfile();
        setSuccess(`Paiement confirme : ${offer.label}`);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Paiement impossible."
        );
      } finally {
        setIsPaying(null);
      }
    },
    [initPaymentSheet, presentPaymentSheet, refreshProfile]
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 12,
          gap: 12,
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
            Renouveler
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
            Seances et abonnements
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: "#111111",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#1E1E1E",
            padding: 16,
            marginBottom: 16,
          }}
        >
          <Text style={{ color: "#6B7280", fontSize: 11, textTransform: "uppercase" }}>
            Seances restantes
          </Text>
          <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 28, marginTop: 6 }}>
            {athlete?.seances_restantes ?? "—"}
          </Text>
        </View>

        {loadingCoach ? (
          <View style={{ alignItems: "center", paddingTop: 30 }}>
            <ActivityIndicator color="#FF6B00" size="large" />
          </View>
        ) : !coach ? (
          <View style={{ alignItems: "center", paddingTop: 30 }}>
            <Ionicons name="alert-circle-outline" size={36} color="#2D2D2D" />
            <Text style={{ color: "#9CA3AF", marginTop: 12, textAlign: "center" }}>
              Impossible de charger votre coach.
            </Text>
          </View>
        ) : (
          <>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#111111",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: "#1E1E1E",
                paddingHorizontal: 16,
                paddingVertical: 12,
                marginBottom: 20,
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: "rgba(255,107,0,0.15)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 16 }}>
                  {(coach.prenom[0] ?? "").toUpperCase()}
                  {(coach.nom[0] ?? "").toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>
                  {coach.full_name}
                </Text>
                <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
                  {coach.specialites[0] ? `${coach.specialites[0]} · ` : ""}{coach.ville}
                </Text>
              </View>
            </View>

            {offers.length === 0 ? (
              <View style={{ alignItems: "center", paddingTop: 20 }}>
                <Text style={{ color: "#9CA3AF", textAlign: "center" }}>
                  Aucune offre disponible pour le moment.
                </Text>
              </View>
            ) : (
              offers.map((type) => (
                <View
                  key={type}
                  style={{
                    backgroundColor: "#111111",
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: "#1E1E1E",
                    padding: 16,
                    marginBottom: 12,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: "#1A1A1A",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name={OFFER_ICONS[type]} size={22} color="#FF6B00" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>
                        {OFFER_LABELS[type]}
                      </Text>
                      <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
                        {coach.tarifs[type]} €
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => void handlePurchase(type)}
                      disabled={isPaying !== null}
                      style={{
                        backgroundColor: "#FF6B00",
                        borderRadius: 10,
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        opacity: isPaying !== null ? 0.6 : 1,
                      }}
                    >
                      {isPaying === type ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={{ color: "#fff", fontSize: 12, fontWeight: "900" }}>
                          Acheter
                        </Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {error ? (
          <View style={{ marginTop: 12, backgroundColor: "rgba(239,68,68,0.12)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(239,68,68,0.4)" }}>
            <Text style={{ color: "#FCA5A5", fontSize: 12 }}>{error}</Text>
          </View>
        ) : null}

        {success ? (
          <View style={{ marginTop: 12, backgroundColor: "rgba(34,197,94,0.12)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(34,197,94,0.4)" }}>
            <Text style={{ color: "#86EFAC", fontSize: 12 }}>{success}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
