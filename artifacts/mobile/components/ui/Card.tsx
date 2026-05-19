import React from 'react'
import {
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { colors, radius, spacing } from './design-tokens'

export type CardVariant = 'default' | 'elevated' | 'highlighted'

export interface CardProps {
  children: React.ReactNode
  variant?: CardVariant
  onPress?: () => void
  style?: StyleProp<ViewStyle>
}

function variantStyle(variant: CardVariant): ViewStyle {
  if (variant === 'elevated') {
    return {
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.4,
      shadowRadius: 12,
      elevation: 8,
    }
  }
  if (variant === 'highlighted') {
    return {
      borderColor: colors.accent,
      shadowColor: colors.accent,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.28,
      shadowRadius: 16,
      elevation: 8,
    }
  }
  return { borderColor: colors.border }
}

export function Card({ children, variant = 'default', onPress, style }: CardProps) {
  const base: ViewStyle = {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderRadius: radius.xxl,
    padding: spacing.lg,
    ...variantStyle(variant),
  }

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.78} style={[base, style]}>
        {children}
      </TouchableOpacity>
    )
  }

  return <View style={[base, style]}>{children}</View>
}
