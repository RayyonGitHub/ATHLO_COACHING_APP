import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  type AppStateStatus,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { recordPerformance } from "@/lib/integrations-api";
import { fetchSeanceDetail } from "@/lib/programs-api";
import type { AthleteProfile, SeanceDetail, SeanceExercice, SeanceExerciceItem } from "@/lib/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "READY" | "WORK" | "REST" | "VICTORY";

type DisplayEx = {
  id: number;
  exercice_id: number | null;
  nom: string;
  series: number;
  reps: string;
  repos_secondes: number;
  poids: string | null;
  notes?: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function parseReposSec(repos: string): number {
  if (repos.toLowerCase().includes("min")) return (parseInt(repos, 10) || 1) * 60;
  const n = parseInt(repos, 10);
  return isNaN(n) ? 60 : n;
}

function firstText(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim() && !/^exercice\s*\d*$/i.test(value.trim())) return value.trim();
  }
  return null;
}

function buildDisplayList(s: SeanceDetail): DisplayEx[] {
  if (s.exercices_details?.length) {
    return s.exercices_details.map((ex: SeanceExercice) => ({
      id: ex.id,
      exercice_id: typeof ex.exercice === "number" ? ex.exercice : ((ex as any).exercice?.id ?? null),
      nom: firstText(
        ex.exercice_nom,
        (ex as any).nom,
        (ex as any).nom_exercice,
        (ex as any).exercice_nom_complet,
        (ex as any).exercice_detail?.nom,
        (ex as any).exercice?.nom,
        s.exercices?.find((item) => item.id === ex.id || item.ordre === ex.ordre || item.exercice_id === (typeof ex.exercice === "number" ? ex.exercice : (ex as any).exercice?.id))?.nom
      ) ?? `Exercice ${ex.ordre ?? ""}`.trim(),
      series: ex.series,
      reps: String(ex.repetitions),
      repos_secondes: ex.repos_secondes > 0 ? ex.repos_secondes : 60,
      poids: null,
      notes: ex.notes,
    }));
  }
  if (s.exercices?.length) {
    return s.exercices.map((ex: SeanceExerciceItem) => ({
      id: ex.id,
      exercice_id: ex.exercice_id,
      nom: ex.nom,
      series: ex.series,
      reps: ex.repetitions,
      repos_secondes: parseReposSec(ex.repos),
      poids: ex.poids,
    }));
  }
  return [];
}

// ─── VictoryScreen ────────────────────────────────────────────────────────────

interface VictoryProps {
  exercises: DisplayEx[];
  weights: Record<number, string>;
  durationSec: number;
  onSave: () => void;
  isSaving: boolean;
  saveError: string | null;
}

function VictoryScreen({ exercises, weights, durationSec, onSave, isSaving, saveError }: VictoryProps) {
  const volume = exercises.reduce((sum, ex) => {
    const w = parseFloat(weights[ex.id] ?? "0") || 0;
    const reps = parseInt(ex.reps, 10) || 0;
    return sum + w * ex.series * reps;
  }, 0);

  return (
    <View className="flex-1 items-center justify-center px-6">
      <Text style={{ fontSize: 72, lineHeight: 80 }}>🏆</Text>
      <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mt-4 mb-1 text-center">
        SÉANCE TERMINÉE
      </Text>
      <Text className="text-gray-400 text-sm mb-8 text-center">
        Bravo, vous avez tout donné !
      </Text>

      <View className="flex-row gap-4 mb-8 w-full">
        <View className="flex-1 bg-card border border-border rounded-2xl p-4 items-center">
          <Text className="text-white font-black text-2xl">{exercises.length}</Text>
          <Text className="text-gray-500 text-xs mt-1 uppercase font-bold">Exercices</Text>
        </View>
        <View className="flex-1 bg-card border border-border rounded-2xl p-4 items-center">
          <Text className="text-white font-black text-2xl">{fmtSec(durationSec)}</Text>
          <Text className="text-gray-500 text-xs mt-1 uppercase font-bold">Durée</Text>
        </View>
        <View className="flex-1 bg-card border border-border rounded-2xl p-4 items-center">
          <Text className="text-white font-black text-2xl">
            {volume >= 1000 ? `${Math.round(volume / 1000)}k` : Math.round(volume)}
          </Text>
          <Text className="text-gray-500 text-xs mt-1 uppercase font-bold">kg vol.</Text>
        </View>
      </View>

      {saveError ? (
        <Text className="text-red-400 text-xs text-center mb-3">{saveError}</Text>
      ) : null}

      <Pressable
        onPress={onSave}
        disabled={isSaving}
        className="bg-primary rounded-2xl py-4 w-full items-center mb-3"
        style={{ minHeight: 52, justifyContent: "center" }}
      >
        {isSaving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text
            className="text-white font-black uppercase text-sm text-center px-2"
            style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
          >
            Enregistrer la séance
          </Text>
        )}
      </Pressable>

      <Pressable onPress={() => router.back()} className="py-3 w-full items-center">
        <Text className="text-gray-500 text-sm">Clôturer la séance</Text>
      </Pressable>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function WorkoutScreen() {
  const { profile } = useAuth();
  const athlete = profile as AthleteProfile | null;
  const creditsLeft = athlete?.seances_restantes ?? null;
  const hasCredits = typeof creditsLeft === "number" ? creditsLeft > 0 : true;
  const { seanceId } = useLocalSearchParams<{ seanceId: string }>();
  const [seance, setSeance] = useState<SeanceDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("READY");
  const [elapsed, setElapsed] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [currentExIdx, setCurrentExIdx] = useState(0);
  const [currentSetIdx, setCurrentSetIdx] = useState(0);
  const [weights, setWeights] = useState<Record<number, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Refs — read inside setInterval & AppState callbacks to avoid stale closures
  const phaseRef = useRef<Phase>("READY");
  const elapsedRef = useRef(0);
  const restLeftRef = useRef(0);
  const afterRestRef = useRef<() => void>(() => {});
  const bgTimestampRef = useRef<number | null>(null);
  const startTimestampRef = useRef(Date.now());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync phaseRef with state
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Load seance
  useEffect(() => {
    const id = parseInt(seanceId ?? "", 10);
    if (isNaN(id)) {
      setError("Identifiant de séance invalide.");
      setIsLoading(false);
      return;
    }
    fetchSeanceDetail(id)
      .then(setSeance)
      .catch((err: { message?: string }) =>
        setError(err?.message ?? "Impossible de charger la séance.")
      )
      .finally(() => setIsLoading(false));
  }, [seanceId]);

  // Single timer interval — uses refs so never needs restarts
  useEffect(() => {
    if (!seance) return;
    const exCount = buildDisplayList(seance).length;
    if (exCount === 0) return;

    intervalRef.current = setInterval(() => {
      const p = phaseRef.current;
      if (p === "WORK") {
        elapsedRef.current += 1;
        setElapsed((e) => e + 1);
      } else if (p === "REST") {
        const next = restLeftRef.current - 1;
        restLeftRef.current = next;
        setRestLeft(next);
        if (next <= 0) {
          Vibration.vibrate([0, 300]);
          afterRestRef.current();
        }
      }
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [seance]);

  // AppState — compensate elapsed time when app went to background
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next: AppStateStatus) => {
      if (next === "background" || next === "inactive") {
        bgTimestampRef.current = Date.now();
      } else if (next === "active" && bgTimestampRef.current !== null) {
        const diff = Math.floor((Date.now() - bgTimestampRef.current) / 1000);
        bgTimestampRef.current = null;
        const p = phaseRef.current;
        if (p === "WORK") {
          elapsedRef.current += diff;
          setElapsed(elapsedRef.current);
        } else if (p === "REST") {
          const nextLeft = Math.max(0, restLeftRef.current - diff);
          restLeftRef.current = nextLeft;
          setRestLeft(nextLeft);
          if (nextLeft <= 0) {
            Vibration.vibrate([0, 300]);
            afterRestRef.current();
          }
        }
      }
    });
    return () => sub.remove();
  }, []);

  function switchToWork() {
    elapsedRef.current = 0;
    setElapsed(0);
    phaseRef.current = "WORK";
    setPhase("WORK");
  }

  function startWorkout() {
    startTimestampRef.current = Date.now();
    switchToWork();
  }

  function startRest(reposSec: number, onDone: () => void) {
    const r = Math.max(reposSec, 1);
    restLeftRef.current = r;
    setRestLeft(r);
    afterRestRef.current = onDone;
    phaseRef.current = "REST";
    setPhase("REST");
  }

  const exercises: DisplayEx[] = seance ? buildDisplayList(seance) : [];

  function handleSetDone() {
    const ex = exercises[currentExIdx];
    if (!ex) return;

    elapsedRef.current = 0;
    setElapsed(0);

    const isLastSet = currentSetIdx + 1 >= ex.series;
    const isLastEx = currentExIdx + 1 >= exercises.length;

    if (isLastSet && isLastEx) {
      phaseRef.current = "VICTORY";
      setPhase("VICTORY");
      return;
    }

    const goNext = () => {
      if (isLastSet) {
        setCurrentExIdx((i) => i + 1);
        setCurrentSetIdx(0);
      } else {
        setCurrentSetIdx((s) => s + 1);
      }
      switchToWork();
    };

    startRest(ex.repos_secondes, goNext);
  }

  function skipRest() {
    afterRestRef.current();
  }

  async function handleSave() {
    if (isSaving || hasSaved) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const id = parseInt(seanceId ?? "", 10);
      await recordPerformance({
        seance_id: id,
        exercices: exercises
          .filter((ex) => ex.exercice_id !== null)
          .map((ex) => ({
            exercice_id: ex.exercice_id!,
            series_realisees: ex.series,
            reps_realisees: parseInt(ex.reps, 10) || 0,
            poids_moyen: parseFloat(weights[ex.id] ?? "0") || 0,
          })),
      });
      setHasSaved(true);
      router.replace("/(tabs)/athlete" as never);
    } catch (err) {
      setSaveError(
        (err as { message?: string })?.message ?? "Erreur lors de l'enregistrement."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const currentEx = exercises[currentExIdx];
  const durationSec = Math.floor((Date.now() - startTimestampRef.current) / 1000);
  const progress = exercises.length > 0 ? currentExIdx / exercises.length : 0;

  // ── VICTORY overlay ──────────────────────────────────────────────────────
  if (phase === "VICTORY") {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <VictoryScreen
          exercises={exercises}
          weights={weights}
          durationSec={durationSec}
          onSave={() => void handleSave()}
          isSaving={isSaving || hasSaved}
          saveError={saveError}
        />
      </SafeAreaView>
    );
  }

  // ── Main workout UI ───────────────────────────────────────────────────────
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-4 pb-3 border-b border-[#2D2D2D]">
        <Pressable onPress={() => router.back()} hitSlop={12} className="mr-3">
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <View className="flex-1">
          <Text
            className="text-white font-black italic uppercase tracking-tighter text-lg"
            numberOfLines={1}
          >
            {seance?.titre ?? "SÉANCE EN COURS"}
          </Text>
        </View>
        {exercises.length > 0 && (
          <Text className="text-gray-400 text-xs font-semibold ml-2">
            {currentExIdx + 1}/{exercises.length}
          </Text>
        )}
      </View>

      {/* Progress bar */}
      {exercises.length > 0 && (
        <View className="h-1 bg-[#2D2D2D]">
          <View
            style={{
              width: `${progress * 100}%`,
              height: "100%",
              backgroundColor: "#FF6B00",
              borderRadius: 9999,
            }}
          />
        </View>
      )}

      {/* States */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={() => router.back()} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">Retour</Text>
          </Pressable>
        </View>
      ) : exercises.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text style={{ fontSize: 48 }}>📋</Text>
          <Text className="text-white font-semibold mt-4 mb-1">Aucun exercice</Text>
          <Text className="text-gray-500 text-sm text-center mb-4">
            Votre coach n'a pas encore ajouté d'exercices à cette séance.
          </Text>
          <Pressable onPress={() => router.back()} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">Retour</Text>
          </Pressable>
        </View>
      ) : currentEx ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {phase === "READY" ? (
              <>
                <Text className="text-white font-black italic uppercase tracking-tighter text-2xl mb-2">
                  {currentEx.nom}
                </Text>
                <View className="bg-card border border-border rounded-2xl px-4 py-4 mb-4">
                  <Text className="text-gray-400 text-sm">
                    {currentEx.series} série{currentEx.series > 1 ? "s" : ""} × {currentEx.reps} reps · repos {fmtSec(currentEx.repos_secondes)}
                  </Text>
                  {currentEx.notes ? (
                    <Text className="text-gray-500 text-xs italic mt-2">{currentEx.notes}</Text>
                  ) : null}
                </View>
                <Text className="text-gray-500 text-xs uppercase font-bold mb-2">Séance</Text>
                {exercises.map((ex, i) => (
                  <View key={ex.id} className="flex-row items-center bg-card border border-border rounded-xl px-3 py-2.5 mb-2">
                    <View className="w-6 h-6 rounded bg-[#2D2D2D] items-center justify-center mr-2">
                      <Text className="text-gray-400 text-xs font-black">{i + 1}</Text>
                    </View>
                    <Text className="text-gray-400 text-sm flex-1" numberOfLines={1}>{ex.nom}</Text>
                    <Text className="text-gray-600 text-xs">{ex.series}×{ex.reps}</Text>
                  </View>
                ))}
                {!hasCredits && (
                  <View className="bg-orange-900/20 border border-orange-700/50 rounded-xl px-4 py-3 mt-2">
                    <Text className="text-orange-300 text-xs font-bold uppercase">Crédits épuisés</Text>
                    <Text className="text-orange-200/80 text-xs mt-1">
                      Renouvelez pour démarrer votre séance.
                    </Text>
                    <Pressable
                      onPress={() => router.push("/(tabs)/athlete/topup")}
                      className="bg-primary rounded-xl py-3 items-center mt-3"
                    >
                      <Text className="text-white font-black uppercase text-xs">Renouveler</Text>
                    </Pressable>
                  </View>
                )}
                <Pressable
                  onPress={startWorkout}
                  disabled={!hasCredits}
                  className={`bg-primary rounded-2xl py-4 items-center mt-4 mb-4 ${!hasCredits ? "opacity-50" : ""}`}
                >
                  <Text
                    className="text-white font-black uppercase text-sm text-center px-2"
                    style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                  >
                    Démarrer la séance
                  </Text>
                </Pressable>
              </>
            ) : (
            <>
            {/* Phase badge */}
            <View
              className="rounded-full px-4 py-1.5 self-start mb-5"
              style={{ backgroundColor: phase === "WORK" ? "#22C55E20" : "#FF6B0020" }}
            >
              <Text
                className="text-xs font-black uppercase"
                style={{ color: phase === "WORK" ? "#22C55E" : "#FF6B00" }}
              >
                {phase === "WORK" ? "⚡ EN COURS" : "⏸ RÉCUPÉRATION"}
              </Text>
            </View>

            {/* Exercise info */}
            <Text className="text-white font-black italic uppercase tracking-tighter text-2xl mb-1">
              {currentEx.nom}
            </Text>
            <Text className="text-gray-500 text-sm mb-3">
              Série {currentSetIdx + 1} / {currentEx.series} — {currentEx.reps} reps
            </Text>

            {/* Set progress dots — green=done, orange=current, gray=remaining */}
            <View style={{ flexDirection: "row", gap: 6, marginBottom: 20 }}>
              {Array.from({ length: currentEx.series }, (_, i) => (
                <View
                  key={i}
                  style={{
                    height: 6,
                    borderRadius: 3,
                    width: i < currentSetIdx ? 18 : i === currentSetIdx ? 26 : 10,
                    backgroundColor:
                      i < currentSetIdx ? "#22C55E" : i === currentSetIdx ? "#FF6B00" : "#2D2D2D",
                  }}
                />
              ))}
            </View>

            {currentEx.notes ? (
              <Text className="text-gray-500 text-xs italic mb-5">{currentEx.notes}</Text>
            ) : null}

            <View className="bg-card border border-border rounded-2xl px-4 py-3 mb-5">
              <Text className="text-gray-400 text-xs">
                {currentEx.series} série{currentEx.series > 1 ? "s" : ""} × {currentEx.reps} reps · repos {fmtSec(currentEx.repos_secondes)}
              </Text>
            </View>

            {/* Timer */}
            <View
              className="rounded-3xl p-8 items-center mb-6"
              style={{
                backgroundColor: phase === "WORK" ? "#0D2010" : "#200D00",
                borderWidth: 1,
                borderColor: phase === "WORK" ? "rgba(34,197,94,0.2)" : "rgba(255,107,0,0.2)",
                shadowColor: phase === "WORK" ? "#22C55E" : "#FF6B00",
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.3,
                shadowRadius: 20,
                elevation: 6,
              }}
            >
              <Text
                style={{
                  fontSize: 72,
                  fontWeight: "900",
                  color: phase === "WORK" ? "#22C55E" : "#FF6B00",
                  lineHeight: 80,
                }}
              >
                {phase === "WORK" ? fmtSec(elapsed) : fmtSec(restLeft)}
              </Text>
              <Text className="text-gray-500 text-xs uppercase font-bold mt-2">
                {phase === "WORK" ? "Temps écoulé" : "Repos restant"}
              </Text>
            </View>

            {/* Weight input — only during WORK */}
            {phase === "WORK" && (
              <View className="mb-6">
                <Text className="text-gray-400 text-xs uppercase font-bold mb-2">
                  Poids utilisé (kg)
                </Text>
                <TextInput
                  value={weights[currentEx.id] ?? currentEx.poids ?? ""}
                  onChangeText={(t) =>
                    setWeights((prev) => ({ ...prev, [currentEx.id]: t }))
                  }
                  placeholder="0"
                  placeholderTextColor="#4B5563"
                  keyboardType="numeric"
                  returnKeyType="done"
                  className="bg-card border border-border rounded-2xl px-4 text-white font-semibold"
                  style={{ fontSize: 18, paddingVertical: 12 }}
                />
              </View>
            )}

            {/* CTA */}
            {phase === "WORK" ? (
              <Pressable
                onPress={handleSetDone}
                className="bg-primary rounded-2xl py-4 items-center mb-4"
                style={{ minHeight: 52, justifyContent: "center" }}
              >
                <Text
                  className="text-white font-black uppercase text-sm text-center px-2"
                  style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                >
                  Série terminée
                </Text>
              </Pressable>
            ) : (
              <>
                {/* Next up label */}
                <View className="bg-[#1A1A1A] rounded-2xl py-3.5 px-4 items-center mb-3">
                  <Text className="text-gray-400 text-sm">
                    {(() => {
                      const isLastSet = currentSetIdx + 1 >= currentEx.series;
                      if (isLastSet) {
                        const nextEx = exercises[currentExIdx + 1];
                        return nextEx
                          ? `Prochain : ${nextEx.nom} — S1/${nextEx.series}`
                          : "Dernière série !";
                      }
                      return `Prochain : ${currentEx.nom} — S${currentSetIdx + 2}/${currentEx.series}`;
                    })()}
                  </Text>
                </View>
                <Pressable
                  onPress={skipRest}
                  className="border border-border rounded-2xl py-3.5 items-center mb-4"
                >
                  <Text className="text-gray-400 font-bold text-sm uppercase">
                    Passer le repos →
                  </Text>
                </Pressable>
              </>
            )}

            {/* Upcoming exercises */}
            {currentExIdx < exercises.length - 1 && (
              <View className="mt-2">
                <Text className="text-gray-500 text-xs uppercase font-bold mb-2">À venir</Text>
                {exercises.slice(currentExIdx + 1, currentExIdx + 3).map((ex, i) => (
                  <View
                    key={ex.id}
                    className="flex-row items-center bg-card border border-border rounded-xl px-3 py-2.5 mb-2"
                  >
                    <View className="w-6 h-6 rounded bg-[#2D2D2D] items-center justify-center mr-2">
                      <Text className="text-gray-400 text-xs font-black">
                        {currentExIdx + i + 2}
                      </Text>
                    </View>
                    <Text className="text-gray-400 text-sm flex-1" numberOfLines={1}>
                      {ex.nom}
                    </Text>
                    <Text className="text-gray-600 text-xs">
                      {ex.series}×{ex.reps}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : null}
    </SafeAreaView>
  );
}
