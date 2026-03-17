/**
 * Tier 1 — Local rule-based parser.
 *
 * Cost: ₱0  |  Speed: <1ms  |  Target coverage: ~50–60%
 *
 * Handles:
 *  - Single entries:  "jollibee 150", "grab 90", "₱185 starbucks"
 *  - Tagalog-English: "sahod 15000", "bayad meralco 500"
 *  - Income:          "salary 30000", "sweldo 15k"
 *  - Amounts with K:  "15k", "1.5k"
 *  - Comma lists handled upstream by the orchestrator (split before calling)
 */

import { MERCHANT_LOOKUP } from '@/constants/merchants-seed';
import { getCategoryColor } from '@/constants/categories';
import type { ParsedEntry } from '@/types';

// ─── Income keywords (Tagalog + English) ──────────────────────────────────────

const INCOME_KEYWORDS = [
  'salary', 'sahod', 'sweldo', 'income', 'kita',
  'bonus', 'allowance', 'dividends', 'freelance',
  'bayad received', 'natanggap', 'received', 'refund',
  'cashback', 'commission', 'overtime', 'ot pay',
];

// ─── Amount regex ─────────────────────────────────────────────────────────────
// Matches: ₱150  |  150  |  1,500  |  1500.50  |  15k  |  1.5k

const AMOUNT_RE = /₱?([\d,]+(?:\.\d{1,2})?k?)/gi;

function parseAmount(raw: string): number {
  const clean = raw.replace(/[₱,]/g, '').toLowerCase();
  if (clean.endsWith('k')) return parseFloat(clean) * 1000;
  return parseFloat(clean);
}

function extractAmounts(text: string): number[] {
  return [...text.matchAll(AMOUNT_RE)]
    .map((m) => parseAmount(m[1]))
    .filter((n) => !isNaN(n) && n > 0);
}

// ─── Category keyword resolver ────────────────────────────────────────────────
// Maps typed keywords → canonical category names.
// Allows "food 99" or "transport 50" to skip merchant lookup.

const CATEGORY_KEYWORDS: Record<string, string> = {
  // Food & Dining
  food: 'Food & Dining', kain: 'Food & Dining', meal: 'Food & Dining',
  lunch: 'Food & Dining', dinner: 'Food & Dining', breakfast: 'Food & Dining',
  merienda: 'Food & Dining', snack: 'Food & Dining', ulam: 'Food & Dining',
  // Coffee
  coffee: 'Coffee', kape: 'Coffee',
  // Transport
  transport: 'Transport', fare: 'Transport', commute: 'Transport',
  uber: 'Transport', angkas: 'Transport', jeep: 'Transport',
  mrt: 'Transport', lrt: 'Transport', bus: 'Transport', taxi: 'Transport',
  // Groceries
  groceries: 'Groceries', grocery: 'Groceries', palengke: 'Groceries',
  // Shopping
  shopping: 'Shopping', pamimili: 'Shopping',
  // Bills
  bills: 'Bills', bill: 'Bills', utilities: 'Bills', kuryente: 'Bills',
  tubig: 'Bills', meralco: 'Bills', internet: 'Bills', load: 'Bills',
  // Health
  health: 'Health', meds: 'Health', medicine: 'Health', gamot: 'Health',
  medical: 'Health', hospital: 'Health', clinic: 'Health',
  // Entertainment
  entertainment: 'Entertainment', movies: 'Entertainment', movie: 'Entertainment',
  // Subscriptions
  subscriptions: 'Subscriptions', subscription: 'Subscriptions',
  // Savings
  savings: 'Savings', ipon: 'Savings',
  // Transfer
  transfer: 'Transfer', padala: 'Transfer', remit: 'Transfer',
};

function resolveCategoryKeyword(text: string): { category: string; keyword: string } | null {
  // longest match wins (e.g. "groceries" beats "grocery")
  let best: { category: string; keyword: string } | null = null;
  for (const [kw, cat] of Object.entries(CATEGORY_KEYWORDS)) {
    if (text.includes(kw)) {
      if (!best || kw.length > best.keyword.length) {
        best = { category: cat, keyword: kw };
      }
    }
  }
  return best;
}

// ─── Merchant resolver ────────────────────────────────────────────────────────
// Iterates all aliases and picks the longest match (most specific).

function resolveMerchant(text: string) {
  let best: { alias: string; entry: (typeof MERCHANT_LOOKUP)[string] } | null = null;

  for (const alias of Object.keys(MERCHANT_LOOKUP)) {
    if (text.includes(alias)) {
      if (!best || alias.length > best.alias.length) {
        best = { alias, entry: MERCHANT_LOOKUP[alias] };
      }
    }
  }

  return best ? best.entry : null;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function parseWithTier1(
  rawInput: string,
  defaultAccountId?: string,
): ParsedEntry | null {
  const normalized = rawInput.toLowerCase().trim();
  if (!normalized) return null;

  // ── 1. Detect income ──────────────────────────────────────────────────────
  const isIncome = INCOME_KEYWORDS.some((kw) => normalized.includes(kw));

  // ── 2. Extract amount ─────────────────────────────────────────────────────
  const amounts = extractAmounts(normalized);
  if (amounts.length === 0) return null;

  // Use the last number — user typically writes "jollibee meal deal 150" (amount at end)
  // but also handles "₱150 jollibee" (amount at start)
  const amount = amounts[amounts.length - 1];

  // ── 3. Resolve merchant ───────────────────────────────────────────────────
  const merchantEntry = resolveMerchant(normalized);

  // ── 4. Fallback: category keyword (e.g. "food 99", "transport 50") ────────
  const categoryMatch = !merchantEntry && !isIncome
    ? resolveCategoryKeyword(normalized)
    : null;

  // Tier 1 only resolves if we matched a known merchant, income keyword, or category keyword
  if (!merchantEntry && !isIncome && !categoryMatch) return null;

  const merchant = merchantEntry?.canonical
    ?? (isIncome ? 'Income'
      : categoryMatch
        ? categoryMatch.keyword.charAt(0).toUpperCase() + categoryMatch.keyword.slice(1)
        : 'Other');
  const category = isIncome ? 'Income'
    : merchantEntry ? merchantEntry.category
    : categoryMatch!.category;
  const color    = merchantEntry?.color ?? getCategoryColor(category);

  return {
    merchant,
    category,
    amount,
    quantity:   1,
    type:       isIncome ? 'income' : 'expense',
    date:       Date.now(),
    accountId:  defaultAccountId,
    color,
    parseTier:  1,
    confidence: merchantEntry ? 0.95 : 0.8,
  };
}

// ─── Multi-entry splitter ─────────────────────────────────────────────────────
// Splits "jollibee 150, grab 90" → ["jollibee 150", "grab 90"]
// Also handles space-separated: "jollibee 99 mcdo 150" → ["jollibee 99", "mcdo 150"]

function splitByAmounts(text: string): string[] {
  // Find all amount positions in the text
  const AMOUNT_PAT = /₱?[\d,]+(?:\.\d{1,2})?k?/gi;
  const matches = [...text.matchAll(AMOUNT_PAT)];
  if (matches.length <= 1) return [text.trim()].filter(Boolean);

  const segments: string[] = [];
  let pos = 0;
  for (const m of matches) {
    const end = m.index! + m[0].length;
    const segment = text.slice(pos, end).trim();
    if (segment) segments.push(segment);
    // advance past this amount and any whitespace
    pos = end;
    while (pos < text.length && text[pos] === ' ') pos++;
  }
  // any trailing text (rare) appended to last segment
  const tail = text.slice(pos).trim();
  if (tail && segments.length > 0) segments[segments.length - 1] += ' ' + tail;

  return segments.filter(Boolean);
}

export function splitEntries(rawInput: string): string[] {
  const chunks = rawInput.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
  const result: string[] = [];
  for (const chunk of chunks) {
    result.push(...splitByAmounts(chunk));
  }
  return result;
}
