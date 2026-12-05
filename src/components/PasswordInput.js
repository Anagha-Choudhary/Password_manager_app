// src/components/PasswordInput.js
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../styles/theme';

export default function PasswordInput({
  value,
  onChangeText,
  placeholder = 'Password',
  label,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          onPress={() => setVisible(v => !v)}
          style={styles.toggle}
          activeOpacity={0.7}
        >
          <Text style={styles.toggleText}>{visible ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize:    12,
    fontWeight:  '500',
    color:       colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection:  'row',
    alignItems:     'center',
    backgroundColor: colors.inputBg,
    borderRadius:   radius.md,
    borderWidth:    1,
    borderColor:    colors.border,
  },
  input: {
    flex:        1,
    paddingVertical:   spacing.md,
    paddingHorizontal: spacing.md,
    color:       colors.textPrimary,
    fontSize:    16,
  },
  toggle: {
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.md,
  },
  toggleText: {
    fontSize: 18,
  },
});
