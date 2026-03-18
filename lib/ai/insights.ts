/**
 * AI-powered insights generator.
 *
 * Uses gemini-2.5-flash — separate model/quota from the expense parser
 * (gemini-2.5-flash-lite), so insights calls don't eat into parsing RPD.
 *
 * Cached by data hash in AsyncStorage. Only re-calls AI when spending data
 * has actually changed since the last generation.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { INSIGHTS_SYSTEM } from './prompts/insights';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
// gemini-2.5-flash: 250 RPD free — separate quota from gemini-2.5-flash-lite (parsing).
// Insights are cached so 250 RPD is plenty; higher quality than -lite for analysis.
const MODEL   = 'gemini-2.5-flash';
const URL     = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

export interface AIInsightsResult {
  personality: { title: string; analysis: string };
  tips: string[];
}

interface CachedInsights {
  hash: string;
  result: AIInsightsResult;
}

// ─── Data hash ────────────────────────────────────────────────────────────────
// Stable string from the spend summary. If this hasn't changed, skip AI.

export function buildInsightsHash(
  period: string,
  total: number,
  transactions: number,
  vsLast: number,
  breakdown: { category: string; amount: number }[],
): string {
  const cats = breakdown.map((b) => `${b.category}:${b.amount}`).join('|');
  return `${period}__${total}__${transactions}__${vsLast}__${cats}`;
}

// ─── Cache helpers ────────────────────────────────────────────────────────────

const cacheKey = (period: string) => `monke_insights_v1_${period}`;

export async function getCachedInsights(period: string, hash: string): Promise<AIInsightsResult | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(period));
    if (!raw) return null;
    const cached: CachedInsights = JSON.parse(raw);
    return cached.hash === hash ? cached.result : null;
  } catch {
    return null;
  }
}

async function setCachedInsights(period: string, hash: string, result: AIInsightsResult): Promise<void> {
  try {
    const payload: CachedInsights = { hash, result };
    await AsyncStorage.setItem(cacheKey(period), JSON.stringify(payload));
  } catch { /* non-critical */ }
}

// ─── Serialise data for the prompt ────────────────────────────────────────────

function buildUserMessage(
  period: string,
  total: number,
  prevComparison: number,
  avgDay: number,
  txCount: number,
  breakdown: { category: string; amount: number; pct: number }[],
): string {
  const lines = [
    `Period: ${period}`,
    `Total spent: ₱${total.toLocaleString('en-PH')}`,
    `vs last ${period.toLowerCase()}: ${prevComparison > 0 ? '+' : ''}${prevComparison}%`,
    `Avg/day: ₱${avgDay.toLocaleString('en-PH')}`,
    `Transactions: ${txCount}`,
    'Breakdown:',
    ...breakdown.map((b) => `  ${b.category}: ₱${b.amount.toLocaleString('en-PH')} (${b.pct}%)`),
  ];
  return lines.join('\n');
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function generateAIInsights(
  period: string,
  total: number,
  vsLast: number,
  avgDay: number,
  transactions: number,
  breakdown: { category: string; amount: number; pct: number }[],
): Promise<AIInsightsResult> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_GEMINI_API_KEY is not set');

  const userMessage = buildUserMessage(period, total, vsLast, avgDay, transactions, breakdown);

  const body = {
    system_instruction: { parts: [{ text: INSIGHTS_SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: userMessage }] }],
    generationConfig: {
      temperature: 0.7,        // allow some personality variation
      maxOutputTokens: 512,    // personality + 3 tips is short
      responseMimeType: 'application/json',
    },
  };

  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini insights error ${res.status}: ${err}`);
  }

  const json   = await res.json();
  const text   = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed  = JSON.parse(cleaned);

  if (!parsed?.personality?.title || !Array.isArray(parsed?.tips)) {
    throw new Error('Unexpected insights shape from AI');
  }

  return parsed as AIInsightsResult;
}

// ─── Cached wrapper ───────────────────────────────────────────────────────────
// Call this from the UI. Returns cached result immediately if data unchanged.

export async function getInsights(
  period: string,
  total: number,
  vsLast: number,
  avgDay: number,
  transactions: number,
  breakdown: { category: string; amount: number; pct: number }[],
): Promise<AIInsightsResult> {
  const hash   = buildInsightsHash(period, total, transactions, vsLast, breakdown);
  const cached = await getCachedInsights(period, hash);
  if (cached) return cached;

  const result = await generateAIInsights(period, total, vsLast, avgDay, transactions, breakdown);
  await setCachedInsights(period, hash, result);
  return result;
}
