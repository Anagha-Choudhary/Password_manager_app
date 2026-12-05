/**
 * authUtils.js
 * Core cryptography and authentication utilities for Privacy Guard.
 *
 * Design:
 *  - Master password is NEVER stored. Only a salted SHA-256 hash is saved.
 *  - Vault data is AES-encrypted using a key derived from the master password + salt.
 *  - All sensitive data lives in expo-secure-store (backed by Keychain / Keystore).
 */

import * as SecureStore from 'expo-secure-store';
import CryptoJS from 'crypto-js';

// ─── SecureStore keys ────────────────────────────────────────────────────────
const KEY_PASSWORD_HASH = 'pg_password_hash';
const KEY_SALT          = 'pg_salt';
const KEY_VAULT         = 'pg_vault';
const KEY_AUTO_LOCK     = 'pg_auto_lock';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Generate a random 128-bit hex salt */
function generateSalt() {
  return CryptoJS.lib.WordArray.random(16).toString(CryptoJS.enc.Hex);
}

/** Derive an AES encryption key from password + salt using PBKDF2 */
function deriveKey(password, salt) {
  return CryptoJS.PBKDF2(password, salt, {
    keySize: 256 / 32,   // 256-bit key
    iterations: 10000,
  }).toString(CryptoJS.enc.Hex);
}

/** Hash password + salt for storage (used only to verify login) */
function hashPassword(password, salt) {
  return CryptoJS.SHA256(password + salt).toString(CryptoJS.enc.Hex);
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Returns true if a master password has already been set up.
 */
export async function hasMasterPassword() {
  const hash = await SecureStore.getItemAsync(KEY_PASSWORD_HASH);
  return hash !== null;
}

/**
 * Set up a new master password.
 * Generates salt, stores hash and salt. Initialises an empty vault.
 */
export async function setupMasterPassword(password) {
  const salt = generateSalt();
  const hash = hashPassword(password, salt);
  const key  = deriveKey(password, salt);

  // Store credentials
  await SecureStore.setItemAsync(KEY_SALT, salt);
  await SecureStore.setItemAsync(KEY_PASSWORD_HASH, hash);

  // Initialise empty encrypted vault
  const emptyVault = CryptoJS.AES.encrypt(
    JSON.stringify([]),
    key
  ).toString();
  await SecureStore.setItemAsync(KEY_VAULT, emptyVault);

  return true;
}

/**
 * Verify a master password attempt.
 * Returns { success: bool, encryptionKey: string|null }
 */
export async function verifyMasterPassword(password) {
  const salt         = await SecureStore.getItemAsync(KEY_SALT);
  const storedHash   = await SecureStore.getItemAsync(KEY_PASSWORD_HASH);

  if (!salt || !storedHash) return { success: false, encryptionKey: null };

  const attemptHash = hashPassword(password, salt);

  if (attemptHash !== storedHash) {
    return { success: false, encryptionKey: null };
  }

  const encryptionKey = deriveKey(password, salt);
  return { success: true, encryptionKey };
}

/**
 * Decrypt the vault and return credentials array.
 * Returns [] if vault is empty or decryption fails.
 */
export async function loadVault(encryptionKey) {
  try {
    const ciphertext = await SecureStore.getItemAsync(KEY_VAULT);
    if (!ciphertext) return [];

    const bytes     = CryptoJS.AES.decrypt(ciphertext, encryptionKey);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decrypted);
  } catch {
    return [];
  }
}

/**
 * Encrypt and save credentials array to vault.
 */
export async function saveVault(credentials, encryptionKey) {
  const ciphertext = CryptoJS.AES.encrypt(
    JSON.stringify(credentials),
    encryptionKey
  ).toString();
  await SecureStore.setItemAsync(KEY_VAULT, ciphertext);
}

/**
 * Completely wipe all stored data (reset app).
 */
export async function clearAllData() {
  await SecureStore.deleteItemAsync(KEY_PASSWORD_HASH);
  await SecureStore.deleteItemAsync(KEY_SALT);
  await SecureStore.deleteItemAsync(KEY_VAULT);
  await SecureStore.deleteItemAsync(KEY_AUTO_LOCK);
}

/**
 * Get encrypted payload for backup.
 */
export async function getExportPayload() {
  const salt  = await SecureStore.getItemAsync(KEY_SALT);
  const vault = await SecureStore.getItemAsync(KEY_VAULT);
  return JSON.stringify({ salt, vault });
}

/**
 * Auto-lock settings (ms).
 */
export async function getAutoLockMs() {
  const val = await SecureStore.getItemAsync(KEY_AUTO_LOCK);
  if (val) return parseInt(val, 10);
  return 2 * 60 * 1000; // default 2 mins
}

export async function setAutoLockMs(ms) {
  await SecureStore.setItemAsync(KEY_AUTO_LOCK, ms.toString());
}
