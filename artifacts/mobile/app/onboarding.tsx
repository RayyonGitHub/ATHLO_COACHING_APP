import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Pressable,
  StatusBar,
  Text,
  View,
  type ViewToken,
} from "react-native";

const { width: SCREEN_W } = Dimensions.get("window");

// ─── Types ────────────────────────────────────────────────────────────────────

interface SlideItem {
  id: number;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle: string;
  accent: string;
  accentRgb: string;
}

// ─── Slide data ───────────────────────────────────────────────────────────────

const SLIDES: SlideItem[] = [
  {
    id: 1,
    icon: "barbell-outline",
    title: "ENTRAÎNE-TOI\nSMART",
    subtitle: "Suis tes séances, tes performances\net progresse chaque semaine.",
    accent: "#FF6B00",
    accentRgb: "255,107,0",
  },
  {
    id: 2,
    icon: "people-outline",
    title: "TON COACH,\nTA FORCE",
    subtitle: "Connecte-toi avec un coach certifié\net bénéficie d'un suivi personnalisé.",
    accent: "#6366F1",
    accentRgb: "99,102,241",
  },
  {
    id: 3,
    icon: "trending-up-outline",
    title: "MESURE TES\nRÉSULTATS",
    subtitle: "Visualise tes progrès, tes stats\net atteins tes objectifs.",
    accent: "#22C55E",
    accentRgb: "34,197,94",
  },
];

// ─── Dots indicator ───────────────────────────────────────────────────────────

function DotsIndicator({ currentIndex }: { currentIndex: number }) {
  const dotWidths = useRef(
    SLIDES.map((_, i) => new Animated.Value(i === 0 ? 24 : 8))
  ).current;

  useEffect(() => {
    SLIDES.forEach((_, i) => {
      Animated.timing(dotWidths[i]!, {
        toValue: i === currentIndex ? 24 : 8,
        duration: 300,
        useNativeDriver: false,
      }).start();
    });
  }, [currentIndex, dotWidths]);

  return (
    <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 }}>
      {SLIDES.map((_, i) => (
        <Animated.View
          key={i}
          style={{
            width: dotWidths[i],
            height: 8,
            borderRadius: 4,
            backgroundColor: i === currentIndex ? "#FF6B00" : "#2D2D2D",
          }}
        />
      ))}
    </View>
  );
}

// ─── Single slide ─────────────────────────────────────────────────────────────

function Slide({ item }: { item: SlideItem }) {
  return (
    <View
      style={{
        width: SCREEN_W,
        flex: 1,
        paddingHorizontal: 32,
        backgroundColor: "#0B0B0F",
      }}
    >
      {/* Top area — icon + decorative dots */}
      <View
        style={{
          flex: 0.45,
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 32,
        }}
      >
        <View
          style={{
            width: 140,
            height: 140,
            borderRadius: 70,
            backgroundColor: `rgba(${item.accentRgb},0.1)`,
            borderWidth: 1,
            borderColor: `rgba(${item.accentRgb},0.3)`,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name={item.icon} size={80} color={item.accent} />
        </View>

        {/* Decorative dots */}
        <View style={{ flexDirection: "row", marginTop: 20, gap: 8 }}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor: item.accent,
                opacity: 0.3,
              }}
            />
          ))}
        </View>
      </View>

      {/* Bottom area — title + underline + subtitle */}
      <View style={{ flex: 0.55, justifyContent: "flex-start", paddingTop: 32 }}>
        <Text
          style={{
            fontSize: 40,
            fontWeight: "900",
            fontStyle: "italic",
            textTransform: "uppercase",
            color: "#FFFFFF",
            lineHeight: 44,
          }}
        >
          {item.title}
        </Text>

        {/* Accent underline */}
        <View
          style={{
            width: 32,
            height: 3,
            borderRadius: 999,
            backgroundColor: item.accent,
            marginTop: 8,
          }}
        />

        <Text
          style={{
            fontSize: 14,
            color: "#9CA3AF",
            lineHeight: 22,
            marginTop: 16,
          }}
        >
          {item.subtitle}
        </Text>
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList<SlideItem>>(null);

  const markSeenAndGo = useCallback(async (path: "/(auth)/login" | "/(auth)/register") => {
    await AsyncStorage.setItem("onboarding_seen", "true");
    router.replace(path);
  }, []);

  const handleNext = useCallback(() => {
    const next = currentIndex + 1;
    flatListRef.current?.scrollToIndex({ index: next, animated: true });
    setCurrentIndex(next);
  }, [currentIndex]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const first = viewableItems[0];
      if (first?.index != null) {
        setCurrentIndex(first.index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const isLast = currentIndex === SLIDES.length - 1;

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0F" }}>
      <StatusBar hidden />

      {/* Passer — top-right, only on slides 0 and 1 */}
      {!isLast && (
        <Pressable
          onPress={() => void markSeenAndGo("/(auth)/login")}
          hitSlop={12}
          style={{ position: "absolute", top: 56, right: 24, zIndex: 10 }}
        >
          <Text style={{ color: "#6B7280", fontSize: 14 }}>Passer</Text>
        </Pressable>
      )}

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <Slide item={item} />}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        style={{ flex: 1 }}
        getItemLayout={(_, index) => ({
          length: SCREEN_W,
          offset: SCREEN_W * index,
          index,
        })}
      />

      {/* Bottom controls */}
      <View
        style={{
          paddingHorizontal: 32,
          paddingBottom: 48,
          paddingTop: 20,
          backgroundColor: "#0B0B0F",
        }}
      >
        <DotsIndicator currentIndex={currentIndex} />

        <View style={{ marginTop: 20, gap: 12 }}>
          {!isLast ? (
            /* SUIVANT */
            <Pressable
              onPress={handleNext}
              style={{
                backgroundColor: "#FF6B00",
                borderRadius: 16,
                paddingVertical: 18,
                alignItems: "center",
                shadowColor: "#FF6B00",
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.4,
                shadowRadius: 16,
                elevation: 8,
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "900",
                  fontSize: 15,
                  fontStyle: "italic",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                SUIVANT
              </Text>
            </Pressable>
          ) : (
            <>
              {/* CRÉER MON COMPTE */}
              <Pressable
                onPress={() => void markSeenAndGo("/(auth)/register")}
                style={{
                  backgroundColor: "#FF6B00",
                  borderRadius: 16,
                  paddingVertical: 18,
                  alignItems: "center",
                  shadowColor: "#FF6B00",
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.4,
                  shadowRadius: 16,
                  elevation: 8,
                }}
              >
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontWeight: "900",
                    fontSize: 15,
                    fontStyle: "italic",
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}
                >
                  CRÉER MON COMPTE
                </Text>
              </Pressable>

              {/* J'AI DÉJÀ UN COMPTE */}
              <Pressable
                onPress={() => void markSeenAndGo("/(auth)/login")}
                style={{
                  borderRadius: 16,
                  paddingVertical: 18,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: "#2D2D2D",
                  backgroundColor: "transparent",
                }}
              >
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontWeight: "700",
                    fontSize: 15,
                  }}
                >
                  J'AI DÉJÀ UN COMPTE
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
