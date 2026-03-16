import React, { useRef, useState } from 'react';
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
import * as MediaLibrary from 'expo-media-library';
import { S } from '@/constants/theme';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const PERIODS = ['Week', 'Month', 'Year'] as const;
type Period = (typeof PERIODS)[number];

const WEEKLY = {
  total: 4248,
  transactions: 7,
  avgDay: 607,
  topCategory: 'Food',
  vsLast: +12,
};

const PERSONALITY = {
  type: 'The Comfort Spender',
  description: 'You spend more on food and coffee when stressed. Biggest weeks follow late Sundays.',
};

const BREAKDOWN = [
  { category: 'Food & Dining', pct: 9,  amount: 199,  color: S.dotRed    },
  { category: 'Coffee',        pct: 8,  amount: 185,  color: S.dotAmber  },
  { category: 'Transport',     pct: 6,  amount: 145,  color: S.dotBlue   },
  { category: 'Groceries',     pct: 29, amount: 1240, color: S.dotGreen  },
  { category: 'Subscriptions', pct: 13, amount: 549,  color: S.dotPurple },
  { category: 'Other',         pct: 35, amount: 1930, color: S.dotGray   },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Shareable "Wrapped" Card ─────────────────────────────────────────────────

function WrappedCard({ period }: { period: Period }) {
  const isUp = WEEKLY.vsLast > 0;
  const topItems = BREAKDOWN.slice(0, 4);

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
        <Text style={wc.heroAmount}>{fmt(WEEKLY.total)}</Text>
        <Text style={[wc.vsText, isUp ? wc.vsUp : wc.vsDown]}>
          {isUp ? '↑' : '↓'} {Math.abs(WEEKLY.vsLast)}% vs last {period.toLowerCase()}
        </Text>
      </View>

      {/* Personality */}
      <View style={wc.personalityRow}>
        <Ionicons name="sparkles" size={12} color="rgba(255,255,255,0.7)" />
        <Text style={wc.personalityType}>{PERSONALITY.type}</Text>
      </View>

      {/* Top categories */}
      <View style={wc.categories}>
        {topItems.map((item) => (
          <View key={item.category} style={wc.catRow}>
            <View style={[wc.catDot, { backgroundColor: item.color }]} />
            <Text style={wc.catName}>{item.category}</Text>
            <Text style={wc.catAmount}>{fmt(item.amount)}</Text>
          </View>
        ))}
      </View>

      {/* Stats */}
      <View style={wc.statsRow}>
        <View style={wc.stat}>
          <Text style={wc.statValue}>{WEEKLY.transactions}</Text>
          <Text style={wc.statLabel}>transactions</Text>
        </View>
        <View style={wc.statDivider} />
        <View style={wc.stat}>
          <Text style={wc.statValue}>{fmt(WEEKLY.avgDay)}</Text>
          <Text style={wc.statLabel}>avg / day</Text>
        </View>
        <View style={wc.statDivider} />
        <View style={wc.stat}>
          <Text style={wc.statValue}>{WEEKLY.topCategory}</Text>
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
  onClose,
}: {
  visible: boolean;
  period: Period;
  onClose: () => void;
}) {
  const shotRef = useRef<View>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!shotRef.current) return;
    setSaving(true);
    try {
      const uri = await captureRef(shotRef, { format: 'png', quality: 1.0 });
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Allow photo library access to save the image.');
        setSaving(false);
        return;
      }
      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert('Saved!', 'Your recap card was saved to your photo library.');
    } catch (e) {
      Alert.alert('Error', 'Could not save image. Try sharing instead.');
    } finally {
      setSaving(false);
    }
  };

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
          <Text style={sm.subtitle}>Save or share your {period.toLowerCase()}ly spending card</Text>

          {/* Card preview */}
          <View ref={shotRef} style={sm.cardWrap} collapsable={false}>
            <WrappedCard period={period} />
          </View>

          {/* Actions */}
          <View style={sm.actions}>
            <Pressable
              style={({ pressed }) => [sm.actionBtn, sm.actionBtnSecondary, pressed && { opacity: 0.75 }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={S.orange} />
              ) : (
                <>
                  <Ionicons name="download-outline" size={18} color={S.orange} />
                  <Text style={[sm.actionText, { color: S.orange }]}>Save photo</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [sm.actionBtn, sm.actionBtnPrimary, pressed && { opacity: 0.85 }]}
              onPress={handleShare}
              disabled={saving}
            >
              <Ionicons name="share-outline" size={18} color="#FFFFFF" />
              <Text style={[sm.actionText, { color: '#FFFFFF' }]}>Share</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard({ period, onShare }: { period: Period; onShare: () => void }) {
  const isUp = WEEKLY.vsLast > 0;
  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroEyebrow}>This {period.toLowerCase()}</Text>
      <Text style={styles.heroAmount}>{fmt(WEEKLY.total)}</Text>

      <View style={styles.heroVsRow}>
        <Text style={[styles.heroVs, isUp ? styles.heroVsUp : styles.heroVsDown]}>
          {isUp ? '↑' : '↓'} {Math.abs(WEEKLY.vsLast)}% vs last {period.toLowerCase()}
        </Text>
        <Pressable style={styles.shareBtn} onPress={onShare}>
          <Ionicons name="share-outline" size={13} color="rgba(255,255,255,0.6)" />
          <Text style={styles.shareBtnText}>Share</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{WEEKLY.transactions}</Text>
          <Text style={styles.statLabel}>Transactions</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{fmt(WEEKLY.avgDay)}</Text>
          <Text style={styles.statLabel}>Avg / day</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{WEEKLY.topCategory}</Text>
          <Text style={styles.statLabel}>Top category</Text>
        </View>
      </View>
    </View>
  );
}

function PersonalityCard() {
  return (
    <View style={styles.personalityCard}>
      <Text style={styles.personalityLabel}>Spending personality</Text>
      <Text style={styles.personalityType}>{PERSONALITY.type}</Text>
      <Text style={styles.personalityDesc}>{PERSONALITY.description}</Text>
    </View>
  );
}

function BreakdownRow({
  item,
  isLast,
}: {
  item: (typeof BREAKDOWN)[number];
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

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>('Week');
  const [shareOpen, setShareOpen] = useState(false);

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
        <HeroCard period={period} onShare={() => setShareOpen(true)} />
        <PersonalityCard />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Breakdown</Text>
          <Text style={styles.sectionSub}>{BREAKDOWN.length} categories</Text>
        </View>

        <View style={styles.breakdownList}>
          {BREAKDOWN.map((item, idx) => (
            <BreakdownRow
              key={item.category}
              item={item}
              isLast={idx === BREAKDOWN.length - 1}
            />
          ))}
        </View>
      </ScrollView>

      <ShareModal
        visible={shareOpen}
        period={period}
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
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
  },
  actionBtnSecondary: {
    borderWidth: 1.5,
    borderColor: S.orange,
    backgroundColor: 'transparent',
  },
  actionBtnPrimary: {
    backgroundColor: S.orange,
  },
  actionText: {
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

  // Personality card
  personalityCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 6,
  },
  personalityLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: S.amber,
    letterSpacing: 0.2,
  },
  personalityType: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
    lineHeight: 24,
  },
  personalityDesc: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
    lineHeight: 20,
    marginTop: 2,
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
