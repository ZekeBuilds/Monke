import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const SUBS = [
  { id: '1', name: 'Netflix', amount: 549, frequency: 'Monthly', dueDate: 'Mar 18', color: S.dotRed, auto: true, active: true },
  { id: '2', name: 'Spotify', amount: 159, frequency: 'Monthly', dueDate: 'Mar 22', color: S.dotGreen, auto: true, active: true },
  { id: '3', name: 'iCloud', amount: 49, frequency: 'Monthly', dueDate: 'Mar 15', color: S.dotBlue, auto: true, active: true },
  { id: '4', name: 'Adobe CC', amount: 749, frequency: 'Monthly', dueDate: 'Mar 28', color: '#888888', auto: true, active: true },
  { id: '5', name: 'YouTube Premium', amount: 369, frequency: 'Monthly', dueDate: 'Apr 1', color: S.dotRed, auto: true, active: true },
  { id: '6', name: 'Canva Pro', amount: 499, frequency: 'Monthly', dueDate: 'Apr 5', color: S.dotPurple, auto: false, active: false },
];

const MONTHLY_TOTAL = SUBS.filter((s) => s.active).reduce((sum, s) => sum + s.amount, 0);
const YEARLY_TOTAL = MONTHLY_TOTAL * 12;

const BAR_ITEMS = SUBS.filter((s) => s.active).slice(0, 5);
const BAR_MAX = Math.max(...BAR_ITEMS.map((s) => s.amount));

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard() {
  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroLabel}>MONTHLY TOTAL</Text>
          <Text style={styles.heroAmount}>{fmt(MONTHLY_TOTAL)}</Text>
          <Text style={styles.heroSub}>
            {SUBS.filter((s) => s.active).length} active · {fmt(YEARLY_TOTAL)}/yr
          </Text>
        </View>

        {/* Mini bar chart */}
        <View style={styles.barChart}>
          {BAR_ITEMS.map((sub) => {
            const barH = Math.max((sub.amount / BAR_MAX) * 48, 8);
            return (
              <View key={sub.id} style={styles.barCol}>
                <View style={styles.barTrack}>
                  <View style={[styles.bar, { height: barH, backgroundColor: sub.color }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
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
        <Text style={styles.insightTitle}>
          Canva Pro is paused but renews in 3 days. You haven't used it in 6 weeks.
        </Text>
        <Pressable style={styles.insightAction}>
          <Text style={styles.insightActionText}>Consider cancelling →</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SubRow({
  sub,
  onToggle,
  isLast,
}: {
  sub: (typeof SUBS)[number];
  onToggle: (id: string, val: boolean) => void;
  isLast: boolean;
}) {
  return (
    <View style={[styles.subRow, !sub.active && styles.subRowPaused, !isLast && styles.subRowBorder]}>
      <View style={[styles.subIcon, { backgroundColor: sub.color + '18' }]}>
        <View style={[styles.subDot, { backgroundColor: sub.color }]} />
      </View>
      <View style={styles.subInfo}>
        <View style={styles.subNameRow}>
          <Text style={[styles.subName, !sub.active && styles.textDim]}>
            {sub.name}
          </Text>
          {sub.auto && (
            <View style={styles.autoBadge}>
              <Text style={styles.autoBadgeText}>auto</Text>
            </View>
          )}
        </View>
        <Text style={[styles.subMeta, !sub.active && styles.textDim]}>
          {sub.frequency} · Due {sub.dueDate}
        </Text>
      </View>
      <View style={styles.subRight}>
        <Text style={[styles.subAmount, !sub.active && styles.textDim]}>
          {fmt(sub.amount)}
        </Text>
        <Switch
          value={sub.active}
          onValueChange={(val) => onToggle(sub.id, val)}
          trackColor={{ false: S.border, true: S.bgDark }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={S.border}
          style={{ transform: [{ scaleX: 0.82 }, { scaleY: 0.82 }] }}
        />
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SubscriptionsScreen() {
  const insets = useSafeAreaInsets();
  const [subs, setSubs] = useState(SUBS);

  const handleToggle = (id: string, val: boolean) => {
    setSubs((prev) => prev.map((s) => (s.id === id ? { ...s, active: val } : s)));
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Subscriptions</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
        showsVerticalScrollIndicator={false}
      >
        <HeroCard />
        <InsightCard />

        {/* List */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All subscriptions</Text>
          <Pressable style={styles.addBtn}>
            <Text style={styles.addBtnText}>+ Add</Text>
          </Pressable>
        </View>

        <View style={styles.subList}>
          {subs.map((sub, idx) => (
            <SubRow
              key={sub.id}
              sub={sub}
              onToggle={handleToggle}
              isLast={idx === subs.length - 1}
            />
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
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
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
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 16,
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
    fontSize: 38,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.2,
    lineHeight: 42,
  },
  heroSub: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '500',
    marginTop: 4,
  },

  // Bar chart
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingBottom: 2,
  },
  barCol: {
    width: 20,
    alignItems: 'center',
  },
  barTrack: {
    width: '100%',
    height: 52,
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 6,
  },

  // Insight
  insightCard: {
    backgroundColor: S.bgInsight,
    borderRadius: S.radiusXl,
    borderWidth: 1,
    borderColor: S.bgInsightBorder,
    padding: 18,
    flexDirection: 'row',
    gap: 14,
  },
  insightBang: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: S.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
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
    fontSize: 14,
    fontWeight: '500',
    color: S.text,
    lineHeight: 21,
    marginBottom: 8,
  },
  insightAction: {
    alignSelf: 'flex-start',
  },
  insightActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.amber,
  },

  // Section
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgSurface,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.text,
  },

  // Sub list
  subList: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    overflow: 'hidden',
    ...S.shadowSm,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 14,
  },
  subRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  subRowPaused: {
    opacity: 0.5,
  },
  subIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  subInfo: {
    flex: 1,
    gap: 3,
  },
  subNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  subName: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
  },
  autoBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: S.greenSoft,
  },
  autoBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: S.green,
    letterSpacing: 0.3,
  },
  subMeta: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  subRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  subAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  textDim: {
    color: S.textMuted,
  },
});
