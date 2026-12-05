/**
 * auditUtils.js
 * On-device security audit logic for Privacy Guard.
 * Mirrors python_utils/password_audit.py — same algorithms, runs in JS on the device.
 */

import { getStrength } from '../components/StrengthMeter';

// ─── Reuse detection ──────────────────────────────────────────────────────────

/**
 * Returns a Set of site names whose passwords are shared with at least one other entry.
 */
export function findReusedSites(credentials) {
  const groups = {};
  for (const c of credentials) {
    if (!groups[c.password]) groups[c.password] = [];
    groups[c.password].push(c.site);
  }
  const reused = new Set();
  for (const sites of Object.values(groups)) {
    if (sites.length > 1) sites.forEach(s => reused.add(s));
  }
  return reused;
}

// ─── Breach check (k-anonymity, HIBP API) ────────────────────────────────────

/**
 * SHA-1 hash a string and return { prefix, suffix }.
 * Only the prefix (5 chars) is sent to the HIBP API — plaintext never leaves device.
 *
 * Uses the Web Crypto API available in React Native's Hermes engine.
 */
export async function sha1KAnonymity(password) {
  const encoder = new TextEncoder();
  const data    = encoder.encode(password);
  const hashBuf = await crypto.subtle.digest('SHA-1', data);
  const hex     = Array.from(new Uint8Array(hashBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return { prefix: hex.slice(0, 5), suffix: hex.slice(5) };
}

/**
 * Query HIBP range API and return breach count for a password.
 * Returns null on network error (treated as unknown, not breached).
 */
export async function checkBreached(password) {
  try {
    const { prefix, suffix } = await sha1KAnonymity(password);
    const res  = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
    if (!res.ok) return null;
    const text = await res.text();
    const line = text.split('\n').find(l => l.startsWith(suffix));
    if (!line) return 0;
    return parseInt(line.split(':')[1], 10) || 0;
  } catch {
    return null; // network unavailable
  }
}

// ─── Full vault audit ─────────────────────────────────────────────────────────

/**
 * Audit all credentials and return a structured report.
 *
 * Each entry gets:
 *   score      0–5
 *   label      strength label
 *   issues     string[]
 *   reused     bool
 *   breachCount number | null  (null = not checked yet)
 *
 * Overall score: weighted average penalised for reuse.
 */
export function auditVault(credentials) {
  if (!credentials.length) return { overall: 100, grade: 'A', entries: [] };

  const reusedSites = findReusedSites(credentials);

  const entries = credentials.map(c => {
    const { score, label } = getStrength(c.password);
    const issues = [];

    if (c.password.length < 8)  issues.push('Too short');
    if (c.password.length < 12) issues.push('Consider 12+ characters');
    if (!/[A-Z]/.test(c.password)) issues.push('No uppercase letter');
    if (!/[a-z]/.test(c.password)) issues.push('No lowercase letter');
    if (!/[0-9]/.test(c.password)) issues.push('No number');
    if (!/[^A-Za-z0-9]/.test(c.password)) issues.push('No special character');

    const reused = reusedSites.has(c.site);
    if (reused) issues.push('Password reused on multiple sites');

    return {
      id:          c.id,
      site:        c.site,
      username:    c.username,
      score,
      label,
      issues,
      reused,
      breachCount: null, // populated async
    };
  });

  const avg     = entries.reduce((s, e) => s + e.score, 0) / entries.length;
  const penalty = reusedSites.size * 4;
  const overall = Math.max(0, Math.round((avg / 5) * 100 - penalty));
  const grade   = overall >= 90 ? 'A' : overall >= 75 ? 'B' : overall >= 60 ? 'C' : overall >= 40 ? 'D' : 'F';

  return { overall, grade, entries };
}
