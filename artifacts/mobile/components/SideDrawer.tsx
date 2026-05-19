import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Constants ────────────────────────────────────────────────────────────────

const SCREEN_W = Dimensions.get("window").width;
const DRAWER_W = Math.min(Math.round(SCREEN_W * 0.68), 280);
const STAGGER_MS = 55;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DrawerItem {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  sublabel: string;
  route?: string;
  onPress?: () => void;
  color?: string;
}

interface SideDrawerProps {
  visible: boolean;
  onClose: () => void;
  items: DrawerItem[];
  title?: string;
}

// ─── Item row ─────────────────────────────────────────────────────────────────

function DrawerRow({
  item,
  delay,
  drawerVisible,
  onClose,
}: {
  item: DrawerItem;
  delay: number;
  drawerVisible: boolean;
  onClose: () => void;
}) {
  const slideAnim = useRef(new Animated.Value(-16)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const accent = item.color ?? "#FF6B00";

  useEffect(() => {
    if (drawerVisible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 280,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 240,
          delay,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(-16);
      fadeAnim.setValue(0);
    }
  }, [drawerVisible, delay, slideAnim, fadeAnim]);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateX: slideAnim }],
      }}
    >
      <Pressable
        onPress={() => {
          onClose();
          if (item.onPress) {
            setTimeout(item.onPress, 220);
          } else if (item.route) {
            setTimeout(() => router.push(item.route as never), 220);
          }
        }}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 13,
          paddingHorizontal: 16,
          borderRadius: 14,
          backgroundColor: pressed ? `${accent}12` : "transparent",
          gap: 14,
          marginHorizontal: 8,
        })}
      >
        {/* Icon pill */}
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 13,
            backgroundColor: `${accent}14`,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: `${accent}25`,
          }}
        >
          <Ionicons name={item.icon} size={20} color={accent} />
        </View>

        {/* Labels */}
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: "#F1F1F1",
              fontWeight: "800",
              fontSize: 13,
              textTransform: "uppercase",
              letterSpacing: 0.3,
            }}
          >
            {item.label}
          </Text>
          <Text
            style={{
              color: "#6B7280",
              fontSize: 11,
              marginTop: 2,
              lineHeight: 15,
            }}
          >
            {item.sublabel}
          </Text>
        </View>

        {/* Arrow */}
        <Ionicons name="arrow-forward" size={13} color="#383838" />
      </Pressable>
    </Animated.View>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SideDrawer({
  visible,
  onClose,
  items,
  title = "MENU",
}: SideDrawerProps) {
  const translateX = useRef(new Animated.Value(-DRAWER_W)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const [modalVisible, setModalVisible] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      setModalVisible(true);
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          damping: 24,
          stiffness: 240,
          mass: 0.8,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: -DRAWER_W,
          useNativeDriver: true,
          damping: 24,
          stiffness: 240,
          mass: 0.8,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start(() => setModalVisible(false));
    }
  }, [visible, translateX, backdropOpacity]);

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={StyleSheet.absoluteFill}>

        {/* ── Backdrop ─────────────────────────────────────────────────── */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.60)" }]}
            onPress={onClose}
          />
        </Animated.View>

        {/* ── Panel (left side) ─────────────────────────────────────────── */}
        <Animated.View
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: DRAWER_W,
            backgroundColor: "#0C0C0C",
            borderRightWidth: 1,
            borderRightColor: "#1E1E1E",
            transform: [{ translateX }],
            paddingTop: insets.top,
            paddingBottom: insets.bottom + 16,
          }}
        >

          {/* ── Header ─────────────────────────────────────────────────── */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingLeft: 24,
              paddingRight: 16,
              paddingTop: 18,
              paddingBottom: 16,
            }}
          >
            {/* Brand mark */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View
                style={{
                  width: 3,
                  height: 20,
                  backgroundColor: "#FF6B00",
                  borderRadius: 2,
                }}
              />
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "900",
                  fontSize: 18,
                  letterSpacing: -0.5,
                  fontStyle: "italic",
                  textTransform: "uppercase",
                }}
              >
                {title}
              </Text>
            </View>

            {/* Close button */}
            <Pressable
              onPress={onClose}
              hitSlop={14}
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                backgroundColor: "#1C1C1C",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: "#2A2A2A",
              }}
            >
              <Ionicons name="close" size={16} color="#6B7280" />
            </Pressable>
          </View>

          {/* ── Separator ──────────────────────────────────────────────── */}
          <View
            style={{
              height: 1,
              backgroundColor: "#1A1A1A",
              marginLeft: 24,
              marginRight: 16,
              marginBottom: 20,
            }}
          />

          {/* ── Section label ──────────────────────────────────────────── */}
          <Text
            style={{
              color: "#3D3D3D",
              fontSize: 10,
              fontWeight: "800",
              textTransform: "uppercase",
              letterSpacing: 1.2,
              marginLeft: 24,
              marginBottom: 10,
            }}
          >
            Accès rapide
          </Text>

          {/* ── Items ──────────────────────────────────────────────────── */}
          <View style={{ gap: 2 }}>
            {items.map((item, index) => (
              <DrawerRow
                key={item.route ?? item.label}
                item={item}
                delay={index * STAGGER_MS}
                drawerVisible={visible}
                onClose={onClose}
              />
            ))}
          </View>

          {/* ── Footer brand mark ──────────────────────────────────────── */}
          <View
            style={{
              position: "absolute",
              bottom: insets.bottom + 20,
              left: 24,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Text
              style={{
                color: "#2A2A2A",
                fontSize: 11,
                fontWeight: "900",
                fontStyle: "italic",
                textTransform: "uppercase",
                letterSpacing: -0.3,
              }}
            >
              ATHL
            </Text>
            <Text
              style={{
                color: "#FF6B00",
                fontSize: 11,
                fontWeight: "900",
                fontStyle: "italic",
                textTransform: "uppercase",
                letterSpacing: -0.3,
              }}
            >
              O
            </Text>
          </View>

        </Animated.View>
      </View>
    </Modal>
  );
}
