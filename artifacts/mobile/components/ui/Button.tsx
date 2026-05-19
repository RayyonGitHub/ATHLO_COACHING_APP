import React, { useRef } from 'react'
import {
  ActivityIndicator,
  Animated,
  Pressable,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { colors, radius, spacing } from './design-tokens'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps {
  label: string
  onPress: () => void
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  disabled?: boolean
  fullWidth?: boolean
  style?: StyleProp<ViewStyle>
}

type VariantTokens = { bg: string; border: string; text: string }

const VARIANT: Record<ButtonVariant, VariantTokens> = {
  primary:   { bg: colors.accent,   border: colors.accent,   text: colors.textPrimary },
  secondary: { bg: colors.cardAlt,  border: colors.border,   text: colors.textPrimary },
  ghost:     { bg: 'transparent',   border: colors.border,   text: colors.textSecondary },
  danger:    { bg: colors.error,    border: colors.error,    text: colors.textPrimary },
}

type SizeTokens = { paddingH: number; paddingV: number; fontSize: number }

const SIZE: Record<ButtonSize, SizeTokens> = {
  sm: { paddingH: spacing.md,  paddingV: spacing.xs + 2, fontSize: 11 },
  md: { paddingH: spacing.xl,  paddingV: spacing.sm + 2, fontSize: 13 },
  lg: { paddingH: spacing.xxl, paddingV: spacing.md,     fontSize: 15 },
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current
  const vc = VARIANT[variant]
  const sc = SIZE[size]

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 50,
      bounciness: 0,
    }).start()

  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 3,
    }).start()

  return (
    <Animated.View
      style={[
        { transform: [{ scale }] },
        fullWidth && { alignSelf: 'stretch' },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled || loading}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          backgroundColor: vc.bg,
          borderWidth: 1,
          borderColor: vc.border,
          borderRadius: radius.md,
          paddingHorizontal: sc.paddingH,
          paddingVertical: sc.paddingV,
          opacity: disabled ? 0.4 : 1,
          ...(fullWidth && { width: '100%' }),
        }}
      >
        {loading ? <ActivityIndicator size="small" color={vc.text} /> : null}
        <Text
          style={{
            color: vc.text,
            fontSize: sc.fontSize,
            fontWeight: '900',
            textTransform: 'uppercase',
            letterSpacing: 1.2,
          }}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  )
}
