import React from 'react'
import { Image, Text, View } from 'react-native'
import { colors } from './design-tokens'

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl'

export interface AvatarProps {
  name?: string
  uri?: string
  size?: AvatarSize
  color?: string
}

const DIM: Record<AvatarSize, number> = {
  sm: 32,
  md: 40,
  lg: 56,
  xl: 72,
}

const FONT: Record<AvatarSize, number> = {
  sm: 12,
  md: 14,
  lg: 20,
  xl: 26,
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

export function Avatar({ name = '', uri, size = 'md', color }: AvatarProps) {
  const dim = DIM[size]
  const fontSize = FONT[size]
  const r = dim / 2
  const bg = color ?? colors.cardAlt
  const border = color ? color + '50' : colors.border

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: dim, height: dim, borderRadius: r }}
      />
    )
  }

  return (
    <View
      style={{
        width: dim,
        height: dim,
        borderRadius: r,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          color: colors.textPrimary,
          fontSize,
          fontWeight: '900',
          letterSpacing: -0.5,
        }}
      >
        {name ? initials(name) : '?'}
      </Text>
    </View>
  )
}
