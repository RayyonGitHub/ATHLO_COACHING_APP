import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchSeanceDetail } from "@/lib/programs-api";
import type { SeanceDetail, SeanceExercice, SeanceExerciceItem } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatTime(h: string | null, f: string | null): string {
  if (!h && !f) return "";
  return `${h ?? "?"} – ${f ?? "?"}`;
}

const CATEGORIE_COLOR: Record<string, string> = {
  FORCE: "#FF6B00",
  CARDIO: "#22C55E",
  SOUPLESSE: "#6366F1",
  ALTERO: "#F59E0B",
  GYM: "#EC4899",
};

// ---------------------------------------------------------------------------
// Animated check button
// ---------------------------------------------------------------------------

function CheckButton({
  done,
  onToggle,
}: {
  done: boolean;
  onToggle: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  function press() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.8, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    onToggle();
  }

  return (
    <Pressable onPress={press} hitSlop={12}>
      <Animated.View
        style={{
          transform: [{ scale }],
          width: 28,
          height: 28,
          borderRadius: 14,
          borderWidth: 2,
          borderColor: done ? "#22C55E" : "#4B5563",
          backgroundColor: done ? "#22C55E" : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {done && <Text style={{ color: "#fff", fontSize: 13, fontWeight: "900" }}>✓</Text>}
      </Animated.View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Exercise row — handles both SeanceExercice and SeanceExerciceItem shapes
// ---------------------------------------------------------------------------

function ExerciceRow({
  index,
  done,
  onToggle,
  nom,
  series,
  reps,
  poids,
  repos,
  notes,
}: {
  index: number;
  done: boolean;
  onToggle: () => void;
  nom: string;
  series: number;
  reps: string;
  poids?: string | null;
  repos: string;
  notes?: string;
}) {
  return (
    <View
      className={`flex-row items-start bg-card border border-border rounded-2xl p-4 mb-3 ${done ? "opacity-50" : ""}`}
    >
      {/* Order badge */}
      <View className="w-8 h-8 rounded-lg bg-primary/20 items-center justify-center mr-3 mt-0.5">
        <Text className="text-primary text-xs font-black">{index + 1}</Text>
      </View>

      {/* Content */}
      <View className="flex-1 mr-3">
        <Text
          className="text-white font-semibold text-sm mb-1"
          style={done ? { textDecorationLine: "line-through" } : undefined}
        >
          {nom}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
            <Text className="text-gray-300 text-xs font-semibold">
              {series} × {reps}
            </Text>
          </View>
          {poids ? (
            <View className="bg-primary/15 rounded-lg px-2 py-0.5">
              <Text className="text-primary text-xs font-semibold">{poids}</Text>
            </View>
          ) : null}
          {repos ? (
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-500 text-xs">⏱ {repos}</Text>
            </View>
          ) : null}
        </View>
        {notes ? (
          <Text className="text-gray-500 text-xs mt-1.5 italic">{notes}</Text>
        ) : null}
      </View>

      <CheckButton done={done} onToggle={onToggle} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function WorkoutScreen() {
  const { seanceId } = useLocalSearchParams<{ seanceId: string }>();
  const [seance, setSeance] = useState<SeanceDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [doneIds, setDoneIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    const id = parseInt(seanceId ?? "", 10);
    if (isNaN(id)) {
      setError("Identifiant de séance invalide.");
      setIsLoading(false);
      return;
    }
    fetchSeanceDetail(id)
      .then(setSeance)
      .catch((err: { message?: string }) => {
        setError(err?.message ?? "Impossible de charger la séance.");
      })
      .finally(() => setIsLoading(false));
  }, [seanceId]);

  function toggleDone(id: number) {
    setDoneIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Normalise both exercise shapes into a unified display list
  type DisplayEx = {
    id: number;
    nom: string;
    series: number;
    reps: string;
    poids: string | null;
    repos: string;
    notes?: string;
  };

  function buildDisplayList(s: SeanceDetail): DisplayEx[] {
    if (s.exercices_details && s.exercices_details.length > 0) {
      return s.exercices_details.map((ex: SeanceExercice) => ({
        id: ex.id,
        nom: ex.exercice_nom,
        series: ex.series,
        reps: String(ex.repetitions),
        poids: null,
        repos: ex.repos_secondes ? `${ex.repos_secondes}s` : "",
        notes: ex.notes,
      }));
    }
    if (s.exercices && s.exercices.length > 0) {
      return s.exercices.map((ex: SeanceExerciceItem) => ({
        id: ex.id,
        nom: ex.nom,
        series: ex.series,
        reps: ex.repetitions,
        poids: ex.poids,
        repos: ex.repos,
      }));
    }
    return [];
  }

  const exercises = seance ? buildDisplayList(seance) : [];
  const doneCount = exercises.filter((ex) => doneIds.has(ex.id)).length;
  const progress = exercises.length > 0 ? doneCount / exercises.length : 0;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-4 pb-3 border-b border-[#2D2D2D]">
        <Pressable onPress={() => router.back()} hitSlop={12} className="mr-3">
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <View className="flex-1">
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg" numberOfLines={1}>
            {seance?.titre ?? "SÉANCE EN COURS"}
          </Text>
          {seance?.programme_titre ? (
            <Text className="text-gray-500 text-xs mt-0.5">{seance.programme_titre}</Text>
          ) : null}
        </View>
        {exercises.length > 0 && (
          <Text className="text-gray-400 text-xs font-semibold ml-2">
            {doneCount}/{exercises.length}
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
      ) : (
        <>
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Session info */}
            {(seance?.heure_debut || seance?.coach_nom) && (
              <View className="flex-row gap-3 mb-5">
                {seance.heure_debut ? (
                  <View className="flex-row items-center">
                    <Text className="text-gray-500 text-xs mr-1">🕐</Text>
                    <Text className="text-gray-400 text-xs">
                      {formatTime(seance.heure_debut, seance.heure_fin)}
                    </Text>
                  </View>
                ) : null}
                {seance?.coach_nom ? (
                  <View className="flex-row items-center">
                    <Text className="text-gray-500 text-xs mr-1">👤</Text>
                    <Text className="text-gray-400 text-xs">{seance.coach_nom}</Text>
                  </View>
                ) : null}
              </View>
            )}

            {/* Exercises */}
            <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
              EXERCICES ({exercises.length})
            </Text>

            {exercises.length === 0 ? (
              <View className="bg-card border border-border rounded-2xl p-8 items-center">
                <Text className="text-4xl mb-3">📋</Text>
                <Text className="text-white font-semibold mb-1">Aucun exercice renseigné</Text>
                <Text className="text-gray-500 text-sm text-center">
                  Votre coach n'a pas encore ajouté d'exercices
                </Text>
              </View>
            ) : (
              exercises.map((ex, i) => (
                <ExerciceRow
                  key={ex.id}
                  index={i}
                  done={doneIds.has(ex.id)}
                  onToggle={() => toggleDone(ex.id)}
                  nom={ex.nom}
                  series={ex.series}
                  reps={ex.reps}
                  poids={ex.poids}
                  repos={ex.repos}
                  notes={ex.notes}
                />
              ))
            )}

            {/* Description */}
            {seance?.description ? (
              <View className="bg-card border border-border rounded-2xl p-4 mt-2">
                <Text className="text-gray-400 text-xs uppercase font-bold mb-1.5">Note du coach</Text>
                <Text className="text-gray-300 text-sm">{seance.description}</Text>
              </View>
            ) : null}
          </ScrollView>

          {/* CTA fixed bottom */}
          <View
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              padding: 16,
              paddingBottom: 28,
              backgroundColor: "#121212",
              borderTopWidth: 1,
              borderTopColor: "#2D2D2D",
            }}
          >
            {exercises.length > 0 && progress < 1 && (
              <Text className="text-gray-500 text-xs text-center mb-2">
                {exercises.length - doneCount} exercice{exercises.length - doneCount > 1 ? "s" : ""} restant
                {exercises.length - doneCount > 1 ? "s" : ""}
              </Text>
            )}
            <Pressable
              onPress={() => router.back()}
              className="bg-primary rounded-2xl py-4 items-center"
            >
              <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                {progress >= 1 ? "SÉANCE TERMINÉE ✓" : "TERMINER LA SÉANCE"}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}
