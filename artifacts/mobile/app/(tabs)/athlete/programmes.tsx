import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchAthleteProgrammes } from "@/lib/athlete-api";
import {
  fetchProgrammeDetail,
  fetchSeanceDetail,
  fetchSeanceResume,
} from "@/lib/programs-api";
import type {
  ProgrammeDetail,
  SeanceDetail,
  SeanceExercice,
  SeanceResume,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDateFR(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

type SeanceStatus = "terminee" | "ratee" | "planifiee" | "a_venir";

function getStatus(seance: SeanceDetail): SeanceStatus {
  if (seance.statut === "terminee" || seance.statut === "done") return "terminee";
  if (seance.statut === "ratee" || seance.statut === "missed") return "ratee";
  if (seance.jour_prevu) return "planifiee";
  return "a_venir";
}

const STATUS_COLOR: Record<SeanceStatus, string> = {
  terminee: "#22C55E",
  ratee: "#EF4444",
  planifiee: "#FF6B00",
  a_venir: "#6B7280",
};

const STATUS_LABEL: Record<SeanceStatus, string> = {
  terminee: "Terminée",
  ratee: "Ratée",
  planifiee: "Planifiée",
  a_venir: "À venir",
};

// ---------------------------------------------------------------------------
// Timeline item
// ---------------------------------------------------------------------------

function TimelineItem({
  seance,
  isLast,
  onPress,
}: {
  seance: SeanceDetail;
  isLast: boolean;
  onPress: () => void;
}) {
  const status = getStatus(seance);
  const color = STATUS_COLOR[status];

  return (
    <Pressable onPress={onPress} className="flex-row">
      {/* Timeline */}
      <View className="items-center mr-4" style={{ width: 20 }}>
        <View
          className="w-4 h-4 rounded-full border-2"
          style={{ borderColor: color, backgroundColor: color + "30" }}
        />
        {!isLast && (
          <View className="w-0.5 flex-1 mt-1" style={{ backgroundColor: "#2D2D2D" }} />
        )}
      </View>

      {/* Content */}
      <View className="flex-1 pb-4">
        <View className="bg-card border border-border rounded-2xl p-4">
          <View className="flex-row items-start justify-between mb-2">
            <Text className="text-white font-semibold text-sm flex-1 mr-2">
              {seance.titre}
            </Text>
            <View
              className="rounded-lg px-2 py-0.5"
              style={{ backgroundColor: color + "20" }}
            >
              <Text style={{ color, fontSize: 10, fontWeight: "700" }}>
                {STATUS_LABEL[status]}
              </Text>
            </View>
          </View>
          {seance.jour_prevu && (
            <Text className="text-gray-500 text-xs capitalize mb-1">
              {formatDateFR(seance.jour_prevu)}
            </Text>
          )}
          {seance.heure_debut && (
            <Text className="text-gray-500 text-xs">
              {seance.heure_debut}
              {seance.heure_fin ? ` – ${seance.heure_fin}` : ""}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Exercise detail in sheet
// ---------------------------------------------------------------------------

function ExerciceRow({ ex }: { ex: SeanceExercice }) {
  const names = [ex.exercice_nom, (ex as any).nom, (ex as any).nom_exercice, (ex as any).exercice_nom_complet, (ex as any).exercice_detail?.nom, (ex as any).exercice?.nom];
  const nom = names.find((name) => typeof name === "string" && name.trim() && !/^exercice\s*\d*$/i.test(name.trim())) ?? `Exercice ${ex.ordre ?? ""}`.trim();
  return (
    <View className="flex-row items-center bg-[#2D2D2D] rounded-xl px-4 py-3 mb-2">
      <View className="w-8 h-8 rounded-lg bg-primary/20 items-center justify-center mr-3">
        <Text className="text-primary text-xs font-black">{ex.ordre}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">{nom}</Text>
        <Text className="text-gray-500 text-xs mt-0.5">
          {ex.series} séries × {ex.repetitions} reps
          {ex.repos_secondes ? ` • ${ex.repos_secondes}s repos` : ""}
        </Text>
        {ex.notes ? (
          <Text className="text-gray-600 text-xs mt-0.5 italic">{ex.notes}</Text>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

type SheetContent =
  | { type: "detail"; data: SeanceDetail }
  | { type: "resume"; data: SeanceResume }
  | { type: "loading" }
  | { type: "error"; message: string };

export default function AthleteProgrammes() {
  const [programmes, setProgrammes] = useState<ProgrammeDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetContent, setSheetContent] = useState<SheetContent>({
    type: "loading",
  });

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["60%", "90%"], []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const progs = await fetchAthleteProgrammes();
      if (progs.length === 0) {
        setProgrammes([]);
        return;
      }
      // Sort descending by id to reliably pick the most recently created programme
      // regardless of the order the API returns them in
      const sorted = [...progs].sort((a, b) => b.id - a.id);
      const detail = await fetchProgrammeDetail(sorted[0]!.id);
      setProgrammes([detail]);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSeanceTap = useCallback(async (seance: SeanceDetail) => {
    setSheetContent({ type: "loading" });
    sheetRef.current?.expand();

    const isDone =
      seance.statut === "terminee" || seance.statut === "done";

    try {
      if (isDone) {
        const resume = await fetchSeanceResume(seance.id);
        setSheetContent({ type: "resume", data: resume });
      } else {
        const detail = await fetchSeanceDetail(seance.id);
        setSheetContent({ type: "detail", data: detail });
      }
    } catch (err) {
      setSheetContent({
        type: "error",
        message:
          (err as { message?: string })?.message ?? "Impossible de charger.",
      });
    }
  }, []);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.6}
      />
    ),
    []
  );

  const activeProgramme = programmes[0] ?? null;
  const seances: SeanceDetail[] = activeProgramme?.seances ?? [];

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 pt-6 pb-4">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          PROGRAMMES
        </Text>
        {activeProgramme && (
          <Text className="text-gray-400 mt-1">{activeProgramme.titre}</Text>
        )}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">
            Impossible de charger
          </Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={load} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : !activeProgramme ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-5xl mb-4">🏋️</Text>
          <Text className="text-white font-semibold mb-1">
            Aucun programme actif
          </Text>
          <Text className="text-gray-500 text-sm text-center">
            Votre coach vous assignera bientôt un programme
          </Text>
        </View>
      ) : (
        <FlatList
          data={seances}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <TimelineItem
              seance={item}
              isLast={index === seances.length - 1}
              onPress={() => handleSeanceTap(item)}
            />
          )}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: 40,
          }}
          refreshing={isLoading}
          onRefresh={load}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-4xl mb-3">📅</Text>
              <Text className="text-gray-400 text-sm">
                Aucune séance dans ce programme
              </Text>
            </View>
          }
        />
      )}

      {/* Detail / Resume BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          {sheetContent.type === "loading" && (
            <View className="items-center py-12">
              <ActivityIndicator color="#FF6B00" />
            </View>
          )}

          {sheetContent.type === "error" && (
            <View className="items-center py-8">
              <Text className="text-white font-semibold mb-1">Erreur</Text>
              <Text className="text-gray-500 text-sm text-center">
                {sheetContent.message}
              </Text>
            </View>
          )}

          {sheetContent.type === "detail" && (
            <>
              <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
                {sheetContent.data.titre}
              </Text>
              {sheetContent.data.jour_prevu && (
                <Text className="text-gray-400 text-sm mb-4 capitalize">
                  {formatDateFR(sheetContent.data.jour_prevu)}
                  {sheetContent.data.heure_debut
                    ? `  •  ${sheetContent.data.heure_debut}–${sheetContent.data.heure_fin ?? "?"}`
                    : ""}
                </Text>
              )}
              {sheetContent.data.description ? (
                <Text className="text-gray-500 text-sm mb-4">
                  {sheetContent.data.description}
                </Text>
              ) : null}
              <Text className="text-white font-black italic uppercase tracking-tighter text-sm mb-3">
                EXERCICES (
                {sheetContent.data.exercices_details?.length ?? 0})
              </Text>
              {sheetContent.data.exercices_details?.length ? (
                sheetContent.data.exercices_details.map((ex) => (
                  <ExerciceRow key={ex.id} ex={ex} />
                ))
              ) : (
                <Text className="text-gray-500 text-sm text-center py-4">
                  Aucun exercice renseigné
                </Text>
              )}
              <Pressable
                onPress={() => {
                  sheetRef.current?.close();
                  router.push(`/(tabs)/athlete/workout/${sheetContent.data.id}` as never);
                }}
                className="bg-primary rounded-2xl py-4 items-center mt-4"
                style={{ minHeight: 52, justifyContent: "center" }}
              >
                <Text
                  className="text-white font-black uppercase text-sm text-center px-2"
                  style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                >
                  Commencer la séance
                </Text>
              </Pressable>
            </>
          )}

          {sheetContent.type === "resume" && (
            <>
              <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
                RÉSUMÉ DE SÉANCE
              </Text>
              <Text className="text-gray-400 text-sm mb-5">
                {sheetContent.data.titre}
              </Text>
              <View className="flex-row gap-3 mb-4">
                {[
                  {
                    label: "Exercices",
                    value: `${sheetContent.data.exercices_realises}/${sheetContent.data.total_exercices}`,
                    color: "#FF6B00",
                  },
                  {
                    label: "Volume",
                    value: `${sheetContent.data.volume_total}kg`,
                    color: "#6366F1",
                  },
                  {
                    label: "Durée",
                    value: sheetContent.data.duree_minutes
                      ? `${sheetContent.data.duree_minutes}min`
                      : "—",
                    color: "#22C55E",
                  },
                ].map((stat) => (
                  <View
                    key={stat.label}
                    className="flex-1 bg-[#2D2D2D] rounded-xl p-3 items-center"
                    style={{ borderTopWidth: 2, borderTopColor: stat.color }}
                  >
                    <Text
                      className="font-black text-lg"
                      style={{ color: stat.color }}
                    >
                      {stat.value}
                    </Text>
                    <Text className="text-gray-500 text-xs mt-0.5">
                      {stat.label}
                    </Text>
                  </View>
                ))}
              </View>
              {sheetContent.data.notes ? (
                <View className="bg-[#2D2D2D] rounded-xl p-4">
                  <Text className="text-gray-400 text-xs uppercase font-bold mb-1">
                    Notes
                  </Text>
                  <Text className="text-white text-sm">
                    {sheetContent.data.notes}
                  </Text>
                </View>
              ) : null}
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
