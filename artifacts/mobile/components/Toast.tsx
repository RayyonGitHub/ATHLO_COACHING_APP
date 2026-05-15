import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, Text, View } from "react-native";

interface ToastProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  type: "success" | "error";
}

const DURATION = 3500;

export function Toast({ isOpen, onClose, message, type }: ToastProps) {
  const translateY = useRef(new Animated.Value(120)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const [containerWidth, setContainerWidth] = useState(0);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  const color = type === "success" ? "#22C55E" : "#EF4444";
  const bgColor = type === "success" ? "#052E16" : "#450A0A";
  const borderColor = type === "success" ? "#166534" : "#7F1D1D";

  useEffect(() => {
    if (isOpen) {
      if (animRef.current) animRef.current.stop();
      progress.setValue(1);

      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        animRef.current = Animated.timing(progress, {
          toValue: 0,
          duration: DURATION,
          useNativeDriver: false,
        });
        animRef.current.start(({ finished }) => {
          if (finished) {
            Animated.timing(translateY, {
              toValue: 120,
              duration: 200,
              useNativeDriver: true,
            }).start(() => onClose());
          }
        });
      });
    } else {
      if (animRef.current) {
        animRef.current.stop();
        animRef.current = null;
      }
      Animated.timing(translateY, {
        toValue: 120,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, containerWidth],
  });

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
      pointerEvents={isOpen ? "auto" : "none"}
    >
      <Pressable
        onPress={onClose}
        style={{
          backgroundColor: bgColor,
          borderRadius: 12,
          borderWidth: 1,
          borderColor,
          overflow: "hidden",
        }}
      >
        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <Text style={{ color: "#fff", fontWeight: "600", fontSize: 14 }}>
            {message}
          </Text>
        </View>
        <View
          onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
          style={{ height: 3, backgroundColor: "#1a1a1a" }}
        >
          <Animated.View
            style={{ height: 3, backgroundColor: color, width: progressWidth }}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}
