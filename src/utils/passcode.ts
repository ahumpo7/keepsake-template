import type { CoupleSettings } from '../types';

export const MIN_PASSPHRASE_LENGTH = 8;

/**
 * Hashes a passphrase using SHA-256 (Web Crypto API) so plaintext
 * passphrases are never persisted in localStorage or synced to Supabase.
 */
export async function hashPasscode(raw: string): Promise<string> {
  const normalized = raw.trim();
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(`keepsake_v1:${normalized}`);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback only if crypto.subtle is unavailable (e.g. non-HTTPS LAN)
  let h1 = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    h1 ^= normalized.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fallback_${(h1 >>> 0).toString(16)}`;
}

/**
 * Verifies an entered passphrase against the stored SHA-256 hash
 * (or legacy plaintext passcode if the user hasn't upgraded yet).
 */
export async function verifyPasscode(
  entered: string,
  settings: Partial<CoupleSettings>,
  fallbackPasscode: string = '1234'
): Promise<boolean> {
  const candidate = entered.trim();
  if (!candidate) return false;

  if (settings.passcodeHash) {
    const enteredHash = await hashPasscode(candidate);
    return enteredHash === settings.passcodeHash;
  }

  const legacyPasscode = (settings.passcode || fallbackPasscode).trim();
  return candidate === legacyPasscode;
}
