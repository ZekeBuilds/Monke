/**
 * Parsing orchestrator — the single entry point for all log input.
 *
 * Flow:
 *   Tier 1 (local dict)  → free, <1ms,  ~50-60% coverage
 *   Tier 2 (cache/fuzzy) → free, <50ms, ~20-30% coverage
 *   Tier 3 (AI)          → ~₱0.001/call, ~1-2s, remaining coverage
 *
 * Returns an array because one input can contain multiple entries
 * e.g. "jollibee 150, grab 90" → two ParsedEntry items
 *
 * AI strategy: if ANY part fails Tier 1, send the full original input
 * to AI in one call — cheaper and more contextual than one call per part.
 */

import { parseWithTier1, splitEntries } from '@/lib/parsers/tier1-local';
import { parseWithTier2, setCachedEntry } from '@/lib/parsers/tier2-cache';
import { parseWithTier3 } from '@/lib/parsers/tier3-ai';
import { getDefaultAccount, getAllAccounts } from '@/lib/storage/accounts';
import type { ParsedEntry, Account } from '@/types';

// Simple in-session cache — avoids duplicate AI calls for the same text.
// Cleared on app reload (memory only, intentional).
const aiCache = new Map<string, ParsedEntry[]>();

export interface ParseOptions {
  accountId?: string; // override default account
}

// ─── Account name detection ───────────────────────────────────────────────────
// Strips account name from input text and returns the matching account ID.
// Sorts by name length descending so "gcash" matches before "cash".

function resolveAccountFromText(
  text: string,
  accounts: Account[],
): { accountId: string; strippedText: string } | null {
  const normalized = text.toLowerCase();
  const sorted = [...accounts].sort((a, b) => b.name.length - a.name.length);

  for (const account of sorted) {
    const name = account.name.toLowerCase().trim();
    if (!name) continue;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(normalized)) {
      const strippedText = normalized.replace(regex, '').replace(/\s+/g, ' ').trim();
      return { accountId: account.id, strippedText };
    }
  }
  return null;
}

// Sync Tier 1-only parse — for instant UI feedback before AI resolves.
// Returns whatever Tier 1 matched; unrecognised parts are omitted.
export function parseEntryFast(
  rawInput: string,
  options: ParseOptions = {},
): ParsedEntry[] {
  const input = rawInput.trim();
  if (!input) return [];

  const defaultAccountId = options.accountId ?? getDefaultAccount()?.id;
  const accounts = getAllAccounts();
  const parts    = splitEntries(input);

  const results: ParsedEntry[] = [];
  for (const part of parts) {
    const accountMatch      = resolveAccountFromText(part, accounts);
    const resolvedAccountId = accountMatch?.accountId ?? defaultAccountId;
    const textForParsing    = accountMatch?.strippedText ?? part;
    const tier1             = parseWithTier1(textForParsing, resolvedAccountId);
    if (tier1) results.push(tier1);
  }
  return results;
}

export async function parseEntry(
  rawInput: string,
  options: ParseOptions = {},
): Promise<ParsedEntry[]> {
  const input = rawInput.trim();
  if (!input) return [];

  const defaultAccountId = options.accountId ?? getDefaultAccount()?.id;
  const accounts = getAllAccounts();
  const parts    = splitEntries(input);

  // ── Pass 1: Try Tier 1 for every part ────────────────────────────────────
  const tier1Results: (ParsedEntry | null)[] = parts.map((part) => {
    const accountMatch      = resolveAccountFromText(part, accounts);
    const resolvedAccountId = accountMatch?.accountId ?? defaultAccountId;
    const textForParsing    = accountMatch?.strippedText ?? part;
    return parseWithTier1(textForParsing, resolvedAccountId);
  });

  const allResolvedByTier1 = tier1Results.every((r) => r !== null);

  if (allResolvedByTier1) {
    return tier1Results as ParsedEntry[];
  }

  // ── Skip AI if all unresolved parts are pure numbers ─────────────────────
  // e.g. user types "100" with no merchant/category — just log as pending, no AI needed.
  const PURE_NUMBER_RE = /^₱?[\d,]+(?:\.\d{1,2})?k?$/i;
  const unmatchedParts = parts.filter((_, i) => !tier1Results[i]);
  if (unmatchedParts.every((p) => PURE_NUMBER_RE.test(p.trim()))) {
    return parts.map((part, i) => {
      if (tier1Results[i]) return tier1Results[i]!;
      const accountMatch = resolveAccountFromText(part, accounts);
      const resolvedId   = accountMatch?.accountId ?? defaultAccountId;
      return buildPendingEntry(part, resolvedId);
    });
  }

  // ── Pass 2: Try Tier 2 (fuzzy + personal cache) for each unresolved part ──
  const tier2Results: (ParsedEntry | null)[] = await Promise.all(
    parts.map(async (part, i) => {
      if (tier1Results[i]) return null; // already resolved
      const accountMatch      = resolveAccountFromText(part, accounts);
      const resolvedAccountId = accountMatch?.accountId ?? defaultAccountId;
      const textForParsing    = accountMatch?.strippedText ?? part;
      return parseWithTier2(textForParsing, resolvedAccountId);
    })
  );

  const allResolvedByTier2 = parts.every((_, i) => tier1Results[i] || tier2Results[i]);
  if (allResolvedByTier2) {
    return parts.map((_, i) => (tier1Results[i] ?? tier2Results[i])!);
  }

  // ── Gibberish guard: skip AI if unresolved text has no vowels ────────────
  // e.g. "pwr 1", "qop 189", "asd 10" — clearly not a merchant, AI will hallucinate
  const unresolvedText = unmatchedParts.join(' ').replace(/₱?[\d,]+(?:\.\d{1,2})?k?/gi, '').trim();
  if (unresolvedText.length > 0 && !/[aeiou]/i.test(unresolvedText)) {
    return parts.map((part, i) => {
      if (tier1Results[i]) return tier1Results[i]!;
      const accountMatch = resolveAccountFromText(part, accounts);
      return buildPendingEntry(part, accountMatch?.accountId ?? defaultAccountId);
    });
  }

  // ── Pass 3: At least one part missed Tier 1+2 — send full input to AI ────
  // Account detection on the full raw input (best-effort for the default)
  const fullAccountMatch  = resolveAccountFromText(input, accounts);
  const resolvedAccountId = fullAccountMatch?.accountId ?? defaultAccountId;
  const inputForAI        = fullAccountMatch?.strippedText ?? input;

  // Check in-session cache before hitting AI
  const cacheKey = `${inputForAI}__${resolvedAccountId ?? ''}`;
  const cached = aiCache.get(cacheKey);
  if (cached) return cached;

  const tier3 = await parseWithTier3(inputForAI, resolvedAccountId);

  if (tier3 && tier3.length > 0) {
    // Merge: keep Tier 1/2 results for parts that matched, use AI for the rest
    const merged = tier3.length === parts.length
      ? parts.map((_, i) => tier1Results[i] ?? tier2Results[i] ?? tier3[i])
      : tier3;
    aiCache.set(cacheKey, merged);
    // Cache AI results back to Tier 2 personal cache for future reuse
    for (const entry of merged) {
      if (entry.parseTier === 3 && entry.confidence > 0) {
        setCachedEntry(inputForAI.toLowerCase().trim(), entry);
      }
    }
    return merged;
  }

  // ── Fallback: build pending entries for anything unresolved ───────────────
  return parts.map((part, i) => {
    if (tier1Results[i]) return tier1Results[i]!;
    const accountMatch      = resolveAccountFromText(part, accounts);
    const resolvedId        = accountMatch?.accountId ?? defaultAccountId;
    return buildPendingEntry(part, resolvedId);
  });
}

function buildPendingEntry(rawText: string, accountId?: string): ParsedEntry {
  const amountMatch = rawText.match(/₱?([\d,]+(?:\.\d{1,2})?k?)/i);
  let amount = 0;
  if (amountMatch) {
    const raw = amountMatch[1].replace(/,/g, '').toLowerCase();
    amount = raw.endsWith('k') ? parseFloat(raw) * 1000 : parseFloat(raw);
  }

  // Strip amounts from the merchant name so "frjoi 240" → merchant "Frjoi", not "frjoi 240"
  const merchantText = rawText
    .replace(/₱?[\d,]+(?:\.\d{1,2})?k?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const merchant = merchantText
    ? merchantText.charAt(0).toUpperCase() + merchantText.slice(1)
    : rawText;

  return {
    merchant,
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
