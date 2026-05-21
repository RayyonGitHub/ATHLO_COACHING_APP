import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, Text } from "react-native";

interface ToastProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  type: "success" | "error";
}

const DURATION = 3500;

export function Toast({ isOpen, onClose, message, type }: ToastProps) {
  const translateY = useRef(new Animated.Value(120)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visible, setVisible] = useState(false);

  const bgColor = type === "success" ? "#052E16" : "#450A0A";
  const borderColor = type === "success" ? "#166534" : "#7F1D1D";

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      translateY.setValue(120);
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
      timerRef.current = setTimeout(() => {
        Animated.timing(translateY, {
          toValue: 120,
          duration: 200,
          useNativeDriver: true,
        }).start(() => {
          setVisible(false);
          onClose();
        });
      }, DURATION);
    } else {
      if (timerRef.current) clearTimeout(timerRef.current);
      Animated.timing(translateY, {
        toValue: 120,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!visible) return null;

  return (
    <Animated.View
      style={{
        position: "absolute",
        bottom: 100,
        left: 16,
        right: 16,
        zIndex: 9999,
        transform: [{ translateY }],
      }}
    >
      <Pressable
        onPress={onClose}
        style={{
          backgroundColor: bgColor,
          borderRadius: 12,
          borderWidth: 1,
          borderColor,
          paddingHorizontal: 16,
          paddingVertical: 12,
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "600", fontSize: 14 }}>
          {message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
