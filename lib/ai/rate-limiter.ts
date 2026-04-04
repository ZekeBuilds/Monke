/**
 * Client-side AI rate limiter — persisted to AsyncStorage.
 *
 * Prevents users from spamming AI calls. Limits are per-device per 24h window.
 *   parse    — Tier 3 expense parsing      : 30 calls / day
 *   insights — Weekly insights generation  :  5 calls / day
 *   voice    — Whisper transcription       : 20 calls / day
 *   scan     — Receipt vision scan         : 10 calls / day
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'monke_ratelimit_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

const LIMITS: Record<string, number> = {
  parse:    30,
  insights: 10,
  voice:    20,
  scan:     10,
  forecast:  3,
};

interface RateLimitStore {
  [type: string]: number[]; // unix timestamps of recent calls
}

async function getStore(): Promise<RateLimitStore> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function saveStore(store: RateLimitStore): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch { /* non-critical */ }
}

/**
 * Check if the call is within the rate limit and record it.
 * Returns `true` if allowed, `false` if the daily limit is exceeded.
 */
export async function checkAndRecord(type: 'parse' | 'insights' | 'voice' | 'scan' | 'forecast'): Promise<boolean> {
  const store = await getStore();
  const now = Date.now();
  const cutoff = now - DAY_MS;

  const recent = (store[type] ?? []).filter((t) => t > cutoff);
  const limit = LIMITS[type] ?? 10;

  if (recent.length >= limit) {
    return false;
  }

  recent.push(now);
  store[type] = recent;
  await saveStore(store);
  return true;
}

/** Returns how many AI calls of this type remain in the current 24h window. */
export async function getRemainingCalls(type: 'parse' | 'insights' | 'voice' | 'scan' | 'forecast'): Promise<number> {
  const store = await getStore();
  const cutoff = Date.now() - DAY_MS;
  const recent = (store[type] ?? []).filter((t) => t > cutoff);
  return Math.max(0, (LIMITS[type] ?? 10) - recent.length);
}

/**
 * Returns the Unix timestamp when the rate limit window next resets,
 * based on the oldest recorded call across all types. Returns null if
 * no calls have been made yet.
 */
export async function getResetTime(): Promise<number | null> {
  const store = await getStore();
  const cutoff = Date.now() - DAY_MS;
  let oldest: number | null = null;
  for (const calls of Object.values(store)) {
    const recent = (calls as number[]).filter((t) => t > cutoff);
    if (recent.length > 0) {
      const min = Math.min(...recent);
      if (oldest === null || min < oldest) oldest = min;
    }
  }
  return oldest !== null ? oldest + DAY_MS : null;
}
