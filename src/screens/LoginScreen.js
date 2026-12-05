// src/screens/LoginScreen.js
// Shown every time the app opens or session auto-locks.
// Verifies master password and passes the derived encryption key to Dashboard.

import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Animated,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { verifyMasterPassword } from '../utils/authUtils';
import PasswordInput from '../components/PasswordInput';
import Button from '../components/Button';
import { colors, spacing, typography } from '../styles/theme';

const MAX_ATTEMPTS  = 5;
const LOCKOUT_SECS  = 30;

export default function LoginScreen({ navigation }) {
  const [password, setPassword]       = useState('');
  const [loading, setLoading]         = useState(false);
  const [attempts, setAttempts]       = useState(0);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [countdown, setCountdown]     = useState(0);
  const [errorMsg, setErrorMsg]       = useState('');

  // Shake animation for wrong password
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // Countdown timer when locked out
  useEffect(() => {
    if (!lockedUntil) return;
    const interval = setInterval(() => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockedUntil(null);
        setCountdown(0);
        setAttempts(0);
        clearInterval(interval);
      } else {
        setCountdown(remaining);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [lockedUntil]);

  function shake() {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue:  10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue:   8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue:  -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue:   0, duration: 60, useNativeDriver: true }),
    ]).start();
  }

  async function handleLogin() {
    if (lockedUntil || loading || !password) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const { success, encryptionKey } = await verifyMasterPassword(password);

      if (success) {
        // Navigate with encryption key in memory — never stored
        navigation.replace('Dashboard', { encryptionKey });
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        shake();
        setPassword('');

        if (newAttempts >= MAX_ATTEMPTS) {
          const until = Date.now() + LOCKOUT_SECS * 1000;
          setLockedUntil(until);
          setErrorMsg(`Too many attempts. Locked for ${LOCKOUT_SECS}s.`);
        } else {
          const left = MAX_ATTEMPTS - newAttempts;
          setErrorMsg(`Incorrect password. ${left} attempt${left !== 1 ? 's' : ''} remaining.`);
        }
      }
    } catch (e) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const isLocked  = !!lockedUntil;
  const canSubmit = !!password && !loading && !isLocked;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.hero}>
            <Text style={styles.lock}>🔐</Text>
            <Text style={styles.appName}>Privacy Guard</Text>
            <Text style={styles.tagline}>Enter your master password to unlock</Text>
          </View>

          {/* Login card */}
          <Animated.View
            style={[styles.card, { transform: [{ translateX: shakeAnim }] }]}
          >
            <PasswordInput
              label="Master Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter master password"
            />

            {!!errorMsg && (
              <Text style={[
                styles.errorMsg,
                isLocked && { color: colors.warning },
              ]}>
                {isLocked ? `🔒 ${errorMsg} (${countdown}s)` : `⚠️ ${errorMsg}`}
              </Text>
            )}

            <Button
              title={isLocked ? `Locked (${countdown}s)` : 'Unlock Vault'}
              onPress={handleLogin}
              disabled={!canSubmit}
              loading={loading}
            />
          </Animated.View>

          {/* Attempts indicator */}
          {attempts > 0 && !isLocked && (
            <View style={styles.dotsRow}>
              {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    { backgroundColor: i < attempts ? colors.danger : colors.border },
                  ]}
                />
              ))}
            </View>
          )}

          <Text style={styles.footer}>
            All data is stored locally and encrypted on this device.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: colors.background },
  flex:      { flex: 1 },
  container: { flex: 1, padding: spacing.lg, justifyContent: 'center' },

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

  errorMsg: {
    color:        colors.danger,
    fontSize:     13,
    marginBottom: spacing.md,
    textAlign:    'center',
  },

  dotsRow: {
    flexDirection:  'row',
    justifyContent: 'center',
    gap:            8,
    marginBottom:   spacing.lg,
  },
  dot: {
    width:        10,
    height:       10,
    borderRadius: 5,
  },

  footer: { ...typography.caption, textAlign: 'center' },
});
