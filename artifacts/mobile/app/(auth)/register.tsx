import { Link } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "@/context/AuthContext";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

type Role = "coach" | "prospect";

const SPECIALITES_TAGS = [
  "Musculation", "HIIT", "Crossfit", "Course à pied", "Yoga",
  "Pilates", "Natation", "Boxe", "Nutrition", "Cyclisme", "Stretching", "Cardio",
];

// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------

const fieldStyle = {
  backgroundColor: "#1A1A1A",
  borderWidth: 1,
  borderColor: "#2D2D2D",
  borderRadius: 12,
  paddingHorizontal: 14,
  paddingVertical: 13,
  color: "#fff",
  fontSize: 14,
} as const;

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text style={{ color: "#6B7280", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
      {label}{required && <Text style={{ color: "#FF6B00" }}> *</Text>}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function RegisterScreen() {
  const { loginWithTokens } = useAuth();

  // Step 1
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role>("prospect");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Step 2 — coach profile
  const [specialite, setSpecialite] = useState("");
  const [ville, setVille] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [prixSeance, setPrixSeance] = useState("");
  const [prixPack, setPrixPack] = useState("");
  const [prixAbonnement, setPrixAbonnement] = useState("");
  const [sallesDisponibles, setSallesDisponibles] = useState<Array<{ id: number; nom: string; adresse: string; ville: string }>>([]);
  const [selectedSalles, setSelectedSalles] = useState<number[]>([]);
  const [isLoadingSalles, setIsLoadingSalles] = useState(false);
  const [sallesError, setSallesError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

  async function fetchSallesDisponibles() {
    setIsLoadingSalles(true);
    setSallesError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/prospects/salles/`);
      if (!res.ok) throw new Error("Impossible de charger les salles.");
      const data = (await res.json()) as Array<{ id: number; nom: string; adresse: string; ville: string }>;
      setSallesDisponibles(data ?? []);
    } catch {
      setSallesError("Impossible de charger les salles disponibles.");
      setSallesDisponibles([]);
    } finally {
      setIsLoadingSalles(false);
    }
  }

  function toggleSalle(id: number) {
    setSelectedSalles((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  useEffect(() => {
    if (step !== 2 || role !== "coach") return;
    if (sallesDisponibles.length > 0 || isLoadingSalles) return;
    void fetchSallesDisponibles();
  }, [step, role, sallesDisponibles.length, isLoadingSalles]);

  // ---------------------------------------------------------------------------
  // Step 1 validation → next
  // ---------------------------------------------------------------------------

  function handleStep1() {
    if (!prenom.trim() || !nom.trim() || !email.trim() || !password.trim()) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    setError(null);
    if (role === "coach") {
      setStep(2);
    } else {
      handleRegister();
    }
  }

  // ---------------------------------------------------------------------------
  // Final submit
  // ---------------------------------------------------------------------------

  async function handleRegister() {
    setError(null);
    setIsLoading(true);

    const offres_tarifs: Record<string, number> = {};
    if (prixSeance) offres_tarifs.seance = parseFloat(prixSeance);
    if (prixPack) offres_tarifs.pack = parseFloat(prixPack);
    if (prixAbonnement) offres_tarifs.abonnement = parseFloat(prixAbonnement);

    const emailNorm = email.trim().toLowerCase();

    try {
      // Step 1 — create account
      const registerRes = await fetch(`${BASE_URL}/api/auth/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailNorm,
          password,
          fullName: `${prenom.trim()} ${nom.trim()}`,
          role,
        }),
      });

      if (!registerRes.ok) {
        const body = (await registerRes.json()) as { message?: string };
        throw new Error(body.message ?? "L'inscription a échoué.");
      }

      // Step 2 — get auth tokens
      const loginRes = await fetch(`${BASE_URL}/api/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailNorm, password }),
      });

      if (!loginRes.ok) throw new Error("Connexion automatique échouée après inscription.");

      const loginData = (await loginRes.json()) as {
        token: string;
        refresh: string;
        user: { id: number; email: string; name: string; role: "coach" | "athlete" | "prospect" | "responsable" };
      };

      // Step 3 — patch coach profile with step-2 data (backend register ignores these fields)
      if (role === "coach") {
        const coachPatch: Record<string, unknown> = {
          prenom: prenom.trim(),
          nom: nom.trim(),
        };
        if (specialite.trim()) coachPatch.specialite = specialite.trim();
        if (ville.trim()) coachPatch.ville = ville.trim();
        if (selectedTags.length > 0) coachPatch.specialites_tags = selectedTags;
        if (Object.keys(offres_tarifs).length > 0) coachPatch.offres_tarifs = offres_tarifs;
        if (selectedSalles.length > 0) coachPatch.salles = selectedSalles;

        const patchRes = await fetch(`${BASE_URL}/api/coach/me/`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${loginData.token}`,
          },
          body: JSON.stringify(coachPatch),
        });
        if (!patchRes.ok) {
          console.warn("Coach profile patch failed — profile data may be incomplete");
        }
      }

      // Step 4 — set session (fetches fresh profile which now has the tarifs)
      await loginWithTokens(loginData.token, loginData.refresh, loginData.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setIsLoading(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Mount animation
  // ---------------------------------------------------------------------------

  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, [anim]);
  const logoOpacity = anim;
  const logoTranslate = anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] });
  const cardOpacity = anim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0, 1] });
  const cardTranslate = anim.interpolate({ inputRange: [0, 1], outputRange: [32, 0] });

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: "#090909" }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 48 }}>

          {/* Logo */}
          <Animated.View style={{ alignItems: "center", marginBottom: 36, opacity: logoOpacity, transform: [{ translateY: logoTranslate }] }}>
            <View style={{ flexDirection: "row", alignItems: "baseline" }}>
              <Text style={{ color: "#fff", fontWeight: "900", fontSize: 52, fontStyle: "italic", textTransform: "uppercase", letterSpacing: -2 }}>ATHL</Text>
              <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 52, fontStyle: "italic", textTransform: "uppercase", letterSpacing: -2 }}>O</Text>
            </View>
            <Text style={{ color: "#6B7280", fontSize: 11, textTransform: "uppercase", letterSpacing: 4, marginTop: 4 }}>
              FORGE TON FUTUR
            </Text>
            <View style={{ width: "100%", height: 1, backgroundColor: "#1E1E1E", marginTop: 24 }} />
          </Animated.View>

          {/* Card */}
          <Animated.View
            style={{
              backgroundColor: "#111111",
              borderRadius: 24,
              padding: 24,
              borderWidth: 1,
              borderColor: "#1E1E1E",
              opacity: cardOpacity,
              transform: [{ translateY: cardTranslate }],
            }}
          >
            {/* Step bar */}
            {role === "coach" && (
              <View style={{ flexDirection: "row", gap: 6, marginBottom: 24 }}>
                {[1, 2].map((s) => (
                  <View key={s} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: s <= step ? "#FF6B00" : "#1E1E1E" }} />
                ))}
              </View>
            )}

            {/* Error */}
            {error ? (
              <View style={{ backgroundColor: "rgba(239,68,68,0.10)", borderWidth: 1, borderColor: "rgba(239,68,68,0.35)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 16, flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                <Ionicons name="alert-circle-outline" size={16} color="#FCA5A5" />
                <Text style={{ color: "#FCA5A5", fontSize: 13, flex: 1, lineHeight: 18 }}>{error}</Text>
              </View>
            ) : null}

            {/* ============================================================ */}
            {/* STEP 1 — Account                                             */}
            {/* ============================================================ */}
            {step === 1 && (
              <>
                <Text style={{ color: "#fff", fontWeight: "900", fontStyle: "italic", textTransform: "uppercase", fontSize: 20, letterSpacing: -0.5, marginBottom: 4 }}>
                  CRÉER UN COMPTE
                </Text>
                <Text style={{ color: "#6B7280", fontSize: 13, marginBottom: 24 }}>
                  {role === "coach" ? "Étape 1 sur 2 — Informations de connexion" : "Rejoignez ATHLO en quelques secondes"}
                </Text>

                {/* Role selector */}
                <View style={{ marginBottom: 20 }}>
                  <FieldLabel label="Je suis un(e)" />
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    {([
                      { value: "coach", label: "COACH", desc: "Je suis entraîneur", icon: "barbell-outline" },
                      { value: "prospect", label: "PROSPECT", desc: "Je cherche un coach", icon: "search-outline" },
                    ] as const).map((r) => {
                      const active = role === r.value;
                      return (
                        <Pressable
                          key={r.value}
                          onPress={() => setRole(r.value)}
                          style={{
                            flex: 1,
                            alignItems: "center",
                            borderRadius: 14,
                            padding: 14,
                            borderWidth: 1.5,
                            borderColor: active ? "#FF6B00" : "#2D2D2D",
                            backgroundColor: active ? "rgba(255,107,0,0.1)" : "#1A1A1A",
                            gap: 6,
                          }}
                        >
                          <Ionicons name={r.icon} size={22} color={active ? "#FF6B00" : "#6B7280"} />
                          <Text style={{ color: active ? "#fff" : "#6B7280", fontWeight: "900", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, fontStyle: "italic" }}>
                            {r.label}
                          </Text>
                          <Text style={{ color: active ? "rgba(255,255,255,0.6)" : "#4B5563", fontSize: 11, textAlign: "center" }}>
                            {r.desc}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* First / last name */}
                <View style={{ marginBottom: 14 }}>
                  <FieldLabel label="Prénom" required />
                  <TextInput value={prenom} onChangeText={setPrenom} placeholder="Jean" placeholderTextColor="#4B5563" style={fieldStyle} autoCapitalize="words" />
                </View>
                <View style={{ marginBottom: 14 }}>
                  <FieldLabel label="Nom" required />
                  <TextInput value={nom} onChangeText={setNom} placeholder="Dupont" placeholderTextColor="#4B5563" style={fieldStyle} autoCapitalize="words" />
                </View>

                {/* Email */}
                <View style={{ marginBottom: 14 }}>
                  <FieldLabel label="Adresse email" required />
                  <TextInput value={email} onChangeText={setEmail} placeholder="votre@email.com" placeholderTextColor="#4B5563" style={fieldStyle} keyboardType="email-address" autoCapitalize="none" />
                </View>

                {/* Password */}
                <View style={{ marginBottom: 24 }}>
                  <FieldLabel label="Mot de passe" required />
                  <View>
                    <TextInput value={password} onChangeText={setPassword} placeholder="Minimum 8 caractères" placeholderTextColor="#4B5563" style={fieldStyle} secureTextEntry={!showPassword} autoCapitalize="none" />
                    <Pressable onPress={() => setShowPassword(v => !v)} style={{ position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" }} hitSlop={8}>
                      <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color="#6B7280" />
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={handleStep1}
                  disabled={isLoading}
                  style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 16, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, opacity: isLoading ? 0.7 : 1 }}
                >
                  <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {role === "coach" ? "Suivant" : "Créer mon compte"}
                  </Text>
                  <Ionicons name={role === "coach" ? "arrow-forward" : "checkmark"} size={16} color="#fff" />
                </Pressable>

                <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 20, gap: 6 }}>
                  <Text style={{ color: "#6B7280", fontSize: 14 }}>Déjà un compte ?</Text>
                  <Link href="/(auth)/login" asChild>
                    <Pressable hitSlop={8}>
                      <Text style={{ color: "#FF6B00", fontWeight: "700", fontSize: 14 }}>Se connecter</Text>
                    </Pressable>
                  </Link>
                </View>
              </>
            )}

            {/* ============================================================ */}
            {/* STEP 2 — Coach profile                                       */}
            {/* ============================================================ */}
            {step === 2 && (
              <>
                <Pressable onPress={() => { setStep(1); setError(null); }} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 20 }} hitSlop={8}>
                  <Ionicons name="chevron-back" size={18} color="#6B7280" />
                  <Text style={{ color: "#6B7280", fontSize: 13 }}>Retour</Text>
                </Pressable>

                <Text style={{ color: "#fff", fontWeight: "900", fontStyle: "italic", textTransform: "uppercase", fontSize: 20, letterSpacing: -0.5, marginBottom: 4 }}>
                  MON PROFIL COACH
                </Text>
                <Text style={{ color: "#6B7280", fontSize: 13, marginBottom: 24 }}>
                  Étape 2 sur 2 — Ces informations seront visibles par les prospects
                </Text>

                {/* Spécialité principale */}
                <View style={{ marginBottom: 14 }}>
                  <FieldLabel label="Spécialité principale" />
                  <TextInput value={specialite} onChangeText={setSpecialite} placeholder="Ex : Musculation, Crossfit, Yoga…" placeholderTextColor="#4B5563" style={fieldStyle} />
                </View>

                {/* Ville */}
                <View style={{ marginBottom: 20 }}>
                  <FieldLabel label="Ville" />
                  <TextInput value={ville} onChangeText={setVille} placeholder="Ex : Paris, Lyon, Marseille…" placeholderTextColor="#4B5563" style={fieldStyle} autoCapitalize="words" />
                </View>

                {/* Salles partenaires */}
                <View style={{ marginBottom: 20 }}>
                  <FieldLabel label="Salles partenaires (optionnel)" />

                  {ville.trim().length === 0 ? (
                    <View style={{ backgroundColor: "rgba(255,107,0,0.10)", borderWidth: 1, borderColor: "rgba(255,107,0,0.30)", borderRadius: 12, padding: 12 }}>
                      <Text style={{ color: "#FB923C", fontSize: 12 }}>
                        Sélectionnez d'abord votre ville pour voir les salles disponibles.
                      </Text>
                    </View>
                  ) : isLoadingSalles ? (
                    <View style={{ alignItems: "center", paddingVertical: 14 }}>
                      <ActivityIndicator color="#FF6B00" />
                    </View>
                  ) : (
                    (() => {
                      const sallesVille = sallesDisponibles.filter(
                        (s) => s.ville.toLowerCase() === ville.trim().toLowerCase()
                      );

                      if (sallesVille.length === 0) {
                        return (
                          <View style={{ backgroundColor: "#1A1A1A", borderWidth: 1, borderColor: "#2D2D2D", borderRadius: 12, padding: 12 }}>
                            <Text style={{ color: "#6B7280", fontSize: 12 }}>
                              Aucune salle partenaire trouvée à {ville.trim()}.
                            </Text>
                          </View>
                        );
                      }

                      return (
                        <View style={{ gap: 8 }}>
                          {sallesVille.map((salle) => {
                            const active = selectedSalles.includes(salle.id);
                            return (
                              <Pressable
                                key={salle.id}
                                onPress={() => toggleSalle(salle.id)}
                                style={{
                                  borderRadius: 12,
                                  padding: 12,
                                  borderWidth: 1,
                                  borderColor: active ? "#FF6B00" : "#2D2D2D",
                                  backgroundColor: active ? "rgba(255,107,0,0.10)" : "#1A1A1A",
                                  flexDirection: "row",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: 10,
                                }}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text style={{ color: active ? "#FFFFFF" : "#D1D5DB", fontWeight: "700", fontSize: 13 }}>
                                    {salle.nom}
                                  </Text>
                                  <Text style={{ color: "#6B7280", fontSize: 11, marginTop: 2 }}>
                                    {salle.adresse}
                                  </Text>
                                </View>
                                <Ionicons
                                  name={active ? "checkmark-circle" : "ellipse-outline"}
                                  size={18}
                                  color={active ? "#FF6B00" : "#6B7280"}
                                />
                              </Pressable>
                            );
                          })}
                        </View>
                      );
                    })()
                  )}

                  {sallesError ? (
                    <Text style={{ color: "#FCA5A5", fontSize: 12, marginTop: 8 }}>{sallesError}</Text>
                  ) : null}
                </View>

                {/* Tags spécialités */}
                <View style={{ marginBottom: 24 }}>
                  <FieldLabel label="Disciplines (sélectionnez vos spécialités)" />
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {SPECIALITES_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <Pressable
                          key={tag}
                          onPress={() =>
                            setSelectedTags((prev) =>
                              active ? prev.filter((t) => t !== tag) : [...prev, tag]
                            )
                          }
                          style={{
                            borderRadius: 999,
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            backgroundColor: active ? "#FF6B00" : "#1A1A1A",
                            borderWidth: 1,
                            borderColor: active ? "#FF6B00" : "#2D2D2D",
                          }}
                        >
                          <Text style={{ color: active ? "#fff" : "#6B7280", fontSize: 12, fontWeight: "600" }}>
                            {tag}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Tarifs */}
                <Text style={{ color: "#6B7280", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 14 }}>
                  Mes tarifs (optionnel)
                </Text>

                <View style={{ gap: 12, marginBottom: 28 }}>
                  {([
                    { label: "Séance individuelle", placeholder: "Ex : 60", value: prixSeance, setter: setPrixSeance, icon: "barbell-outline" },
                    { label: "Pack 10 séances", placeholder: "Ex : 500", value: prixPack, setter: setPrixPack, icon: "layers-outline" },
                    { label: "Abonnement mensuel", placeholder: "Ex : 150", value: prixAbonnement, setter: setPrixAbonnement, icon: "calendar-outline" },
                  ] as const).map((item) => (
                    <View key={item.label} style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#1A1A1A", borderRadius: 12, borderWidth: 1, borderColor: "#2D2D2D", paddingHorizontal: 14, height: 52, gap: 12 }}>
                      <Ionicons name={item.icon} size={18} color="#6B7280" />
                      <Text style={{ color: "#9CA3AF", fontSize: 13, flex: 1 }}>{item.label}</Text>
                      <TextInput
                        value={item.value}
                        onChangeText={item.setter}
                        placeholder={item.placeholder}
                        placeholderTextColor="#4B5563"
                        keyboardType="numeric"
                        style={{ color: "#fff", fontSize: 15, fontWeight: "700", textAlign: "right", minWidth: 60 }}
                      />
                      <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 15 }}>€</Text>
                    </View>
                  ))}
                </View>

                <Pressable
                  onPress={handleRegister}
                  disabled={isLoading}
                  style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 16, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, opacity: isLoading ? 0.7 : 1 }}
                >
                  {isLoading ? (
                    <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>Création…</Text>
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={16} color="#fff" />
                      <Text style={{ color: "#fff", fontWeight: "900", fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        Créer mon compte
                      </Text>
                    </>
                  )}
                </Pressable>

                <Text style={{ color: "#4B5563", fontSize: 11, textAlign: "center", marginTop: 14, lineHeight: 17 }}>
                  Vous pourrez modifier ces informations à tout moment depuis votre profil.
                </Text>
              </>
            )}
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
