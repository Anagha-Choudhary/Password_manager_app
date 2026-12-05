// src/styles/theme.js
// Centralised design tokens for Privacy Guard

export const colors = {
  background:    '#0f0f1a',
  surface:       '#1a1a2e',
  surfaceAlt:    '#16213e',
  primary:       '#7c3aed',   // violet
  primaryLight:  '#a78bfa',
  accent:        '#06b6d4',   // cyan
  success:       '#10b981',
  warning:       '#f59e0b',
  danger:        '#ef4444',
  textPrimary:   '#f1f5f9',
  textSecondary: '#94a3b8',
  textMuted:     '#475569',
  border:        '#2d2d44',
  inputBg:       '#1e1e32',
};

export const spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const radius = {
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  full: 999,
};

export const typography = {
  heading1: { fontSize: 28, fontWeight: '700', color: colors.textPrimary },
  heading2: { fontSize: 22, fontWeight: '600', color: colors.textPrimary },
  heading3: { fontSize: 18, fontWeight: '600', color: colors.textPrimary },
  body:     { fontSize: 15, fontWeight: '400', color: colors.textPrimary },
  caption:  { fontSize: 13, fontWeight: '400', color: colors.textSecondary },
  label:    { fontSize: 12, fontWeight: '500', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8 },
};
