import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { S } from '@/constants/theme';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const SUBS = [
  { id: '1', name: 'Netflix', amount: 549, frequency: 'Monthly', dueDate: 'Mar 18', color: S.dotRed, active: true },
  { id: '2', name: 'Spotify', amount: 159, frequency: 'Monthly', dueDate: 'Mar 22', color: S.dotGreen, active: true },
  { id: '3', name: 'iCloud', amount: 49, frequency: 'Monthly', dueDate: 'Mar 15', color: S.dotBlue, active: true },
  { id: '4', name: 'Adobe CC', amount: 749, frequency: 'Monthly', dueDate: 'Mar 28', color: '#888888', active: true },
  { id: '5', name: 'YouTube', amount: 369, frequency: 'Monthly', dueDate: 'Apr 1', color: S.dotRed, active: true },
  { id: '6', name: 'Canva Pro', amount: 499, frequency: 'Monthly', dueDate: 'Apr 5', color: S.dotPurple, active: false },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Custom Toggle ────────────────────────────────────────────────────────────

const TRACK_W = 44;
const TRACK_H = 26;
const THUMB_SIZE = 22;
const THUMB_ON = TRACK_W - THUMB_SIZE - 2;  // = 20
const THUMB_OFF = 2;

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const offset = useSharedValue(value ? THUMB_ON : THUMB_OFF);

  useEffect(() => {
    offset.value = withSpring(value ? THUMB_ON : THUMB_OFF, {
      damping: 16,
      stiffness: 320,
    });
  }, [value]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));

  return (
    <Pressable
      onPress={() => onChange(!value)}
      hitSlop={8}
      style={[
        styles.track,
        { backgroundColor: value ? S.orange : S.border },
      ]}
    >
      <Animated.View style={[styles.thumb, thumbStyle]} />
    </Pressable>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard({ subs }: { subs: typeof SUBS }) {
  const active = subs.filter((s) => s.active);
  const total = active.reduce((sum, s) => sum + s.amount, 0);
  const paused = subs.length - active.length;

  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroLabel}>MONTHLY TOTAL</Text>
      <Text style={styles.heroAmount}>{fmt(total)}</Text>
      <View style={styles.heroFooterRow}>
        <View style={styles.heroPill}>
          <Text style={styles.heroPillText}>{active.length} active</Text>
        </View>
        {paused > 0 && (
          <View style={[styles.heroPill, styles.heroPillMuted]}>
            <Text style={[styles.heroPillText, styles.heroPillTextMuted]}>{paused} paused</Text>
          </View>
        )}
        <Text style={styles.heroYearly}>{fmt(total * 12)}/yr</Text>
      </View>
    </View>
  );
}

function InsightCard() {
  return (
    <View style={styles.insightCard}>
      <View style={styles.insightIcon}>
        <Text style={styles.insightIconText}>!</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.insightLabel}>AI INSIGHT</Text>
        <Text style={styles.insightBody}>
          Canva Pro is paused but renews in 3 days. No usage in 6 weeks.
        </Text>
        <Pressable>
          <Text style={styles.insightAction}>Consider cancelling →</Text>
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
  const initial = sub.name.charAt(0).toUpperCase();

  return (
    <View style={[styles.subRow, !isLast && styles.subRowBorder, !sub.active && styles.subRowPaused]}>
      {/* Service icon */}
      <View style={[styles.serviceIcon, { backgroundColor: sub.color + '18' }]}>
        <Text style={[styles.serviceInitial, { color: sub.color }]}>{initial}</Text>
      </View>

      {/* Info */}
      <View style={styles.subInfo}>
        <Text style={styles.subName}>{sub.name}</Text>
        <Text style={styles.subMeta}>
          {sub.frequency} · Due {sub.dueDate}
        </Text>
      </View>

      {/* Right: amount + toggle */}
      <View style={styles.subRight}>
        <Text style={styles.subAmount}>{fmt(sub.amount)}</Text>
        <Toggle value={sub.active} onChange={(val) => onToggle(sub.id, val)} />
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Subscriptions</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <HeroCard subs={subs} />
        <InsightCard />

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

  // ── Hero ─────────────────────────────────────────────────────────────────────
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 24,
    gap: 10,
  },
  heroLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  heroAmount: {
    fontSize: 42,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.5,
    lineHeight: 46,
  },
  heroFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  heroPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: S.orangeDim,
  },
  heroPillMuted: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  heroPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: S.textOnDark,
  },
  heroPillTextMuted: {
    color: S.textOnDarkSub,
  },
  heroYearly: {
    marginLeft: 'auto',
    fontSize: 13,
    fontWeight: '500',
    color: S.textOnDarkSub,
  },

  // ── Insight ──────────────────────────────────────────────────────────────────
  insightCard: {
    backgroundColor: S.bgInsight,
    borderRadius: S.radiusXl,
    borderWidth: 1,
    borderColor: S.bgInsightBorder,
    padding: 18,
    flexDirection: 'row',
    gap: 14,
  },
  insightIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: S.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  insightIconText: {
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
  insightBody: {
    fontSize: 14,
    fontWeight: '500',
    color: S.text,
    lineHeight: 20,
    marginBottom: 8,
  },
  insightAction: {
    fontSize: 13,
    fontWeight: '600',
    color: S.amber,
  },

  // ── Section header ────────────────────────────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: S.orange,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // ── Sub list ─────────────────────────────────────────────────────────────────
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
    paddingVertical: 15,
    gap: 14,
  },
  subRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  subRowPaused: {
    opacity: 0.45,
  },

  // Service icon (initial letter)
  serviceIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  serviceInitial: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },

  subInfo: {
    flex: 1,
    gap: 3,
  },
  subName: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.1,
  },
  subMeta: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  subRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  subAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },

  // ── Custom toggle ─────────────────────────────────────────────────────────────
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
});
