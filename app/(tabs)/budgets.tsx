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

function barColor(spent: number, limit: number) {
  const r = spent / limit;
  if (r >= 1)   return S.red;
  if (r >= 0.8) return S.amber;
  return S.orange;
}

// ─── Hero Card ────────────────────────────────────────────────────────────────

function HeroCard({ budgets }: { budgets: Budget[] }) {
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const overCount  = budgets.filter(b => b.spent >= b.limit).length;
  const pct        = totalLimit > 0 ? Math.min(totalSpent / totalLimit, 1) : 0;
  const remaining  = totalLimit - totalSpent;

  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroEyebrow}>Budgets this month</Text>
      <Text style={styles.heroAmount}>{fmt(totalSpent)}</Text>

      <View style={styles.heroBar}>
        <View style={[styles.heroBarFill, { width: `${pct * 100}%` as any }]} />
      </View>

      <View style={styles.heroFooter}>
        <Text style={styles.heroMeta}>
          {remaining >= 0
            ? `${fmt(remaining)} remaining of ${fmt(totalLimit)}`
            : `${fmt(-remaining)} over limit`}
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
  const fill = barColor(budget.spent, budget.limit);
  const pct  = Math.min(budget.spent / budget.limit, 1);
  const over = budget.spent >= budget.limit;

  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <View style={[styles.rowDot, { backgroundColor: budget.color }]} />

      <View style={styles.rowContent}>
        <View style={styles.rowTop}>
          <Text style={styles.rowCategory}>{budget.category}</Text>
          <Text style={[styles.rowAmounts, over && { color: S.red }]}>
            {fmt(budget.spent)}
            <Text style={styles.rowLimit}> / {fmt(budget.limit)}</Text>
          </Text>
        </View>

        <View style={styles.progressBg}>
          <View
            style={[
              styles.progressFill,
              { width: `${pct * 100}%` as any, backgroundColor: fill },
            ]}
          />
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
  const [selected, setSelected]       = useState<string | null>(null);
  const [customName, setCustomName]   = useState('');
  const [customColor, setCustomColor] = useState(S.dotGray);
  const [amount, setAmount]           = useState('');

  const isOther    = selected === 'Other';
  const finalName  = isOther ? customName.trim() : (selected ?? '');
  const finalColor = isOther
    ? customColor
    : (PRESET_CATEGORIES.find(c => c.name === selected)?.color ?? S.dotGray);
  const canSave    = finalName.length > 0 && parseFloat(amount) > 0;
  const available  = PRESET_CATEGORIES.filter(c => !existingCategories.includes(c.name));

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
              <Text style={sh.title}>Add budget</Text>
              <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
                <Ionicons name="close" size={16} color={S.textSub} />
              </Pressable>
            </View>

            <Text style={sh.fieldLabel}>Category</Text>
            <View style={sh.pillGrid}>
              {available.length === 0 ? (
                <Text style={sh.emptyText}>All categories have budgets.</Text>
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
                      <View
                        style={[
                          sh.pillDot,
                          { backgroundColor: on ? 'rgba(255,255,255,0.6)' : cat.color },
                        ]}
                      />
                      <Text style={[sh.pillText, { color: on ? '#FFFFFF' : S.text }]}>
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </View>

            {isOther && (
              <>
                <Text style={sh.fieldLabel}>Name</Text>
                <TextInput
                  style={sh.input}
                  placeholder="e.g. Hobbies, Pet, Travel..."
                  placeholderTextColor={S.textMuted}
                  value={customName}
                  onChangeText={setCustomName}
                  autoFocus
                  returnKeyType="next"
                />

                <Text style={sh.fieldLabel}>Color</Text>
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
                      {customColor === c && (
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      )}
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            <Text style={sh.fieldLabel}>Monthly limit (₱)</Text>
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
              <Text style={[sh.ctaText, !canSave && sh.ctaTextDisabled]}>Add budget</Text>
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
  const [budgets, setBudgets] = useState<Budget[]>(INITIAL_BUDGETS);
  const [sheetVisible, setSheet] = useState(false);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Budgets</Text>
        <Pressable style={styles.addBtn} onPress={() => setSheet(true)}>
          <Ionicons name="add" size={20} color="#FFFFFF" />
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
              <View style={[styles.rowDot, { backgroundColor: S.border }]} />
              <Text style={styles.addRowLabel}>Add category</Text>
            </Pressable>
          </View>
        )}

        {budgets.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="pie-chart-outline" size={36} color={S.textMuted} />
            <Text style={styles.emptyTitle}>No budgets yet</Text>
            <Text style={styles.emptySub}>Tap + to set spending limits per category.</Text>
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
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: S.textSub,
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
    borderRadius: S.radiusPill,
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
    borderRadius: S.radiusMd,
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
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderRadius: S.radiusMd,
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
    borderRadius: S.radiusPill,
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
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 12,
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
  heroBar: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: S.radiusPill,
    overflow: 'hidden',
    marginTop: -2,
  },
  heroBarFill: {
    height: '100%',
    backgroundColor: S.orange,
    borderRadius: S.radiusPill,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -2,
  },
  heroMeta: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '400',
  },
  overBadge: {
    backgroundColor: S.red,
    borderRadius: S.radiusPill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  overBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // List
  list: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 15,
    gap: 14,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  rowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
    marginTop: 1,
  },
  rowContent: {
    flex: 1,
    gap: 8,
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
  rowAmounts: {
    fontSize: 14,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.2,
  },
  rowLimit: {
    fontSize: 13,
    fontWeight: '400',
    color: S.textSub,
  },
  progressBg: {
    height: 3,
    backgroundColor: S.border,
    borderRadius: S.radiusPill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: S.radiusPill,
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
  addRowLabel: {
    fontSize: 14,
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
