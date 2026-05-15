import "../global.css";

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { StripeProvider } from "@stripe/stripe-react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { token, isLoading, role } = useAuth();
  const segments = useSegments() as string[];
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    SplashScreen.hideAsync().catch(() => {});

    const inAuthGroup = segments[0] === "(auth)";
    const inTabsGroup = segments[0] === "(tabs)";

    if (!token && !inAuthGroup) {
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

    // Authenticated but in wrong tab group — redirect to correct one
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
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="strava-callback" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_KEY ?? ""}>
          <CartProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          </CartProvider>
        </StripeProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
