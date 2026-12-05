// src/screens/SetupScreen.js
// Shown only once when the user first launches the app.
// Creates and stores the master password hash + salt.

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { setupMasterPassword } from '../utils/authUtils';
import PasswordInput from '../components/PasswordInput';
import StrengthMeter, { getStrength } from '../components/StrengthMeter';
import Button from '../components/Button';
import { colors, spacing, typography } from '../styles/theme';

export default function SetupScreen({ navigation }) {
  const [password, setPassword]   = useState('');
  const [confirm, setConfirm]     = useState('');
  const [loading, setLoading]     = useState(false);

  const { score } = getStrength(password);
  const isWeak    = password.length > 0 && score < 3;
  const mismatch  = confirm.length > 0 && confirm !== password;
  const canSubmit = password.length >= 8 && password === confirm && !loading;

  async function handleSetup() {
    if (!canSubmit) return;
    setLoading(true);
    try {
      await setupMasterPassword(password);
      navigation.replace('Login');
    } catch (e) {
      Alert.alert('Error', 'Failed to set up master password. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo area */}
          <View style={styles.hero}>
            <Text style={styles.lock}>🔐</Text>
            <Text style={styles.appName}>Privacy Guard</Text>
            <Text style={styles.tagline}>Your credentials, only on your device.</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Create Master Password</Text>
            <Text style={styles.cardSub}>
              This is the only password you'll need to remember.{'\n'}
              It is never stored or sent anywhere.
            </Text>

            <PasswordInput
              label="Master Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Min. 8 characters"
            />

            <StrengthMeter password={password} />

            {isWeak && (
              <Text style={styles.hint}>
                💡 Use uppercase, numbers, and symbols for a stronger password.
              </Text>
            )}

            <PasswordInput
              label="Confirm Password"
              value={confirm}
              onChangeText={setConfirm}
              placeholder="Re-enter password"
            />

            {mismatch && (
              <Text style={styles.error}>Passwords do not match.</Text>
            )}

            <Button
              title="Create Vault"
              onPress={handleSetup}
              disabled={!canSubmit}
              loading={loading}
              style={styles.btn}
            />
          </View>

          <Text style={styles.footer}>
            By continuing, all data stays local to this device.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: colors.background },
  flex:      { flex: 1 },
  container: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center' },

  hero: { alignItems: 'center', marginBottom: spacing.xl },
  lock: { fontSize: 56, marginBottom: spacing.sm },
  appName: { ...typography.heading1, fontSize: 32, marginBottom: spacing.xs },
  tagline: { ...typography.caption, textAlign: 'center' },

  card: {
    backgroundColor: colors.surface,
    borderRadius:    16,
    padding:         spacing.lg,
    marginBottom:    spacing.lg,
  },
  cardTitle: { ...typography.heading2, marginBottom: spacing.xs },
  cardSub:   { ...typography.caption, marginBottom: spacing.lg, lineHeight: 20 },

  hint:  { color: colors.warning,  fontSize: 13, marginTop: -spacing.sm, marginBottom: spacing.md },
  error: { color: colors.danger,   fontSize: 13, marginTop: -spacing.sm, marginBottom: spacing.md },

  btn:    { marginTop: spacing.sm },
  footer: { ...typography.caption, textAlign: 'center' },
});
