// src/components/StrengthMeter.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, radius } from '../styles/theme';

/** Returns 0–4 strength score and a label */
export function getStrength(password) {
  if (!password) return { score: 0, label: '' };
  let score = 0;
  if (password.length >= 8)  score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password))  score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
  const safeScore = Math.min(score, 5);
  return { score: safeScore, label: labels[safeScore] };
}

const SEGMENT_COLORS = [
  colors.danger,    // 1
  colors.warning,   // 2
  colors.warning,   // 3
  colors.success,   // 4
  colors.accent,    // 5
];

export default function StrengthMeter({ password }) {
  const { score, label } = getStrength(password);
  if (!password) return null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.bars}>
        {[1, 2, 3, 4, 5].map(i => (
          <View
            key={i}
            style={[
              styles.bar,
              { backgroundColor: i <= score ? SEGMENT_COLORS[score - 1] : colors.border },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.label, { color: score > 0 ? SEGMENT_COLORS[score - 1] : colors.textMuted }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  bars: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: spacing.xs,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'right',
  },
});
