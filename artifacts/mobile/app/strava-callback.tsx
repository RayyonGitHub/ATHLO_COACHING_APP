import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import api from "@/lib/api";

export default function StravaCallbackScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!code) {
      setErrorMsg("Code d'autorisation manquant.");
      setStatus("error");
      return;
    }

    api
      .post<void>("/api/athlete/integrations/strava/connect/", { code })
      .then(() => {
        router.replace("/(tabs)/athlete/settings");
      })
      .catch((err: { message?: string }) => {
        setErrorMsg(err?.message ?? "Erreur de connexion Strava.");
        setStatus("error");
      });
  }, [code]);

  return (
    <SafeAreaView
      className="flex-1 bg-background items-center justify-center px-6"
      edges={["top", "bottom"]}
    >
      {status === "loading" ? (
        <>
          <ActivityIndicator color="#FC4C02" size="large" />
          <Text className="text-white font-semibold mt-4">Connexion à Strava…</Text>
        </>
      ) : (
        <>
          <Text className="text-5xl mb-4">⚠️</Text>
          <Text className="text-white font-semibold mb-2">Erreur de connexion</Text>
          <Text className="text-gray-500 text-sm text-center mb-6">{errorMsg}</Text>
          <Pressable
            onPress={() => router.replace("/(tabs)/athlete/settings")}
            className="bg-primary rounded-xl px-6 py-3"
          >
            <Text className="text-white font-black text-xs uppercase">Retour aux paramètres</Text>
          </Pressable>
        </>
      )}
    </SafeAreaView>
  );
}
