/**
 * Tier 2 — Personal cache lookup.
 *
 * Cost: ₱0  |  Speed: <10ms  |  Coverage: previously AI-parsed merchants
 *
 * Stores AI results keyed by normalized input so we never re-call AI for the
 * same merchant twice. Written by the orchestrator after a Tier 3 hit.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ParsedEntry } from '@/types';

const CACHE_PREFIX = 'monke_t2v2_';

export async function getCachedEntry(normalized: string): Promise<ParsedEntry | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + normalized);
    return raw ? (JSON.parse(raw) as ParsedEntry) : null;
  } catch {
    return null;
  }
}

export async function setCachedEntry(normalized: string, entry: ParsedEntry): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_PREFIX + normalized, JSON.stringify(entry));
  } catch { /* non-critical */ }
}

export async function parseWithTier2(
  rawInput: string,
  defaultAccountId?: string,
): Promise<ParsedEntry | null> {
  const normalized = rawInput.toLowerCase().trim();
  if (!normalized) return null;

  const cached = await getCachedEntry(normalized);
  if (!cached) return null;

  return {
    ...cached,
    date:      Date.now(),
    accountId: defaultAccountId ?? cached.accountId,
    parseTier: 2,
  };
}
