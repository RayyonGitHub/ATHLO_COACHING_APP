import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, spacing } from './design-tokens'

export interface EmptyStateProps {
  icon: React.ComponentProps<typeof Ionicons>['name']
  title: string
  subtitle?: string
  ctaLabel?: string
  onCta?: () => void
}

export function EmptyState({ icon, title, subtitle, ctaLabel, onCta }: EmptyStateProps) {
  const hasCta = ctaLabel !== undefined && onCta !== undefined

  return (
    <View
      style={{
        alignItems: 'center',
        paddingVertical: spacing.xxxl * 2,
        paddingHorizontal: spacing.xxl,
      }}
    >
      <View
        style={{
          width: 76,
          height: 76,
          borderRadius: radius.xl,
          backgroundColor: 'rgba(255,107,0,0.08)',
          borderWidth: 1,
          borderColor: 'rgba(255,107,0,0.18)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.xl,
        }}
      >
        <Ionicons name={icon} size={30} color={colors.accent} />
      </View>

      <Text
        style={{
          color: colors.textPrimary,
          fontWeight: '900',
          fontSize: 17,
          textAlign: 'center',
          marginBottom: spacing.sm,
        }}
      >
        {title}
      </Text>

      {subtitle ? (
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: 13,
            textAlign: 'center',
            lineHeight: 20,
            marginBottom: hasCta ? spacing.xl : 0,
          }}
        >
          {subtitle}
        </Text>
      ) : null}

      {hasCta ? (
        <Pressable
          onPress={onCta}
          style={({ pressed }) => ({
            backgroundColor: pressed
              ? 'rgba(255,107,0,0.18)'
              : 'rgba(255,107,0,0.10)',
            borderWidth: 1,
            borderColor: 'rgba(255,107,0,0.30)',
            borderRadius: radius.md,
            paddingHorizontal: spacing.xxl,
            paddingVertical: spacing.sm + 2,
          })}
        >
          <Text
            style={{
              color: colors.accent,
              fontWeight: '700',
              fontSize: 13,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
            }}
          >
            {ctaLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
