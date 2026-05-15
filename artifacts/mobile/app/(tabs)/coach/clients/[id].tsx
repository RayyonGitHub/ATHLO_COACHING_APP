import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchClientDetail, fetchClientSeances } from "@/lib/clients-api";
import { NIVEAU_ACTIVITE_LABELS } from "@/lib/types";
import type { ClientDetail, SeanceDetail } from "@/lib/types";

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 bg-card border border-border rounded-2xl px-3 py-3 items-center">
      <Text className="text-primary font-black text-xl">{value}</Text>
      <Text className="text-gray-500 text-xs mt-0.5 text-center" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between mb-2">
      <Text className="text-gray-500 text-sm">{label}</Text>
      <Text className="text-white text-sm font-medium flex-shrink-1 ml-4 text-right">
        {value}
      </Text>
    </View>
  );
}

function SeanceItem({ seance }: { seance: SeanceDetail }) {
  const isDone = seance.statut === "terminee" || seance.statut === "done";
  const isMissed = seance.statut === "ratee" || seance.statut === "missed";
  const dotColor = isDone ? "#22C55E" : isMissed ? "#EF4444" : "#FF6B00";
  const statusLabel = isDone ? "Terminée" : isMissed ? "Ratée" : "Planifiée";

  return (
    <View className="flex-row items-center bg-card border border-border rounded-xl px-3 py-2.5 mb-2">
      <View
        className="w-2 h-2 rounded-full mr-3"
        style={{ backgroundColor: dotColor }}
      />
      <View className="flex-1">
        <Text className="text-white text-sm font-semibold">{seance.titre}</Text>
        {seance.jour_prevu ? (
          <Text className="text-gray-500 text-xs mt-0.5">
            {new Date(seance.jour_prevu + "T00:00:00").toLocaleDateString("fr-FR", {
              weekday: "short",
              day: "numeric",
              month: "short",
            })}
          </Text>
        ) : null}
      </View>
      <View
        className="rounded-md px-2 py-0.5"
        style={{ backgroundColor: dotColor + "20" }}
      >
        <Text style={{ color: dotColor, fontSize: 10, fontWeight: "700" }}>
          {statusLabel}
        </Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const clientId = Number(id);

  const [client, setClient] = useState<ClientDetail | null>(null);
  const [seances, setSeances] = useState<SeanceDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [clientResult, seancesResult] = await Promise.allSettled([
        fetchClientDetail(clientId),
        fetchClientSeances(clientId),
      ]);
      if (clientResult.status === "fulfilled") {
        setClient(clientResult.value);
      } else {
        throw clientResult.reason;
      }
      if (seancesResult.status === "fulfilled") {
        setSeances(seancesResult.value);
      }
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const initials = client
    ? ((client.prenom?.[0] ?? "") + (client.nom?.[0] ?? "")).toUpperCase()
    : "?";

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center px-6 pt-6 pb-4">
        <Pressable onPress={() => router.back()} className="mr-4" hitSlop={12}>
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <Text
          className="text-white font-black italic uppercase tracking-tighter text-2xl flex-1"
          numberOfLines={1}
        >
          {client ? `${client.prenom} ${client.nom}` : "CLIENT"}
        </Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={load} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
          </Pressable>
        </View>
      ) : client ? (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar + contact */}
          <View className="items-center mb-6">
            <View className="w-20 h-20 rounded-full bg-primary/20 items-center justify-center mb-3">
              <Text className="text-primary font-black text-2xl">{initials}</Text>
            </View>
            <Text className="text-white font-black text-xl">
              {client.prenom} {client.nom}
            </Text>
            <Text className="text-gray-400 text-sm mt-1">{client.email}</Text>
            {client.telephone ? (
              <Text className="text-gray-500 text-xs mt-0.5">{client.telephone}</Text>
            ) : null}
          </View>

          {/* Stats */}
          <View className="flex-row gap-3 mb-4">
            <StatBox label="Séances restantes" value={String(client.seances_restantes)} />
            {client.age != null && (
              <StatBox label="Âge" value={`${client.age} ans`} />
            )}
            {client.poids != null && (
              <StatBox label="Poids" value={`${client.poids} kg`} />
            )}
            {client.taille != null && (
              <StatBox label="Taille" value={`${client.taille} cm`} />
            )}
          </View>

          {/* Profil sportif */}
          {(client.poids_cible != null ||
            client.type_entrainement ||
            client.niveau_activite) && (
            <View className="bg-card border border-border rounded-2xl px-4 py-4 mb-4">
              <Text className="text-white font-bold text-sm mb-3 uppercase tracking-wide">
                Profil sportif
              </Text>
              {client.poids_cible != null && (
                <InfoRow label="Objectif poids" value={`${client.poids_cible} kg`} />
              )}
              {client.type_entrainement ? (
                <InfoRow label="Type d'entraînement" value={client.type_entrainement} />
              ) : null}
              {client.niveau_activite ? (
                <InfoRow
                  label="Niveau activité"
                  value={
                    NIVEAU_ACTIVITE_LABELS[client.niveau_activite] ??
                    client.niveau_activite
                  }
                />
              ) : null}
            </View>
          )}

          {/* Objectifs */}
          {client.objectifs_sportifs ? (
            <View className="bg-card border border-border rounded-2xl px-4 py-4 mb-4">
              <Text className="text-white font-bold text-sm mb-2 uppercase tracking-wide">
                Objectifs
              </Text>
              <Text className="text-gray-400 text-sm leading-5">
                {client.objectifs_sportifs}
              </Text>
            </View>
          ) : null}

          {/* Pathologies */}
          {client.pathologies_blessures ? (
            <View className="bg-card border border-border rounded-2xl px-4 py-4 mb-4">
              <Text className="text-white font-bold text-sm mb-2 uppercase tracking-wide">
                Pathologies / Blessures
              </Text>
              <Text className="text-gray-400 text-sm leading-5">
                {client.pathologies_blessures}
              </Text>
            </View>
          ) : null}

          {/* Séances */}
          <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
            SÉANCES ({seances.length})
          </Text>
          {seances.length === 0 ? (
            <View className="items-center py-8 bg-card border border-border rounded-2xl">
              <Text className="text-gray-500 text-sm">Aucune séance planifiée</Text>
            </View>
          ) : (
            seances.map((s) => <SeanceItem key={s.id} seance={s} />)
          )}
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}
