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
  PanResponder,
  Animated,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { S } from '@/constants/theme';
import { useBudgetStore } from '@/stores/budget-store';
import { useBudgetProgress } from '@/hooks/use-budget-progress';
import { useSafeToSpend } from '@/hooks/use-safe-to-spend';
import { useAllCategories } from '@/constants/categories';
import { scheduleAllNotifications } from '@/lib/notifications/triggers';
import { useFmt, useCurrencySymbol } from '@/lib/utils/currency';
import type { BudgetPeriod } from '@/types';

const PERIODS: BudgetPeriod[] = ['Daily', 'Weekly', 'Monthly'];

// ─── Drag-to-dismiss hook ─────────────────────────────────────────────────────

function useDragSheet(onClose: () => void) {
  const translateY = useRef(new Animated.Value(0)).current;

  const panHandlers = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 80 || gs.vy > 0.8) {
          Animated.timing(translateY, {
            toValue: 600,
            duration: 220,
            useNativeDriver: true,
          }).start(() => onClose());
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
          }).start();
        }
      },
    }),
  ).current.panHandlers;

  const reset = useCallback(() => {
    translateY.stopAnimation();
    translateY.setValue(0);
  }, [translateY]);

  return { translateY, panHandlers, reset };
}

// ─── Overall Budget Edit Sheet ────────────────────────────────────────────────

function OverallBudgetEditSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const symbol = useCurrencySymbol();
  const globalLimit  = useBudgetStore((s) => s.globalLimit);
  const globalPeriod = useBudgetStore((s) => s.globalPeriod);
  const setGlobalLimit  = useBudgetStore((s) => s.setGlobalLimit);
  const setGlobalPeriod = useBudgetStore((s) => s.setGlobalPeriod);

  const [draft, setDraft]   = useState(String(globalLimit));
  const [period, setPeriod] = useState<BudgetPeriod>(globalPeriod);
  const { translateY, panHandlers, reset } = useDragSheet(onClose);

  useEffect(() => {
    if (visible) {
      setDraft(String(globalLimit));
      setPeriod(globalPeriod);
      translateY.setValue(400);
      Animated.spring(translateY, { toValue: 0, tension: 65, friction: 12, useNativeDriver: true }).start();
    }
  }, [visible]);

  const handleClose = () => { reset(); onClose(); };
  const handleSave  = () => {
    const n = parseFloat(draft);
    if (n > 0) { setGlobalLimit(n); setGlobalPeriod(period); }
    handleClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View style={sh.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Animated.View style={[sh.sheet, { transform: [{ translateY }] }]}>
            <View style={sh.handleArea} {...panHandlers}>
              <View style={sh.handle} />
            </View>
            <Text style={sh.title}>Overall Budget</Text>
            <Text style={ob.editSub}>Your total spending cap for the period.</Text>

            <View style={sh.periodRow}>
              {PERIODS.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[sh.periodBtn, period === p && sh.periodBtnActive]}
                >
                  <Text style={[sh.periodText, period === p && sh.periodTextActive]}>{p}</Text>
                </Pressable>
              ))}
            </View>

            <View style={sh.amountWrap}>
              <Text style={sh.peso}>{symbol}</Text>
              <TextInput
                style={sh.amountInput}
                value={draft}
                onChangeText={(t) => setDraft(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={S.textMuted}
                returnKeyType="done"
                selectTextOnFocus
              />
              <Text style={sh.periodHint}>/ {period.toLowerCase()}</Text>
            </View>

            <View style={sh.btnRow}>
              <Pressable style={({ pressed }) => [sh.cancelBtn, pressed && { opacity: 0.6 }]} onPress={handleClose}>
                <Text style={sh.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={({ pressed }) => [sh.saveBtn, pressed && { opacity: 0.85 }]} onPress={handleSave}>
                <Text style={sh.saveText}>Save</Text>
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Overall Budget Card ──────────────────────────────────────────────────────

function OverallBudgetCard({ onEdit }: { onEdit: () => void }) {
  const fmt  = useFmt();
  const { spent, limit, period, percentUsed, daysLeft, safeToSpend, isWarning, isDanger } = useSafeToSpend();

  const barColor = isDanger ? S.red : isWarning ? S.orange : S.greenBright;
  const remaining = Math.max(0, limit - spent);

  return (
    <Pressable
      style={({ pressed }) => [ob.card, pressed && { opacity: 0.92 }]}
      onPress={onEdit}
    >
      {/* Header */}
      <View style={ob.headerRow}>
        <View style={ob.headerLeft}>
          <Text style={ob.label}>Overall Budget</Text>
          <View style={ob.periodBadge}>
            <Text style={ob.periodBadgeText}>{period}</Text>
          </View>
        </View>
        <View style={ob.editHint}>
          <Ionicons name="pencil-outline" size={13} color="rgba(255,255,255,0.5)" />
          <Text style={ob.editHintText}>Edit</Text>
        </View>
      </View>

      {/* Amounts */}
      <View style={ob.amountsRow}>
        <View style={ob.amountItem}>
          <Text style={ob.amountLabel}>Spent</Text>
          <Text style={ob.amountValue}>{fmt(Math.round(spent))}</Text>
        </View>
        <View style={ob.amountDivider} />
        <View style={ob.amountItem}>
          <Text style={ob.amountLabel}>Limit</Text>
          <Text style={[ob.amountValue, { opacity: 0.75 }]}>{fmt(limit)}</Text>
        </View>
        <View style={ob.amountDivider} />
        <View style={ob.amountItem}>
          <Text style={ob.amountLabel}>Left</Text>
          <Text style={[ob.amountValue, isDanger ? { color: '#FF8A8A' } : isWarning ? { color: '#FCD34D' } : {}]}>
            {fmt(Math.round(remaining))}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={ob.barTrack}>
        <View style={[ob.barFill, { width: `${Math.min(percentUsed * 100, 100)}%` as any, backgroundColor: barColor }]} />
      </View>

      {/* Footer */}
      <View style={ob.footerRow}>
        <Text style={ob.footerText}>{Math.round(percentUsed * 100)}% used</Text>
        <Text style={ob.footerText}>{daysLeft}d left in period</Text>
      </View>
    </Pressable>
  );
}

const ob = StyleSheet.create({
  card: {
    backgroundColor: S.bgDark,
    marginHorizontal: 20,
    borderRadius: S.radiusXl,
    padding: 20,
    gap: 14,
    marginBottom: 4,
  },
  headerRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label:      { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  periodBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  periodBadgeText: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  editHint:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editHintText: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  editSub:      { fontSize: 13, color: S.textSub, marginTop: -6 },

  amountsRow:   { flexDirection: 'row', alignItems: 'center' },
  amountItem:   { flex: 1, gap: 3 },
  amountLabel:  { fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  amountValue:  { fontSize: 20, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  amountDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.15)', marginHorizontal: 12 },

  barTrack: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' },
  barFill:  { height: '100%', borderRadius: 3 },

  footerRow:  { flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
});

// ─── Add Budget Sheet ─────────────────────────────────────────────────────────

function AddBudgetSheet({
  visible,
  onClose,
  existingCategories,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  existingCategories: string[];
  onAdd: (category: string, color: string, limit: number, period: BudgetPeriod) => void;
}) {
  const symbol    = useCurrencySymbol();
  const allCats   = useAllCategories();
  const available = allCats.filter((c) => !existingCategories.includes(c.name));
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount]     = useState('');
  const [period, setPeriod]     = useState<BudgetPeriod>('Monthly');
  const { translateY, panHandlers, reset } = useDragSheet(onClose);

  useEffect(() => {
    if (visible) {
      setSelected(null);
      setAmount('');
      setPeriod('Monthly');
      translateY.setValue(400);
      Animated.spring(translateY, { toValue: 0, tension: 65, friction: 12, useNativeDriver: true }).start();
    }
  }, [visible]);

  const handleClose = () => { reset(); setSelected(null); setAmount(''); onClose(); };
  const canSave     = selected !== null && parseFloat(amount) > 0;
  const selectedCat = allCats.find((c) => c.name === selected);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View style={sh.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Animated.View style={[sh.sheet, { transform: [{ translateY }] }]}>
            <View style={sh.handleArea} {...panHandlers}>
              <View style={sh.handle} />
            </View>

            <Text style={sh.title}>Set a limit</Text>

            {/* Period selector */}
            <View style={sh.periodRow}>
              {PERIODS.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[sh.periodBtn, period === p && sh.periodBtnActive]}
                >
                  <Text style={[sh.periodText, period === p && sh.periodTextActive]}>{p}</Text>
                </Pressable>
              ))}
            </View>

            {/* Category picker */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={sh.catScroll}
            >
              {available.map((cat) => {
                const active = selected === cat.name;
                return (
                  <Pressable
                    key={cat.name}
                    onPress={() => setSelected(cat.name)}
                    style={[sh.catChip, active && { backgroundColor: cat.color + '20', borderColor: cat.color }]}
                  >
                    <Ionicons name={cat.icon as any} size={14} color={active ? cat.color : S.textSub} />
                    <Text style={[sh.catChipText, active && { color: cat.color, fontWeight: '600' }]}>
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Amount */}
            <View style={sh.amountWrap}>
              <Text style={sh.peso}>{symbol}</Text>
              <TextInput
                style={sh.amountInput}
                value={amount}
                onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={S.textMuted}
                returnKeyType="done"
              />
              <Text style={sh.periodHint}>/ {period.toLowerCase()}</Text>
            </View>

            <View style={sh.btnRow}>
              <Pressable style={({ pressed }) => [sh.cancelBtn, pressed && { opacity: 0.6 }]} onPress={handleClose}>
                <Text style={sh.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [sh.saveBtn, !canSave && sh.saveBtnDisabled, pressed && { opacity: 0.85 }]}
                onPress={() => {
                  if (!canSave || !selectedCat) return;
                  onAdd(selected!, selectedCat.color, parseFloat(amount), period);
                  handleClose();
                }}
                disabled={!canSave}
              >
                <Text style={[sh.saveText, !canSave && sh.saveTextDisabled]}>Set Limit</Text>
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Budget Row ───────────────────────────────────────────────────────────────

function BudgetRow({
  category,
  color,
  spent,
  limit,
  percent,
  period,
  isOver,
  isWarning,
  onDelete,
}: {
  category: string;
  color: string;
  spent: number;
  limit: number;
  percent: number;
  period: BudgetPeriod;
  isOver: boolean;
  isWarning: boolean;
  onDelete: () => void;
}) {
  const fmt    = useFmt();
  const barPct = Math.min(percent * 100, 100);
  const barColor = isOver ? S.red : isWarning ? S.orange : S.green;

  const handleLongPress = () => {
    Alert.alert(
      `Remove ${category} budget?`,
      'This will delete the spending limit for this category.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: onDelete },
      ],
    );
  };

  return (
    <Pressable
      style={({ pressed }) => [br.row, pressed && { backgroundColor: '#F9F8F6' }]}
      onLongPress={handleLongPress}
      delayLongPress={400}
    >
      <View style={[br.dot, { backgroundColor: color }]} />
      <View style={br.info}>
        <View style={br.topRow}>
          <Text style={br.name}>{category}</Text>
          <View style={br.badges}>
            <View style={br.periodPill}>
              <Text style={br.periodPillText}>{period}</Text>
            </View>
            {isOver && (
              <View style={br.overBadge}><Text style={br.overText}>Over</Text></View>
            )}
            {isWarning && !isOver && (
              <View style={br.warnBadge}><Text style={br.warnText}>{Math.round(percent * 100)}%</Text></View>
            )}
          </View>
        </View>
        <View style={br.barTrack}>
          <View style={[br.barFill, { width: `${barPct}%` as any, backgroundColor: barColor }]} />
        </View>
        <View style={br.metaRow}>
          <Text style={br.metaSpent}>{fmt(Math.round(spent))} spent</Text>
          <Text style={br.metaLimit}>{fmt(limit)} limit</Text>
        </View>
      </View>
    </Pressable>
  );
}

const br = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 15,
    gap: 14,
    backgroundColor: S.bgSurface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  dot:    { width: 9, height: 9, borderRadius: 5, flexShrink: 0, marginTop: 3 },
  info:   { flex: 1, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name:   { fontSize: 15, fontWeight: '600', color: S.text },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  periodPill: {
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  periodPillText: { fontSize: 10, fontWeight: '600', color: S.textSub },
  overBadge: {
    backgroundColor: S.redSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  overText: { fontSize: 10, fontWeight: '700', color: S.red },
  warnBadge: {
    backgroundColor: S.amberSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  warnText: { fontSize: 10, fontWeight: '700', color: S.amber },
  barTrack: { height: 5, backgroundColor: S.border, borderRadius: 3, overflow: 'hidden' },
  barFill:  { height: '100%', borderRadius: 3 },
  metaRow:  { flexDirection: 'row', justifyContent: 'space-between' },
  metaSpent: { fontSize: 12, color: S.textSub, fontWeight: '500' },
  metaLimit: { fontSize: 12, color: S.textMuted },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function BudgetsScreen() {
  const insets = useSafeAreaInsets();
  const budgetProgress = useBudgetProgress();
  const addBudget    = useBudgetStore((st) => st.addBudget);
  const deleteBudget = useBudgetStore((st) => st.deleteBudget);
  const [addVisible, setAddVisible]     = useState(false);
  const [editOverall, setEditOverall]   = useState(false);

  const overCount = budgetProgress.filter((p) => p.isOver).length;

  const handleAdd = (category: string, color: string, limit: number, period: BudgetPeriod) => {
    addBudget({ category, color, limit, period });
    scheduleAllNotifications().catch(() => null);
  };

  const handleDelete = (id: string) => {
    deleteBudget(id);
    scheduleAllNotifications().catch(() => null);
  };

  // Group by period for display
  const byPeriod: Record<BudgetPeriod, typeof budgetProgress> = {
    Daily:   budgetProgress.filter((p) => p.budget.period === 'Daily'),
    Weekly:  budgetProgress.filter((p) => p.budget.period === 'Weekly'),
    Monthly: budgetProgress.filter((p) => (p.budget.period ?? 'Monthly') === 'Monthly'),
  };

  return (
    <View style={[sc.root, { paddingTop: insets.top }]}>
      {/* Nav */}
      <View style={sc.nav}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={sc.backBtn}>
          <Ionicons name="chevron-back" size={22} color={S.text} />
        </Pressable>
        <Text style={sc.navTitle}>Budgets</Text>
        <Pressable onPress={() => setAddVisible(true)} style={sc.addIconBtn}>
          <Ionicons name="add" size={24} color={S.orange} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Overall budget card */}
        <OverallBudgetCard onEdit={() => setEditOverall(true)} />

        {/* Category budgets */}
        <Text style={sc.sectionTitle}>Category Limits</Text>

        {budgetProgress.length === 0 ? (
          <View style={sc.empty}>
            <Ionicons name="pie-chart-outline" size={40} color={S.textMuted} />
            <Text style={sc.emptyTitle}>No budgets set</Text>
            <Text style={sc.emptySub}>
              Set daily, weekly, or monthly limits for categories you tend to overspend on.
            </Text>
          </View>
        ) : (
          <>
            {(Object.entries(byPeriod) as [BudgetPeriod, typeof budgetProgress][])
              .filter(([, items]) => items.length > 0)
              .map(([periodLabel, items]) => (
                <View key={periodLabel} style={sc.group}>
                  <Text style={sc.groupLabel}>{periodLabel}</Text>
                  <View style={sc.list}>
                    {items.map((p) => (
                      <BudgetRow
                        key={p.budget.id}
                        category={p.budget.category}
                        color={p.budget.color}
                        spent={p.spent}
                        limit={p.budget.limit}
                        percent={p.percent}
                        period={p.budget.period ?? 'Monthly'}
                        isOver={p.isOver}
                        isWarning={p.isWarning}
                        onDelete={() => handleDelete(p.budget.id)}
                      />
                    ))}
                  </View>
                </View>
              ))}
            <Text style={sc.hint}>Long-press a row to remove</Text>
          </>
        )}

        <View style={{ height: insets.bottom + 110 }} />
      </ScrollView>

      {/* FAB */}
      <Pressable
        style={[sc.fab, { bottom: insets.bottom + 24 }]}
        onPress={() => setAddVisible(true)}
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </Pressable>

      <AddBudgetSheet
        visible={addVisible}
        onClose={() => setAddVisible(false)}
        existingCategories={budgetProgress.map((p) => p.budget.category)}
        onAdd={handleAdd}
      />

      <OverallBudgetEditSheet
        visible={editOverall}
        onClose={() => setEditOverall(false)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const sc = StyleSheet.create({
  root: { flex: 1, backgroundColor: S.bgPage },

  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn:    { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  addIconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  navTitle:   { fontSize: 17, fontWeight: '700', color: S.text, letterSpacing: -0.3 },

  // Section header
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: S.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 8,
  },

  // Groups
  group: { marginTop: 12 },
  groupLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: S.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginHorizontal: 20,
    marginBottom: 6,
  },
  list: {
    marginHorizontal: 20,
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  hint: {
    textAlign: 'center',
    fontSize: 12,
    color: S.textMuted,
    marginTop: 12,
  },

  // Empty
  empty: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 40,
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: S.text },
  emptySub:   { fontSize: 13, color: S.textMuted, textAlign: 'center', lineHeight: 20 },

  // FAB
  fab: {
    position: 'absolute',
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: S.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
});

const sh = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingBottom: 36,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 24,
  },
  handleArea: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
    marginHorizontal: -20,
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: S.border },
  title:  { fontSize: 22, fontWeight: '700', color: S.text, letterSpacing: -0.5 },

  // Period selector
  periodRow: { flexDirection: 'row', gap: 8 },
  periodBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: S.radiusMd,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  periodBtnActive: { backgroundColor: S.orange, borderColor: S.orange },
  periodText:      { fontSize: 13, fontWeight: '600', color: S.textSub },
  periodTextActive: { color: '#FFFFFF' },

  catScroll: { gap: 8, paddingHorizontal: 20, paddingVertical: 2 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: S.radiusPill,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  catChipText: { fontSize: 13, fontWeight: '500', color: S.textSub },

  amountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderRadius: S.radiusMd,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
  },
  peso: { fontSize: 22, fontWeight: '700', color: S.textSub, marginRight: 4 },
  amountInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 26,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
  },
  periodHint: { fontSize: 14, color: S.textMuted, fontWeight: '500' },

  btnRow: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: S.radiusMd,
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: S.textSub },
  saveBtn: {
    flex: 2,
    paddingVertical: 15,
    borderRadius: S.radiusMd,
    alignItems: 'center',
    backgroundColor: S.orange,
  },
  saveBtnDisabled:  { backgroundColor: S.border },
  saveText:         { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  saveTextDisabled: { color: S.textMuted },
});
