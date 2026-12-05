// src/components/AddEditModal.js
import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TextInput, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { colors, spacing, radius, typography } from '../styles/theme';
import PasswordInput from './PasswordInput';
import StrengthMeter from './StrengthMeter';
import Button from './Button';
import { generatePassword } from '../utils/passwordGenerator';

export default function AddEditModal({ visible, credential, onSave, onClose }) {
  const isEdit = !!credential;

  const [site,     setSite]     = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notes,    setNotes]    = useState('');

  useEffect(() => {
    if (credential) {
      setSite(credential.site);
      setUsername(credential.username);
      setPassword(credential.password);
      setNotes(credential.notes || '');
    } else {
      setSite(''); setUsername(''); setPassword(''); setNotes('');
    }
  }, [credential, visible]);

  const canSave = site.trim() && username.trim() && password.trim();

  function handleSave() {
    if (!canSave) {
      Alert.alert('Validation Error', 'Please fill in all required fields (Site, Username, Password).');
      return;
    }
    onSave({ site, username, password, notes });
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheet}
        >
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <Text style={styles.title}>{isEdit ? 'Edit Credential' : 'Add Credential'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeIcon}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* Site */}
            <Text style={styles.label}>SITE / APP</Text>
            <TextInput
              style={styles.input}
              value={site}
              onChangeText={setSite}
              placeholder="e.g. github.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />

            {/* Username */}
            <Text style={styles.label}>USERNAME / EMAIL</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="e.g. alice@gmail.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            {/* Password */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs }}>
              <Text style={styles.label}>PASSWORD</Text>
              <TouchableOpacity onPress={() => setPassword(generatePassword())}>
                <Text style={{ color: colors.primaryLight, fontSize: 12, fontWeight: '600' }}>🎲 Generate</Text>
              </TouchableOpacity>
            </View>
            <PasswordInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
            />
            <StrengthMeter password={password} />

            {/* Notes */}
            <Text style={styles.label}>NOTES (optional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any extra info..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
            />

            <Button
              title={isEdit ? 'Save Changes' : 'Add to Vault'}
              onPress={handleSave}
              style={styles.saveBtn}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex:            1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent:  'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceAlt,
    borderTopLeftRadius:  radius.xl,
    borderTopRightRadius: radius.xl,
    padding:  spacing.lg,
    maxHeight: '90%',
  },
  handle: {
    width:           40,
    height:          4,
    backgroundColor: colors.border,
    borderRadius:    radius.full,
    alignSelf:       'center',
    marginBottom:    spacing.md,
  },
  titleRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   spacing.lg,
  },
  title:     { ...typography.heading2 },
  closeBtn:  { padding: spacing.xs },
  closeIcon: { color: colors.textSecondary, fontSize: 18 },

  label: { ...typography.label, marginBottom: spacing.xs },
  input: {
    backgroundColor:  colors.inputBg,
    borderRadius:     radius.md,
    borderWidth:      1,
    borderColor:      colors.border,
    paddingVertical:  spacing.md,
    paddingHorizontal: spacing.md,
    color:            colors.textPrimary,
    fontSize:         15,
    marginBottom:     spacing.md,
  },
  notesInput: { height: 90, textAlignVertical: 'top' },
  saveBtn:    { marginTop: spacing.sm, marginBottom: spacing.xl },
});
