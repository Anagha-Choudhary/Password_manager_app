// src/screens/GeneratorScreen.js
// Password Generator — configure rules, preview result, copy or use directly.

import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert, Clipboard, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { generatePassword, generatePassphrase } from '../utils/passwordGenerator';
import StrengthMeter, { getStrength } from '../components/StrengthMeter';
import Button from '../components/Button';
import { colors, spacing, radius, typography } from '../styles/theme';

// ─── Simple slider replacement (React Native has no built-in Slider in Expo bare)
// We use +/- buttons for length control — works on all platforms without extra deps.
function StepControl({ label, value, min, max, step = 1, onChange }) {
  return (
    <View style={sc.row}>
      <Text style={sc.label}>{label}</Text>
      <View style={sc.controls}>
        <TouchableOpacity
          style={sc.btn}
          onPress={() => onChange(Math.max(min, value - step))}
          activeOpacity={0.7}
        >
          <Text style={sc.btnText}>−</Text>
        </TouchableOpacity>
        <Text style={sc.value}>{value}</Text>
        <TouchableOpacity
          style={sc.btn}
          onPress={() => onChange(Math.min(max, value + step))}
          activeOpacity={0.7}
        >
          <Text style={sc.btnText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const sc = StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  label:    { ...typography.body, flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  btn:      { backgroundColor: colors.inputBg, borderRadius: radius.sm, width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  btnText:  { color: colors.primaryLight, fontSize: 20, lineHeight: 24, fontWeight: '600' },
  value:    { ...typography.heading3, minWidth: 36, textAlign: 'center' },
});

// ─── Toggle row ───────────────────────────────────────────────────────────────
function ToggleRow({ label, value, onChange }) {
  return (
    <View style={tr.row}>
      <Text style={tr.label}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={value ? colors.primaryLight : colors.textMuted}
      />
    </View>
  );
}

const tr = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  label: { ...typography.body },
});

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function GeneratorScreen({ navigation }) {
  // Mode
  const [mode, setMode] = useState('password'); // 'password' | 'passphrase'

  // Password options
  const [length,   setLength]   = useState(16);
  const [upper,    setUpper]    = useState(true);
  const [lower,    setLower]    = useState(true);
  const [numbers,  setNumbers]  = useState(true);
  const [symbols,  setSymbols]  = useState(true);
  const [easyRead, setEasyRead] = useState(false);

  // Passphrase options
  const [wordCount,     setWordCount]     = useState(4);
  const [separator,     setSeparator]     = useState('-');
  const [capitalize,    setCapitalize]    = useState(true);
  const [includeNumber, setIncludeNumber] = useState(true);

  // Output
  const [generated, setGenerated] = useState('');
  const [copied,    setCopied]    = useState(false);

  const SEPARATORS = ['-', '_', '.', ' ', '#'];

  const generate = useCallback(() => {
    let result;
    if (mode === 'password') {
      result = generatePassword({ length, upper, lower, numbers, symbols, easyRead });
    } else {
      result = generatePassphrase({ wordCount, separator, capitalize, includeNumber });
    }
    setGenerated(result);
    setCopied(false);
  }, [mode, length, upper, lower, numbers, symbols, easyRead, wordCount, separator, capitalize, includeNumber]);

  // Auto-generate on first render
  React.useEffect(() => { generate(); }, []);
  // Regenerate when options change
  React.useEffect(() => { if (generated) generate(); }, [mode, length, upper, lower, numbers, symbols, easyRead, wordCount, separator, capitalize, includeNumber]);

  function handleCopy() {
    if (!generated) return;
    Clipboard.setString(generated);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setTimeout(() => Clipboard.setString(''), 30000);
  }

  const { score } = getStrength(generated);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Password Generator</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Output preview */}
        <View style={styles.previewCard}>
          <Text style={styles.previewLabel}>GENERATED PASSWORD</Text>
          <Text style={styles.previewText} selectable numberOfLines={3}>
            {generated || '—'}
          </Text>
          <StrengthMeter password={generated} />
          <View style={styles.previewActions}>
            <Button
              title={copied ? '✓ Copied!' : '📋 Copy'}
              onPress={handleCopy}
              variant={copied ? 'secondary' : 'primary'}
              style={styles.copyBtn}
            />
            <TouchableOpacity onPress={generate} style={styles.refreshBtn} activeOpacity={0.7}>
              <Text style={styles.refreshIcon}>🔄</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mode selector */}
        <View style={styles.modeRow}>
          {['password', 'passphrase'].map(m => (
            <TouchableOpacity
              key={m}
              style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
              onPress={() => setMode(m)}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
                {m === 'password' ? '🔑 Password' : '📝 Passphrase'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Options card */}
        <View style={styles.optionsCard}>
          {mode === 'password' ? (
            <>
              <Text style={styles.sectionTitle}>Options</Text>
              <StepControl label="Length" value={length} min={8} max={64} onChange={setLength} />
              <View style={styles.divider} />
              <ToggleRow label="Uppercase  (A–Z)"  value={upper}    onChange={setUpper} />
              <ToggleRow label="Lowercase  (a–z)"  value={lower}    onChange={setLower} />
              <ToggleRow label="Numbers    (0–9)"  value={numbers}  onChange={setNumbers} />
              <ToggleRow label="Symbols  (!@#…)"   value={symbols}  onChange={setSymbols} />
              <View style={styles.divider} />
              <ToggleRow
                label="Easy to read (no 0/O/l/1)"
                value={easyRead}
                onChange={setEasyRead}
              />
            </>
          ) : (
            <>
              <Text style={styles.sectionTitle}>Passphrase Options</Text>
              <StepControl label="Word count" value={wordCount} min={3} max={8} onChange={setWordCount} />
              <View style={styles.divider} />
              <ToggleRow label="Capitalize words"   value={capitalize}    onChange={setCapitalize} />
              <ToggleRow label="Append number"      value={includeNumber} onChange={setIncludeNumber} />
              <View style={styles.divider} />
              <Text style={styles.sepLabel}>SEPARATOR</Text>
              <View style={styles.sepRow}>
                {SEPARATORS.map(s => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.sepBtn, separator === s && styles.sepBtnActive]}
                    onPress={() => setSeparator(s)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.sepBtnText, separator === s && styles.sepBtnTextActive]}>
                      {s === ' ' ? 'space' : s}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>

        {/* Strength guide */}
        <View style={styles.tipsCard}>
          <Text style={styles.sectionTitle}>💡 Tips</Text>
          <Text style={styles.tip}>• Aim for 16+ characters for strong security.</Text>
          <Text style={styles.tip}>• Passphrases are easier to remember and just as secure.</Text>
          <Text style={styles.tip}>• Never reuse passwords across different sites.</Text>
          <Text style={styles.tip}>• Enable symbols for the highest entropy passwords.</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },

  header: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   spacing.lg,
  },
  backBtn:  { padding: spacing.xs },
  backIcon: { color: colors.primaryLight, fontSize: 24 },
  title:    { ...typography.heading2 },

  // Preview
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius:    radius.lg,
    padding:         spacing.lg,
    marginBottom:    spacing.md,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  previewLabel: { ...typography.label, marginBottom: spacing.sm },
  previewText:  {
    color:         colors.accent,
    fontSize:      18,
    fontFamily:    'monospace',
    letterSpacing: 1.5,
    marginBottom:  spacing.md,
    lineHeight:    28,
  },
  previewActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  copyBtn:        { flex: 1 },
  refreshBtn:     {
    backgroundColor: colors.inputBg,
    borderRadius:    radius.md,
    width:  50,
    height: 50,
    alignItems:     'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  refreshIcon: { fontSize: 22 },

  // Mode tabs
  modeRow: {
    flexDirection:   'row',
    gap:             spacing.sm,
    marginBottom:    spacing.md,
  },
  modeBtn: {
    flex:            1,
    paddingVertical: spacing.sm,
    borderRadius:    radius.md,
    alignItems:      'center',
    backgroundColor: colors.surface,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  modeBtnActive:     { backgroundColor: colors.primary, borderColor: colors.primary },
  modeBtnText:       { ...typography.body, color: colors.textSecondary },
  modeBtnTextActive: { color: '#fff', fontWeight: '600' },

  // Options
  optionsCard: {
    backgroundColor: colors.surface,
    borderRadius:    radius.lg,
    padding:         spacing.lg,
    marginBottom:    spacing.md,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  sectionTitle: { ...typography.heading3, marginBottom: spacing.md },
  divider:      { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },

  // Separator picker
  sepLabel: { ...typography.label, marginBottom: spacing.sm },
  sepRow:   { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  sepBtn:   {
    paddingVertical:   spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius:      radius.sm,
    backgroundColor:   colors.inputBg,
    borderWidth:       1,
    borderColor:       colors.border,
  },
  sepBtnActive:     { backgroundColor: colors.primary, borderColor: colors.primary },
  sepBtnText:       { color: colors.textSecondary, fontFamily: 'monospace', fontSize: 15 },
  sepBtnTextActive: { color: '#fff' },

  // Tips
  tipsCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius:    radius.lg,
    padding:         spacing.lg,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  tip: { ...typography.caption, marginBottom: spacing.xs, lineHeight: 20 },
});
