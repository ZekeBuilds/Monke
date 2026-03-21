/**
 * Tier 3 — AI fallback parser.
 *
 * Cost: ~₱0.001–0.003/call  |  Speed: ~1–2s  |  Coverage: remaining ~10–20%
 *
 * Called only when Tier 1 (local dict) fails to match.
 * Result is cached back to MMKV personal cache (Tier 2) for future reuse.
 */

import { aiParseExpense } from '@/lib/ai/index';
import { getCategoryColor } from '@/constants/categories';
import { checkAndRecord } from '@/lib/ai/rate-limiter';
import type { ParsedEntry } from '@/types';

export async function parseWithTier3(
  rawInput: string,
  defaultAccountId?: string,
): Promise<ParsedEntry[] | null> {
  try {
    const allowed = await checkAndRecord('parse');
    if (!allowed) {
      console.warn('[Tier3] Daily AI parse limit reached — skipping AI call');
      return null;
    }

    const results = await aiParseExpense(rawInput);
    if (!results || results.length === 0) return null;

    return results.map((r) => ({
      merchant:   r.merchant,
      category:   r.category,
      amount:     r.amount,
      quantity:   1,
      type:       r.type,
      date:       Date.now(),
      accountId:  defaultAccountId,
      color:      getCategoryColor(r.category),
      parseTier:  3,
      confidence: 0.85,
    }));
  } catch (err) {
    console.warn('[Tier3] AI parse failed:', err);
    return null;
  }
}
