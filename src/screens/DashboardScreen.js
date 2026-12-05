// src/screens/DashboardScreen.js
// Vault dashboard: lists all credentials, supports search, add, edit, delete.
// Auto-locks after 2 minutes of inactivity.

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, AppState, Alert, Modal, Switch, Share
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getCredentials, addCredential, updateCredential, deleteCredential } from '../utils/vaultUtils';
import CredentialCard from '../components/CredentialCard';
import AddEditModal   from '../components/AddEditModal';
import { colors, spacing, typography, radius } from '../styles/theme';

import { getAutoLockMs, setAutoLockMs, getExportPayload } from '../utils/authUtils';

export default function DashboardScreen({ navigation, route }) {
  const { encryptionKey } = route.params;

  const [credentials,  setCredentials]  = useState([]);
  const [search,       setSearch]       = useState('');
  const [loading,      setLoading]      = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editTarget,   setEditTarget]   = useState(null);

  const lockTimer   = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  const [settingsVisible, setSettingsVisible] = useState(false);
  const [autoLockMs, setAutoLockState] = useState(2 * 60 * 1000);

  useEffect(() => {
    getAutoLockMs().then(setAutoLockState);
  }, []);

  // ── Auto-lock ────────────────────────────────────────────────────────────
  function resetLockTimer() {
    if (lockTimer.current) clearTimeout(lockTimer.current);
    lockTimer.current = setTimeout(lockVault, autoLockMs);
  }

  function lockVault() {
    if (lockTimer.current) clearTimeout(lockTimer.current);
    navigation.replace('Login');
  }

  useEffect(() => {
    resetLockTimer();
    const sub = AppState.addEventListener('change', nextState => {
      if (appStateRef.current === 'active' && nextState === 'background') lockVault();
      appStateRef.current = nextState;
    });
    return () => {
      if (lockTimer.current) clearTimeout(lockTimer.current);
      sub.remove();
    };
  }, []);

  // ── Data loading ─────────────────────────────────────────────────────────
  const fetchCredentials = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getCredentials(encryptionKey);
      setCredentials(data);
    } catch {
      Alert.alert('Error', 'Failed to load vault.');
    } finally {
      setLoading(false);
    }
  }, [encryptionKey]);

  useEffect(() => { fetchCredentials(); }, [fetchCredentials]);

  // ── CRUD ─────────────────────────────────────────────────────────────────
  async function handleSave(form) {
    resetLockTimer();
    try {
      if (editTarget) {
        await updateCredential(encryptionKey, editTarget.id, form);
      } else {
        await addCredential(encryptionKey, form);
      }
      setModalVisible(false);
      setEditTarget(null);
      fetchCredentials();
    } catch {
      Alert.alert('Error', 'Could not save credential.');
    }
  }

  async function handleDelete(id) {
    resetLockTimer();
    try {
      await deleteCredential(encryptionKey, id);
      fetchCredentials();
    } catch {
      Alert.alert('Error', 'Could not delete credential.');
    }
  }

  function openAdd()            { resetLockTimer(); setEditTarget(null); setModalVisible(true); }
  function openEdit(credential) { resetLockTimer(); setEditTarget(credential); setModalVisible(true); }

  // ── Filtered list ────────────────────────────────────────────────────────
  const filtered = credentials.filter(c => {
    const q = search.toLowerCase();
    return !q || c.site.toLowerCase().includes(q) || c.username.toLowerCase().includes(q);
  });

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>🔐 Privacy Guard</Text>
          <Text style={styles.count}>
            {credentials.length} credential{credentials.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => { resetLockTimer(); setSettingsVisible(true); }}
            style={styles.navBtn}
          >
            <Text style={styles.navIcon}>⚙️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { resetLockTimer(); navigation.navigate('Audit', { encryptionKey }); }}
            style={styles.navBtn}
          >
            <Text style={styles.navIcon}>🛡️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { resetLockTimer(); navigation.navigate('Generator'); }}
            style={styles.navBtn}
          >
            <Text style={styles.navIcon}>🎲</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={lockVault} style={styles.navBtn}>
            <Text style={styles.navIcon}>🔒</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={t => { setSearch(t); resetLockTimer(); }}
          placeholder="Search site or username…"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>⏳</Text>
          <Text style={styles.emptyText}>Loading vault…</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>{search ? '🔎' : '🗝️'}</Text>
          <Text style={styles.emptyTitle}>
            {search ? 'No results' : 'Your vault is empty'}
          </Text>
          <Text style={styles.emptyText}>
            {search
              ? 'Try a different search term.'
              : 'Tap + below to add your first credential.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <CredentialCard
              credential={item}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onScrollBeginDrag={resetLockTimer}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={openAdd} activeOpacity={0.85}>
        <Text style={styles.fabIcon}>＋</Text>
      </TouchableOpacity>

      {/* Settings Modal */}
      <Modal visible={settingsVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.settingsSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <TouchableOpacity onPress={() => setSettingsVisible(false)}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>AUTO-LOCK TIMEOUT</Text>
            <View style={styles.timeoutRow}>
              {[
                { label: '1 min', val: 1 * 60 * 1000 },
                { label: '2 mins', val: 2 * 60 * 1000 },
                { label: '5 mins', val: 5 * 60 * 1000 },
                { label: 'Never', val: 999999999 },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.label}
                  style={[styles.timeoutBtn, autoLockMs === opt.val && styles.timeoutBtnActive]}
                  onPress={() => {
                    setAutoLockState(opt.val);
                    setAutoLockMs(opt.val);
                    resetLockTimer();
                  }}
                >
                  <Text style={[styles.timeoutText, autoLockMs === opt.val && styles.timeoutTextActive]}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>DATA MANAGEMENT</Text>
            <TouchableOpacity 
              style={styles.exportBtn}
              onPress={async () => {
                const payload = await getExportPayload();
                Share.share({ message: payload, title: 'Privacy Guard Vault Backup' });
              }}
            >
              <Text style={styles.exportBtnText}>📤 Export Encrypted Vault Backup</Text>
            </TouchableOpacity>
            <Text style={styles.exportHint}>
              Keep this safe! You can restore it on another device using your Master Password.
            </Text>
          </View>
        </View>
      </Modal>

      {/* Modal */}
      <AddEditModal
        visible={modalVisible}
        credential={editTarget}
        onSave={handleSave}
        onClose={() => { setModalVisible(false); setEditTarget(null); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection:     'row',
    justifyContent:    'space-between',
    alignItems:        'center',
    paddingHorizontal: spacing.lg,
    paddingVertical:   spacing.md,
  },
  appName:       { ...typography.heading2 },
  count:         { ...typography.caption, marginTop: 2 },
  headerActions: { flexDirection: 'row' },
  navBtn:        { padding: spacing.xs, marginLeft: spacing.xs },
  navIcon:       { fontSize: 22 },

  searchRow: {
    flexDirection:     'row',
    alignItems:        'center',
    backgroundColor:   colors.surface,
    borderRadius:      radius.md,
    marginHorizontal:  spacing.lg,
    marginBottom:      spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth:       1,
    borderColor:       colors.border,
  },
  searchIcon:  { fontSize: 16, marginRight: spacing.xs },
  searchInput: {
    flex:            1,
    paddingVertical: spacing.md,
    color:           colors.textPrimary,
    fontSize:        15,
  },
  clearBtn: { color: colors.textMuted, fontSize: 16, paddingLeft: spacing.sm },

  list: { paddingHorizontal: spacing.lg, paddingBottom: 100 },

  center:     { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyIcon:  { fontSize: 52, marginBottom: spacing.md },
  emptyTitle: { ...typography.heading3, marginBottom: spacing.xs },
  emptyText:  { ...typography.caption, textAlign: 'center' },

  fab: {
    position:        'absolute',
    bottom:          spacing.xl,
    right:           spacing.lg,
    width:           58,
    height:          58,
    borderRadius:    29,
    backgroundColor: colors.primary,
    alignItems:      'center',
    justifyContent:  'center',
    elevation:       6,
    shadowColor:     colors.primary,
    shadowOpacity:   0.5,
    shadowRadius:    8,
    shadowOffset:    { width: 0, height: 4 },
  },
  fabIcon: { color: '#fff', fontSize: 28, lineHeight: 32 },

  // Settings Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  settingsSheet: { backgroundColor: colors.surfaceAlt, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { ...typography.heading2 },
  sectionLabel: { ...typography.label, marginBottom: spacing.sm, marginTop: spacing.md },
  timeoutRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  timeoutBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', backgroundColor: colors.inputBg, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border },
  timeoutBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  timeoutText: { color: colors.textSecondary, fontSize: 13, fontWeight: '500' },
  timeoutTextActive: { color: '#fff', fontWeight: '700' },
  exportBtn: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, padding: spacing.md, borderRadius: radius.md, alignItems: 'center', marginTop: spacing.xs },
  exportBtnText: { color: colors.primaryLight, fontWeight: '600', fontSize: 15 },
  exportHint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
});
