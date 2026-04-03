/**
 * AI-powered insights generator — powered by Groq (gemma2-9b-it).
 *
 * Caching strategy (two-layer):
 *   1. TTL gate  — if a result was generated within the last 4 hours, return it
 *                  immediately regardless of whether the data changed. Prevents
 *                  burning a rate-limit call every time the user logs an expense.
 *   2. Hash gate — once the TTL expires, only re-call AI if the spending data
 *                  actually changed (different total / breakdown). If the data is
 *                  identical to the last generation, reuse the cached result and
 *                  reset the TTL without consuming a call.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkAndRecord } from './rate-limiter';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export interface AIInsightsResult {
  personality: { title: string; analysis: string };
  tips: string[];
}

interface CachedInsights {
  hash:        string;
  result:      AIInsightsResult;
  generatedAt: number; // unix timestamp
}

// ─── Data hash ────────────────────────────────────────────────────────────────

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

const cacheKey = (period: string) => `monke_insights_v2_${period}`;

async function readCache(period: string): Promise<CachedInsights | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(period));
    return raw ? (JSON.parse(raw) as CachedInsights) : null;
  } catch {
    return null;
  }
}

async function writeCache(period: string, hash: string, result: AIInsightsResult): Promise<void> {
  try {
    const entry: CachedInsights = { hash, result, generatedAt: Date.now() };
    await AsyncStorage.setItem(cacheKey(period), JSON.stringify(entry));
  } catch { /* non-critical */ }
}

// Public — used by insights screen to show "last updated" if needed
export async function getCachedInsights(period: string, hash: string): Promise<AIInsightsResult | null> {
  const cached = await readCache(period);
  if (!cached) return null;

  const age   = Date.now() - cached.generatedAt;
  const fresh = age < CACHE_TTL_MS;

  // Fresh cache → return immediately, no hash check needed
  if (fresh) return cached.result;

  // Stale cache but data unchanged → reuse result, reset TTL
  if (cached.hash === hash) {
    await writeCache(period, hash, cached.result); // bump generatedAt
    return cached.result;
  }

  return null; // stale + data changed → caller should re-generate
}

// ─── AI call ──────────────────────────────────────────────────────────────────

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
    period, total, vsLast, avgDay, transactions,
    breakdown: breakdown.map(({ category, amount, pct }) => ({ category, amount, pct })),
  });

  if (!result?.personality?.title || !Array.isArray(result?.tips)) {
    throw new Error('Unexpected insights shape from AI');
  }

  return result as AIInsightsResult;
}

// ─── Public entry point ───────────────────────────────────────────────────────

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
  await writeCache(period, hash, result);
  return result;
}
