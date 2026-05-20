import "../global.css";

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { StripeWrapper } from "@/components/StripeWrapper";

SplashScreen.preventAutoHideAsync().catch(() => {});

// ─── Pulse dot for splash loading indicator ───────────────────────────────────

function PulseDot({ delay }: { delay: number }) {
  const anim = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    const t = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration: 480, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.2, duration: 480, useNativeDriver: true }),
        ])
      ).start();
    }, delay);
    return () => clearTimeout(t);
  }, [anim, delay]);

  return (
    <Animated.View
      style={{
        width: 7,
        height: 7,
        borderRadius: 3.5,
        backgroundColor: "#FF6B00",
        opacity: anim,
      }}
    />
  );
}

// ─── Branded splash overlay ───────────────────────────────────────────────────

function BrandedSplash({ visible }: { visible: boolean }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.88)).current;
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      damping: 16,
      stiffness: 160,
      useNativeDriver: true,
    }).start();
  }, [scale]);

  useEffect(() => {
    if (!visible) {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 480,
        delay: 120,
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
  }, [visible, opacity]);

  if (!mounted) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: "#121212",
          alignItems: "center",
          justifyContent: "center",
          opacity,
          zIndex: 9999,
        },
      ]}
    >
      <Animated.View style={{ alignItems: "center", transform: [{ scale }] }}>
        {/* Logo */}
        <View
          style={{
            width: 100,
            height: 100,
            borderRadius: 28,
            backgroundColor: "rgba(255,107,0,0.1)",
            borderWidth: 1.5,
            borderColor: "rgba(255,107,0,0.25)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 28,
          }}
        >
          <Image
            source={require("../assets/logo.png")}
            style={{ width: 72, height: 72 }}
            resizeMode="contain"
          />
        </View>

        {/* Orange accent line */}
        <View
          style={{
            width: 48,
            height: 3,
            backgroundColor: "#FF6B00",
            borderRadius: 2,
            marginBottom: 20,
          }}
        />

        {/* Pulsing dots */}
        <View style={{ flexDirection: "row", gap: 7 }}>
          <PulseDot delay={0} />
          <PulseDot delay={200} />
          <PulseDot delay={400} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Root navigator ───────────────────────────────────────────────────────────

function RootNavigator() {
  const { token, isLoading, role } = useAuth();
  const segments = useSegments() as string[];
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    SplashScreen.hideAsync().catch(() => {});

    const inAuthGroup = segments[0] === "(auth)";
    const inTabsGroup = segments[0] === "(tabs)";
    // Routes accessible without authentication
    const UNPROTECTED_ROUTES = ["strava-callback", "invite-checkout"];

    if (!token && !inAuthGroup && !UNPROTECTED_ROUTES.includes(segments[0] ?? "")) {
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
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="strava-callback" />
        <Stack.Screen name="invite-checkout" />
      </Stack>
      <BrandedSplash visible={isLoading} />
    </>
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
