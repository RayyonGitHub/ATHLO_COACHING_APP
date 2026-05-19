import React, { useState } from 'react'
import {
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, spacing } from './design-tokens'

export interface InputProps extends TextInputProps {
  label?: string
  error?: string
  containerStyle?: StyleProp<ViewStyle>
  rightElement?: React.ReactNode
}

export function Input({
  label,
  error,
  containerStyle,
  style,
  rightElement,
  ...rest
}: InputProps) {
  const [focused, setFocused] = useState(false)

  const borderColor = error
    ? colors.error
    : focused
    ? colors.accent
    : colors.border

  const inputStyle: StyleProp<TextStyle> = [
    {
      backgroundColor: colors.cardAlt,
      borderWidth: 1,
      borderColor,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '500',
    },
    rightElement ? ({ paddingRight: 48 } as TextStyle) : null,
    style,
  ]

  return (
    <View style={containerStyle}>
      {label ? (
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: 11,
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: 0.8,
            marginBottom: spacing.xs,
          }}
        >
          {label}
        </Text>
      ) : null}

      <View>
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true)
            rest.onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            rest.onBlur?.(e)
          }}
          style={inputStyle}
        />
        {rightElement}
      </View>

      {error ? (
        <Text
          style={{
            color: colors.error,
            fontSize: 11,
            fontWeight: '500',
            marginTop: spacing.xs,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  )
}

export function PasswordInput({
  containerStyle,
  ...props
}: Omit<InputProps, 'secureTextEntry' | 'rightElement'>) {
  const [visible, setVisible] = useState(false)

  return (
    <Input
      {...props}
      containerStyle={containerStyle}
      secureTextEntry={!visible}
      rightElement={
        <Pressable
          onPress={() => setVisible((v) => !v)}
          style={{
            position: 'absolute',
            right: spacing.md,
            top: 0,
            bottom: 0,
            justifyContent: 'center',
            padding: spacing.xs,
          }}
        >
          <Ionicons
            name={visible ? 'eye-outline' : 'eye-off-outline'}
            size={18}
            color={colors.textMuted}
          />
        </Pressable>
      }
    />
  )
}
