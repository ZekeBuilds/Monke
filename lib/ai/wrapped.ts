/**
 * Year-End Wrapped — AI summary generator.
 * Cached by year + data hash in AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { WRAPPED_SYSTEM } from './prompts/wrapped';
import { checkAndRecord } from './rate-limiter';

const API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
const MODEL   = 'llama-3.1-8b-instant';
const URL     = 'https://api.groq.com/openai/v1/chat/completions';

export interface WrappedResult {
  headline:    string;
  personality: { title: string; tagline: string };
  highlight:   string;
  saving:      string;
}

interface CachedWrapped {
  hash:   string;
  result: WrappedResult;
}

const cacheKey = (year: number) => `monke_wrapped_v1_${year}`;

function buildHash(
  year: number,
  total: number,
  txCount: number,
  topCategory: string,
  topMerchant: string,
): string {
  return `${year}__${total}__${txCount}__${topCategory}__${topMerchant}`;
}

async function getCached(year: number, hash: string): Promise<WrappedResult | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(year));
    if (!raw) return null;
    const cached: CachedWrapped = JSON.parse(raw);
    return cached.hash === hash ? cached.result : null;
  } catch {
    return null;
  }
}

async function setCached(year: number, hash: string, result: WrappedResult): Promise<void> {
  try {
    await AsyncStorage.setItem(cacheKey(year), JSON.stringify({ hash, result }));
  } catch { /* non-critical */ }
}

function buildUserMessage(
  year: number,
  total: number,
  txCount: number,
  avgMonth: number,
  breakdown: { category: string; amount: number; pct: number }[],
  topMerchant: { name: string; amount: number; visits: number } | null,
  mostExpensive: { merchant: string; amount: number; month: string } | null,
): string {
  const lines = [
    `Year: ${year}`,
    `Total spent: ₱${total.toLocaleString('en-PH')}`,
    `Transactions: ${txCount}`,
    `Avg/month: ₱${avgMonth.toLocaleString('en-PH')}`,
    'Category breakdown:',
    ...breakdown.map((b) => `  ${b.category}: ₱${b.amount.toLocaleString('en-PH')} (${b.pct}%)`),
  ];
  if (topMerchant) {
    lines.push(`Top merchant: ${topMerchant.name} — ₱${topMerchant.amount.toLocaleString('en-PH')} across ${topMerchant.visits} visits`);
  }
  if (mostExpensive) {
    lines.push(`Most expensive single purchase: ₱${mostExpensive.amount.toLocaleString('en-PH')} at ${mostExpensive.merchant} in ${mostExpensive.month}`);
  }
  return lines.join('\n');
}

export async function generateWrapped(
  year: number,
  total: number,
  txCount: number,
  avgMonth: number,
  breakdown: { category: string; amount: number; pct: number }[],
  topMerchant: { name: string; amount: number; visits: number } | null,
  mostExpensive: { merchant: string; amount: number; month: string } | null,
): Promise<WrappedResult> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_GROQ_API_KEY is not set');

  const allowed = await checkAndRecord('insights');
  if (!allowed) throw new Error('Daily AI limit reached');

  const userMessage = buildUserMessage(year, total, txCount, avgMonth, breakdown, topMerchant, mostExpensive);

  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.8,
      max_tokens: 350,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: WRAPPED_SYSTEM },
        { role: 'user',   content: userMessage },
      ],
    }),
  });

  if (!res.ok) throw new Error(`Groq error ${res.status}`);

  const json    = await res.json();
  const text    = json?.choices?.[0]?.message?.content ?? '';
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed  = JSON.parse(cleaned);

  if (!parsed?.headline || !parsed?.personality?.title) {
    throw new Error('Unexpected wrapped shape from AI');
  }

  return parsed as WrappedResult;
}

// ─── Cached entry point ───────────────────────────────────────────────────────

export async function getWrapped(
  year: number,
  total: number,
  txCount: number,
  avgMonth: number,
  breakdown: { category: string; amount: number; pct: number }[],
  topMerchant: { name: string; amount: number; visits: number } | null,
  mostExpensive: { merchant: string; amount: number; month: string } | null,
): Promise<WrappedResult> {
  const hash   = buildHash(year, total, txCount, breakdown[0]?.category ?? '', topMerchant?.name ?? '');
  const cached = await getCached(year, hash);
  if (cached) return cached;

  const result = await generateWrapped(year, total, txCount, avgMonth, breakdown, topMerchant, mostExpensive);
  await setCached(year, hash, result);
  return result;
}
