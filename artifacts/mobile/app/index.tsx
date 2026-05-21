import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  StatusBar,
  Text,
  View,
} from "react-native";

// ─── Animated loading bar ─────────────────────────────────────────────────────

function LoadingBar({ scaleAnim }: { scaleAnim: Animated.Value }) {
  return (
    <Animated.View
      style={{
        width: 3,
        height: 16,
        borderRadius: 999,
        backgroundColor: "#FF6B00",
        marginHorizontal: 2,
        transform: [{ scaleY: scaleAnim }],
      }}
    />
  );
}

// ─── Splash screen ────────────────────────────────────────────────────────────

export default function SplashEntry() {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(20)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const bottomOpacity = useRef(new Animated.Value(0)).current;

  const bar1 = useRef(new Animated.Value(0.4)).current;
  const bar2 = useRef(new Animated.Value(0.4)).current;
  const bar3 = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    // ── Logo sequence ──────────────────────────────────────────────────────────
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoTranslateY, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(400),
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.delay(300),
      Animated.timing(bottomOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // ── Staggered loading bars ─────────────────────────────────────────────────
    const makeLoop = (val: Animated.Value) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1.0, duration: 400, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.4, duration: 400, useNativeDriver: true }),
        ])
      );

    const t1 = setTimeout(() => makeLoop(bar1).start(), 0);
    const t2 = setTimeout(() => makeLoop(bar2).start(), 150);
    const t3 = setTimeout(() => makeLoop(bar3).start(), 300);

    // ── Auth check + minimum 2 500 ms ─────────────────────────────────────────
    let cancelled = false;

    const run = async () => {
      const [[token, userStr, onboardingSeen]] = await Promise.all([
        Promise.all([
          AsyncStorage.getItem("authToken"),
          AsyncStorage.getItem("authUser"),
          AsyncStorage.getItem("onboarding_seen"),
        ]),
        new Promise<void>((resolve) => setTimeout(resolve, 2500)),
      ]);

      if (cancelled) return;

      if (token && userStr) {
        try {
          const user = JSON.parse(userStr) as { role: string };
          switch (user.role) {
            case "coach":
              router.replace("/(tabs)/coach");
              break;
            case "athlete":
              router.replace("/(tabs)/athlete");
              break;
            case "prospect":
              router.replace("/(tabs)/prospect");
              break;
            default:
              router.replace("/(auth)/login");
          }
        } catch {
          router.replace("/(auth)/login");
        }
      } else if (onboardingSeen === "true") {
        router.replace("/(auth)/login");
      } else {
        router.replace("/onboarding");
      }
    };

    void run();

    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0F",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <StatusBar hidden />

      {/* ── Logo block ─────────────────────────────────────────────────────── */}
      <Animated.View
        style={{
          alignItems: "center",
          opacity: logoOpacity,
          transform: [{ translateY: logoTranslateY }],
        }}
      >
        <View style={{ flexDirection: "row" }}>
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 72,
              fontWeight: "900",
              fontStyle: "italic",
              textTransform: "uppercase",
              letterSpacing: -3,
              lineHeight: 84,
            }}
          >
            ATH
          </Text>
          <Text
            style={{
              color: "#FF6B00",
              fontSize: 72,
              fontWeight: "900",
              fontStyle: "italic",
              textTransform: "uppercase",
              letterSpacing: -3,
              lineHeight: 84,
            }}
          >
            LO
          </Text>
        </View>

        {/* Accent line */}
        <View
          style={{
            width: 48,
            height: 2,
            backgroundColor: "#FF6B00",
            borderRadius: 999,
            marginTop: 8,
          }}
        />

        {/* Tagline */}
        <Animated.Text
          style={{
            opacity: taglineOpacity,
            color: "#6B7280",
            fontSize: 11,
            letterSpacing: 6,
            textTransform: "uppercase",
            marginTop: 12,
          }}
        >
          FORGE TON FUTUR
        </Animated.Text>
      </Animated.View>

      {/* ── Bottom: animated bars + label ──────────────────────────────────── */}
      <Animated.View
        style={{
          position: "absolute",
          bottom: 48,
          left: 0,
          right: 0,
          alignItems: "center",
          opacity: bottomOpacity,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <LoadingBar scaleAnim={bar1} />
          <LoadingBar scaleAnim={bar2} />
          <LoadingBar scaleAnim={bar3} />
        </View>
        <Text
          style={{
            color: "#4B5563",
            fontSize: 10,
            marginTop: 12,
            letterSpacing: 4,
            textTransform: "uppercase",
          }}
        >
          Chargement...
        </Text>
      </Animated.View>
    </View>
  );
}
