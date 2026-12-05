// src/screens/AuditScreen.js
// Security Audit — scans the vault for weak, reused, and breached passwords.

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { loadVault }              from '../utils/authUtils';
import { auditVault, checkBreached } from '../utils/auditUtils';
import { colors, spacing, radius, typography } from '../styles/theme';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gradeColor(grade) {
  return { A: colors.success, B: colors.accent, C: colors.warning, D: colors.warning, F: colors.danger }[grade] ?? colors.textMuted;
}

function scoreColor(score) {
  if (score >= 4) return colors.success;
  if (score === 3) return colors.accent;
  if (score === 2) return colors.warning;
  return colors.danger;
}

// Removed ScoreRing component as per new requirements to simplify output

// ─── Entry card ───────────────────────────────────────────────────────────────

function EntryCard({ entry, onCheckBreach }) {
  const sc = scoreColor(entry.score);
  const isClean = !entry.reused && entry.issues.length === 0 && entry.breachCount === 0;

  return (
    <View style={[ec.card, entry.reused && ec.reusedBorder]}>
      <View style={ec.header}>
        {/* Score badge */}
        <View style={[ec.badge, { backgroundColor: sc + '22', borderColor: sc }]}>
          <Text style={[ec.badgeText, { color: sc }]}>{entry.score}/5</Text>
        </View>

        <View style={ec.info}>
          <Text style={ec.site} numberOfLines={1}>{entry.site}</Text>
          <Text style={ec.username} numberOfLines={1}>{entry.username}</Text>
        </View>

        {/* Breach check button */}
        <TouchableOpacity
          onPress={() => onCheckBreach(entry)}
          style={ec.breachBtn}
          activeOpacity={0.7}
          disabled={entry.breachCount !== null}
        >
          {entry.breachCount === null ? (
            <Text style={ec.breachBtnText}>Check{'\n'}breach</Text>
          ) : entry.breachCount === -1 ? (
            <ActivityIndicator size="small" color={colors.primaryLight} />
          ) : entry.breachCount === 0 ? (
            <Text style={[ec.breachBtnText, { color: colors.success }]}>✅ Safe</Text>
          ) : (
            <Text style={[ec.breachBtnText, { color: colors.danger }]}>
              🚨 {entry.breachCount.toLocaleString()}x
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Issues */}
      {isClean ? (
        <Text style={ec.clean}>✅ No issues found</Text>
      ) : (
        entry.issues.map((issue, i) => (
          <View key={i} style={ec.issueRow}>
            <Text style={ec.issueDot}>•</Text>
            <Text style={[ec.issueText, issue.includes('reused') && { color: colors.warning }]}>
              {issue}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const ec = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius:    radius.md,
    padding:         spacing.md,
    marginBottom:    spacing.sm,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  reusedBorder: { borderColor: colors.warning },
  header:       { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },

  badge:     {
    width: 44, height: 44, borderRadius: radius.sm,
    borderWidth: 1.5, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.sm,
  },
  badgeText: { fontSize: 13, fontWeight: '700' },

  info:     { flex: 1 },
  site:     { ...typography.body, fontWeight: '600' },
  username: { ...typography.caption, marginTop: 2 },

  breachBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical:   spacing.xs,
    borderRadius:      radius.sm,
    backgroundColor:   colors.inputBg,
    borderWidth:       1,
    borderColor:       colors.border,
    alignItems:        'center',
    minWidth:          60,
  },
  breachBtnText: {
    fontSize:   11,
    fontWeight: '600',
    color:      colors.primaryLight,
    textAlign:  'center',
    lineHeight: 16,
  },

  issueRow:  { flexDirection: 'row', alignItems: 'flex-start', marginTop: 2 },
  issueDot:  { color: colors.danger, marginRight: 6, marginTop: 1 },
  issueText: { ...typography.caption, flex: 1, color: colors.danger, lineHeight: 18 },
  clean:     { ...typography.caption, color: colors.success },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function AuditScreen({ navigation, route }) {
  const { encryptionKey } = route.params;

  const [report,   setReport]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [checking, setChecking] = useState(false); // breach batch check running

  const runAudit = useCallback(async () => {
    setLoading(true);
    try {
      const vault = await loadVault(encryptionKey);
      const r     = auditVault(vault);
      setReport(r);
    } catch {
      Alert.alert('Error', 'Could not load vault for audit.');
    } finally {
      setLoading(false);
    }
  }, [encryptionKey]);

  useEffect(() => { runAudit(); }, [runAudit]);

  // Check breach for a single entry
  async function handleCheckBreach(entry) {
    setReport(prev => ({
      ...prev,
      entries: prev.entries.map(e => e.id === entry.id ? { ...e, breachCount: -1 } : e),
    }));
    const count = await checkBreached(entry.password);
    setReport(prev => ({
      ...prev,
      entries: prev.entries.map(e =>
        e.id === entry.id ? { ...e, breachCount: count ?? 0 } : e
      ),
    }));
  }

  // Check all breaches at once
  async function handleCheckAll() {
    if (!report || checking) return;
    const unchecked = report.entries.filter(e => e.breachCount === null);
    if (!unchecked.length) return;

    setChecking(true);
    // Mark all as loading
    setReport(prev => ({
      ...prev,
      entries: prev.entries.map(e => e.breachCount === null ? { ...e, breachCount: -1 } : e),
    }));

    for (const entry of unchecked) {
      const count = await checkBreached(entry.password);
      setReport(prev => ({
        ...prev,
        entries: prev.entries.map(e =>
          e.id === entry.id ? { ...e, breachCount: count ?? 0 } : e
        ),
      }));
    }
    setChecking(false);
  }

  // ── Summary stats ──────────────────────────────────────────────────────────
  const stats = report ? {
    total:   report.entries.length,
    weak:    report.entries.filter(e => e.score < 3).length,
    reused:  report.entries.filter(e => e.reused).length,
    breached: report.entries.filter(e => e.breachCount > 0).length,
  } : null;

  // ── Sort: worst first ──────────────────────────────────────────────────────
  const sortedEntries = report
    ? [...report.entries].sort((a, b) => {
        const aRisk = (a.reused ? 10 : 0) + (5 - a.score);
        const bRisk = (b.reused ? 10 : 0) + (5 - b.score);
        return bRisk - aRisk;
      })
    : [];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Security Audit</Text>
        <TouchableOpacity onPress={runAudit} style={styles.refreshBtn}>
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Scanning vault…</Text>
        </View>
      ) : !report || report.entries.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>🗝️</Text>
          <Text style={styles.emptyText}>No credentials to audit yet.</Text>
        </View>
      ) : (
        <FlatList
          data={sortedEntries}
          keyExtractor={item => item.id}
          ListHeaderComponent={() => (
            <>
              {/* Status Banner */}
              <View style={[styles.statusBanner, { 
                backgroundColor: report.overall >= 80 ? colors.success + '22' : 
                                 report.overall >= 60 ? colors.warning + '22' : 
                                 colors.danger + '22',
                borderColor: report.overall >= 80 ? colors.success : 
                             report.overall >= 60 ? colors.warning : 
                             colors.danger 
              }]}>
                <Text style={styles.statusIcon}>
                  {report.overall >= 80 ? '✅' : report.overall >= 60 ? '⚠️' : '🚨'}
                </Text>
                <View style={styles.statusInfo}>
                  <Text style={[styles.statusTitle, { 
                    color: report.overall >= 80 ? colors.success : 
                           report.overall >= 60 ? colors.warning : 
                           colors.danger 
                  }]}>
                    {report.overall >= 80
                      ? 'Your vault is secure'
                      : report.overall >= 60
                      ? 'Some passwords need attention'
                      : 'Critical security risks found'}
                  </Text>
                  <Text style={styles.statusSub}>
                    Review the warnings below to improve your security.
                  </Text>
                </View>
              </View>

              {/* Stat pills */}
              <View style={styles.statsRow}>
                {[
                  { label: 'Total',   value: stats.total,   color: colors.textSecondary },
                  { label: 'Weak',    value: stats.weak,    color: stats.weak    > 0 ? colors.danger  : colors.success },
                  { label: 'Reused',  value: stats.reused,  color: stats.reused  > 0 ? colors.warning : colors.success },
                  { label: 'Breached',value: stats.breached,color: stats.breached> 0 ? colors.danger  : colors.success },
                ].map(({ label, value, color }) => (
                  <View key={label} style={styles.statPill}>
                    <Text style={[styles.statValue, { color }]}>{value}</Text>
                    <Text style={styles.statLabel}>{label}</Text>
                  </View>
                ))}
              </View>

              {/* Breach check all */}
              <TouchableOpacity
                style={[styles.checkAllBtn, checking && styles.checkAllDisabled]}
                onPress={handleCheckAll}
                disabled={checking}
                activeOpacity={0.8}
              >
                {checking
                  ? <><ActivityIndicator size="small" color={colors.primaryLight} style={{ marginRight: 8 }} />
                      <Text style={styles.checkAllText}>Checking breaches…</Text></>
                  : <><Text style={styles.checkAllIcon}>🔍</Text>
                      <Text style={styles.checkAllText}>Check All for Data Breaches (HIBP)</Text></>
                }
              </TouchableOpacity>

              <Text style={styles.hibpNote}>
                Uses k-anonymity — only a SHA-1 prefix is sent. Your passwords never leave this device.
              </Text>

              <Text style={styles.listTitle}>
                {sortedEntries.length} credential{sortedEntries.length !== 1 ? 's' : ''} · worst first
              </Text>
            </>
          )}
          renderItem={({ item }) => (
            <EntryCard entry={item} onCheckBreach={handleCheckBreach} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical:   spacing.md,
  },
  backBtn:     { padding: spacing.xs },
  backIcon:    { color: colors.primaryLight, fontSize: 24 },
  title:       { ...typography.heading2 },
  refreshBtn:  { padding: spacing.xs },
  refreshIcon: { fontSize: 22 },

  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { ...typography.caption, marginTop: spacing.md },
  emptyIcon:   { fontSize: 52, marginBottom: spacing.md },
  emptyText:   { ...typography.caption },

  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },

  // Status Banner
  statusBanner: {
    flexDirection:   'row',
    alignItems:      'center',
    borderRadius:    radius.lg,
    padding:         spacing.lg,
    marginBottom:    spacing.md,
    gap:             spacing.md,
    borderWidth:     1,
  },
  statusIcon:  { fontSize: 32 },
  statusInfo:  { flex: 1 },
  statusTitle: { ...typography.heading2, marginBottom: 4 },
  statusSub:   { ...typography.caption, color: colors.textPrimary },

  // Stat pills
  statsRow: {
    flexDirection:   'row',
    gap:             spacing.sm,
    marginBottom:    spacing.md,
  },
  statPill: {
    flex:            1,
    backgroundColor: colors.surface,
    borderRadius:    radius.md,
    padding:         spacing.sm,
    alignItems:      'center',
    borderWidth:     1,
    borderColor:     colors.border,
  },
  statValue: { fontSize: 22, fontWeight: '700' },
  statLabel: { ...typography.label, fontSize: 10, marginTop: 2 },

  // Breach check all
  checkAllBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius:    radius.md,
    padding:         spacing.md,
    marginBottom:    spacing.xs,
    borderWidth:     1,
    borderColor:     colors.primary,
    gap:             spacing.xs,
  },
  checkAllDisabled: { opacity: 0.6 },
  checkAllIcon:     { fontSize: 16 },
  checkAllText:     { color: colors.primaryLight, fontWeight: '600', fontSize: 14 },

  hibpNote:  {
    ...typography.caption,
    fontSize:     11,
    textAlign:    'center',
    marginBottom: spacing.md,
    color:        colors.textMuted,
  },
  listTitle: { ...typography.label, marginBottom: spacing.sm },
});
