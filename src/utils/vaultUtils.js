/**
 * vaultUtils.js
 * CRUD helpers for managing credentials inside the encrypted vault.
 * All operations load → modify → re-encrypt → save.
 */

import { loadVault, saveVault } from './authUtils';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

/**
 * Add a new credential entry to the vault.
 */
export async function addCredential(encryptionKey, credential) {
  const vault = await loadVault(encryptionKey);
  const entry = {
    id:        uuidv4(),
    site:      credential.site.trim(),
    username:  credential.username.trim(),
    password:  credential.password,
    notes:     credential.notes?.trim() || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  vault.push(entry);
  await saveVault(vault, encryptionKey);
  return entry;
}

/**
 * Update an existing credential by id.
 */
export async function updateCredential(encryptionKey, id, updates) {
  const vault   = await loadVault(encryptionKey);
  const index   = vault.findIndex(c => c.id === id);
  if (index === -1) throw new Error('Credential not found');

  vault[index] = {
    ...vault[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  await saveVault(vault, encryptionKey);
  return vault[index];
}

/**
 * Delete a credential by id.
 */
export async function deleteCredential(encryptionKey, id) {
  const vault   = await loadVault(encryptionKey);
  const updated = vault.filter(c => c.id !== id);
  await saveVault(updated, encryptionKey);
}

/**
 * Get all credentials, optionally filtered by search term.
 */
export async function getCredentials(encryptionKey, search = '') {
  const vault = await loadVault(encryptionKey);
  if (!search) return vault;
  const q = search.toLowerCase();
  return vault.filter(
    c => c.site.toLowerCase().includes(q) || c.username.toLowerCase().includes(q)
  );
}
