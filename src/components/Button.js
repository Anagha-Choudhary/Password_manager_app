// src/components/Button.js
import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../styles/theme';

export default function Button({
  title,
  onPress,
  variant = 'primary',   // 'primary' | 'secondary' | 'danger'
  loading = false,
  disabled = false,
  style,
}) {
  const isDisabled = disabled || loading;

  const bgColor = {
    primary:   colors.primary,
    secondary: colors.surface,
    danger:    colors.danger,
  }[variant];

  const textColor = variant === 'secondary' ? colors.primaryLight : colors.textPrimary;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.button,
        { backgroundColor: bgColor },
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading
        ? <ActivityIndicator color={colors.textPrimary} />
        : <Text style={[styles.label, { color: textColor }]}>{title}</Text>
      }
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical:   spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius:      radius.md,
    alignItems:        'center',
    justifyContent:    'center',
  },
  label: {
    fontSize:   16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  disabled: {
    opacity: 0.5,
  },
});
