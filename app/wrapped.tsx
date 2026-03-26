import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable,
  ActivityIndicator, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { S } from '@/constants/theme';
import { useTransactionStore } from '@/stores/transaction-store';
import { getWrapped, type WrappedResult } from '@/lib/ai/wrapped';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + Math.round(n).toLocaleString('en-PH', { minimumFractionDigits: 0 });

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function getYearStats(transactions: ReturnType<typeof useTransactionStore.getState>['transactions'], year: number) {
  const yearTxs = transactions.filter(
    (tx) => tx.type === 'expense' && new Date(tx.date).getFullYear() === year,
  );

  const total   = yearTxs.reduce((s, tx) => s + tx.amount, 0);
  const txCount = yearTxs.length;
  const avgMonth = total / 12;

  // Category breakdown
  const catMap: Record<string, number> = {};
  for (const tx of yearTxs) catMap[tx.category] = (catMap[tx.category] ?? 0) + tx.amount;
  const breakdown = Object.entries(catMap)
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
      pct: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // Monthly totals for bar chart
  const monthTotals = Array.from({ length: 12 }, (_, i) => {
    const mTxs = yearTxs.filter((tx) => new Date(tx.date).getMonth() === i);
    return mTxs.reduce((s, tx) => s + tx.amount, 0);
  });

  // Top merchant (by visit count then amount)
  const merchantMap: Record<string, { amount: number; visits: number }> = {};
  for (const tx of yearTxs) {
    if (!merchantMap[tx.merchant]) merchantMap[tx.merchant] = { amount: 0, visits: 0 };
    merchantMap[tx.merchant].amount += tx.amount;
    merchantMap[tx.merchant].visits += 1;
  }
  const topMerchantEntry = Object.entries(merchantMap)
    .filter(([name]) => name !== 'Income' && name !== 'Other')
    .sort((a, b) => b[1].visits - a[1].visits)[0];
  const topMerchant = topMerchantEntry
    ? { name: topMerchantEntry[0], ...topMerchantEntry[1], amount: Math.round(topMerchantEntry[1].amount) }
    : null;

  // Most expensive single purchase
  const mostExpensiveTx = [...yearTxs].sort((a, b) => b.amount - a.amount)[0];
  const mostExpensive = mostExpensiveTx
    ? {
        merchant: mostExpensiveTx.merchant,
        amount: mostExpensiveTx.amount,
        month: MONTH_SHORT[new Date(mostExpensiveTx.date).getMonth()],
      }
    : null;

  return { total, txCount, avgMonth, breakdown, monthTotals, topMerchant, mostExpensive };
}

// ─── Month bar chart ──────────────────────────────────────────────────────────

function MonthBars({ monthTotals }: { monthTotals: number[] }) {
  const max = Math.max(...monthTotals, 1);
  return (
    <View style={bar.wrap}>
      {monthTotals.map((val, i) => {
        const pct = val / max;
        return (
          <View key={i} style={bar.col}>
            <View style={bar.track}>
              <View style={[bar.fill, { height: `${Math.max(pct * 100, 4)}%` as any }]} />
            </View>
            <Text style={bar.label}>{MONTH_SHORT[i][0]}</Text>
          </View>
        );
      })}
    </View>
  );
}

const bar = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 60,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    height: '100%',
    justifyContent: 'flex-end',
  },
  track: {
    flex: 1,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 3,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: 3,
  },
  label: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '500',
  },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function WrappedScreen() {
  const insets      = useSafeAreaInsets();
  const cardRef     = useRef<ViewShot>(null);
  const transactions = useTransactionStore((s) => s.transactions);

  const year = new Date().getFullYear();

  const stats = useMemo(
    () => getYearStats(transactions, year),
    [transactions, year],
  );

  const [aiResult, setAiResult]   = useState<WrappedResult | null>(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [sharing, setSharing]     = useState(false);

  const hasData = stats.total > 0;

  useEffect(() => {
    if (!hasData) return;
    setLoading(true);
    setError(null);
    getWrapped(
      year, stats.total, stats.txCount, stats.avgMonth,
      stats.breakdown, stats.topMerchant, stats.mostExpensive,
    )
      .then(setAiResult)
      .catch((e) => setError(e.message ?? 'Could not generate Wrapped'))
      .finally(() => setLoading(false));
  }, [hasData]);

  const handleShare = useCallback(async () => {
    if (!cardRef.current) return;
    try {
      setSharing(true);
      const uri = await (cardRef.current as any).capture();
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your Monke Wrapped' });
      }
    } catch (e) {
      // silently ignore share errors
    } finally {
      setSharing(false);
    }
  }, []);

  const topCat = stats.breakdown[0];

  return (
    <View style={[sc.root, { paddingTop: insets.top }]}>
      {/* Nav */}
      <View style={sc.nav}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={sc.backBtn}>
          <Ionicons name="chevron-back" size={22} color={S.text} />
        </Pressable>
        <Text style={sc.navTitle}>{year} Wrapped</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[sc.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── The shareable card ── */}
        <ViewShot ref={cardRef} options={{ format: 'png', quality: 1 }} style={sc.cardWrap}>
          <View style={sc.card}>
            {/* Header */}
            <View style={sc.cardHeader}>
              <Text style={sc.monkeBrand}>🐒 monke</Text>
              <Text style={sc.yearLabel}>{year}</Text>
            </View>

            {/* Hero total */}
            <View style={sc.heroBlock}>
              <Text style={sc.heroLabel}>Total spent</Text>
              <Text style={sc.heroAmount}>{fmt(stats.total)}</Text>
              {topCat && (
                <Text style={sc.topCatLabel}>
                  {topCat.category} · {topCat.pct}% of spending
                </Text>
              )}
            </View>

            {/* AI Headline */}
            {aiResult && (
              <View style={sc.headlineBlock}>
                <Text style={sc.headline}>{aiResult.headline}</Text>
              </View>
            )}
            {loading && !aiResult && (
              <View style={sc.headlineBlock}>
                <ActivityIndicator color="rgba(255,255,255,0.6)" size="small" />
              </View>
            )}

            {/* Personality */}
            {aiResult && (
              <View style={sc.personalityBlock}>
                <Text style={sc.personalityTitle}>{aiResult.personality.title}</Text>
                <Text style={sc.personalityTagline}>{aiResult.personality.tagline}</Text>
              </View>
            )}

            {/* Month bars */}
            <MonthBars monthTotals={stats.monthTotals} />

            {/* Stats row */}
            <View style={sc.statsRow}>
              <View style={sc.statItem}>
                <Text style={sc.statValue}>{stats.txCount}</Text>
                <Text style={sc.statLabel}>transactions</Text>
              </View>
              {stats.topMerchant && (
                <View style={sc.statItem}>
                  <Text style={sc.statValue} numberOfLines={1}>{stats.topMerchant.name}</Text>
                  <Text style={sc.statLabel}>top merchant</Text>
                </View>
              )}
              <View style={sc.statItem}>
                <Text style={sc.statValue}>{fmt(stats.avgMonth)}</Text>
                <Text style={sc.statLabel}>avg/month</Text>
              </View>
            </View>

            {/* Saving tip */}
            {aiResult && (
              <View style={sc.savingBlock}>
                <Ionicons name="bulb-outline" size={13} color="rgba(255,255,255,0.55)" />
                <Text style={sc.savingText}>{aiResult.saving}</Text>
              </View>
            )}

            {/* Footer watermark */}
            <Text style={sc.watermark}>monke.app · your money, simplified</Text>
          </View>
        </ViewShot>

        {/* Empty state */}
        {!hasData && (
          <View style={sc.emptyBlock}>
            <Ionicons name="calendar-outline" size={36} color={S.textMuted} />
            <Text style={sc.emptyTitle}>No data for {year} yet</Text>
            <Text style={sc.emptySub}>Start logging expenses to generate your Wrapped.</Text>
          </View>
        )}

        {/* Error */}
        {error && (
          <View style={sc.errorBlock}>
            <Text style={sc.errorText}>{error}</Text>
          </View>
        )}

        {/* Highlight card */}
        {aiResult && (
          <View style={sc.highlightCard}>
            <Ionicons name="star-outline" size={16} color={S.orange} />
            <Text style={sc.highlightText}>{aiResult.highlight}</Text>
          </View>
        )}

        {/* Share button */}
        {hasData && (
          <Pressable
            style={({ pressed }) => [sc.shareBtn, pressed && { opacity: 0.85 }]}
            onPress={handleShare}
            disabled={sharing || loading}
          >
            {sharing
              ? <ActivityIndicator color="#fff" size="small" />
              : <>
                  <Ionicons name="share-outline" size={18} color="#fff" />
                  <Text style={sc.shareBtnText}>Share your Wrapped</Text>
                </>
            }
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const sc = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  scroll: {
    paddingHorizontal: 20,
    gap: 14,
  },

  // ── Card (the shareable part) ──────────────────────────────────────────────
  cardWrap: {
    borderRadius: S.radiusXl,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 22,
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monkeBrand: {
    fontSize: 15,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: -0.3,
  },
  yearLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.5,
  },

  // Hero
  heroBlock: {
    gap: 2,
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
  },
  heroAmount: {
    fontSize: 48,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2,
    lineHeight: 52,
  },
  topCatLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    fontWeight: '400',
    marginTop: 2,
  },

  // Headline
  headlineBlock: {
    minHeight: 36,
    justifyContent: 'center',
  },
  headline: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 22,
    fontStyle: 'italic',
  },

  // Personality
  personalityBlock: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: S.radiusMd,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  personalityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  personalityTagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '400',
  },

  // Stats row
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statItem: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: S.radiusMd,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '400',
  },

  // Saving tip
  savingBlock: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'flex-start',
  },
  savingText: {
    flex: 1,
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
    lineHeight: 17,
  },

  // Watermark
  watermark: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.25)',
    textAlign: 'center',
    fontWeight: '400',
    marginTop: -4,
  },

  // ── Below-card elements ───────────────────────────────────────────────────
  highlightCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  highlightText: {
    flex: 1,
    fontSize: 14,
    color: S.text,
    lineHeight: 20,
    fontWeight: '400',
  },

  shareBtn: {
    backgroundColor: S.orange,
    borderRadius: S.radiusPill,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  shareBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  emptyBlock: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: S.text,
  },
  emptySub: {
    fontSize: 13,
    color: S.textMuted,
    textAlign: 'center',
  },

  errorBlock: {
    backgroundColor: S.redSoft,
    borderRadius: S.radiusMd,
    padding: 14,
  },
  errorText: {
    fontSize: 13,
    color: S.red,
    textAlign: 'center',
  },
});
