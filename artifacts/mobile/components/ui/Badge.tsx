import React from 'react'
import { Text, View } from 'react-native'
import { colors, radius, spacing } from './design-tokens'

export type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'accent'
export type BadgeSize = 'sm' | 'md'

export interface BadgeProps {
  label: string
  variant?: BadgeVariant
  size?: BadgeSize
}

type VariantTokens = { bg: string; text: string; border: string }

const VARIANT: Record<BadgeVariant, VariantTokens> = {
  default: {
    bg: colors.cardAlt,
    text: colors.textSecondary,
    border: colors.border,
  },
  success: {
    bg: 'rgba(34,197,94,0.12)',
    text: colors.success,
    border: 'rgba(34,197,94,0.28)',
  },
  warning: {
    bg: 'rgba(245,158,11,0.12)',
    text: colors.warning,
    border: 'rgba(245,158,11,0.28)',
  },
  error: {
    bg: 'rgba(239,68,68,0.12)',
    text: colors.error,
    border: 'rgba(239,68,68,0.28)',
  },
  accent: {
    bg: 'rgba(255,107,0,0.12)',
    text: colors.accent,
    border: 'rgba(255,107,0,0.28)',
  },
}

type SizeTokens = { paddingH: number; paddingV: number; fontSize: number }

const SIZE: Record<BadgeSize, SizeTokens> = {
  sm: { paddingH: spacing.sm,  paddingV: 2,         fontSize: 10 },
  md: { paddingH: spacing.md,  paddingV: spacing.xs, fontSize: 12 },
}

export function Badge({ label, variant = 'default', size = 'md' }: BadgeProps) {
  const vc = VARIANT[variant]
  const sc = SIZE[size]

  return (
    <View
      style={{
        backgroundColor: vc.bg,
        borderWidth: 1,
        borderColor: vc.border,
        borderRadius: radius.full,
        paddingHorizontal: sc.paddingH,
        paddingVertical: sc.paddingV,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          color: vc.text,
          fontSize: sc.fontSize,
          fontWeight: '700',
          textTransform: 'uppercase',
          letterSpacing: 0.6,
        }}
      >
        {label}
      </Text>
    </View>
  )
}
