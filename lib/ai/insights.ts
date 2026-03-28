/**
 * AI-powered insights generator — powered by Groq (gemma2-9b-it).
 *
 * Cached by data hash in AsyncStorage. Only re-calls AI when spending data
 * has actually changed since the last generation.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkAndRecord } from './rate-limiter';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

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
    await AsyncStorage.setItem(cacheKey(period), JSON.stringify({ hash, result }));
  } catch { /* non-critical */ }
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
  const allowed = await checkAndRecord('insights');
  if (!allowed) throw new Error('Daily AI insights limit reached');

  const result = await convex.action(api.actions.weeklyRecap.weeklyRecap, {
    period,
    total,
    vsLast,
    avgDay,
    transactions,
    // Strip display-only fields (color) — Convex validator only accepts category/amount/pct
    breakdown: breakdown.map(({ category, amount, pct }) => ({ category, amount, pct })),
  });

  if (!result?.personality?.title || !Array.isArray(result?.tips)) {
    throw new Error('Unexpected insights shape from AI');
  }

  return result as AIInsightsResult;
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
