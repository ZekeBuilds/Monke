/**
 * Year-End Wrapped — AI summary generator.
 * Cached by year + data hash in AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkAndRecord } from './rate-limiter';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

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

export async function generateWrapped(
  year: number,
  total: number,
  txCount: number,
  avgMonth: number,
  breakdown: { category: string; amount: number; pct: number }[],
  topMerchant: { name: string; amount: number; visits: number } | null,
  mostExpensive: { merchant: string; amount: number; month: string } | null,
): Promise<WrappedResult> {
  const allowed = await checkAndRecord('insights');
  if (!allowed) throw new Error('Daily AI limit reached');

  const result = await convex.action(api.actions.wrapped.wrapped, {
    year,
    total,
    txCount,
    avgMonth,
    breakdown,
    topMerchant,
    mostExpensive,
  });

  if (!result?.headline || !result?.personality?.title) {
    throw new Error('Unexpected wrapped shape from AI');
  }

  return result as WrappedResult;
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
