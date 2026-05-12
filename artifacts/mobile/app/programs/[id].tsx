import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchProgrammeDetail } from "@/lib/programs-api";
import type { Exercice, ProgrammeDetail, SeanceProgramme } from "@/lib/types";

const BACKGROUND = "#0B0B0F";
const CARD = "#131317";
const CARD_ALT = "#1f1f25";
const PRIMARY = "#FF6A00";

type ExercisePrescription = NonNullable<SeanceProgramme["exercise_prescriptions"]>[number];

function safeText(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

function getProgrammeTitle(programme: ProgrammeDetail): string {
  return safeText(programme.title) || safeText(programme.name) || "Programme ATHLO";
}

function getSessionTitle(session: SeanceProgramme, index: number): string {
  return safeText(session.title) || safeText(session.name) || `Séance ${index + 1}`;
}

function getExerciseName(exercise: Exercice | null | undefined): string {
  return safeText(exercise?.name) || safeText(exercise?.title) || "Exercice ATHLO";
}

function getPrescriptionExercise(prescription: ExercisePrescription): Exercice | null {
  return prescription.exercice ?? prescription.exercise ?? null;
}

function getSets(prescription: ExercisePrescription): string {
  const value = prescription.sets ?? prescription.series;
  return value === null || value === undefined ? "—" : String(value);
}

function getReps(prescription: ExercisePrescription): string {
  const value = prescription.reps ?? prescription.repetitions;
  return value === null || value === undefined ? "—" : String(value);
}

function getRest(prescription: ExercisePrescription): string {
  if (typeof prescription.rest_seconds === "number") return `${prescription.rest_seconds}s`;
  return safeText(prescription.rest) || "Repos libre";
}

function getSessions(programme: ProgrammeDetail): SeanceProgramme[] {
  return programme.seances ?? programme.sessions ?? [];
}

function getSessionExercises(session: SeanceProgramme): ExercisePrescription[] {
  if (session.exercise_prescriptions && session.exercise_prescriptions.length > 0) return session.exercise_prescriptions;
  const exercises = session.exercices ?? session.exercises ?? [];
  return exercises.map((exercise) => ({ exercice: exercise }));
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.centerState}>
      <View style={styles.errorCard}>
        <Feather name="alert-triangle" size={24} color="#EF4444" />
        <Text style={styles.errorTitle}>Programme indisponible</Text>
        <Text style={styles.errorText}>{message}</Text>
        <Pressable onPress={onRetry} style={styles.retryButton}>
          <Text style={styles.retryText}>Réessayer</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ProgrammeDetailScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const [programme, setProgramme] = useState<ProgrammeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const id = Number(params.id);

  const loadProgramme = useCallback(async () => {
    if (!Number.isFinite(id)) {
      setError("Identifiant de programme invalide.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await fetchProgrammeDetail(id);
      setProgramme(data);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Impossible de charger le programme.");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProgramme();
  }, [loadProgramme]);

  if (isLoading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={PRIMARY} size="large" />
      </View>
    );
  }

  if (error || !programme) {
    return <ErrorState message={error ?? "Programme introuvable."} onRetry={() => void loadProgramme()} />;
  }

  const sessions = getSessions(programme);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 96 }]}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Feather name="arrow-left" size={20} color="#FFFFFF" />
      </Pressable>

      <Text style={styles.title}>{getProgrammeTitle(programme)}</Text>
      <Text style={styles.description}>{safeText(programme.description) || "Programme détaillé ATHLO."}</Text>

      {sessions.length === 0 ? (
        <View style={styles.emptyCard}>
          <Feather name="list" size={30} color={PRIMARY} />
          <Text style={styles.emptyTitle}>Aucune séance</Text>
          <Text style={styles.emptyText}>Les séances de ce programme apparaîtront ici.</Text>
        </View>
      ) : (
        sessions.map((session, sessionIndex) => {
          const exercises = getSessionExercises(session);
          return (
            <View key={String(session.id)} style={styles.sessionCard}>
              <Text style={styles.sessionTitle}>{getSessionTitle(session, sessionIndex)}</Text>
              {safeText(session.description) ? <Text style={styles.sessionDescription}>{session.description}</Text> : null}

              {exercises.length === 0 ? (
                <Text style={styles.noExerciseText}>Aucun exercice renseigné.</Text>
              ) : (
                exercises.map((prescription, index) => (
                  <View key={`${String(prescription.id ?? index)}`} style={styles.exerciseRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.exerciseName}>{getExerciseName(getPrescriptionExercise(prescription))}</Text>
                      <Text style={styles.exerciseRest}>Repos : {getRest(prescription)}</Text>
                    </View>
                    <Text style={styles.prescription}>{getSets(prescription)} × {getReps(prescription)}</Text>
                  </View>
                ))
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BACKGROUND },
  scroll: { paddingHorizontal: 20 },
  centerState: {
    flex: 1,
    backgroundColor: BACKGROUND,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "900",
    fontStyle: "italic",
    marginBottom: 8,
  },
  description: { color: "#9CA3AF", fontSize: 14, lineHeight: 20, marginBottom: 28, fontWeight: "600" },
  sessionCard: {
    backgroundColor: CARD_ALT,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  sessionTitle: {
    color: PRIMARY,
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 2,
    marginBottom: 12,
  },
  sessionDescription: { color: "#9CA3AF", fontSize: 12, lineHeight: 18, marginBottom: 10 },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
    gap: 12,
  },
  exerciseName: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  exerciseRest: { color: "#6B7280", fontSize: 11, fontWeight: "700", marginTop: 3 },
  prescription: {
    color: PRIMARY,
    fontSize: 14,
    fontWeight: "900",
    backgroundColor: "rgba(255,106,0,0.10)",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    overflow: "hidden",
  },
  noExerciseText: { color: "#6B7280", fontSize: 13, fontWeight: "700" },
  errorCard: {
    width: "100%",
    backgroundColor: "rgba(239,68,68,0.10)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.20)",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    gap: 10,
  },
  errorTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  errorText: { color: "#FCA5A5", fontSize: 13, textAlign: "center", lineHeight: 18 },
  retryButton: { backgroundColor: PRIMARY, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginTop: 4 },
  retryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  emptyCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  emptyText: { color: "#6B7280", fontSize: 13, fontWeight: "700", textAlign: "center" },
});
