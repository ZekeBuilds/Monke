import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePro } from '@/hooks/use-pro';
import { S } from '@/constants/theme';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProGateProps {
  /** Feature name shown in the paywall — e.g. "Weekly Insights" */
  feature: string;
  /** One-line description of what Pro unlocks */
  description?: string;
  /** Bullet list of Pro perks to show */
  perks?: string[];
  /**
   * block  — replaces the entire content with a full paywall (default)
   * banner — renders children + a sticky upgrade banner at the bottom
   */
  mode?: 'block' | 'banner';
  /** Called when the user taps "Go Pro" — wire RevenueCat here later */
  onUpgrade?: () => void;
  children: React.ReactNode;
}

// ─── Default perk sets per feature ───────────────────────────────────────────

const DEFAULT_PERKS: Record<string, string[]> = {
  'Weekly Insights': [
    'AI-powered spending breakdown',
    'Shareable weekly recap card',
    'Spending personality report',
    'Year-end Wrapped summary',
  ],
  'Subscriptions': [
    'Track all recurring charges',
    'Get reminders before renewals',
    'Auto-detect subscriptions from history',
    'Pause or cancel tracking anytime',
  ],
  'Budgets': [
    'Per-category spending limits',
    'Real-time budget progress',
    'Over-budget alerts',
    'Monthly reset + history',
  ],
  'Multiple Accounts': [
    'GCash, Maya, BDO, and more',
    'Per-account transaction history',
    'Total net worth across accounts',
  ],
};

const DEFAULT_DESCRIPTION: Record<string, string> = {
  'Weekly Insights': 'See exactly where your money goes every week.',
  'Subscriptions':   'Never get surprised by a renewal charge again.',
  'Budgets':         'Set limits per category and stay on track.',
  'Multiple Accounts': 'Manage all your wallets in one place.',
};

// ─── Paywall Screen ───────────────────────────────────────────────────────────

function PaywallScreen({
  feature,
  description,
  perks,
  onUpgrade,
}: {
  feature: string;
  description?: string;
  perks?: string[];
  onUpgrade?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const displayPerks = perks ?? DEFAULT_PERKS[feature] ?? [];
  const displayDesc  = description ?? DEFAULT_DESCRIPTION[feature] ?? `Upgrade to Pro to unlock ${feature}.`;

  return (
    <ScrollView
      style={pw.root}
      contentContainerStyle={[
        pw.content,
        { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 32) + 80 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Lock icon */}
      <View style={pw.iconWrap}>
        <Ionicons name="lock-closed" size={28} color={S.orange} />
      </View>

      {/* Heading */}
      <Text style={pw.tag}>PRO FEATURE</Text>
      <Text style={pw.title}>{feature}</Text>
      <Text style={pw.desc}>{displayDesc}</Text>

      {/* Perks */}
      {displayPerks.length > 0 && (
        <View style={pw.perksCard}>
          {displayPerks.map((perk) => (
            <View key={perk} style={pw.perkRow}>
              <View style={pw.perkDot} />
              <Text style={pw.perkText}>{perk}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Price card */}
      <View style={pw.priceCard}>
        <View style={pw.priceCardTop}>
          <View>
            <View style={pw.badge}>
              <Text style={pw.badgeText}>MOST POPULAR</Text>
            </View>
            <Text style={pw.proLabel}>Pro</Text>
          </View>
          <View style={pw.priceBlock}>
            <View style={pw.priceRow}>
              <Text style={pw.pricePeso}>₱</Text>
              <Text style={pw.priceNum}>149</Text>
            </View>
            <Text style={pw.pricePeriod}>/month</Text>
          </View>
        </View>
        <View style={pw.priceDivider} />
        <Text style={pw.priceAlt}>or ₱999/yr  ·  ₱2,499 lifetime</Text>
      </View>

      {/* CTAs */}
      <Pressable
        style={({ pressed }) => [pw.ctaBtn, pressed && { opacity: 0.85 }]}
        onPress={onUpgrade}
      >
        <Text style={pw.ctaText}>Go Pro — ₱149/mo</Text>
      </Pressable>
    </ScrollView>
  );
}

// ─── Banner (non-blocking) ────────────────────────────────────────────────────

function UpgradeBanner({ feature, onUpgrade }: { feature: string; onUpgrade?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[bn.wrap, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={bn.inner}>
        <Ionicons name="sparkles-outline" size={16} color={S.orange} />
        <Text style={bn.text}>
          <Text style={bn.bold}>Pro</Text> unlocks full {feature}
        </Text>
        <Pressable style={bn.btn} onPress={onUpgrade}>
          <Text style={bn.btnText}>Upgrade</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function ProGate({
  feature,
  description,
  perks,
  mode = 'block',
  onUpgrade,
  children,
}: ProGateProps) {
  const { isPro } = usePro();

  if (isPro) return <>{children}</>;

  if (mode === 'banner') {
    return (
      <View style={{ flex: 1 }}>
        {children}
        <UpgradeBanner feature={feature} onUpgrade={onUpgrade} />
      </View>
    );
  }

  // block mode
  return (
    <PaywallScreen
      feature={feature}
      description={description}
      perks={perks}
      onUpgrade={onUpgrade}
    />
  );
}

// ─── Paywall styles ───────────────────────────────────────────────────────────

const pw = StyleSheet.create({
  root:    { flex: 1, backgroundColor: S.bgPage },
  content: { paddingHorizontal: 24, gap: 16, alignItems: 'stretch' },

  iconWrap: {
    width: 56, height: 56, borderRadius: 18,
    backgroundColor: S.orangeSoft, borderWidth: 1, borderColor: S.orangeBorder,
    alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start',
    marginBottom: 4,
  },

  tag: {
    fontSize: 10, fontWeight: '700', letterSpacing: 2,
    color: S.orange, textTransform: 'uppercase',
  },
  title: {
    fontSize: 36, fontWeight: '800', color: S.text,
    letterSpacing: -1.2, lineHeight: 40,
  },
  desc: {
    fontSize: 15, color: S.textSub, fontWeight: '400', lineHeight: 24,
    marginTop: -4,
  },

  perksCard: {
    backgroundColor: S.bgSurface, borderRadius: S.radiusLg,
    borderWidth: 1, borderColor: S.border,
    padding: 20, gap: 12, ...S.shadowSm,
  },
  perkRow:  { flexDirection: 'row', alignItems: 'center', gap: 12 },
  perkDot:  { width: 5, height: 5, borderRadius: 3, backgroundColor: S.orange },
  perkText: { fontSize: 14, fontWeight: '500', color: S.text, flex: 1 },

  priceCard: {
    backgroundColor: S.bgDark, borderRadius: S.radiusXl, padding: 22, gap: 12,
  },
  priceCardTop: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
  },
  badge: {
    alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8,
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#FFF', letterSpacing: 1.5 },
  proLabel:  { fontSize: 26, fontWeight: '800', color: '#FFF', letterSpacing: -0.5 },
  priceBlock: { alignItems: 'flex-end' },
  priceRow:  { flexDirection: 'row', alignItems: 'flex-start', gap: 1 },
  pricePeso: { fontSize: 16, fontWeight: '700', color: '#FFF', marginTop: 4 },
  priceNum:  { fontSize: 36, fontWeight: '800', color: '#FFF', letterSpacing: -1.2, lineHeight: 40 },
  pricePeriod: { fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: '400' },
  priceDivider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.2)' },
  priceAlt: { fontSize: 12, color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontWeight: '400' },

  ctaBtn: {
    backgroundColor: S.orange, borderRadius: 999, paddingVertical: 18,
    alignItems: 'center', ...S.shadowSm,
  },
  ctaText: { fontSize: 16, fontWeight: '700', color: '#FFF', letterSpacing: 0.2 },
});

// ─── Banner styles ────────────────────────────────────────────────────────────

const bn = StyleSheet.create({
  wrap: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: S.bgSurface,
    borderTopWidth: 1, borderTopColor: S.border,
    paddingTop: 12, paddingHorizontal: 16,
  },
  inner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: S.orangeSoft, borderRadius: 999,
    paddingVertical: 12, paddingHorizontal: 16,
    borderWidth: 1, borderColor: S.orangeBorder,
  },
  text: { flex: 1, fontSize: 13, color: S.text, fontWeight: '400' },
  bold: { fontWeight: '700' },
  btn: {
    backgroundColor: S.orange, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  btnText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
});
