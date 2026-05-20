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
import {
  fetchInvitationPreview,
  setInvitationPassword,
  type InvitationPreviewResult,
} from "@/lib/marketplace-api";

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

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface Props {
  inviteToken: string;
}

export default function InviteCheckoutFlow({ inviteToken }: Props) {
  const { confirmPayment } = useStripe();
  const { loginWithTokens } = useAuth();

  const [preview, setPreview] = useState<InvitationPreviewResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // step: 1=offer recap, 2=payment, 3=set password, 4=success
  const [step, setStep] = useState(1);

  const [cardComplete, setCardComplete] = useState(false);
  const [paymentIntentId, setPaymentIntentId] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!inviteToken) {
      setLoadError("Token d'invitation manquant.");
      setLoading(false);
      return;
    }
    fetchInvitationPreview(inviteToken)
      .then((data) => {
        if (data.status === "activated") {
          setLoadError("Cette invitation a déjà été utilisée. Connectez-vous à votre compte.");
        } else if (data.status === "expired") {
          setLoadError("Cette invitation a expiré. Demandez une nouvelle invitation à votre coach.");
        } else if (data.status === "cancelled") {
          setLoadError("Cette invitation a été annulée.");
        } else {
          setPreview(data);
          // If already paid (webhook fired before), skip to step 3
          if (data.status === "paid") setStep(3);
        }
      })
      .catch((err) => setLoadError((err as { message?: string })?.message ?? "Invitation introuvable."))
      .finally(() => setLoading(false));
  }, [inviteToken]);

  // --------------------------------------------------------------------------
  // Step 2 → Step 3: confirm payment
  // --------------------------------------------------------------------------
  const handleConfirmPayment = async () => {
    if (!preview?.client_secret) return;
    setError(null);
    setIsLoading(true);
    try {
      const { error: stripeError, paymentIntent } = await confirmPayment(
        preview.client_secret,
        { paymentMethodType: "Card" },
      );
      if (stripeError) {
        setError(stripeError.message ?? "Le paiement a échoué.");
        return;
      }
      if (paymentIntent?.id) setPaymentIntentId(paymentIntent.id);
      setStep(3);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur lors du paiement.");
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Step 3 → Step 4: set password + auto-login
  // --------------------------------------------------------------------------
  const handleSetPassword = async () => {
    if (!password || !confirmPassword) {
      setError("Veuillez remplir les deux champs.");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const result = await setInvitationPassword({
        token: inviteToken,
        new_password: password,
        confirm_password: confirmPassword,
        payment_intent_id: paymentIntentId || undefined,
      });
      await loginWithTokens(result.token, result.refresh, {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        role: "athlete",
      });
      setStep(4);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur lors de l'activation.");
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Loading / error states
  // --------------------------------------------------------------------------
  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (loadError) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: "rgba(239,68,68,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
            <Ionicons name="alert-circle-outline" size={36} color="#EF4444" />
          </View>
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 18, textAlign: "center", marginBottom: 12 }}>
            Invitation invalide
          </Text>
          <Text style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center", lineHeight: 22, marginBottom: 32 }}>
            {loadError}
          </Text>
          <Pressable
            onPress={() => router.replace("/(auth)/login")}
            style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32 }}
          >
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase" }}>
              Se connecter
            </Text>
          </Pressable>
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
          <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: "rgba(255,107,0,0.12)", alignItems: "center", justifyContent: "center", marginBottom: 28 }}>
            <Ionicons name="checkmark-circle" size={52} color="#FF6B00" />
          </View>
          <Text style={{ color: "#fff", fontWeight: "900", fontStyle: "italic", textTransform: "uppercase", fontSize: 26, textAlign: "center", letterSpacing: -0.5, marginBottom: 14 }}>
            Bienvenue !
          </Text>
          <Text style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center", lineHeight: 22, marginBottom: 40 }}>
            Votre compte est activé. Vous pouvez maintenant accéder à votre espace athlète.
          </Text>
          <Pressable
            onPress={() => router.replace("/(tabs)/athlete")}
            style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 15, paddingHorizontal: 36, flexDirection: "row", alignItems: "center", gap: 8 }}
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

  const TITLES = ["VOTRE INVITATION", "PAIEMENT", "MON MOT DE PASSE"];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 24, paddingTop: 20, paddingBottom: 16, gap: 14 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: "rgba(255,107,0,0.15)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="flash" size={20} color="#FF6B00" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontWeight: "900", fontStyle: "italic", textTransform: "uppercase", letterSpacing: -0.5, fontSize: 20 }}>
            {TITLES[step - 1]}
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
            Étape {step} sur 3
          </Text>
        </View>
        {step === 2 && <Ionicons name="lock-closed-outline" size={18} color="#6B7280" />}
      </View>

      <StepBar step={step} total={3} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 60 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* ================================================================ */}
          {/* STEP 1 — Invitation recap                                        */}
          {/* ================================================================ */}
          {step === 1 && preview && (
            <>
              {/* Coach card */}
              <View style={{ backgroundColor: "#111111", borderRadius: 14, borderWidth: 1, borderColor: "#1E1E1E", padding: 16, marginBottom: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,107,0,0.15)", alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 16 }}>
                    {(preview.coach.prenom[0] ?? "").toUpperCase()}{(preview.coach.nom[0] ?? "").toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>{preview.coach.full_name}</Text>
                  <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
                    {preview.coach.specialites[0] ? `${preview.coach.specialites[0]} · ` : ""}{preview.coach.ville}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                  <Ionicons name="star" size={12} color="#FF6B00" />
                  <Text style={{ color: "#FF6B00", fontWeight: "700", fontSize: 13 }}>{preview.coach.note.toFixed(1)}</Text>
                </View>
              </View>

              {/* Offer card */}
              <View style={{ backgroundColor: "rgba(255,107,0,0.08)", borderRadius: 16, borderWidth: 1.5, borderColor: "#FF6B00", padding: 16, marginBottom: 24 }}>
                <Text style={{ color: "#6B7280", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
                  Offre proposée par votre coach
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={{ color: "#fff", fontWeight: "800", fontSize: 17 }}>{preview.offer.label}</Text>
                  <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 22 }}>{preview.offer.price}€</Text>
                </View>
                <Text style={{ color: "#9CA3AF", fontSize: 12, marginTop: 8 }}>
                  Destiné à : {preview.full_name}
                </Text>
              </View>

              {/* Welcome banner */}
              <View style={{ backgroundColor: "rgba(255,107,0,0.07)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,107,0,0.15)", padding: 14, marginBottom: 24, flexDirection: "row", gap: 10 }}>
                <Ionicons name="information-circle-outline" size={18} color="#FF6B00" style={{ marginTop: 1 }} />
                <Text style={{ color: "#9CA3AF", fontSize: 12, lineHeight: 18, flex: 1 }}>
                  Votre coach vous a invité à rejoindre ATHLO. Finalisez le paiement pour activer votre compte et accéder à votre espace personnalisé.
                </Text>
              </View>

              <Pressable
                onPress={() => setStep(2)}
                style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 16, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}
              >
                <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Procéder au paiement
                </Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </Pressable>
            </>
          )}

          {/* ================================================================ */}
          {/* STEP 2 — Payment                                                 */}
          {/* ================================================================ */}
          {step === 2 && preview && (
            <>
              {/* Amount recap */}
              <View style={{ backgroundColor: "#111111", borderRadius: 14, borderWidth: 1, borderColor: "#1E1E1E", padding: 16, marginBottom: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View>
                  <Text style={{ color: "#6B7280", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>
                    À payer
                  </Text>
                  <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15, marginTop: 4 }}>{preview.offer.label}</Text>
                </View>
                <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 24 }}>{preview.offer.price}€</Text>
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
                style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 16, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, opacity: isLoading || !cardComplete ? 0.5 : 1 }}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="lock-closed" size={15} color="#fff" />
                    <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      Payer {preview.offer.price}€
                    </Text>
                  </>
                )}
              </Pressable>
            </>
          )}

          {/* ================================================================ */}
          {/* STEP 3 — Set password                                            */}
          {/* ================================================================ */}
          {step === 3 && (
            <>
              <View style={{ backgroundColor: "rgba(255,107,0,0.07)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,107,0,0.15)", padding: 12, marginBottom: 24, flexDirection: "row", gap: 10 }}>
                <Ionicons name="checkmark-circle" size={18} color="#FF6B00" style={{ marginTop: 1 }} />
                <Text style={{ color: "#9CA3AF", fontSize: 12, lineHeight: 18, flex: 1 }}>
                  Paiement validé ! Choisissez un mot de passe pour accéder à votre espace athlète.
                </Text>
              </View>

              <View style={{ marginBottom: 14 }}>
                <FieldLabel label="Mot de passe" required />
                <View style={{ position: "relative" }}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Minimum 8 caractères"
                    placeholderTextColor="#4B5563"
                    style={fieldStyle}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    style={{ position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" }}
                    hitSlop={8}
                  >
                    <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color="#6B7280" />
                  </Pressable>
                </View>
              </View>

              <View style={{ marginBottom: 28 }}>
                <FieldLabel label="Confirmer le mot de passe" required />
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Retapez votre mot de passe"
                  placeholderTextColor="#4B5563"
                  style={fieldStyle}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
              </View>

              {error && <ErrorBanner message={error} />}

              <Pressable
                onPress={handleSetPassword}
                disabled={isLoading}
                style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 16, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, opacity: isLoading ? 0.7 : 1 }}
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
                En activant votre compte, vous acceptez nos conditions d'utilisation.
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
