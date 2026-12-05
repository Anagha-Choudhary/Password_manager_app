// src/components/CredentialCard.js
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, Clipboard,
} from 'react-native';
import { colors, spacing, radius, typography } from '../styles/theme';

/** Returns 2-letter initials from a site name for the avatar */
function siteInitials(site) {
  return site.replace(/https?:\/\//, '').slice(0, 2).toUpperCase();
}

/** Picks a consistent colour from a palette based on site name */
const AVATAR_COLORS = [
  '#7c3aed', '#0891b2', '#059669', '#d97706',
  '#dc2626', '#7c3aed', '#db2777', '#65a30d',
];
function avatarColor(site) {
  let hash = 0;
  for (let i = 0; i < site.length; i++) hash = site.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function CredentialCard({ credential, onEdit, onDelete }) {
  const [revealed, setRevealed] = useState(false);

  function handleCopyPassword() {
    Clipboard.setString(credential.password);
    Alert.alert('Copied', 'Password copied to clipboard. It will be cleared in 30 seconds.');
    setTimeout(() => Clipboard.setString(''), 30000);
  }

  function handleCopyUsername() {
    Clipboard.setString(credential.username);
    Alert.alert('Copied', 'Username copied to clipboard.');
  }

  function confirmDelete() {
    Alert.alert(
      'Delete Credential',
      `Remove ${credential.site} from your vault?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(credential.id) },
      ]
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: avatarColor(credential.site) }]}>
          <Text style={styles.avatarText}>{siteInitials(credential.site)}</Text>
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.site} numberOfLines={1}>{credential.site}</Text>
          <TouchableOpacity onPress={handleCopyUsername} activeOpacity={0.7}>
            <Text style={styles.username} numberOfLines={1}>
              {credential.username} {'  '}
              <Text style={styles.copyHint}>tap to copy</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => onEdit(credential)} style={styles.iconBtn}>
            <Text style={styles.icon}>✏️</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={confirmDelete} style={styles.iconBtn}>
            <Text style={styles.icon}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Password row */}
      <View style={styles.passwordRow}>
        <Text style={styles.passwordLabel}>PASSWORD</Text>
        <Text style={styles.passwordValue}>
          {revealed ? credential.password : '••••••••••••'}
        </Text>
        <TouchableOpacity onPress={() => setRevealed(v => !v)} style={styles.iconBtn}>
          <Text style={styles.icon}>{revealed ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleCopyPassword} style={styles.iconBtn}>
          <Text style={styles.icon}>📋</Text>
        </TouchableOpacity>
      </View>

      {credential.notes ? (
        <Text style={styles.notes} numberOfLines={2}>{credential.notes}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius:    radius.md,
    padding:         spacing.md,
    marginBottom:    spacing.sm,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems:    'center',
    marginBottom:  spacing.sm,
  },
  avatar: {
    width:          42,
    height:         42,
    borderRadius:   radius.sm,
    alignItems:     'center',
    justifyContent: 'center',
    marginRight:    spacing.sm,
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  headerInfo: { flex: 1 },
  site:       { ...typography.heading3, fontSize: 15 },
  username:   { ...typography.caption, marginTop: 2 },
  copyHint:   { color: colors.primary, fontSize: 11 },

  actions:  { flexDirection: 'row' },
  iconBtn:  { padding: spacing.xs, marginLeft: 2 },
  icon:     { fontSize: 16 },

  passwordRow: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: colors.inputBg,
    borderRadius:    radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  passwordLabel: {
    ...typography.label,
    fontSize: 10,
    marginRight: spacing.sm,
    color: colors.textMuted,
  },
  passwordValue: {
    flex:       1,
    color:      colors.textPrimary,
    fontSize:   14,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },

  notes: {
    ...typography.caption,
    marginTop:    spacing.sm,
    fontStyle:    'italic',
    color:        colors.textMuted,
  },
});
