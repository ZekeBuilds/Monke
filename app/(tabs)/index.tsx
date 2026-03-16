import React, { useState, useCallback, useEffect } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { S } from '@/constants/theme';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const USER = { name: 'Josh', initials: 'J' };

type BudgetPeriod = 'Daily' | 'Weekly' | 'Monthly';
const PERIOD_OPTIONS: BudgetPeriod[] = ['Daily', 'Weekly', 'Monthly'];

const DEFAULT_BUDGET = 15000;
const DEFAULT_PERIOD: BudgetPeriod = 'Monthly';
const SPENT = 2248;
const DAYS_LEFT = 20;
const MONTH = 'March 2026';

const SUBSCRIPTIONS = {
  monthly: 1875,
  count: 5,
  yearly: 22500,
};

const RECENT = [
  { id: '1', merchant: 'Starbucks',  category: 'Coffee',        amount: 185, color: S.dotAmber },
  { id: '2', merchant: 'Jollibee',   category: 'Food & Dining', amount: 199, color: S.dotRed   },
  { id: '3', merchant: 'Grab',       category: 'Transport',     amount: 145, color: S.dotBlue  },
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
  const [draft, setDraft] = useState(String(current));
  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod);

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
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[bm.kvWrap, { pointerEvents: 'box-none' }]}
        >
          <View style={bm.sheet}>
            <View style={bm.handle} />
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
              <Text style={bm.prefix}>₱</Text>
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
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard({
  budget,
  period,
  onEditBudget,
}: {
  budget: number;
  period: BudgetPeriod;
  onEditBudget: () => void;
}) {
  const budgetUsed = SPENT / budget;
  const pct = Math.min(budgetUsed, 1);
  const safeToSpend = Math.max(budget - SPENT, 0);
  const amountColor =
    budgetUsed >= 0.9 ? '#F87171' : budgetUsed >= 0.75 ? '#FCD34D' : '#FFFFFF';

  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View style={styles.heroEyebrowRow}>
          <Ionicons name="wallet-outline" size={13} color="rgba(255,255,255,0.5)" />
          <Text style={styles.heroEyebrow}>{period} budget</Text>
        </View>
        <Pressable onPress={onEditBudget} style={styles.heroBudgetPill} hitSlop={12}>
          <Text style={styles.heroBudgetPillText}>{fmt(budget)}</Text>
          <Ionicons name="pencil-outline" size={11} color="rgba(255,255,255,0.35)" />
        </Pressable>
      </View>

      <View>
        <Text style={styles.heroLabel}>Safe to spend</Text>
        <Text style={[styles.heroAmount, { color: amountColor }]}>{fmt(safeToSpend)}</Text>
      </View>

      <View style={styles.heroBar}>
        <View
          style={[
            styles.heroBarFill,
            { width: `${pct * 100}%` as any, backgroundColor: amountColor },
          ]}
        />
      </View>

      <Text style={styles.heroMeta}>
        {fmt(SPENT)} of {fmt(budget)} spent · {DAYS_LEFT} days left
      </Text>
    </View>
  );
}

function SubsCard() {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
      onPress={() => router.push('/(tabs)/subscriptions')}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>Subscriptions</Text>
        <Text style={styles.cardSub}>
          {SUBSCRIPTIONS.count} active · {fmt(SUBSCRIPTIONS.yearly)}/yr
        </Text>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.cardAmount}>{fmt(SUBSCRIPTIONS.monthly)}</Text>
        <Text style={styles.cardAmountSub}>per month</Text>
      </View>
      <Ionicons name="chevron-forward" size={15} color={S.textMuted} style={{ marginLeft: 6 }} />
    </Pressable>
  );
}

function InsightCard() {
  return (
    <View style={styles.insightCard}>
      <View style={styles.insightHeader}>
        <Ionicons name="sparkles" size={13} color={S.orange} />
        <Text style={styles.insightAiLabel}>AI Insight</Text>
      </View>
      <Text style={styles.insightTitle}>You spend 3× more on weekends.</Text>
      <Text style={styles.insightBody}>Consider setting a weekend budget cap.</Text>
    </View>
  );
}

function TransactionRow({
  item,
  isLast,
}: {
  item: (typeof RECENT)[number];
  isLast: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.txRow,
        !isLast && styles.txRowBorder,
        pressed && { backgroundColor: '#F9F8F6' },
      ]}
      onPress={() => router.push('/history')}
    >
      <View style={[styles.txDot, { backgroundColor: item.color }]} />
      <View style={styles.txInfo}>
        <Text style={styles.txMerchant}>{item.merchant}</Text>
        <Text style={styles.txCategory}>{item.category}</Text>
      </View>
      <Text style={styles.txAmount}>−{fmt(item.amount)}</Text>
      <Ionicons name="chevron-forward" size={14} color={S.textMuted} />
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [budget, setBudget] = useState(DEFAULT_BUDGET);
  const [budgetPeriod, setBudgetPeriod] = useState<BudgetPeriod>(DEFAULT_PERIOD);
  const [editBudgetVisible, setEditBudgetVisible] = useState(false);

  return (
    <>
      <ScrollView
        style={styles.root}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 20, paddingBottom: 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerMonth}>{MONTH}</Text>
            <Text style={styles.headerGreeting}>
              {getGreeting()}, {USER.name}.
            </Text>
          </View>
          <Pressable style={styles.avatar} onPress={() => router.push('/settings')}>
            <Text style={styles.avatarText}>{USER.initials}</Text>
          </Pressable>
        </View>

        <HeroCard
          budget={budget}
          period={budgetPeriod}
          onEditBudget={() => setEditBudgetVisible(true)}
        />

        <SubsCard />
        <InsightCard />

        <BudgetEditModal
          visible={editBudgetVisible}
          current={budget}
          currentPeriod={budgetPeriod}
          onClose={() => setEditBudgetVisible(false)}
          onSave={(amount, period) => {
            setBudget(amount);
            setBudgetPeriod(period);
          }}
        />

        {/* Recent */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent</Text>
          <Pressable onPress={() => router.push('/history')}>
            <Text style={styles.sectionAction}>See all</Text>
          </Pressable>
        </View>

        {RECENT.length === 0 ? (
          <View style={styles.emptyRecent}>
            <Ionicons name="receipt-outline" size={32} color={S.textMuted} />
            <Text style={styles.emptyRecentTitle}>No transactions yet</Text>
            <Text style={styles.emptyRecentSub}>Tap + to log your first expense.</Text>
          </View>
        ) : (
          <View style={styles.txList}>
            {RECENT.map((item, idx) => (
              <TransactionRow key={item.id} item={item} isLast={idx === RECENT.length - 1} />
            ))}
          </View>
        )}
      </ScrollView>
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
    gap: 10,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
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
  heroLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 2,
  },
  heroBudgetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: S.radiusPill,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroBudgetPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.45)',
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
    color: 'rgba(255,255,255,0.4)',
    marginTop: -2,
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
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: S.border,
    alignSelf: 'center',
    marginBottom: 4,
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
