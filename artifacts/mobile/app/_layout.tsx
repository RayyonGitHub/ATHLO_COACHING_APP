import "../global.css";

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { StripeWrapper } from "@/components/StripeWrapper";

SplashScreen.preventAutoHideAsync().catch(() => {});

// ─── Root navigator ───────────────────────────────────────────────────────────

function RootNavigator() {
  const { token, isLoading, role } = useAuth();
  const segments = useSegments() as string[];
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const firstSegment = segments[0];

    // index.tsx and onboarding.tsx manage their own routing — don't interfere
    if (firstSegment === undefined || firstSegment === "onboarding") {
      SplashScreen.hideAsync().catch(() => {});
      return;
    }

    SplashScreen.hideAsync().catch(() => {});

    const inAuthGroup = firstSegment === "(auth)";
    const inTabsGroup = firstSegment === "(tabs)";
    const UNPROTECTED_ROUTES = ["strava-callback", "invite-checkout"];

    if (!token && !inAuthGroup && !UNPROTECTED_ROUTES.includes(firstSegment)) {
      router.replace("/(auth)/login");
      return;
    }

    const currentScreen = segments[1] as string | undefined;
    const unprotectedAuthScreens = ["change-password", "reset-password"];
    const isProtectedAuthScreen = !unprotectedAuthScreens.includes(currentScreen ?? "");

    if (token && role && inAuthGroup && isProtectedAuthScreen) {
      switch (role) {
        case "coach":
          router.replace("/(tabs)/coach");
          break;
        case "athlete":
          router.replace("/(tabs)/athlete");
          break;
        case "prospect":
          router.replace("/(tabs)/prospect");
          break;
      }
      return;
    }

    if (token && role && inTabsGroup) {
      const currentSpace = segments[1] as string | undefined;
      if (currentSpace && currentSpace !== role) {
        switch (role) {
          case "coach":
            router.replace("/(tabs)/coach");
            break;
          case "athlete":
            router.replace("/(tabs)/athlete");
            break;
          case "prospect":
            router.replace("/(tabs)/prospect");
            break;
        }
      }
    }
  }, [token, isLoading, role, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="strava-callback" />
      <Stack.Screen name="stripe-redirect" />
      <Stack.Screen name="stripe-connect" />
      <Stack.Screen name="stripe-return" />
      <Stack.Screen name="invite-checkout" />
    </Stack>
  );
}

// ─── Root layout ──────────────────────────────────────────────────────────────

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <StripeWrapper>
          <CartProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          </CartProvider>
        </StripeWrapper>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
