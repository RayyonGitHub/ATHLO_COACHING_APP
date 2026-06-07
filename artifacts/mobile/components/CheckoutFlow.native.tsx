import { CardField, useStripe } from "@stripe/stripe-react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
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
import { getCoachTarifs } from "@/lib/coach-tarifs";
import {
  activateAthlete,
  createCheckoutIntent,
  fetchCoachById,
} from "@/lib/marketplace-api";
import type { CoachCard, OfferType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Offer definitions — generic but meaningful fixed descriptions
// ---------------------------------------------------------------------------

interface OfferInfo {
  label: string;
  subtitle: string;
  features: string[];
  icon: React.ComponentProps<typeof Ionicons>["name"];
  tag?: string;
}

const OFFER_INFO: Record<OfferType, OfferInfo> = {
  seance: {
    label: "Séance individuelle",
    subtitle: "Idéal pour commencer ou tester",
    features: [
      "1 session de 60 min avec votre coach",
      "Programme adapté à vos objectifs",
      "Bilan et retours en temps réel",
    ],
    icon: "barbell-outline",
  },
  pack: {
    label: "Pack 10 séances",
    subtitle: "Le meilleur rapport qualité-prix",
    features: [
      "10 sessions individuelles",
      "Tarif réduit par rapport à l'unité",
      "Suivi de progression entre chaque séance",
      "Planning hebdomadaire personnalisé",
    ],
    icon: "layers-outline",
    tag: "POPULAIRE",
  },
  abonnement: {
    label: "Abonnement mensuel",
    subtitle: "Pour progresser sans limite",
    features: [
      "Séances illimitées sur le mois",
      "Programme d'entraînement sur mesure",
      "Suivi nutritionnel inclus",
      "Messagerie directe avec votre coach",
    ],
    icon: "calendar-outline",
    tag: "COMPLET",
  },
};

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StepBar({ step, total }: { step: number; total: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, paddingHorizontal: 24, marginBottom: 28 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: 3,
            borderRadius: 2,
            backgroundColor: i < step ? "#FF6B00" : "#1E1E1E",
          }}
        />
      ))}
    </View>
  );
}

function CoachSummary({ coach }: { coach: CoachCard }) {
  return (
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
        marginBottom: 24,
        gap: 12,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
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
      <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
        <Ionicons name="star" size={12} color="#FF6B00" />
        <Text style={{ color: "#FF6B00", fontWeight: "700", fontSize: 13 }}>
          {coach.note.toFixed(1)}
        </Text>
      </View>
    </View>
  );
}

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

function OfferCard({
  type,
  info,
  price,
  selected,
  onPress,
}: {
  type: OfferType;
  info: OfferInfo;
  price?: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: selected ? "rgba(255,107,0,0.08)" : "#111111",
        borderRadius: 16,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? "#FF6B00" : "#1E1E1E",
        padding: 16,
        marginBottom: 12,
      }}
    >
      {/* Header row */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 12 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: selected ? "rgba(255,107,0,0.2)" : "#1A1A1A",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <Ionicons name={info.icon} size={22} color={selected ? "#FF6B00" : "#6B7280"} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 3 }}>
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>{info.label}</Text>
            {info.tag && (
              <View
                style={{
                  backgroundColor: selected ? "#FF6B00" : "#2D2D2D",
                  borderRadius: 4,
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 9, fontWeight: "900", letterSpacing: 0.5 }}>
                  {info.tag}
                </Text>
              </View>
            )}
          </View>
          <Text style={{ color: "#6B7280", fontSize: 12 }}>{info.subtitle}</Text>
        </View>
        <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 18, marginLeft: 8 }}>
          {price != null ? `${price}€` : "–"}
        </Text>
      </View>

      {/* Features list */}
      <View style={{ gap: 6 }}>
        {info.features.map((feat, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons
              name={selected ? "checkmark-circle" : "checkmark-circle-outline"}
              size={14}
              color={selected ? "#FF6B00" : "#374151"}
            />
            <Text style={{ color: selected ? "#D1D5DB" : "#6B7280", fontSize: 12, flex: 1 }}>
              {feat}
            </Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface Props {
  coachId: string | undefined;
}

export default function CheckoutFlow({ coachId }: Props) {
  const { confirmPayment } = useStripe();
  const { loginWithTokens } = useAuth();

  const [coach, setCoach] = useState<CoachCard | null>(null);
  const [loadingCoach, setLoadingCoach] = useState(true);

  // step: 1=offer, 2=payment, 3=profile, 4=success
  const [step, setStep] = useState(1);

  // Step 1
  const [offerType, setOfferType] = useState<OfferType | null>(null);

  // Step 2
  const [clientSecret, setClientSecret] = useState("");
  const [checkoutToken, setCheckoutToken] = useState("");
  const [offerLabel, setOfferLabel] = useState("");
  const [offerPrice, setOfferPrice] = useState(0);
  const [cardComplete, setCardComplete] = useState(false);

  // Step 4 — deferred login (avoids race between loginWithTokens redirect and setStep(4))
  const [pendingActivation, setPendingActivation] = useState<{
    token: string;
    refresh: string;
    user: { id: number; email: string; name: string; role: "athlete" };
  } | null>(null);

  // Step 3
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [objectifs, setObjectifs] = useState("");
  const [typeEntrainement, setTypeEntrainement] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!coachId) return;
    fetchCoachById(Number(coachId))
      .then((c) => {
        setCoach(c);
        // Pre-select the first available offer
        if (c) {
          const tarifs = getCoachTarifs(c);
          const first = (["seance", "pack", "abonnement"] as OfferType[]).find(
            (t) => tarifs[t] != null,
          );
          if (first) setOfferType(first);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingCoach(false));
  }, [coachId]);

  // --------------------------------------------------------------------------
  // Step 1 → Step 2: create payment intent
  // --------------------------------------------------------------------------

  const handleSelectOffer = async () => {
    if (!coachId || !offerType) return;
    setError(null);
    setIsLoading(true);
    try {
      const result = await createCheckoutIntent(Number(coachId), offerType);
      setClientSecret(result.client_secret);
      setCheckoutToken(result.checkout_token);
      setOfferLabel(result.offer.label);
      setOfferPrice(result.offer.price);
      setStep(2);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur lors de la création du paiement.");
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Step 2 → Step 3: confirm payment
  // --------------------------------------------------------------------------

  const handleConfirmPayment = async () => {
    if (!clientSecret) return;
    setError(null);
    setIsLoading(true);
    try {
      const { error: stripeError } = await confirmPayment(clientSecret, {
        paymentMethodType: "Card",
        returnURL: "athlo://stripe-redirect",
      });
      if (stripeError) {
        setError(stripeError.message ?? "Le paiement a échoué.");
        setIsLoading(false);
        return;
      }
      setStep(3);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur lors du paiement.");
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Step 3 → Step 4: activate athlete
  // --------------------------------------------------------------------------

  const handleActivate = async () => {
    if (!prenom.trim() || !nom.trim()) {
      setError("Le prénom et le nom sont requis.");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const result = await activateAthlete({
        checkout_token: checkoutToken,
        prenom: prenom.trim(),
        nom: nom.trim(),
        telephone: telephone.trim() || undefined,
        objectifs_sportifs: objectifs.trim() || undefined,
        type_entrainement: typeEntrainement.trim() || undefined,
        consentement_rgpd: true,
      });
      // Store tokens WITHOUT calling loginWithTokens yet — calling it here would
      // trigger RootNavigator's redirect before setStep(4) renders, crashing on
      // Android (new arch treats state updates on unmounted components as hard errors).
      setPendingActivation({
        token: result.token,
        refresh: result.refresh,
        user: { id: result.user.id, email: result.user.email, name: result.user.name, role: "athlete" },
      });
      setStep(4);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur lors de l'activation.");
    } finally {
      setIsLoading(false);
    }
  };

  const fieldStyle = {
    backgroundColor: "#111111",
    borderWidth: 1,
    borderColor: "#1E1E1E",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: "#fff" as const,
    fontSize: 14,
  };

  // --------------------------------------------------------------------------
  // Loading
  // --------------------------------------------------------------------------

  if (loadingCoach) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      </SafeAreaView>
    );
  }

  // --------------------------------------------------------------------------
  // Success
  // --------------------------------------------------------------------------

  if (step === 4) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}>
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: "rgba(255,107,0,0.12)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 28,
            }}
          >
            <Ionicons name="checkmark-circle" size={52} color="#FF6B00" />
          </View>
          <Text
            style={{
              color: "#fff",
              fontWeight: "900",
              fontStyle: "italic",
              textTransform: "uppercase",
              fontSize: 26,
              textAlign: "center",
              letterSpacing: -0.5,
              marginBottom: 14,
            }}
          >
            Bienvenue !
          </Text>
          <Text style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center", lineHeight: 22, marginBottom: 40 }}>
            Votre compte athlète est activé. Vous pouvez maintenant accéder à votre espace personnel.
          </Text>
          <Pressable
            onPress={async () => {
              if (pendingActivation) {
                await loginWithTokens(
                  pendingActivation.token,
                  pendingActivation.refresh,
                  pendingActivation.user,
                );
                // RootNavigator handles the redirect to /(tabs)/athlete
                // via its role-change effect — calling router.replace here too
                // would fire on an already-unmounted component and crash on
                // Android new architecture.
              }
            }}
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 14,
              paddingVertical: 15,
              paddingHorizontal: 36,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Ionicons name="arrow-forward" size={16} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Mon espace athlète
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // --------------------------------------------------------------------------
  // Main flow
  // --------------------------------------------------------------------------

  const STEP_TITLES = ["CHOISIR UNE OFFRE", "PAIEMENT", "MON PROFIL"];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 16,
          gap: 14,
        }}
      >
        <Pressable
          onPress={() => (step > 1 ? setStep((s) => s - 1) : router.back())}
          hitSlop={12}
        >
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
            {STEP_TITLES[step - 1]}
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
            Étape {step} sur 3
          </Text>
        </View>
        {step === 2 && <Ionicons name="lock-closed-outline" size={18} color="#6B7280" />}
      </View>

      <StepBar step={step} total={3} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 60 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {coach && <CoachSummary coach={coach} />}

          {/* ============================================================== */}
          {/* STEP 1 — Choose offer                                           */}
          {/* ============================================================== */}
          {step === 1 && (
            <>
              {(["seance", "pack", "abonnement"] as OfferType[]).map((type) => {
                const price = getCoachTarifs(coach)[type];
                if (price == null) return null;
                return (
                  <OfferCard
                    key={type}
                    type={type}
                    info={OFFER_INFO[type]}
                    price={price}
                    selected={offerType === type}
                    onPress={() => setOfferType(type)}
                  />
                );
              })}

              {error && <ErrorBanner message={error} />}

              <Pressable
                onPress={handleSelectOffer}
                disabled={isLoading || !offerType}
                style={{
                  backgroundColor: "#FF6B00",
                  borderRadius: 14,
                  paddingVertical: 16,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                  marginTop: 8,
                  opacity: isLoading || !offerType ? 0.5 : 1,
                }}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      Continuer vers le paiement
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color="#fff" />
                  </>
                )}
              </Pressable>
            </>
          )}

          {/* ============================================================== */}
          {/* STEP 2 — Payment                                               */}
          {/* ============================================================== */}
          {step === 2 && (
            <>
              {/* Selected offer recap */}
              <View
                style={{
                  backgroundColor: "#111111",
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: "#1E1E1E",
                  padding: 16,
                  marginBottom: 24,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <View>
                  <Text style={{ color: "#6B7280", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Offre sélectionnée
                  </Text>
                  <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15, marginTop: 4 }}>
                    {offerLabel}
                  </Text>
                </View>
                <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 24 }}>
                  {offerPrice}€
                </Text>
              </View>

              <FieldLabel label="Informations de carte" required />
              <CardField
                postalCodeEnabled={false}
                onCardChange={(details) => setCardComplete(details.complete)}
                style={{ width: "100%", height: 52, marginBottom: 24 }}
                cardStyle={{
                  backgroundColor: "#111111",
                  textColor: "#fff",
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#1E1E1E",
                  placeholderColor: "#4B5563",
                }}
              />

              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 24 }}>
                <Ionicons name="shield-checkmark-outline" size={14} color="#6B7280" />
                <Text style={{ color: "#6B7280", fontSize: 12, flex: 1 }}>
                  Paiement sécurisé par Stripe. Vos données bancaires ne sont jamais stockées.
                </Text>
              </View>

              {error && <ErrorBanner message={error} />}

              <Pressable
                onPress={handleConfirmPayment}
                disabled={isLoading || !cardComplete}
                style={{
                  backgroundColor: "#FF6B00",
                  borderRadius: 14,
                  paddingVertical: 16,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                  opacity: isLoading || !cardComplete ? 0.5 : 1,
                }}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="lock-closed" size={15} color="#fff" />
                    <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      Payer {offerPrice}€
                    </Text>
                  </>
                )}
              </Pressable>
            </>
          )}

          {/* ============================================================== */}
          {/* STEP 3 — Athlete profile                                        */}
          {/* ============================================================== */}
          {step === 3 && (
            <>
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
                <Ionicons name="checkmark-circle" size={18} color="#FF6B00" style={{ marginTop: 1 }} />
                <Text style={{ color: "#9CA3AF", fontSize: 12, lineHeight: 18, flex: 1 }}>
                  Paiement validé ! Complétez votre profil pour activer votre compte athlète.
                </Text>
              </View>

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

              <View style={{ marginBottom: 14 }}>
                <FieldLabel label="Objectifs sportifs" />
                <TextInput
                  value={objectifs}
                  onChangeText={setObjectifs}
                  placeholder="Ex : perdre du poids, courir un marathon…"
                  placeholderTextColor="#4B5563"
                  style={[fieldStyle, { height: 80, textAlignVertical: "top" }]}
                  multiline
                />
              </View>

              <View style={{ marginBottom: 28 }}>
                <FieldLabel label="Type d'entraînement préféré" />
                <TextInput
                  value={typeEntrainement}
                  onChangeText={setTypeEntrainement}
                  placeholder="Ex : musculation, course, yoga…"
                  placeholderTextColor="#4B5563"
                  style={fieldStyle}
                />
              </View>

              {error && <ErrorBanner message={error} />}

              <Pressable
                onPress={handleActivate}
                disabled={isLoading}
                style={{
                  backgroundColor: "#FF6B00",
                  borderRadius: 14,
                  paddingVertical: 16,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                  opacity: isLoading ? 0.7 : 1,
                }}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="person-add-outline" size={16} color="#fff" />
                    <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      Activer mon compte
                    </Text>
                  </>
                )}
              </Pressable>

              <Text style={{ color: "#4B5563", fontSize: 11, textAlign: "center", marginTop: 14, lineHeight: 17 }}>
                En activant votre compte, vous acceptez nos conditions d'utilisation et notre politique de confidentialité.
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Error banner — shared helper
// ---------------------------------------------------------------------------

function ErrorBanner({ message }: { message: string }) {
  return (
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
      <Text style={{ color: "#EF4444", fontSize: 13, flex: 1 }}>{message}</Text>
    </View>
  );
}
