/**
 * Tier 2 — Personal cache + fuzzy merchant matching via Fuse.js.
 *
 * Cost: ₱0  |  Speed: <50ms  |  Target coverage: ~20–30%
 *
 * Flow:
 *   1. Check personal MMKV cache (exact normalized match from past AI results)
 *   2. Fuzzy match against MERCHANTS_SEED aliases using Fuse.js
 */

import Fuse from 'fuse.js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MERCHANTS_SEED } from '@/constants/merchants-seed';
import { getCategoryColor } from '@/constants/categories';
import type { ParsedEntry } from '@/types';

// ─── Personal cache ────────────────────────────────────────────────────────────
// Stores AI results keyed by normalized input so we never re-call AI for the
// same merchant twice. Written by the orchestrator after a Tier 3 hit.

const CACHE_PREFIX = 'monke_t2_';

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

// ─── Fuse index ───────────────────────────────────────────────────────────────
// Flatten all aliases into a searchable list once at module load.

interface AliasRecord {
  alias: string;
  canonical: string;
  category: string;
  color: string;
}

const aliasRecords: AliasRecord[] = MERCHANTS_SEED.flatMap((m) =>
  m.aliases.map((alias) => ({
    alias,
    canonical: m.canonical,
    category:  m.category,
    color:     m.color,
  }))
);

const fuse = new Fuse(aliasRecords, {
  keys:              ['alias'],
  threshold:         0.35,   // 0 = exact, 1 = match anything — 0.35 is ~65% similar
  includeScore:      true,
  minMatchCharLength: 3,
});

// ─── Fuzzy match ──────────────────────────────────────────────────────────────

function fuzzyMatch(text: string): AliasRecord | null {
  // Try matching each word and the full text, take the best score
  const tokens = [text, ...text.split(/\s+/)].filter((t) => t.length >= 3);
  let best: { record: AliasRecord; score: number } | null = null;

  for (const token of tokens) {
    const results = fuse.search(token);
    if (results.length > 0) {
      const top = results[0];
      const score = top.score ?? 1;
      if (!best || score < best.score) {
        best = { record: top.item, score };
      }
    }
  }

  return best ? best.record : null;
}

// ─── Amount extractor (mirrors Tier 1) ────────────────────────────────────────

const AMOUNT_RE = /₱?([\d,]+(?:\.\d{1,2})?k?)/gi;

function extractLastAmount(text: string): number {
  const matches = [...text.matchAll(AMOUNT_RE)];
  if (matches.length === 0) return 0;
  const raw = matches[matches.length - 1][1].replace(/,/g, '').toLowerCase();
  return raw.endsWith('k') ? parseFloat(raw) * 1000 : parseFloat(raw);
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function parseWithTier2(
  rawInput: string,
  defaultAccountId?: string,
): Promise<ParsedEntry | null> {
  const normalized = rawInput.toLowerCase().trim();
  if (!normalized) return null;

  // 1. Personal cache hit
  const cached = await getCachedEntry(normalized);
  if (cached) {
    return {
      ...cached,
      date:      Date.now(),
      accountId: defaultAccountId ?? cached.accountId,
      parseTier: 2,
    };
  }

  // 2. Fuzzy match against merchant seed
  const match = fuzzyMatch(normalized);
  if (!match) return null;

  const amount = extractLastAmount(normalized);
  if (amount <= 0) return null;

  return {
    merchant:   match.canonical,
    category:   match.category,
    amount,
    quantity:   1,
    type:       'expense',
    date:       Date.now(),
    accountId:  defaultAccountId,
    color:      match.color ?? getCategoryColor(match.category),
    parseTier:  2,
    confidence: 0.75,
  };
}
