import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { S } from '@/constants/theme';
import { ProgressRing } from '@/components/ui/progress-ring';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const USER = { name: 'Josh', initials: 'J' };

const SUMMARY = {
  safeToSpend: 12752,
  spent: 2248,
  budget: 15000,
  budgetUsed: 0.15,
  daysLeft: 20,
  month: 'March 2026',
};

const SUBSCRIPTIONS = {
  monthly: 1875,
  count: 5,
  yearly: 22500,
};

const RECENT = [
  { id: '1', merchant: 'Starbucks', category: 'Coffee', amount: 185, color: S.dotAmber },
  { id: '2', merchant: 'Jollibee', category: 'Food & Dining', amount: 199, color: S.dotRed },
  { id: '3', merchant: 'Grab', category: 'Transport', amount: 145, color: S.dotBlue },
  { id: '4', merchant: 'SM Supermarket', category: 'Groceries', amount: 1240, color: S.dotGreen },
  { id: '5', merchant: 'Netflix', category: 'Subscriptions', amount: 549, color: S.dotRed },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard() {
  const pct = Math.round(SUMMARY.budgetUsed * 100);
  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroLabel}>SAFE TO SPEND</Text>
          <Text style={styles.heroAmount}>{fmt(SUMMARY.safeToSpend)}</Text>
          <View style={styles.heroDaysRow}>
            <View style={styles.heroDaysDot} />
            <Text style={styles.heroDays}>{SUMMARY.daysLeft} days left · {SUMMARY.month}</Text>
          </View>
        </View>
        <View style={styles.ringWrap}>
          <ProgressRing
            progress={SUMMARY.budgetUsed}
            size={72}
            strokeWidth={5}
            trackColor="rgba(0,0,0,0.2)"
            activeColor={S.orangeBright}
          />
          <Text style={styles.ringPct}>{pct}%</Text>
        </View>
      </View>

      <View style={styles.heroSubRow}>
        <View style={styles.heroSubCard}>
          <Text style={styles.heroSubLabel}>SPENT</Text>
          <Text style={styles.heroSubAmount}>{fmt(SUMMARY.spent)}</Text>
        </View>
        <View style={[styles.heroSubCard, styles.heroSubCardGreen]}>
          <Text style={[styles.heroSubLabel, { color: S.orangeBright }]}>BUDGET</Text>
          <Text style={[styles.heroSubAmount, { color: '#FFFFFF' }]}>
            {fmt(SUMMARY.budget)}
          </Text>
        </View>
      </View>
    </View>
  );
}

function SubsCard() {
  return (
    <Pressable
      style={({ pressed }) => [styles.subsCard, pressed && { opacity: 0.88 }]}
      onPress={() => router.push('/(tabs)/subscriptions')}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.cardLabel}>RECURRING THIS MONTH</Text>
        <Text style={styles.subsAmount}>{fmt(SUBSCRIPTIONS.monthly)}</Text>
        <Text style={styles.cardSub}>{SUBSCRIPTIONS.count} active subscriptions</Text>
      </View>
      <View style={styles.subsRight}>
        <Text style={styles.yearlyLabel}>Yearly</Text>
        <Text style={styles.yearlyAmount}>{fmt(SUBSCRIPTIONS.yearly)}</Text>
        <View style={styles.chevronWrap}>
          <Text style={styles.chevron}>›</Text>
        </View>
      </View>
    </Pressable>
  );
}

function InsightCard() {
  return (
    <View style={styles.insightCard}>
      <View style={styles.insightBang}>
        <Text style={styles.insightBangText}>!</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.insightLabel}>AI INSIGHT</Text>
        <Text style={styles.insightTitle}>You spend 3× more on weekends.</Text>
        <Text style={styles.insightSub}>Consider a weekend budget cap.</Text>
      </View>
    </View>
  );
}

function QuickNav() {
  const items = [
    { label: 'Budgets', route: '/(tabs)/budgets' as const },
    { label: 'Subs', route: '/(tabs)/subscriptions' as const },
    { label: 'Insights', route: '/(tabs)/insights' as const },
  ];
  return (
    <View style={styles.quickNavRow}>
      {items.map(({ label, route }) => (
        <Pressable
          key={label}
          style={({ pressed }) => [styles.quickNavPill, pressed && { opacity: 0.7 }]}
          onPress={() => route && router.push(route)}
        >
          <Text style={styles.quickNavLabel}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function TransactionRow({ item, isLast }: { item: (typeof RECENT)[number]; isLast: boolean }) {
  const initial = item.merchant.charAt(0).toUpperCase();
  return (
    <View style={[styles.txRow, isLast && styles.txRowLast]}>
      <View style={[styles.txAvatar, { backgroundColor: item.color + '18' }]}>
        <Text style={[styles.txInitial, { color: item.color }]}>{initial}</Text>
      </View>
      <View style={styles.txInfo}>
        <Text style={styles.txMerchant}>{item.merchant}</Text>
        <Text style={styles.txCategory}>{item.category}</Text>
      </View>
      <Text style={styles.txAmount}>−{fmt(item.amount)}</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: 110 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerMonth}>{SUMMARY.month.toUpperCase()}</Text>
          <Text style={styles.headerGreeting}>
            {getGreeting()}, {USER.name}.
          </Text>
        </View>
        <Pressable style={styles.avatar} onPress={() => router.push('/settings')}>
          <Text style={styles.avatarText}>{USER.initials}</Text>
        </Pressable>
      </View>

      <HeroCard />
      <SubsCard />
      <InsightCard />
      <QuickNav />

      {/* Recent */}
      <View style={styles.recentHeader}>
        <Text style={styles.recentTitle}>Recent</Text>
        <Pressable>
          <Text style={styles.recentSeeAll}>See all →</Text>
        </Pressable>
      </View>

      <View style={styles.recentList}>
        {RECENT.map((item, idx) => (
          <TransactionRow key={item.id} item={item} isLast={idx === RECENT.length - 1} />
        ))}
      </View>
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },
  content: {
    paddingHorizontal: 20,
    gap: 12,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerMonth: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2,
    color: S.textMuted,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  headerGreeting: {
    fontSize: 26,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: S.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // Hero card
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
    marginBottom: 8,
  },
  heroAmount: {
    fontSize: 44,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.5,
    lineHeight: 48,
  },
  heroDaysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  heroDaysDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: S.orangeBright,
  },
  heroDays: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '500',
  },
  ringWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPct: {
    position: 'absolute',
    fontSize: 13,
    fontWeight: '700',
    color: S.textOnDark,
    letterSpacing: -0.3,
  },
  heroSubRow: {
    flexDirection: 'row',
    gap: 10,
  },
  heroSubCard: {
    flex: 1,
    backgroundColor: S.bgDarkCard,
    borderRadius: S.radiusMd,
    padding: 14,
    gap: 4,
  },
  heroSubCardGreen: {
    backgroundColor: S.orangeDim,
  },
  heroSubLabel: {
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  heroSubAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: S.textOnDark,
    letterSpacing: -0.5,
  },

  // Subs card
  subsCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'flex-start',
    ...S.shadowSm,
  },
  cardLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: S.textMuted,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  subsAmount: {
    fontSize: 28,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -0.8,
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '500',
  },
  subsRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  yearlyLabel: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '500',
  },
  yearlyAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: S.amber,
    letterSpacing: -0.3,
  },
  chevronWrap: {
    marginTop: 2,
  },
  chevron: {
    fontSize: 20,
    color: S.textMuted,
    fontWeight: '300',
  },

  // AI Insight
  insightCard: {
    backgroundColor: S.bgInsight,
    borderRadius: S.radiusXl,
    borderWidth: 1,
    borderColor: S.bgInsightBorder,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  insightBang: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: S.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  insightBangText: {
    color: S.amber,
    fontSize: 14,
    fontWeight: '800',
  },
  insightLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.amber,
    textTransform: 'uppercase',
    marginBottom: 5,
  },
  insightTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    lineHeight: 22,
    marginBottom: 2,
  },
  insightSub: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
    lineHeight: 18,
  },

  // Quick nav
  quickNavRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickNavPill: {
    flex: 1,
    backgroundColor: S.bgSurface,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: S.border,
    ...S.shadowSm,
  },
  quickNavLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: S.text,
  },

  // Recent
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 2,
  },
  recentTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  recentSeeAll: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '500',
  },
  recentList: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    overflow: 'hidden',
    ...S.shadowSm,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  txRowLast: {
    borderBottomWidth: 0,
  },
  txAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  txInitial: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txMerchant: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
  },
  txCategory: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.2,
  },
});
