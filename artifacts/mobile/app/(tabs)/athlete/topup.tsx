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

const OFFER_TITLES: Record<OfferType, string> = {
  abonnement: "Renouveler abonnement",
  pack: "Racheter un pack",
  seance: "Seance a l unite",
};

const OFFER_DESCRIPTIONS: Record<OfferType, string> = {
  abonnement: "+30 jours cumules",
  pack: "+10 seances",
  seance: "+1 seance",
};

const OFFER_ICONS: Record<OfferType, React.ComponentProps<typeof Ionicons>["name"]> = {
  seance: "barbell-outline",
  pack: "layers-outline",
  abonnement: "calendar-outline",
};

const TOPUP_OPTIONS: OfferType[] = ["abonnement", "pack", "seance"];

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

  const activeContract = athlete?.contrat?.valide ? athlete.contrat : null;
  const activeContractType = activeContract?.type ?? null;
  const activeContractExpiration = activeContract?.date_expiration
    ? new Date(activeContract.date_expiration).toLocaleDateString("fr-FR")
    : null;
  const coachPaymentsReady = Boolean(athlete?.coach_stripe_onboarding_complete);

  const contractLockMessage = activeContractType === "ABONNEMENT"
    ? `Abonnement actif jusqu'au ${activeContractExpiration ?? "-"}. Les achats par seance seront disponibles apres cette date.`
    : activeContractType
      ? "Vous avez des seances actives. L'abonnement sera disponible quand elles seront terminees."
      : "";

  const isOfferBlocked = useCallback(
    (offerType: OfferType) => {
      if (!activeContractType) return false;
      if (activeContractType === "ABONNEMENT") return offerType !== "abonnement";
      return offerType === "abonnement";
    },
    [activeContractType]
  );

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

  const offerPrices = useMemo(
    () => athlete?.coach_offres_tarifs ?? coach?.tarifs ?? {},
    [athlete?.coach_offres_tarifs, coach?.tarifs]
  );

  const handlePurchase = useCallback(
    async (offerType: OfferType) => {
      setError(null);
      setSuccess(null);
      setIsPaying(offerType);
      try {
        const { client_secret } = await createAthleteTopUpIntent(offerType);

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
        const confirmation = await confirmAthleteTopUp(paymentIntentId);
        await refreshProfile();
        if (confirmation.contrat?.type === "ABONNEMENT") {
          const expiration = confirmation.contrat.date_expiration
            ? new Date(confirmation.contrat.date_expiration).toLocaleDateString("fr-FR")
            : "-";
          setSuccess(`Paiement confirme. Abonnement valide jusqu'au ${expiration}.`);
        } else {
          setSuccess(`Paiement confirme. Solde : ${confirmation.seances_restantes} seance(s).`);
        }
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
            Solde actuel
          </Text>
          <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 28, marginTop: 6 }}>
            {activeContractType === "ABONNEMENT"
              ? `Jusqu'au ${activeContractExpiration ?? "-"}`
              : `${athlete?.seances_restantes ?? 0} seance(s)`}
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

            {!coachPaymentsReady ? (
              <View style={{ marginBottom: 12, backgroundColor: "rgba(239,68,68,0.12)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(239,68,68,0.4)" }}>
                <Text style={{ color: "#FCA5A5", fontSize: 12, fontWeight: "700" }}>
                  Paiement indisponible pour ce coach.
                </Text>
              </View>
            ) : null}

            {contractLockMessage ? (
              <View style={{ marginBottom: 12, backgroundColor: "rgba(59,130,246,0.12)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(59,130,246,0.35)" }}>
                <Text style={{ color: "#93C5FD", fontSize: 12, fontWeight: "700" }}>
                  {contractLockMessage}
                </Text>
              </View>
            ) : null}

            {TOPUP_OPTIONS.map((type) => {
              const price = Number(offerPrices[type] ?? 0);
              const blockedByContract = isOfferBlocked(type);
              const disabled = !coachPaymentsReady || !price || isPaying !== null || blockedByContract;
              return (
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
                        {OFFER_TITLES[type]}
                      </Text>
                      <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
                        {OFFER_DESCRIPTIONS[type]}
                      </Text>
                      <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 18, marginTop: 8 }}>
                        {price > 0 ? `${price.toFixed(2)} EUR` : "Indisponible"}
                      </Text>
                      <Text style={{ color: blockedByContract ? "#F59E0B" : "#6B7280", fontSize: 10, fontWeight: "800", textTransform: "uppercase", marginTop: 4 }}>
                        {blockedByContract ? "Bloque par contrat actif" : isPaying === type ? "Paiement..." : "Payer maintenant"}
                      </Text>
                    </View>
                    
                    <Pressable
                      onPress={() => void handlePurchase(type)}
                      disabled={disabled}
                      style={{
                        backgroundColor: "#FF6B00",
                        borderRadius: 10,
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        opacity: disabled ? 0.45 : 1,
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
              );
            })}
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
