import React, { useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { S } from '@/constants/theme';
import { CATEGORIES, getCategoryColor } from '@/constants/categories';
import { useTransactionStore } from '@/stores/transaction-store';

// ─── Types ────────────────────────────────────────────────────────────────────

const PERIODS = ['Week', 'Month', 'Year'] as const;
type Period = (typeof PERIODS)[number];

interface InsightsData {
  total: number;
  transactions: number;
  avgDay: number;
  topCategory: string;
  vsLast: number;
  breakdown: { category: string; amount: number; pct: number; color: string }[];
}

// ─── Date range helpers ───────────────────────────────────────────────────────

function getPeriodRange(period: Period, offset = 0): { from: number; to: number; days: number } {
  const now = new Date();
  if (period === 'Week') {
    const day = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - day - offset * 7);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);
    return { from: startOfWeek.getTime(), to: endOfWeek.getTime(), days: 7 };
  }
  if (period === 'Month') {
    const year  = now.getFullYear();
    const month = now.getMonth() - offset;
    const start = new Date(year, month, 1, 0, 0, 0, 0);
    const end   = new Date(year, month + 1, 0, 23, 59, 59, 999);
    const days  = end.getDate();
    return { from: start.getTime(), to: end.getTime(), days };
  }
  // Year
  const year  = now.getFullYear() - offset;
  const start = new Date(year, 0, 1, 0, 0, 0, 0);
  const end   = new Date(year, 11, 31, 23, 59, 59, 999);
  return { from: start.getTime(), to: end.getTime(), days: 365 };
}

// ─── Data hook ───────────────────────────────────────────────────────────────

function useInsightsData(period: Period): InsightsData {
  const transactions = useTransactionStore((s) => s.transactions);

  return useMemo(() => {
    const { from, to, days } = getPeriodRange(period, 0);
    const { from: prevFrom, to: prevTo } = getPeriodRange(period, 1);

    const current = transactions.filter(
      (tx) => tx.type === 'expense' && tx.date >= from && tx.date <= to
    );
    const previous = transactions.filter(
      (tx) => tx.type === 'expense' && tx.date >= prevFrom && tx.date <= prevTo
    );

    const total     = current.reduce((s, tx) => s + tx.amount, 0);
    const prevTotal = previous.reduce((s, tx) => s + tx.amount, 0);
    const avgDay    = days > 0 ? Math.round(total / days) : 0;

    const vsLast = prevTotal > 0
      ? Math.round(((total - prevTotal) / prevTotal) * 100)
      : 0;

    // Category breakdown
    const catMap = new Map<string, number>();
    for (const tx of current) {
      catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
    }

    const breakdown = Array.from(catMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
        color: getCategoryColor(category),
      }))
      .sort((a, b) => b.amount - a.amount);

    const topCategory = breakdown[0]?.category ?? '—';

    return { total, transactions: current.length, avgDay, topCategory, vsLast, breakdown };
  }, [transactions, period]);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Shareable "Wrapped" Card ─────────────────────────────────────────────────

function WrappedCard({ period, data }: { period: Period; data: InsightsData }) {
  const isUp = data.vsLast > 0;
  const topItems = data.breakdown.slice(0, 4);

  return (
    <View style={wc.card}>
      {/* Header */}
      <View style={wc.header}>
        <View style={wc.brandBadge}>
          <Text style={wc.brandText}>monke</Text>
        </View>
        <Text style={wc.periodLabel}>{period}ly recap</Text>
      </View>

      {/* Big number */}
      <View style={wc.heroSection}>
        <Text style={wc.heroLabel}>Total spent</Text>
        <Text style={wc.heroAmount}>{fmt(data.total)}</Text>
        {data.vsLast !== 0 && (
          <Text style={[wc.vsText, isUp ? wc.vsUp : wc.vsDown]}>
            {isUp ? '↑' : '↓'} {Math.abs(data.vsLast)}% vs last {period.toLowerCase()}
          </Text>
        )}
      </View>

      {/* Top categories */}
      {topItems.length > 0 && (
        <View style={wc.categories}>
          {topItems.map((item) => (
            <View key={item.category} style={wc.catRow}>
              <View style={[wc.catDot, { backgroundColor: item.color }]} />
              <Text style={wc.catName}>{item.category}</Text>
              <Text style={wc.catAmount}>{fmt(item.amount)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Stats */}
      <View style={wc.statsRow}>
        <View style={wc.stat}>
          <Text style={wc.statValue}>{data.transactions}</Text>
          <Text style={wc.statLabel}>transactions</Text>
        </View>
        <View style={wc.statDivider} />
        <View style={wc.stat}>
          <Text style={wc.statValue}>{fmt(data.avgDay)}</Text>
          <Text style={wc.statLabel}>avg / day</Text>
        </View>
        <View style={wc.statDivider} />
        <View style={wc.stat}>
          <Text style={wc.statValue}>{data.topCategory}</Text>
          <Text style={wc.statLabel}>top category</Text>
        </View>
      </View>

      {/* Footer */}
      <Text style={wc.footer}>monke.app · your money, your story</Text>
    </View>
  );
}

// ─── Share Modal ──────────────────────────────────────────────────────────────

function ShareModal({
  visible,
  period,
  data,
  onClose,
}: {
  visible: boolean;
  period: Period;
  data: InsightsData;
  onClose: () => void;
}) {
  const shotRef = useRef<View>(null);
  const [saving, setSaving] = useState(false);

  const handleShare = async () => {
    if (!shotRef.current) return;
    setSaving(true);
    try {
      const uri = await captureRef(shotRef, { format: 'png', quality: 1.0 });
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Sharing not available', 'Your device does not support sharing.');
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Share your Monke recap',
      });
    } catch (e) {
      Alert.alert('Error', 'Could not share image.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={sm.overlay}>
        <View style={sm.container}>
          {/* Close */}
          <Pressable style={sm.closeBtn} onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={18} color={S.textSub} />
          </Pressable>

          <Text style={sm.title}>Your recap</Text>
          <Text style={sm.subtitle}>Share your {period.toLowerCase()}ly spending card</Text>

          {/* Card preview */}
          <View ref={shotRef} style={sm.cardWrap} collapsable={false}>
            <WrappedCard period={period} data={data} />
          </View>

          {/* Actions */}
          <Pressable
            style={({ pressed }) => [sm.shareBtn, pressed && { opacity: 0.85 }]}
            onPress={handleShare}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="share-outline" size={18} color="#FFFFFF" />
                <Text style={sm.shareBtnText}>Share</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard({ period, data, onShare }: { period: Period; data: InsightsData; onShare: () => void }) {
  const isUp = data.vsLast > 0;
  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroEyebrow}>This {period.toLowerCase()}</Text>
      <Text style={styles.heroAmount}>{fmt(data.total)}</Text>

      <View style={styles.heroVsRow}>
        {data.vsLast !== 0 ? (
          <Text style={[styles.heroVs, isUp ? styles.heroVsUp : styles.heroVsDown]}>
            {isUp ? '↑' : '↓'} {Math.abs(data.vsLast)}% vs last {period.toLowerCase()}
          </Text>
        ) : (
          <Text style={styles.heroVs} />
        )}
        <Pressable style={styles.shareBtn} onPress={onShare}>
          <Ionicons name="share-outline" size={13} color="rgba(255,255,255,0.6)" />
          <Text style={styles.shareBtnText}>Share</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{data.transactions}</Text>
          <Text style={styles.statLabel}>Transactions</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{fmt(data.avgDay)}</Text>
          <Text style={styles.statLabel}>Avg / day</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{data.topCategory}</Text>
          <Text style={styles.statLabel}>Top category</Text>
        </View>
      </View>
    </View>
  );
}

function BreakdownRow({
  item,
  isLast,
}: {
  item: InsightsData['breakdown'][number];
  isLast: boolean;
}) {
  return (
    <View style={[styles.breakdownRow, !isLast && styles.breakdownRowBorder]}>
      <View style={[styles.breakdownDot, { backgroundColor: item.color }]} />
      <Text style={styles.breakdownCategory}>{item.category}</Text>
      <View style={styles.breakdownRight}>
        <View style={styles.breakdownBarWrap}>
          <View
            style={[
              styles.breakdownBar,
              { width: `${item.pct}%` as any, backgroundColor: item.color },
            ]}
          />
        </View>
        <Text style={styles.breakdownAmount}>{fmt(item.amount)}</Text>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

import { ProGate } from '@/components/shared/pro-gate';

function InsightsScreenInner() {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>('Week');
  const [shareOpen, setShareOpen] = useState(false);
  const data = useInsightsData(period);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Insights</Text>
        <View style={styles.periodTabs}>
          {PERIODS.map((p) => (
            <Pressable
              key={p}
              onPress={() => setPeriod(p)}
              style={[styles.periodTab, period === p && styles.periodTabActive]}
            >
              <Text
                style={[styles.periodTabLabel, period === p && styles.periodTabLabelActive]}
              >
                {p}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <HeroCard period={period} data={data} onShare={() => setShareOpen(true)} />

        {data.breakdown.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Breakdown</Text>
              <Text style={styles.sectionSub}>{data.breakdown.length} categories</Text>
            </View>
            <View style={styles.breakdownList}>
              {data.breakdown.map((item, idx) => (
                <BreakdownRow
                  key={item.category}
                  item={item}
                  isLast={idx === data.breakdown.length - 1}
                />
              ))}
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="bar-chart-outline" size={36} color={S.textMuted} />
            <Text style={styles.emptyTitle}>No data yet</Text>
            <Text style={styles.emptySub}>Log some expenses to see your breakdown.</Text>
          </View>
        )}
      </ScrollView>

      <ShareModal
        visible={shareOpen}
        period={period}
        data={data}
        onClose={() => setShareOpen(false)}
      />
    </View>
  );
}

// ─── Wrapped Card Styles ──────────────────────────────────────────────────────

const wc = StyleSheet.create({
  card: {
    backgroundColor: S.bgDark,        // orange-600
    borderRadius: 24,
    padding: 24,
    gap: 20,
    width: 320,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  brandText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  periodLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
  },
  heroSection: {
    gap: 4,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.55)',
  },
  heroAmount: {
    fontSize: 48,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2,
    lineHeight: 52,
  },
  vsText: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  vsUp: {
    color: 'rgba(255,255,255,0.6)',
  },
  vsDown: {
    color: '#FCA5A5',  // softer red on orange bg
  },
  personalityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: S.bgDarkCard,   // orange-700
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  personalityType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  categories: {
    gap: 10,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    flexShrink: 0,
  },
  catName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.75)',
  },
  catAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: S.bgDarkCard,
    borderRadius: 12,
    overflow: 'hidden',
  },
  stat: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    gap: 2,
    alignItems: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.5)',
  },
  footer: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.35)',
    fontWeight: '400',
    textAlign: 'center',
  },
});

// ─── Share Modal Styles ───────────────────────────────────────────────────────

const sm = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: S.bgSurface,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    gap: 16,
    width: '100%',
    maxWidth: 380,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
    marginTop: 8,
  },
  subtitle: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: -4,
  },
  cardWrap: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: S.orange,
    width: '100%',
    marginTop: 4,
  },
  shareBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});

// ─── Screen Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
  },
  periodTabs: {
    flexDirection: 'row',
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusPill,
    borderWidth: 1,
    borderColor: S.border,
    padding: 3,
    gap: 2,
  },
  periodTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: S.radiusPill,
  },
  periodTabActive: {
    backgroundColor: S.orange,
  },
  periodTabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: S.textSub,
  },
  periodTabLabelActive: {
    color: '#FFFFFF',
  },
  content: {
    paddingHorizontal: 20,
    gap: 10,
  },

  // Hero
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 22,
    gap: 14,
  },
  heroEyebrow: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.45)',
  },
  heroAmount: {
    fontSize: 46,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2,
    lineHeight: 50,
    marginTop: -4,
  },
  heroVsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -4,
  },
  heroVs: {
    fontSize: 13,
    fontWeight: '500',
  },
  heroVsUp: {
    color: 'rgba(255,255,255,0.5)',
  },
  heroVsDown: {
    color: '#F87171',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: S.radiusPill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  shareBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.6)',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: S.radiusMd,
    overflow: 'hidden',
  },
  statItem: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 3,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.4)',
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: S.text,
  },
  emptySub: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
    textAlign: 'center',
  },

  // Breakdown
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontSize: 12,
    color: S.textMuted,
    fontWeight: '500',
  },
  breakdownList: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  breakdownRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  breakdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  breakdownCategory: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: S.text,
  },
  breakdownRight: {
    alignItems: 'flex-end',
    gap: 5,
    minWidth: 90,
  },
  breakdownBarWrap: {
    width: 80,
    height: 3,
    backgroundColor: S.border,
    borderRadius: S.radiusPill,
    overflow: 'hidden',
    alignSelf: 'flex-end',
  },
  breakdownBar: {
    height: 3,
    borderRadius: S.radiusPill,
  },
  breakdownAmount: {
    fontSize: 13,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.2,
  },
});

export default function InsightsScreen() {
  return (
    <ProGate feature="Weekly Insights">
      <InsightsScreenInner />
    </ProGate>
  );
}
