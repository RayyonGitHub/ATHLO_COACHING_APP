import React, { useEffect, useRef } from 'react'
import { Animated, View, type ViewStyle } from 'react-native'
import { colors, radius, spacing } from './design-tokens'

export interface SkeletonLoaderProps {
  width?: number | `${number}%`
  height: number
  borderRadius?: number
  style?: ViewStyle
}

export function SkeletonLoader({
  width = '100%',
  height,
  borderRadius = radius.sm,
  style,
}: SkeletonLoaderProps) {
  const anim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [anim])

  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.6] })

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: colors.cardAlt, opacity }, style]}
    />
  )
}

export function SkeletonCard({ style }: { style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: radius.xxl,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing.lg,
          gap: spacing.md,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <SkeletonLoader width={44} height={44} borderRadius={radius.full} />
        <View style={{ flex: 1, gap: spacing.sm }}>
          <SkeletonLoader width="55%" height={13} borderRadius={radius.sm} />
          <SkeletonLoader width="35%" height={10} borderRadius={radius.sm} />
        </View>
      </View>
      <SkeletonLoader height={11} borderRadius={radius.sm} />
      <SkeletonLoader width="78%" height={11} borderRadius={radius.sm} />
    </View>
  )
}

export function SkeletonList({ count = 3, style }: { count?: number; style?: ViewStyle }) {
  return (
    <View style={[{ gap: spacing.sm }, style]}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            backgroundColor: colors.card,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            padding: spacing.md,
          }}
        >
          <SkeletonLoader width={44} height={44} borderRadius={radius.full} />
          <View style={{ flex: 1, gap: spacing.sm }}>
            <SkeletonLoader width="50%" height={13} borderRadius={radius.sm} />
            <SkeletonLoader width="72%" height={10} borderRadius={radius.sm} />
          </View>
        </View>
      ))}
    </View>
  )
}

export function SkeletonKPI({ style }: { style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }, style]}>
      {Array.from({ length: 4 }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            minWidth: '45%',
            backgroundColor: colors.card,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            padding: spacing.lg,
            gap: spacing.sm,
          }}
        >
          <SkeletonLoader width="42%" height={10} borderRadius={radius.sm} />
          <SkeletonLoader width="65%" height={24} borderRadius={radius.sm} />
          <SkeletonLoader width="50%" height={10} borderRadius={radius.sm} />
        </View>
      ))}
    </View>
  )
}
