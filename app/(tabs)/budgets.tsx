import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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

const ALL_CATEGORIES: { name: string; color: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: 'Food & Dining',   color: S.dotRed,    icon: 'fast-food-outline' },
  { name: 'Transport',       color: S.dotBlue,   icon: 'car-outline' },
  { name: 'Groceries',       color: S.dotGreen,  icon: 'basket-outline' },
  { name: 'Coffee',          color: S.dotAmber,  icon: 'cafe-outline' },
  { name: 'Shopping',        color: S.dotPurple, icon: 'bag-outline' },
  { name: 'Bills',           color: S.dotBlack,  icon: 'receipt-outline' },
  { name: 'Health',          color: S.dotRed,    icon: 'heart-outline' },
  { name: 'Entertainment',   color: S.dotBlue,   icon: 'game-controller-outline' },
  { name: 'Subscriptions',   color: S.dotPurple, icon: 'repeat-outline' },
  { name: 'Other',           color: S.dotGray,   icon: 'ellipsis-horizontal-outline' },
];

const INITIAL_BUDGETS: Budget[] = [
  { id: '1', category: 'Food & Dining', color: S.dotRed,    limit: 3000, spent: 1240 },
  { id: '2', category: 'Transport',     color: S.dotBlue,   limit: 1000, spent: 580  },
  { id: '3', category: 'Groceries',     color: S.dotGreen,  limit: 2000, spent: 2100 },
  { id: '4', category: 'Coffee',        color: S.dotAmber,  limit: 500,  spent: 370  },
  { id: '5', category: 'Subscriptions', color: S.dotPurple, limit: 2000, spent: 1875 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(amount: number): string {
  return '₱' + amount.toLocaleString('en-PH');
}

function pct(spent: number, limit: number): number {
  return Math.min((spent / limit) * 100, 100);
}

function barColor(spent: number, limit: number): string {
  const ratio = spent / limit;
  if (ratio >= 1) return S.red;
  if (ratio >= 0.8) return S.amber;
  return S.orange;
}

function badgeBg(spent: number, limit: number): string {
  const ratio = spent / limit;
  if (ratio >= 1) return S.redSoft;
  if (ratio >= 0.8) return S.amberSoft;
  return S.orangeSoft;
}

function badgeText(spent: number, limit: number): string {
  const ratio = spent / limit;
  if (ratio >= 1) return S.red;
  if (ratio >= 0.8) return S.amber;
  return S.orange;
}

function getCategoryIcon(categoryName: string): keyof typeof Ionicons.glyphMap {
  const found = ALL_CATEGORIES.find(c => c.name === categoryName);
  return found ? found.icon : 'ellipsis-horizontal-outline';
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard({ budgets }: { budgets: Budget[] }) {
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalLimit = budgets.reduce((sum, b) => sum + b.limit, 0);
  const overCount = budgets.filter(b => b.spent >= b.limit).length;
  const progress = totalLimit > 0 ? Math.min((totalSpent / totalLimit) * 100, 100) : 0;

  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View>
          <Text style={styles.heroLabel}>TOTAL SPENT THIS MONTH</Text>
          <Text style={styles.heroAmount}>{fmt(totalSpent)}</Text>
          <Text style={styles.heroSub}>of {fmt(totalLimit)} across {budgets.length} budgets</Text>
        </View>
        {overCount > 0 && (
          <View style={styles.overBadge}>
            <Text style={styles.overBadgeText}>
              {overCount} over budget
            </Text>
          </View>
        )}
      </View>

      {/* Progress track */}
      <View style={styles.heroTrackBg}>
        <View style={[styles.heroTrackFill, { width: `${progress}%` as any }]} />
      </View>
      <View style={styles.heroTrackLabels}>
        <Text style={styles.heroTrackPct}>{Math.round(progress)}% used</Text>
        <Text style={styles.heroTrackRemaining}>
          {totalSpent <= totalLimit
            ? `${fmt(totalLimit - totalSpent)} remaining`
            : `${fmt(totalSpent - totalLimit)} over`}
        </Text>
      </View>
    </View>
  );
}

interface BudgetRowProps {
  budget: Budget;
  last?: boolean;
}

function BudgetRow({ budget, last }: BudgetRowProps) {
  const progress = pct(budget.spent, budget.limit);
  const fill = barColor(budget.spent, budget.limit);
  const bBg = badgeBg(budget.spent, budget.limit);
  const bText = badgeText(budget.spent, budget.limit);
  const pctLabel = budget.spent >= budget.limit
    ? 'OVER'
    : `${Math.round(progress)}%`;
  const icon = getCategoryIcon(budget.category);

  return (
    <View style={[styles.budgetRow, !last && styles.budgetRowBorder]}>
      {/* Icon square */}
      <View style={[styles.iconSquare, { backgroundColor: budget.color + '18' }]}>
        <View style={[styles.iconDot, { backgroundColor: budget.color }]} />
        <Ionicons name={icon} size={18} color={budget.color} style={styles.iconGlyph} />
      </View>

      {/* Middle */}
      <View style={styles.budgetMiddle}>
        <Text style={styles.budgetCategory}>{budget.category}</Text>
        <View style={styles.progressTrackBg}>
          <View
            style={[
              styles.progressTrackFill,
              { width: `${progress}%` as any, backgroundColor: fill },
            ]}
          />
        </View>
        <Text style={styles.budgetAmounts}>
          {fmt(budget.spent)} spent · of {fmt(budget.limit)}
        </Text>
      </View>

      {/* Badge */}
      <View style={[styles.pctBadge, { backgroundColor: bBg }]}>
        <Text style={[styles.pctBadgeText, { color: bText }]}>{pctLabel}</Text>
      </View>
    </View>
  );
}

interface AddBudgetSheetProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (budget: Budget) => void;
  existingCategories: string[];
}

function AddBudgetSheet({ visible, onClose, onAdd, existingCategories }: AddBudgetSheetProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  const availableCategories = ALL_CATEGORIES.filter(
    c => !existingCategories.includes(c.name),
  );

  function handleAdd() {
    if (!selectedCategory || !amount || parseFloat(amount) <= 0) return;
    const cat = ALL_CATEGORIES.find(c => c.name === selectedCategory)!;
    onAdd({
      id: Date.now().toString(),
      category: selectedCategory,
      color: cat.color,
      limit: parseFloat(amount),
      spent: 0,
    });
    setSelectedCategory(null);
    setAmount('');
    onClose();
  }

  function handleClose() {
    setSelectedCategory(null);
    setAmount('');
    onClose();
  }

  const canAdd = !!selectedCategory && parseFloat(amount) > 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.sheetWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        pointerEvents="box-none"
      >
        <View style={styles.sheet}>
          {/* Handle + Header */}
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Add Budget</Text>
            <TouchableOpacity onPress={handleClose} style={styles.sheetClose} hitSlop={8}>
              <Ionicons name="close" size={20} color={S.text} />
            </TouchableOpacity>
          </View>

          {/* Category picker */}
          <Text style={styles.sheetSectionLabel}>CATEGORY</Text>
          <ScrollView
            horizontal={false}
            showsVerticalScrollIndicator={false}
            style={styles.categoryScroll}
          >
            <View style={styles.categoryGrid}>
              {availableCategories.length === 0 ? (
                <Text style={styles.noCatsText}>All categories already have budgets.</Text>
              ) : (
                availableCategories.map(cat => {
                  const selected = selectedCategory === cat.name;
                  return (
                    <TouchableOpacity
                      key={cat.name}
                      onPress={() => setSelectedCategory(cat.name)}
                      style={[
                        styles.categoryPill,
                        selected
                          ? { backgroundColor: cat.color, borderColor: cat.color }
                          : { backgroundColor: 'transparent', borderColor: S.border },
                      ]}
                    >
                      <Ionicons
                        name={cat.icon}
                        size={14}
                        color={selected ? '#fff' : cat.color}
                        style={{ marginRight: 5 }}
                      />
                      <Text
                        style={[
                          styles.categoryPillText,
                          { color: selected ? '#fff' : S.text },
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </ScrollView>

          {/* Amount input */}
          <Text style={styles.sheetSectionLabel}>MONTHLY LIMIT</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currencyPrefix}>₱</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor={S.textMuted}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
          </View>

          {/* CTA */}
          <TouchableOpacity
            onPress={handleAdd}
            disabled={!canAdd}
            style={[styles.addCta, !canAdd && styles.addCtaDisabled]}
            activeOpacity={0.85}
          >
            <Text style={styles.addCtaText}>Add Budget</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function BudgetsScreen() {
  const insets = useSafeAreaInsets();
  const [budgets, setBudgets] = useState<Budget[]>(INITIAL_BUDGETS);
  const [sheetVisible, setSheetVisible] = useState(false);

  function handleAddBudget(budget: Budget) {
    setBudgets(prev => [...prev, budget]);
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Budgets</Text>
        <TouchableOpacity
          onPress={() => setSheetVisible(true)}
          style={styles.addPill}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={16} color={S.textOnDark} />
          <Text style={styles.addPillText}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 + insets.bottom }]}
      >
        {/* Hero card */}
        <HeroCard budgets={budgets} />

        {/* Budget list card */}
        {budgets.length > 0 && (
          <View style={styles.listCard}>
            {budgets.map((b, i) => (
              <BudgetRow key={b.id} budget={b} last={i === budgets.length - 1} />
            ))}
            {/* Dashed add row */}
            <TouchableOpacity
              onPress={() => setSheetVisible(true)}
              style={styles.dashedRow}
              activeOpacity={0.7}
            >
              <View style={styles.dashedInner}>
                <Ionicons name="add-circle-outline" size={18} color={S.textMuted} />
                <Text style={styles.dashedText}>Add budget</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {budgets.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={44} color={S.textMuted} />
            <Text style={styles.emptyTitle}>No budgets yet</Text>
            <Text style={styles.emptySub}>Tap "+ Add" to set spending limits for your categories.</Text>
          </View>
        )}
      </ScrollView>

      <AddBudgetSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onAdd={handleAddBudget}
        existingCategories={budgets.map(b => b.category)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
  },
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.orange,
    borderRadius: S.radiusPill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    gap: 4,
  },
  addPillText: {
    color: S.textOnDark,
    fontSize: 14,
    fontWeight: '600',
  },

  // Scroll
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },

  // Hero card
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 22,
    ...S.shadowMd,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textOnDarkSub,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  heroAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1,
  },
  heroSub: {
    fontSize: 13,
    color: S.textOnDarkSub,
    marginTop: 3,
  },
  overBadge: {
    backgroundColor: S.red,
    borderRadius: S.radiusPill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 4,
  },
  overBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  heroTrackBg: {
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: S.radiusPill,
    overflow: 'hidden',
  },
  heroTrackFill: {
    height: '100%',
    backgroundColor: S.textOnDark,
    borderRadius: S.radiusPill,
  },
  heroTrackLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  heroTrackPct: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '600',
  },
  heroTrackRemaining: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '600',
  },

  // Budget list card
  listCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    overflow: 'hidden',
    ...S.shadowSm,
  },

  // Budget row
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  budgetRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  iconSquare: {
    width: 44,
    height: 44,
    borderRadius: S.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  iconGlyph: {
    marginTop: 2,
  },
  budgetMiddle: {
    flex: 1,
    gap: 5,
  },
  budgetCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
  },
  progressTrackBg: {
    height: 6,
    backgroundColor: S.border,
    borderRadius: S.radiusPill,
    overflow: 'hidden',
  },
  progressTrackFill: {
    height: '100%',
    borderRadius: S.radiusPill,
  },
  budgetAmounts: {
    fontSize: 12,
    color: S.textSub,
  },
  pctBadge: {
    borderRadius: S.radiusPill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minWidth: 48,
    alignItems: 'center',
  },
  pctBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // Dashed add row
  dashedRow: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: S.border,
  },
  dashedInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: S.border,
    borderStyle: 'dashed',
    borderRadius: S.radiusMd,
    paddingVertical: 10,
    gap: 6,
  },
  dashedText: {
    fontSize: 14,
    fontWeight: '500',
    color: S.textMuted,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
  },
  emptySub: {
    fontSize: 14,
    color: S.textSub,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },

  // Add Budget Sheet
  sheetWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: S.radiusXl,
    borderTopRightRadius: S.radiusXl,
    paddingHorizontal: 20,
    paddingBottom: 36,
    ...S.shadowLg,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: S.border,
    borderRadius: S.radiusPill,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: S.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textMuted,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 6,
  },
  categoryScroll: {
    maxHeight: 200,
    marginBottom: 6,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: S.radiusPill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  categoryPillText: {
    fontSize: 13,
    fontWeight: '500',
  },
  noCatsText: {
    fontSize: 13,
    color: S.textSub,
    paddingVertical: 8,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderRadius: S.radiusMd,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: S.border,
    gap: 6,
  },
  currencyPrefix: {
    fontSize: 20,
    fontWeight: '700',
    color: S.text,
  },
  amountInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: S.text,
  },
  addCta: {
    backgroundColor: S.orange,
    borderRadius: S.radiusPill,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCtaDisabled: {
    opacity: 0.4,
  },
  addCtaText: {
    color: S.textOnDark,
    fontSize: 16,
    fontWeight: '700',
  },
});
