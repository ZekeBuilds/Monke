import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated as RNAnimated,
  ActivityIndicator,
} from 'react-native';
import { useSwipeDismiss } from '@/hooks/use-swipe-dismiss';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { S } from '@/constants/theme';
import { useSafeToSpend } from '@/hooks/use-safe-to-spend';
import { useBudgetProgress } from '@/hooks/use-budget-progress';
import { useUserStore } from '@/stores/user-store';
import { useBudgetStore } from '@/stores/budget-store';
import { useTransactionStore } from '@/stores/transaction-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useDebtStore } from '@/stores/debt-store';
import { useFmt, useCurrencySymbol } from '@/lib/utils/currency';
import { checkAndRecord } from '@/lib/ai/rate-limiter';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '@/convex/_generated/api';
import type { BudgetPeriod, Transaction } from '@/types';

const convex = new ConvexHttpClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

// ─── Constants ────────────────────────────────────────────────────────────────

const PERIOD_OPTIONS: BudgetPeriod[] = ['Daily', 'Weekly', 'Monthly'];
const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ─── Budget Edit Modal ────────────────────────────────────────────────────────

function BudgetEditModal({
  visible,
  current,
  currentPeriod,
  onClose,
  onSave,
}: {
  visible: boolean;
  current: number;
  currentPeriod: BudgetPeriod;
  onClose: () => void;
  onSave: (amount: number, period: BudgetPeriod) => void;
}) {
  const symbol = useCurrencySymbol();
  const [draft, setDraft] = useState(String(current));
  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod);
  const { translateY, panHandlers } = useSwipeDismiss(visible, onClose);

  useEffect(() => {
    if (visible) {
      setDraft(String(current));
      setPeriod(currentPeriod);
    }
  }, [visible]);

  const handleSave = useCallback(() => {
    const n = parseFloat(draft);
    if (n > 0) onSave(n, period);
    onClose();
  }, [draft, period, onSave, onClose]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={bm.overlay}>
        <KeyboardAvoidingView
          behavior="padding"
          style={{ flex: 1, justifyContent: 'flex-end' }}
        >
          <RNAnimated.View style={[bm.sheet, { transform: [{ translateY }] }]}>
            <View style={bm.handleWrap} {...panHandlers}>
              <View style={bm.handle} />
            </View>
            <Text style={bm.title}>Set budget</Text>
            <Text style={bm.sub}>Choose a period and spending limit.</Text>

            <View style={bm.segRow}>
              {PERIOD_OPTIONS.map(p => (
                <Pressable
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[bm.seg, period === p && bm.segActive]}
                >
                  <Text style={[bm.segText, period === p && bm.segTextActive]}>{p}</Text>
                </Pressable>
              ))}
            </View>

            <View style={bm.amountRow}>
              <Text style={bm.prefix}>{symbol}</Text>
              <TextInput
                style={bm.input}
                value={draft}
                onChangeText={t => setDraft(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                autoFocus
                selectTextOnFocus
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
            </View>

            <View style={bm.btnRow}>
              <Pressable
                style={({ pressed }) => [bm.cancelBtn, pressed && { opacity: 0.6 }]}
                onPress={onClose}
              >
                <Text style={bm.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [bm.saveBtn, pressed && { opacity: 0.85 }]}
                onPress={handleSave}
              >
                <Text style={bm.saveText}>Save</Text>
              </Pressable>
            </View>
          </RNAnimated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard({ onEditBudget }: { onEditBudget: () => void }) {
  const fmt = useFmt();
  const { safeToSpend, spent, limit, period, percentUsed } = useSafeToSpend();
  const [showSpent, setShowSpent] = useState(true);
  const flipAnim = useSharedValue(0);
  const pct = Math.min(percentUsed, 1);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipAnim.value, [0, 1], [0, 180])}deg` },
    ],
    backfaceVisibility: 'hidden',
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipAnim.value, [0, 1], [180, 360])}deg` },
    ],
    backfaceVisibility: 'hidden',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  }));

  const handleFlip = () => {
    const going = !showSpent;
    flipAnim.value = withTiming(going ? 1 : 0, {
      duration: 450,
      easing: Easing.inOut(Easing.quad),
    });
    setTimeout(() => setShowSpent(going), 225);
  };

  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View style={styles.heroEyebrowRow}>
          <Ionicons name="wallet-outline" size={13} color="rgba(255,255,255,0.5)" />
          <Text style={styles.heroEyebrow}>{period} budget</Text>
        </View>
        <Pressable onPress={onEditBudget} style={styles.heroBudgetPill} hitSlop={12}>
          <Text style={styles.heroBudgetPillText}>{fmt(limit)}</Text>
          <Ionicons name="pencil-outline" size={11} color="rgba(255,255,255,0.35)" />
        </Pressable>
      </View>

      {/* Flippable amount — tap to toggle */}
      <Pressable onPress={handleFlip} style={styles.heroFlipArea}>
        <Animated.View style={frontStyle}>
          <Text style={styles.heroLabel}>Total spent</Text>
          <Text style={styles.heroAmount}>{fmt(spent)}</Text>
        </Animated.View>
        <Animated.View style={backStyle}>
          <Text style={styles.heroLabel}>Safe to spend</Text>
          <Text style={styles.heroAmount}>{fmt(safeToSpend)}</Text>
        </Animated.View>
        <View style={styles.flipHint}>
          <Ionicons name="swap-horizontal-outline" size={11} color="rgba(255,255,255,0.22)" />
          <Text style={styles.flipHintText}>tap to flip</Text>
        </View>
      </Pressable>

      <View style={styles.heroBar}>
        <View style={[styles.heroBarFill, { width: `${pct * 100}%` as any }]} />
      </View>

      <Text style={styles.heroMeta}>
        {fmt(spent)} of {fmt(limit)} spent
      </Text>
    </View>
  );
}


function TransactionRow({ item, isLast }: { item: Transaction; isLast: boolean }) {
  const fmt = useFmt();
  const sign     = item.type === 'income' ? '+' : '−';
  const amtColor = item.type === 'income' ? S.green : S.red;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.txRow,
        !isLast && styles.txRowBorder,
        pressed && { backgroundColor: '#F9F8F6' },
      ]}
      onPress={() => router.push('/history')}
    >
      <View style={[styles.txDot, { backgroundColor: item.color ?? S.textMuted }]} />
      <View style={styles.txInfo}>
        <Text style={styles.txMerchant}>{item.merchant}</Text>
        <Text style={styles.txCategory}>{item.category}</Text>
      </View>
      <Text style={[styles.txAmount, { color: amtColor }]}>{sign}{fmt(item.amount)}</Text>
      <Ionicons name="chevron-forward" size={14} color={S.textMuted} />
    </Pressable>
  );
}

// ─── Forecast Card ────────────────────────────────────────────────────────────

function ForecastCard() {
  const fmt         = useFmt();
  const insets      = useSafeAreaInsets();
  const { projectedTotal, projectedOverBy, limit, period, spent, daysLeft } = useSafeToSpend();
  const transactions = useTransactionStore((s) => s.transactions);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState<{ why: string; tip: string } | null>(null);
  const [error, setError]         = useState<string | null>(null);

  // Cache key — only re-call AI when the numbers actually change
  const cacheKey = useRef('');
  const { translateY, panHandlers } = useSwipeDismiss(sheetOpen, () => setSheetOpen(false));

  useEffect(() => {
    if (sheetOpen) translateY.setValue(0);
  }, [sheetOpen]);

  if (period === 'Daily' || spent === 0 || limit === 0) return null;
  if (projectedOverBy <= 0) return null;

  const pct = Math.round((projectedOverBy / limit) * 100);

  // Top 3 categories by spend this period
  const now   = new Date();
  const start = period === 'Weekly'
    ? (() => { const d = new Date(now); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); d.setHours(0,0,0,0); return d.getTime(); })()
    : new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const catMap = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.date >= start) {
      catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
    }
  }
  const topCategories = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, amount]) => ({ category, amount }));

  const handlePress = async () => {
    setSheetOpen(true);

    const key = `${period}|${Math.round(spent)}|${Math.round(limit)}|${Math.round(projectedOverBy)}|${daysLeft}`;
    if (key === cacheKey.current && result) return; // already have fresh result

    setLoading(true);
    setError(null);

    const allowed = await checkAndRecord('forecast');
    if (!allowed) {
      setError("You've used your 3 daily AI explanations. Check back tomorrow.");
      setLoading(false);
      return;
    }

    try {
      const res = await convex.action(api.actions.forecastExplain.forecastExplain, {
        period,
        spent,
        limit,
        overBy: projectedOverBy,
        daysLeft,
        topCategories,
      }) as { why: string; tip: string };
      cacheKey.current = key;
      setResult(res);
    } catch {
      setError('Could not load explanation. Try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Pressable
        style={({ pressed }) => [styles.forecastCard, { borderColor: S.red + 'AA', opacity: pressed ? 0.75 : 1 }]}
        onPress={handlePress}
      >
        <View style={styles.forecastRow}>
          <Text style={styles.forecastLabel}>Projected over budget</Text>
          <View style={styles.forecastRight}>
            <Text style={[styles.forecastAmount, { color: S.red }]}>+{fmt(projectedOverBy)}</Text>
            <Ionicons name="chevron-forward" size={14} color={S.textMuted} />
          </View>
        </View>
        <Text style={styles.forecastSub}>
          {fmt(projectedTotal)} projected · {pct}% over by end of {period.toLowerCase()}
        </Text>
      </Pressable>

      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <View style={fc.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSheetOpen(false)} />
          <RNAnimated.View style={[fc.sheet, { paddingBottom: Math.max(insets.bottom + 16, 32), transform: [{ translateY }] }]}>
            <View style={fc.handleWrap} {...panHandlers}>
              <View style={fc.handle} />
            </View>

            <View style={fc.headerRow}>
              <View style={[fc.badge, { backgroundColor: S.red + '18' }]}>
                <Ionicons name="trending-up" size={13} color={S.red} />
                <Text style={[fc.badgeText, { color: S.red }]}>Over budget</Text>
              </View>
              <Text style={fc.overAmount}>+{fmt(projectedOverBy)}</Text>
            </View>

            <Text style={fc.subtitle}>
              {fmt(projectedTotal)} projected · {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
            </Text>

            <View style={fc.divider} />

            {loading ? (
              <View style={fc.loadingRow}>
                <ActivityIndicator size="small" color={S.orange} />
                <Text style={fc.loadingText}>Analyzing your spending...</Text>
              </View>
            ) : error ? (
              <View style={fc.errorBox}>
                <Ionicons name="information-circle-outline" size={16} color={S.textMuted} />
                <Text style={fc.errorText}>{error}</Text>
              </View>
            ) : result ? (
              <View style={fc.resultWrap}>
                <View style={fc.resultBlock}>
                  <Text style={fc.resultLabel}>WHY</Text>
                  <Text style={fc.resultBody}>{result.why}</Text>
                </View>
                <View style={[fc.resultBlock, fc.resultBlockLast]}>
                  <Text style={[fc.resultLabel, { color: S.orange }]}>SUGGESTION</Text>
                  <Text style={fc.resultBody}>{result.tip}</Text>
                </View>
              </View>
            ) : null}

            <View style={fc.footer}>
              <Ionicons name="sparkles-outline" size={11} color={S.textMuted} />
              <Text style={fc.footerText}>AI · 3 explanations/day</Text>
            </View>
          </RNAnimated.View>
        </View>
      </Modal>
    </>
  );
}

// ─── Tile Row (Recurring + Budgets) ──────────────────────────────────────────

function RecurringTile() {
  const fmt    = useFmt();
  const subs   = useSubscriptionStore((s) => s.subscriptions);
  const active = subs.filter((s) => s.status === 'active');
  const total  = active.reduce((sum, s) => {
    if (s.frequency === 'Weekly') return sum + s.amount * 4.33;
    if (s.frequency === 'Yearly') return sum + s.amount / 12;
    return sum + s.amount;
  }, 0);
  const preview = active.slice(0, 3);
  const overflow = active.length - preview.length;

  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.75 }]}
      onPress={() => router.push('/(tabs)/subscriptions')}
    >
      <View style={styles.tileTopRow}>
        <Text style={styles.tileLabel}>Recurring</Text>
        <Ionicons name="chevron-forward" size={12} color={S.textMuted} />
      </View>

      {active.length > 0 ? (
        <>
          <View style={styles.tileAmountRow}>
            <Text style={styles.tileValue}>{fmt(Math.round(total))}</Text>
            <Text style={styles.tileValueUnit}>/mo</Text>
          </View>
          <View style={styles.tileDotsRow}>
            {preview.map((s) => (
              <View key={s.id} style={styles.tileDotChip}>
                <View style={[styles.tileDot, { backgroundColor: s.color }]} />
                <Text style={styles.tileDotLabel} numberOfLines={1}>{s.name}</Text>
              </View>
            ))}
            {overflow > 0 && (
              <Text style={styles.tileOverflow}>+{overflow}</Text>
            )}
          </View>
        </>
      ) : (
        <>
          <View style={styles.tileAmountRow}>
            <Text style={[styles.tileValue, { color: S.textMuted }]}>₱0</Text>
            <Text style={styles.tileValueUnit}>/mo</Text>
          </View>
          <Text style={styles.tileSub}>No subscriptions</Text>
        </>
      )}
    </Pressable>
  );
}

function BudgetsTile() {
  const progress = useBudgetProgress();
  const sorted   = [...progress].sort((a, b) => b.percent - a.percent);
  const worst    = sorted[0];
  const onTrack  = progress.filter((p) => !p.isOver && !p.isWarning).length;

  const hasAny   = progress.length > 0;

  let mainText = '—';
  let subText  = 'No limits set';

  if (hasAny) {
    // Show the highest-usage category as the main stat
    mainText = worst.budget.category;
    const pct = Math.round(worst.percent * 100);
    subText   = `${pct}% used · ${progress.length} limit${progress.length !== 1 ? 's' : ''}`;
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.75 }]}
      onPress={() => router.push('/budgets' as any)}
    >
      <View style={styles.tileTopRow}>
        <Text style={styles.tileLabel}>Budgets</Text>
        <Ionicons name="chevron-forward" size={12} color={S.textMuted} />
      </View>

      <Text style={[styles.tileValue, !hasAny && { color: S.textMuted }, hasAny && { fontSize: 15 }]}>
        {mainText}
      </Text>

      <Text style={styles.tileSub}>{subText}</Text>
    </Pressable>
  );
}

function TileRow() {
  return (
    <View style={styles.tileRow}>
      <RecurringTile />
      <BudgetsTile />
    </View>
  );
}

// ─── Utang Card ───────────────────────────────────────────────────────────────

function UtangCard() {
  const fmt = useFmt();
  const debts = useDebtStore((s) => s.debts);

  const active   = debts.filter((d) => !d.settled);
  const owedToMe = active.filter((d) => d.direction === 'owed_to_me').reduce((sum, d) => sum + d.remaining, 0);
  const iOwe     = active.filter((d) => d.direction === 'i_owe').reduce((sum, d) => sum + d.remaining, 0);
  const hasDebts = active.length > 0;

  return (
    <Pressable
      style={({ pressed }) => [styles.utangCard, pressed && { opacity: 0.75 }]}
      onPress={() => router.push('/debts' as any)}
    >
      {/* Title row */}
      <View style={styles.utangTitleRow}>
        <Ionicons name="people-outline" size={14} color={S.textSub} />
        <Text style={styles.utangTitle}>Debts</Text>
        {hasDebts && (
          <View style={styles.utangBadge}>
            <Text style={styles.utangBadgeText}>{active.length}</Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={13} color={S.textMuted} style={{ marginLeft: 'auto' }} />
      </View>

      {/* Amounts split */}
      <View style={styles.utangSplit}>
        <View style={styles.utangSplitItem}>
          <Text style={styles.utangSplitLabel}>to collect</Text>
          <Text style={[styles.utangSplitAmt, owedToMe > 0 ? { color: S.green } : { color: S.textMuted }]}>
            {owedToMe > 0 ? fmt(owedToMe) : '—'}
          </Text>
        </View>
        <View style={styles.utangSplitDivider} />
        <View style={styles.utangSplitItem}>
          <Text style={styles.utangSplitLabel}>to pay</Text>
          <Text style={[styles.utangSplitAmt, iOwe > 0 ? { color: S.red } : { color: S.textMuted }]}>
            {iOwe > 0 ? fmt(iOwe) : '—'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets    = useSafeAreaInsets();
  const [editBudgetVisible, setEditBudgetVisible] = useState(false);

  const displayName   = useUserStore((s) => s.displayName);
  const globalLimit   = useBudgetStore((s) => s.globalLimit);
  const globalPeriod  = useBudgetStore((s) => s.globalPeriod);
  const setGlobalLimit  = useBudgetStore((s) => s.setGlobalLimit);
  const setGlobalPeriod = useBudgetStore((s) => s.setGlobalPeriod);
  const transactions  = useTransactionStore((s) => s.transactions);
  const recent        = transactions.slice(0, 3);

  const now         = new Date();
  const monthLabel  = `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
  const initials    = displayName ? displayName.charAt(0).toUpperCase() : '?';

  return (
    <>
      <View style={[styles.root]}>
        {/* Sticky header */}
        <View style={[styles.stickyHeader, { paddingTop: insets.top + 12 }]}>
          <View>
            <Text style={styles.headerMonth}>{monthLabel.toUpperCase()}</Text>
            <Text style={styles.headerGreeting}>
              {getGreeting()}{displayName ? `, ${displayName}` : ''}.
            </Text>
          </View>
          <Pressable style={styles.avatar} onPress={() => router.push('/settings')}>
            <Text style={styles.avatarText}>{initials}</Text>
          </Pressable>
        </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <HeroCard onEditBudget={() => setEditBudgetVisible(true)} />

        <ForecastCard />

        <TileRow />

        <UtangCard />

        {/* Recent */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent</Text>
          <Pressable onPress={() => router.push('/history')}>
            <Text style={styles.sectionAction}>See all</Text>
          </Pressable>
        </View>

        {recent.length === 0 ? (
          <View style={styles.emptyRecent}>
            <Ionicons name="receipt-outline" size={32} color={S.textMuted} />
            <Text style={styles.emptyRecentTitle}>No transactions yet</Text>
            <Text style={styles.emptyRecentSub}>Tap + to log your first expense.</Text>
          </View>
        ) : (
          <View style={styles.txList}>
            {recent.map((item, idx) => (
              <TransactionRow key={item.id} item={item} isLast={idx === recent.length - 1} />
            ))}
          </View>
        )}
      </ScrollView>
      </View>
      <BudgetEditModal
        visible={editBudgetVisible}
        current={globalLimit}
        currentPeriod={globalPeriod}
        onClose={() => setEditBudgetVisible(false)}
        onSave={(amount, period) => {
          setGlobalLimit(amount);
          setGlobalPeriod(period);
        }}
      />
    </>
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
    paddingTop: 16,
    gap: 10,
  },

  // Sticky header
  stickyHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: S.bgPage,
  },
  headerMonth: {
    fontSize: 12,
    fontWeight: '500',
    color: S.textMuted,
    marginBottom: 3,
    letterSpacing: 0.2,
  },
  headerGreeting: {
    fontSize: 24,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Hero card
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 22,
    gap: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroEyebrow: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
  },
  heroFlipArea: {
    minHeight: 80,
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 2,
  },
  flipHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  flipHintText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.45)',
    fontWeight: '500',
  },
  heroBudgetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: S.radiusPill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  heroBudgetPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
  },
  heroAmount: {
    fontSize: 50,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2,
    lineHeight: 54,
    marginTop: -4,
  },
  heroBar: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: S.radiusPill,
    overflow: 'hidden',
    marginTop: -2,
  },
  heroBarFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: S.radiusPill,
  },
  heroMeta: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.65)',
    marginTop: -2,
  },

  forecastCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderWidth: 1,
    gap: 4,
  },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  forecastLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: S.text,
  },
  forecastRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  forecastAmount: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  forecastSub: {
    fontSize: 12,
    color: S.textSub,
  },

  // Tile row
  tileRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    gap: 7,
  },
  tileTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: S.textSub,
    letterSpacing: 0.2,
  },
  tileAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  tileValue: {
    fontSize: 18,
    fontWeight: '500',
    color: S.text,
    letterSpacing: -0.3,
  },
  tileValueUnit: {
    fontSize: 12,
    fontWeight: '400',
    color: S.textMuted,
  },
  tileDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  tileDotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tileDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tileDotLabel: {
    fontSize: 11,
    color: S.textSub,
    fontWeight: '400',
    maxWidth: 54,
  },
  tileOverflow: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
  },
  tileSub: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
  },

  // Card (subscriptions, etc.)
  card: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    marginBottom: 3,
  },
  cardSub: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  cardRight: {
    alignItems: 'flex-end',
    marginRight: 6,
  },
  cardAmount: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  cardAmountSub: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
    marginTop: 1,
  },


  // Utang card
  utangCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    gap: 10,
  },
  utangTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  utangTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  utangBadge: {
    backgroundColor: S.orange,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  utangBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  utangSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  utangSplitItem: {
    flex: 1,
    gap: 2,
  },
  utangSplitDivider: {
    width: 1,
    height: 32,
    backgroundColor: S.border,
    marginHorizontal: 14,
  },
  utangSplitLabel: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  utangSplitAmt: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
  },

  // Insight
  insightCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  insightAiLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: S.orange,
    letterSpacing: 0.2,
  },
  insightTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    lineHeight: 22,
  },
  insightBody: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
    lineHeight: 19,
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  sectionAction: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '500',
  },

  // Transactions
  txList: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  txRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  txDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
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

  // Empty recent
  emptyRecent: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    paddingVertical: 44,
    alignItems: 'center',
    gap: 8,
  },
  emptyRecentTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.2,
  },
  emptyRecentSub: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
  },
});

// ─── Budget modal styles ───────────────────────────────────────────────────────

const bm = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  kvWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 36,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 28,
  },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: S.border,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
    marginTop: -4,
  },
  segRow: {
    flexDirection: 'row',
    gap: 8,
  },
  seg: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: S.radiusMd,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgPage,
    alignItems: 'center',
  },
  segActive: {
    backgroundColor: S.orange,
    borderColor: S.orange,
  },
  segText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  segTextActive: {
    color: '#FFFFFF',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderRadius: S.radiusMd,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  prefix: {
    fontSize: 22,
    fontWeight: '700',
    color: S.textSub,
    marginRight: 4,
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 28,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.8,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: S.radiusPill,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: S.textSub,
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: S.radiusPill,
    alignItems: 'center',
    backgroundColor: S.orange,
  },
  saveText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

// ─── Forecast sheet styles ─────────────────────────────────────────────────────

const fc = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 24,
  },
  handleWrap: { alignItems: 'center', paddingVertical: 6 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: S.border },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: S.radiusPill,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  overAmount: {
    fontSize: 28,
    fontWeight: '800',
    color: S.red,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
    marginTop: -4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: S.border,
    marginVertical: 4,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  loadingText: {
    fontSize: 14,
    color: S.textSub,
    fontWeight: '400',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: S.textSub,
    lineHeight: 20,
  },
  resultWrap: { gap: 12 },
  resultBlock: {
    backgroundColor: S.bgPage,
    borderRadius: S.radiusMd,
    padding: 14,
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  resultBlockLast: {
    borderColor: S.orange + '44',
    backgroundColor: S.orangeSoft,
  },
  resultLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: S.textMuted,
    letterSpacing: 0.4,
  },
  resultBody: {
    fontSize: 14,
    color: S.text,
    lineHeight: 21,
    fontWeight: '400',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 2,
  },
  footerText: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
  },
});

