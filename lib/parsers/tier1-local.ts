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

// ─── Multiplier collapse ──────────────────────────────────────────────────────
// "2x 150"  → "300"   |  "150 x2" → "300"
// Resolves quantity × unit-price into a single amount before further parsing.

const MULT_BEFORE_RE = /(\d+)\s*[xX]\s*([\d,]+(?:\.\d{1,2})?k?)/gi;
const MULT_AFTER_RE  = /([\d,]+(?:\.\d{1,2})?k?)\s*[xX]\s*(\d+)/gi;

function collapseMultipliers(text: string): string {
  let result = text.replace(MULT_BEFORE_RE, (_, mult, amount) =>
    String(Math.round(parseInt(mult, 10) * parseAmount(amount))),
  );
  result = result.replace(MULT_AFTER_RE, (_, amount, mult) =>
    String(Math.round(parseAmount(amount) * parseInt(mult, 10))),
  );
  return result;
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
  // longest whole-word match wins (e.g. "groceries" beats "grocery")
  let best: { category: string; keyword: string } | null = null;
  for (const [kw, cat] of Object.entries(CATEGORY_KEYWORDS)) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    if (re.test(text)) {
      if (!best || kw.length > best.keyword.length) {
        best = { category: cat, keyword: kw };
      }
    }
  }
  return best;
}

// ─── Merchant resolver ────────────────────────────────────────────────────────
// Iterates all aliases and picks the longest whole-word match (most specific).
// Uses word boundaries so "bee" won't match "bumblebee", "bus" won't match "business", etc.

function resolveMerchant(text: string) {
  let best: { alias: string; entry: (typeof MERCHANT_LOOKUP)[string] } | null = null;

  for (const alias of Object.keys(MERCHANT_LOOKUP)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    if (re.test(text)) {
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
  const normalized = collapseMultipliers(rawInput.toLowerCase().trim());
  if (!normalized) return null;

  // ── 1. Detect income ──────────────────────────────────────────────────────
  const isIncome = INCOME_KEYWORDS.some((kw) => normalized.includes(kw));

  // ── 2. Extract amount ─────────────────────────────────────────────────────
  const amounts = extractAmounts(normalized);
  if (amounts.length === 0) return null;

  // Use the last number — user typically writes "jollibee meal deal 150" (amount at end)
  // but also handles "₱150 jollibee" (amount at start)
  const amount = amounts[amounts.length - 1];

  // ── 2.5. Utang (loan) detection ───────────────────────────────────────────
  // Must run after amount extraction. Intercepts before merchant lookup.
  // "utang ko kay Jake 500"  → i_owe   → income  (Jake gave me money)
  // "utang sa si Jake 500"   → owed    → expense (I gave Jake money)
  // "utang kay jake 500"     → owed    → expense (default direction)
  if (/\butang\b/.test(normalized)) {
    const isIOwe = /\butang ko\b|\bi owe\b/.test(normalized);
    const personText = normalized
      .replace(/\butang\s*ko?\b/gi, '')
      .replace(/\bi\s+owe\b/gi, '')
      .replace(AMOUNT_RE, '')
      .replace(/\b(sa|si|ni|kay|ng|ang|na|ko|mo)\b/gi, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    const firstName  = personText.split(/\s+/).find(Boolean) ?? '';
    const personName = firstName
      ? firstName.charAt(0).toUpperCase() + firstName.slice(1)
      : (isIOwe ? 'Loan received' : 'Loan given');

    return {
      merchant:   personName,
      category:   'Transfer',
      amount,
      quantity:   1,
      type:       isIOwe ? 'income' : 'expense',
      date:       Date.now(),
      accountId:  defaultAccountId,
      color:      getCategoryColor('Transfer'),
      parseTier:  1,
      confidence: 0.85,
    };
  }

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
// Splits "jollibee 150, grab 90"    → ["jollibee 150", "grab 90"]
// Splits "jollibee 300 mcdo 500"    → ["jollibee 300", "mcdo 500"]  (merchant-first)
// Splits "300 jollibee 500 mcdo"    → ["300 jollibee", "500 mcdo"]  (amount-first)

function splitByAmounts(text: string): string[] {
  const AMOUNT_PAT = /₱?[\d,]+(?:\.\d{1,2})?k?/gi;
  const matches = [...text.matchAll(AMOUNT_PAT)];
  if (matches.length <= 1) return [text.trim()].filter(Boolean);

  const firstIndex = matches[0].index!;
  const textBeforeFirst = text.slice(0, firstIndex).trim();

  if (!textBeforeFirst) {
    // Amount-first: "300 jollibee 500 mcdo" — split BEFORE each amount after the first
    const segments: string[] = [];
    for (let i = 0; i < matches.length; i++) {
      const start = matches[i].index!;
      const end   = i + 1 < matches.length ? matches[i + 1].index! : text.length;
      const seg   = text.slice(start, end).trim();
      if (seg) segments.push(seg);
    }
    return segments.filter(Boolean);
  }

  // Merchant-first: "jollibee 300 mcdo 500" — split AFTER each amount
  const segments: string[] = [];
  let pos = 0;
  for (const m of matches) {
    const end     = m.index! + m[0].length;
    const segment = text.slice(pos, end).trim();
    if (segment) segments.push(segment);
    pos = end;
    while (pos < text.length && text[pos] === ' ') pos++;
  }
  const tail = text.slice(pos).trim();
  if (tail && segments.length > 0) segments[segments.length - 1] += ' ' + tail;

  return segments.filter(Boolean);
}

export function splitEntries(rawInput: string): string[] {
  // Collapse multipliers first so "2x 150 jollibee" becomes "300 jollibee" before splitting
  const collapsed = collapseMultipliers(rawInput);
  const chunks    = collapsed.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
  const result: string[] = [];
  for (const chunk of chunks) {
    result.push(...splitByAmounts(chunk));
  }
  return result;
}
