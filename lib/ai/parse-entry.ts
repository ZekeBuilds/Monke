/**
 * Parsing orchestrator — the single entry point for all log input.
 *
 * Flow:
 *   Tier 1 (local dict)  → free, <1ms,  ~50-60% coverage
 *   Tier 2 (cache/fuzzy) → free, <50ms, ~20-30% coverage  [stub — Step 7]
 *   Tier 3 (AI)          → paid, ~1s,   ~10-20% coverage  [stub — Step 8]
 *
 * Returns an array because one input can contain multiple entries
 * e.g. "jollibee 150, grab 90" → two ParsedEntry items
 */

import { parseWithTier1, splitEntries } from '@/lib/parsers/tier1-local';
import { getDefaultAccount } from '@/lib/storage/accounts';
import type { ParsedEntry } from '@/types';

export interface ParseOptions {
  accountId?: string; // override default account
}

export async function parseEntry(
  rawInput: string,
  options: ParseOptions = {},
): Promise<ParsedEntry[]> {
  const input = rawInput.trim();
  if (!input) return [];

  const accountId = options.accountId ?? getDefaultAccount()?.id;
  const parts     = splitEntries(input);
  const results: ParsedEntry[] = [];

  for (const part of parts) {
    // ── Tier 1 ───────────────────────────────────────────────────────────────
    const t1 = parseWithTier1(part, accountId);
    if (t1) {
      results.push(t1);
      continue;
    }

    // ── Tier 2 (cache + fuzzy) ───────────────────────────────────────────────
    // TODO (Step 7): implement tier2-cache.ts and call it here
    // const t2 = await parseWithTier2(part, accountId);
    // if (t2) { results.push(t2); continue; }

    // ── Tier 3 (AI fallback) ─────────────────────────────────────────────────
    // TODO (Step 8): implement tier3-ai.ts and call it here
    // const t3 = await parseWithTier3(part, accountId);
    // if (t3) { results.push(t3); continue; }

    // ── Unresolved — return a pending entry so the user can fill it in ───────
    results.push(buildPendingEntry(part, accountId));
  }

  return results;
}

function buildPendingEntry(rawText: string, accountId?: string): ParsedEntry {
  // Best-effort amount extraction even when merchant is unknown
  const amountMatch = rawText.match(/₱?([\d,]+(?:\.\d{1,2})?k?)/i);
  let amount = 0;
  if (amountMatch) {
    const raw = amountMatch[1].replace(/,/g, '').toLowerCase();
    amount = raw.endsWith('k') ? parseFloat(raw) * 1000 : parseFloat(raw);
  }

  return {
    merchant:   rawText,
    category:   'Other',
    amount,
    quantity:   1,
    type:       'expense',
    date:       Date.now(),
    accountId,
    color:      '#9CA3AF',
    parseTier:  3,
    confidence: 0,
  };
}
