import React, { useState } from 'react';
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
import { S } from '@/constants/theme';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Budget {
  id: string;
  category: string;
  color: string;
  limit: number;
  spent: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PRESET_CATEGORIES = [
  { name: 'Food & Dining',  color: S.dotRed    },
  { name: 'Transport',      color: S.dotBlue   },
  { name: 'Groceries',      color: S.dotGreen  },
  { name: 'Coffee',         color: S.dotAmber  },
  { name: 'Shopping',       color: S.dotPurple },
  { name: 'Bills',          color: S.dotBlack  },
  { name: 'Health',         color: S.dotGreen  },
  { name: 'Entertainment',  color: S.dotBlue   },
  { name: 'Subscriptions',  color: S.dotPurple },
  { name: 'Other',          color: S.dotGray   },
];

const COLOR_OPTIONS = [S.dotRed, S.dotBlue, S.dotGreen, S.dotAmber, S.dotPurple, S.dotBlack];

const INITIAL_BUDGETS: Budget[] = [
  { id: '1', category: 'Food & Dining', color: S.dotRed,    limit: 3000, spent: 1240 },
  { id: '2', category: 'Transport',     color: S.dotBlue,   limit: 1000, spent: 580  },
  { id: '3', category: 'Groceries',     color: S.dotGreen,  limit: 2000, spent: 2100 },
  { id: '4', category: 'Coffee',        color: S.dotAmber,  limit: 500,  spent: 370  },
  { id: '5', category: 'Subscriptions', color: S.dotPurple, limit: 2000, spent: 1875 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

function statusColor(spent: number, limit: number) {
  const r = spent / limit;
  if (r >= 1)   return S.red;
  if (r >= 0.8) return S.amber;
  return S.orange;
}

function statusBg(spent: number, limit: number) {
  const r = spent / limit;
  if (r >= 1)   return S.redSoft;
  if (r >= 0.8) return S.amberSoft;
  return S.orangeSoft;
}

// ─── Hero Card ────────────────────────────────────────────────────────────────

function HeroCard({ budgets }: { budgets: Budget[] }) {
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const overCount  = budgets.filter(b => b.spent >= b.limit).length;
  const pct        = totalLimit > 0 ? Math.min(totalSpent / totalLimit, 1) : 0;

  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroLabel}>TOTAL SPENT THIS MONTH</Text>
      <Text style={styles.heroAmount}>{fmt(totalSpent)}</Text>
      <Text style={styles.heroSub}>of {fmt(totalLimit)} across {budgets.length} budgets</Text>

      <View style={styles.heroTrack}>
        <View style={[styles.heroFill, { width: `${pct * 100}%` as any }]} />
      </View>

      <View style={styles.heroFooter}>
        <Text style={styles.heroRemaining}>
          {totalSpent <= totalLimit
            ? `${fmt(totalLimit - totalSpent)} remaining`
            : `${fmt(totalSpent - totalLimit)} over limit`}
        </Text>
        {overCount > 0 && (
          <View style={styles.overBadge}>
            <Text style={styles.overBadgeText}>{overCount} over</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Budget Row ───────────────────────────────────────────────────────────────

function BudgetRow({ budget, isLast }: { budget: Budget; isLast: boolean }) {
  const fill    = statusColor(budget.spent, budget.limit);
  const badgeBg = statusBg(budget.spent, budget.limit);
  const pct     = Math.min(budget.spent / budget.limit, 1);
  const pctNum  = Math.round(pct * 100);
  const label   = budget.spent >= budget.limit ? 'OVER' : `${pctNum}%`;
  const initial = budget.category.charAt(0).toUpperCase();

  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      {/* Icon */}
      <View style={[styles.catIcon, { backgroundColor: budget.color + '18' }]}>
        <Text style={[styles.catInitial, { color: budget.color }]}>{initial}</Text>
      </View>

      {/* Content */}
      <View style={styles.rowContent}>
        <View style={styles.rowTop}>
          <Text style={styles.rowCategory}>{budget.category}</Text>
          <View style={[styles.pctBadge, { backgroundColor: badgeBg }]}>
            <Text style={[styles.pctBadgeText, { color: fill }]}>{label}</Text>
          </View>
        </View>

        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${pct * 100}%` as any, backgroundColor: fill }]} />
        </View>

        <View style={styles.rowAmounts}>
          <Text style={styles.rowSpent}>{fmt(budget.spent)} spent</Text>
          <Text style={styles.rowLimit}>of {fmt(budget.limit)}</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Add Budget Sheet ─────────────────────────────────────────────────────────

function AddBudgetSheet({
  visible,
  onClose,
  onAdd,
  existingCategories,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (b: Budget) => void;
  existingCategories: string[];
}) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected]     = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [customColor, setCustomColor] = useState(S.dotGray);
  const [amount, setAmount]         = useState('');

  const isOther    = selected === 'Other';
  const finalName  = isOther ? customName.trim() : (selected ?? '');
  const finalColor = isOther ? customColor : (PRESET_CATEGORIES.find(c => c.name === selected)?.color ?? S.dotGray);
  const canSave    = finalName.length > 0 && parseFloat(amount) > 0;

  const available = PRESET_CATEGORIES.filter(c => !existingCategories.includes(c.name));

  const reset = () => {
    setSelected(null);
    setCustomName('');
    setCustomColor(S.dotGray);
    setAmount('');
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSave = () => {
    if (!canSave) return;
    onAdd({
      id: Date.now().toString(),
      category: finalName,
      color: finalColor,
      limit: parseFloat(amount),
      spent: 0,
    });
    reset();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={sh.kvWrap}
          pointerEvents="box-none"
        >
          <View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28) }]}>
            <View style={sh.handle} />

            <View style={sh.titleRow}>
              <Text style={sh.title}>Add Budget</Text>
              <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
                <Text style={sh.closeBtnText}>✕</Text>
              </Pressable>
            </View>

            {/* Category picker */}
            <Text style={sh.fieldLabel}>CATEGORY</Text>
            <View style={sh.pillGrid}>
              {available.length === 0 ? (
                <Text style={sh.emptyText}>All categories have budgets already.</Text>
              ) : (
                available.map(cat => {
                  const on = selected === cat.name;
                  return (
                    <Pressable
                      key={cat.name}
                      onPress={() => setSelected(cat.name)}
                      style={[
                        sh.pill,
                        on
                          ? { backgroundColor: cat.color, borderColor: cat.color }
                          : { backgroundColor: S.bgPage, borderColor: S.border },
                      ]}
                    >
                      <View style={[sh.pillDot, { backgroundColor: on ? 'rgba(255,255,255,0.55)' : cat.color }]} />
                      <Text style={[sh.pillText, { color: on ? '#FFFFFF' : S.text }]}>{cat.name}</Text>
                    </Pressable>
                  );
                })
              )}
            </View>

            {/* Custom name + color for "Other" */}
            {isOther && (
              <>
                <Text style={sh.fieldLabel}>CATEGORY NAME</Text>
                <TextInput
                  style={sh.input}
                  placeholder="e.g. Hobbies, Pet, Travel..."
                  placeholderTextColor={S.textMuted}
                  value={customName}
                  onChangeText={setCustomName}
                  autoFocus
                  returnKeyType="next"
                />

                <Text style={sh.fieldLabel}>COLOR</Text>
                <View style={sh.colorRow}>
                  {COLOR_OPTIONS.map(c => (
                    <Pressable
                      key={c}
                      onPress={() => setCustomColor(c)}
                      style={[
                        sh.colorDot,
                        { backgroundColor: c },
                        customColor === c && sh.colorDotSelected,
                      ]}
                    >
                      {customColor === c && <Text style={sh.colorCheck}>✓</Text>}
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            {/* Amount */}
            <Text style={sh.fieldLabel}>MONTHLY LIMIT (₱)</Text>
            <View style={sh.amountRow}>
              <Text style={sh.amountPrefix}>₱</Text>
              <TextInput
                style={sh.amountInput}
                placeholder="0"
                placeholderTextColor={S.textMuted}
                value={amount}
                onChangeText={t => setAmount(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                returnKeyType="done"
              />
            </View>

            <Pressable
              style={[sh.cta, !canSave && sh.ctaDisabled]}
              onPress={handleSave}
              disabled={!canSave}
            >
              <Text style={[sh.ctaText, !canSave && sh.ctaTextDisabled]}>Add Budget</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

import { ProGate } from '@/components/shared/pro-gate';

function BudgetsScreenInner() {
  const insets = useSafeAreaInsets();
  const [budgets, setBudgets]       = useState<Budget[]>(INITIAL_BUDGETS);
  const [sheetVisible, setSheet]    = useState(false);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Budgets</Text>
        <Pressable style={styles.addBtn} onPress={() => setSheet(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
      >
        <HeroCard budgets={budgets} />

        {budgets.length > 0 && (
          <View style={styles.list}>
            {budgets.map((b, i) => (
              <BudgetRow key={b.id} budget={b} isLast={i === budgets.length - 1} />
            ))}
            <Pressable
              style={({ pressed }) => [styles.addRow, pressed && { opacity: 0.6 }]}
              onPress={() => setSheet(true)}
            >
              <View style={styles.addRowIcon}>
                <Ionicons name="add" size={20} color={S.textMuted} />
              </View>
              <Text style={styles.addRowLabel}>Add budget</Text>
            </Pressable>
          </View>
        )}

        {budgets.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="pie-chart-outline" size={40} color={S.textMuted} />
            <Text style={styles.emptyTitle}>No budgets yet</Text>
            <Text style={styles.emptySub}>Tap "+ Add" to set spending limits per category.</Text>
          </View>
        )}
      </ScrollView>

      <AddBudgetSheet
        visible={sheetVisible}
        onClose={() => setSheet(false)}
        onAdd={b => setBudgets(prev => [...prev, b])}
        existingCategories={budgets.map(b => b.category)}
      />
    </View>
  );
}

// ─── Sheet styles ─────────────────────────────────────────────────────────────

const sh = StyleSheet.create({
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
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 28,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: S.border,
    alignSelf: 'center',
    marginBottom: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 11,
    color: S.textSub,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textMuted,
    textTransform: 'uppercase',
    marginBottom: -4,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  pillDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyText: {
    fontSize: 13,
    color: S.textSub,
    paddingVertical: 8,
  },
  input: {
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    color: S.text,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotSelected: {
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  colorCheck: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    gap: 4,
  },
  amountPrefix: {
    fontSize: 17,
    fontWeight: '600',
    color: S.textSub,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 16,
    color: S.text,
  },
  cta: {
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  ctaDisabled: {
    backgroundColor: S.border,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  ctaTextDisabled: {
    color: S.textMuted,
  },
});

// ─── Screen styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  content: {
    paddingHorizontal: 20,
    gap: 12,
  },

  // Hero
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 24,
    gap: 8,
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
  heroSub: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '400',
    marginBottom: 6,
  },
  heroTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  heroFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  heroRemaining: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '500',
  },
  overBadge: {
    backgroundColor: S.red,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  overBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // List
  list: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    overflow: 'hidden',
    ...S.shadowSm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 14,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  catIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  catInitial: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  rowContent: {
    flex: 1,
    gap: 6,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.1,
  },
  pctBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pctBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  progressBg: {
    height: 5,
    backgroundColor: S.border,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  rowAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowSpent: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '500',
  },
  rowLimit: {
    fontSize: 12,
    color: S.textMuted,
    fontWeight: '400',
  },

  // Add row
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: S.border,
  },
  addRowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: S.bgPage,
    borderWidth: 1.5,
    borderColor: S.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRowLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: S.textMuted,
  },

  // Empty
  empty: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
  },
  emptySub: {
    fontSize: 13,
    color: S.textSub,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
});

export default function BudgetsScreen() {
  return (
    <ProGate feature="Budgets">
      <BudgetsScreenInner />
    </ProGate>
  );
}
