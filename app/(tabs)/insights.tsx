import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const PERIODS = ['Week', 'Month', 'Year'] as const;
type Period = (typeof PERIODS)[number];

const WEEKLY = {
  total: 4248,
  transactions: 7,
  avgDay: 607,
  topCategory: 'Food',
  period: 'THIS WEEK',
  vsLast: +12,
};

const PERSONALITY = {
  type: 'The Comfort Spender',
  description: 'You spend more on food and coffee when stressed. Biggest weeks follow late Sundays.',
};

const BREAKDOWN = [
  { category: 'Food & Dining', pct: 9, amount: 199, color: S.dotRed },
  { category: 'Coffee', pct: 8, amount: 185, color: S.dotAmber },
  { category: 'Transport', pct: 6, amount: 145, color: S.dotBlue },
  { category: 'Groceries', pct: 29, amount: 1240, color: S.dotGreen },
  { category: 'Subscriptions', pct: 13, amount: 549, color: S.dotPurple },
  { category: 'Other', pct: 35, amount: 1930, color: S.dotGray },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Sub-components ───────────────────────────────────────────────────────────

function WeeklyHeroCard({ period }: { period: Period }) {
  const isUp = WEEKLY.vsLast > 0;
  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroLabel}>{WEEKLY.period}</Text>
          <Text style={styles.heroAmount}>{fmt(WEEKLY.total)}</Text>
          <View style={styles.heroVsRow}>
            <View style={[styles.heroVsBadge, isUp ? styles.heroVsBadgeUp : styles.heroVsBadgeDown]}>
              <Text style={[styles.heroVsText, isUp ? styles.heroVsTextUp : styles.heroVsTextDown]}>
                {isUp ? '↑' : '↓'} {Math.abs(WEEKLY.vsLast)}% vs last {period.toLowerCase()}
              </Text>
            </View>
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [styles.shareBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.shareBtnText}>Share</Text>
          <Text style={styles.shareBtnArrow}>↑</Text>
        </Pressable>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{WEEKLY.transactions}</Text>
          <Text style={styles.statLabel}>TRANSACTIONS</Text>
        </View>
        <View style={[styles.statCell, styles.statCellBorder]}>
          <Text style={styles.statValue}>{fmt(WEEKLY.avgDay)}</Text>
          <Text style={styles.statLabel}>AVG / DAY</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{WEEKLY.topCategory}</Text>
          <Text style={styles.statLabel}>TOP CATEGORY</Text>
        </View>
      </View>
    </View>
  );
}

function PersonalityCard() {
  return (
    <View style={styles.personalityCard}>
      <Text style={styles.personalityLabel}>YOUR SPENDING PERSONALITY</Text>
      <Text style={styles.personalityType}>{PERSONALITY.type}</Text>
      <Text style={styles.personalityDesc}>{PERSONALITY.description}</Text>
    </View>
  );
}

function BreakdownRow({ item, isLast }: { item: (typeof BREAKDOWN)[number]; isLast: boolean }) {
  return (
    <View style={[styles.breakdownRow, !isLast && styles.breakdownRowBorder]}>
      <View style={styles.breakdownTop}>
        <View style={[styles.breakdownDotWrap, { backgroundColor: item.color + '18' }]}>
          <View style={[styles.breakdownDot, { backgroundColor: item.color }]} />
        </View>
        <Text style={styles.breakdownCategory}>{item.category}</Text>
        <Text style={styles.breakdownPct}>{item.pct}%</Text>
        <Text style={styles.breakdownAmount}>{fmt(item.amount)}</Text>
      </View>
      <View style={styles.breakdownTrack}>
        <View
          style={[styles.breakdownBar, { width: `${item.pct}%`, backgroundColor: item.color }]}
        />
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

import { ProGate } from '@/components/shared/pro-gate';

function InsightsScreenInner() {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>('Week');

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
              <Text style={[styles.periodTabLabel, period === p && styles.periodTabLabelActive]}>
                {p}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
        showsVerticalScrollIndicator={false}
      >
        <WeeklyHeroCard period={period} />
        <PersonalityCard />

        {/* Breakdown */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Breakdown</Text>
          <Text style={styles.sectionSub}>{BREAKDOWN.length} categories</Text>
        </View>

        <View style={styles.breakdownList}>
          {BREAKDOWN.map((item, idx) => (
            <BreakdownRow key={item.category} item={item} isLast={idx === BREAKDOWN.length - 1} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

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
    borderRadius: 999,
    borderWidth: 1,
    borderColor: S.border,
    padding: 3,
    gap: 2,
  },
  periodTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  periodTabActive: {
    backgroundColor: S.bgDark,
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
    gap: 12,
  },

  // Hero
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 22,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  heroAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1,
    lineHeight: 40,
  },
  heroVsRow: {
    marginTop: 8,
  },
  heroVsBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroVsBadgeUp: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroVsBadgeDown: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroVsText: {
    fontSize: 11,
    fontWeight: '600',
  },
  heroVsTextUp: {
    color: '#FFFFFF',
  },
  heroVsTextDown: {
    color: '#FFFFFF',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: S.radiusMd,
    borderWidth: 1,
    borderColor: S.borderDark,
    marginTop: 4,
  },
  shareBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textOnDarkSub,
  },
  shareBtnArrow: {
    fontSize: 13,
    color: S.textOnDarkSub,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: S.bgDarkCard,
    borderRadius: S.radiusMd,
    overflow: 'hidden',
  },
  statCell: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 4,
  },
  statCellBorder: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: S.borderDark,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
    color: S.textOnDark,
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 8,
    fontWeight: '600',
    letterSpacing: 1,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },

  // Personality card
  personalityCard: {
    backgroundColor: S.bgInsight,
    borderRadius: S.radiusXl,
    borderWidth: 1,
    borderColor: S.bgInsightBorder,
    padding: 22,
    gap: 6,
  },
  personalityLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.amber,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  personalityType: {
    fontSize: 20,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  personalityDesc: {
    fontSize: 14,
    color: S.textSub,
    fontWeight: '400',
    lineHeight: 21,
    marginTop: 2,
  },

  // Breakdown section
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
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
    borderRadius: S.radiusXl,
    overflow: 'hidden',
    ...S.shadowSm,
  },
  breakdownRow: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 10,
  },
  breakdownRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  breakdownTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  breakdownDotWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  breakdownCategory: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: S.text,
  },
  breakdownPct: {
    fontSize: 13,
    fontWeight: '500',
    color: S.textMuted,
    minWidth: 36,
    textAlign: 'right',
  },
  breakdownAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
    minWidth: 64,
    textAlign: 'right',
  },
  breakdownTrack: {
    height: 4,
    backgroundColor: S.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  breakdownBar: {
    height: 4,
    borderRadius: 2,
  },
});

export default function InsightsScreen() {
  return (
    <ProGate feature="Weekly Insights">
      <InsightsScreenInner />
    </ProGate>
  );
}
