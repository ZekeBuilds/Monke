import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Modal,
  TextInput,
  Platform,
  SectionList,
  Alert,
  Animated,
  Keyboard,
  InputAccessoryView,
  LayoutAnimation,
} from 'react-native';
import { useSwipeDismiss } from '@/hooks/use-swipe-dismiss';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { S } from '@/constants/theme';
import { useTransactionStore } from '@/stores/transaction-store';
import { useAccountStore } from '@/stores/account-store';
import { deleteTransaction } from '@/lib/storage/transactions';
import { useFmt, useCurrencySymbol } from '@/lib/utils/currency';
import { getCategoryColor, useAllCategories } from '@/constants/categories';
import type { Transaction as StoreTx } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Transaction {
  id: string;
  merchant: string;
  category: string;
  amount: number;
  color: string;
  type: 'expense' | 'income';
  date: string;
  dateGroup: string;
  note: string;
  accountId: string;
}

type FilterType   = 'all' | 'expense' | 'income';
type FilterPeriod = 'all' | 'week' | 'month' | 'year';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toDisplayTx(tx: StoreTx): Transaction {
  const d = new Date(tx.date);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isToday     = d.toDateString() === now.toDateString();
  const isYesterday = d.toDateString() === yesterday.toDateString();

  const dateStr   = d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
  const dateGroup = isToday ? 'Today' : isYesterday ? 'Yesterday' : dateStr;

  return {
    id: tx.id, merchant: tx.merchant, category: tx.category,
    amount: tx.amount, color: tx.color, date: dateStr, dateGroup,
    note: tx.notes, type: tx.type, accountId: tx.accountId,
  };
}

function groupByDate(txs: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  for (const tx of txs) {
    const group = map.get(tx.dateGroup) ?? [];
    group.push(tx);
    map.set(tx.dateGroup, group);
  }
  return Array.from(map.entries()).map(([title, data]) => ({ title, data }));
}

function categoryColor(cat: string) { return getCategoryColor(cat); }

function getPeriodFrom(period: FilterPeriod): number | null {
  if (period === 'all') return null;
  const d = new Date();
  if (period === 'week') {
    d.setDate(d.getDate() - d.getDay()); d.setHours(0, 0, 0, 0);
  } else if (period === 'month') {
    d.setDate(1); d.setHours(0, 0, 0, 0);
  } else {
    d.setMonth(0, 1); d.setHours(0, 0, 0, 0);
  }
  return d.getTime();
}

const PERIOD_OPTIONS: { key: FilterPeriod; label: string }[] = [
  { key: 'all',   label: 'All time'   },
  { key: 'week',  label: 'This week'  },
  { key: 'month', label: 'This month' },
  { key: 'year',  label: 'This year'  },
];

// ─── Filter Sheet ─────────────────────────────────────────────────────────────

function FilterSheet({
  visible, onClose,
  filterType,      setFilterType,
  filterPeriod,    setFilterPeriod,
  filterCategory,  setFilterCategory,
  filterAccountId, setFilterAccountId,
}: {
  visible: boolean;
  onClose: () => void;
  filterType: FilterType;            setFilterType: (v: FilterType) => void;
  filterPeriod: FilterPeriod;        setFilterPeriod: (v: FilterPeriod) => void;
  filterCategory: string | null;     setFilterCategory: (v: string | null) => void;
  filterAccountId: string | null;    setFilterAccountId: (v: string | null) => void;
}) {
  const insets       = useSafeAreaInsets();
  const accounts     = useAccountStore((s) => s.accounts);
  const allCategories = useAllCategories();
  const { translateY, panHandlers } = useSwipeDismiss(visible, onClose);

  const activeCount =
    (filterType !== 'all' ? 1 : 0) +
    (filterPeriod !== 'all' ? 1 : 0) +
    (filterCategory ? 1 : 0) +
    (filterAccountId ? 1 : 0);

  const clearAll = () => {
    setFilterType('all'); setFilterPeriod('all');
    setFilterCategory(null); setFilterAccountId(null);
  };

  const TYPE_OPTIONS: { key: FilterType; label: string; color: string }[] = [
    { key: 'all',     label: 'All',      color: S.orange },
    { key: 'expense', label: 'Expenses', color: S.red    },
    { key: 'income',  label: 'Income',   color: S.green  },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={fs.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[fs.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28), transform: [{ translateY }] }]}>
          <View style={fs.handleWrap} {...panHandlers}>
            <View style={fs.handle} />
          </View>

          {/* Header */}
          <View style={fs.titleRow}>
            <Text style={fs.title}>Filters</Text>
            {activeCount > 0 && (
              <Pressable onPress={clearAll} hitSlop={12}>
                <Text style={fs.clearAll}>Clear all</Text>
              </Pressable>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={fs.scrollContent}>
            {/* Period */}
            <View style={fs.section}>
              <Text style={fs.sectionLabel}>Period</Text>
              <View style={fs.chipRow}>
                {PERIOD_OPTIONS.map((o) => {
                  const active = filterPeriod === o.key;
                  return (
                    <Pressable
                      key={o.key}
                      onPress={() => setFilterPeriod(o.key)}
                      style={[fs.chip, active && fs.chipActiveOrange]}
                    >
                      <Text style={[fs.chipText, active && fs.chipTextActive]}>{o.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Type */}
            <View style={fs.section}>
              <Text style={fs.sectionLabel}>Type</Text>
              <View style={fs.chipRow}>
                {TYPE_OPTIONS.map((o) => {
                  const active = filterType === o.key;
                  return (
                    <Pressable
                      key={o.key}
                      onPress={() => setFilterType(o.key)}
                      style={[fs.chip, active && { backgroundColor: o.color, borderColor: o.color }]}
                    >
                      <Text style={[fs.chipText, active && fs.chipTextActive]}>{o.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Category */}
            <View style={fs.section}>
              <Text style={fs.sectionLabel}>Category</Text>
              <View style={fs.catGrid}>
                <Pressable
                  onPress={() => setFilterCategory(null)}
                  style={[fs.chip, filterCategory === null && fs.chipActiveOrange]}
                >
                  <Text style={[fs.chipText, filterCategory === null && fs.chipTextActive]}>All</Text>
                </Pressable>
                {allCategories.map((c) => {
                  const active = filterCategory === c.name;
                  return (
                    <Pressable
                      key={c.name}
                      onPress={() => setFilterCategory(active ? null : c.name)}
                      style={[fs.chip, active && { backgroundColor: c.color, borderColor: c.color }]}
                    >
                      <View style={[fs.dot, { backgroundColor: active ? '#fff' : c.color }]} />
                      <Text style={[fs.chipText, active && fs.chipTextActive]}>{c.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Account */}
            {accounts.length > 0 && (
              <View style={fs.section}>
                <Text style={fs.sectionLabel}>Account</Text>
                <View style={fs.chipRow}>
                  <Pressable
                    onPress={() => setFilterAccountId(null)}
                    style={[fs.chip, filterAccountId === null && fs.chipActiveOrange]}
                  >
                    <Text style={[fs.chipText, filterAccountId === null && fs.chipTextActive]}>All</Text>
                  </Pressable>
                  {accounts.map((a) => {
                    const active = filterAccountId === a.id;
                    return (
                      <Pressable
                        key={a.id}
                        onPress={() => setFilterAccountId(active ? null : a.id)}
                        style={[fs.chip, active && { backgroundColor: a.color, borderColor: a.color }]}
                      >
                        <View style={[fs.dot, { backgroundColor: active ? '#fff' : a.color }]} />
                        <Text style={[fs.chipText, active && fs.chipTextActive]}>{a.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          <Pressable style={fs.doneBtn} onPress={onClose}>
            <Text style={fs.doneBtnText}>Done</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Edit Sheet ───────────────────────────────────────────────────────────────

function EditSheet({
  tx, onClose, onSave, onDelete,
}: {
  tx: Transaction | null;
  onClose: () => void;
  onSave: (updated: Transaction) => void;
  onDelete: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const fmt = useFmt();
  const symbol = useCurrencySymbol();
  const accounts = useAccountStore((s) => s.accounts);
  const allCategories = useAllCategories();
  const [merchant,  setMerchant]  = useState(tx?.merchant ?? '');
  const [amount,    setAmount]    = useState(tx ? String(tx.amount) : '');
  const [category,  setCategory]  = useState(tx?.category ?? allCategories[0].name);
  const [note,      setNote]      = useState(tx?.note ?? '');
  const [accountId, setAccountId] = useState(tx?.accountId ?? '');
  const { translateY, panHandlers } = useSwipeDismiss(tx !== null, onClose);

  const [kbHeight, setKbHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKbHeight(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKbHeight(0);
    });
    return () => { show.remove(); hide.remove(); };
  }, []);

  React.useEffect(() => {
    if (tx) {
      setMerchant(tx.merchant); setAmount(String(tx.amount));
      setCategory(tx.category); setNote(tx.note); setAccountId(tx.accountId);
    }
  }, [tx?.id]);

  if (!tx) return null;

  const canSave = merchant.trim().length > 0 && parseFloat(amount) > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave({ ...tx, merchant: merchant.trim(), amount: parseFloat(amount), category, color: categoryColor(category), note, accountId });
    onClose();
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete transaction',
      `Remove "${tx.merchant}" for ${fmt(tx.amount)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => { onDelete(tx.id); onClose(); } },
      ],
    );
  };

  return (
    <Modal visible={!!tx} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[es.root, { paddingBottom: kbHeight }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <Animated.View style={[es.sheet, { paddingBottom: kbHeight > 0 ? 8 : Math.max(insets.bottom + 8, 28), transform: [{ translateY }] }]}>
            <View style={es.handleWrap} {...panHandlers}>
              <View style={es.handle} />
            </View>

            <View style={es.titleRow}>
              <Text style={es.title}>Edit transaction</Text>
              <Pressable onPress={onClose} style={es.closeBtn} hitSlop={14}>
                <Ionicons name="close" size={14} color={S.textSub} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={es.scrollContent}>
              <View style={es.field}>
                <Text style={es.label}>Merchant</Text>
                <TextInput style={es.input} value={merchant} onChangeText={setMerchant} placeholder="e.g. Jollibee" placeholderTextColor={S.textMuted} autoFocus />
              </View>

              <View style={es.field}>
                <Text style={es.label}>Amount ({symbol})</Text>
                {Platform.OS === 'ios' && <InputAccessoryView nativeID="edit-amount"><View /></InputAccessoryView>}
                <View style={es.amountRow}>
                  <Text style={es.amountPrefix}>{symbol}</Text>
                  <TextInput
                    style={[es.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0 }]}
                    value={amount}
                    onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
                    keyboardType="decimal-pad"
                    inputAccessoryViewID="edit-amount"
                    placeholder="0"
                    placeholderTextColor={S.textMuted}
                  />
                </View>
              </View>

              {tx.type === 'expense' && (
                <View style={es.field}>
                  <Text style={es.label}>Category</Text>
                  <View style={es.catGrid}>
                    {allCategories.map((c) => {
                      const active = category === c.name;
                      return (
                        <Pressable key={c.name} onPress={() => setCategory(c.name)} style={[es.catChip, active && { backgroundColor: c.color, borderColor: c.color }]}>
                          <View style={[es.catDot, { backgroundColor: active ? '#FFFFFF' : c.color }]} />
                          <Text style={[es.catChipText, active && { color: '#FFFFFF' }]}>{c.name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              <View style={es.field}>
                <Text style={es.label}>Account</Text>
                <View style={es.catGrid}>
                  {accounts.map((acc) => {
                    const active = accountId === acc.id;
                    return (
                      <Pressable key={acc.id} onPress={() => setAccountId(acc.id)} style={[es.catChip, active && { backgroundColor: acc.color, borderColor: acc.color }]}>
                        <View style={[es.catDot, { backgroundColor: active ? '#FFFFFF' : acc.color }]} />
                        <Text style={[es.catChipText, active && { color: '#FFFFFF' }]}>{acc.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={es.field}>
                <Text style={es.label}>Note (optional)</Text>
                <TextInput style={[es.input, { minHeight: 72, textAlignVertical: 'top', paddingTop: 12 }]} value={note} onChangeText={setNote} placeholder="Add a note..." placeholderTextColor={S.textMuted} multiline />
              </View>

              <View style={es.field}>
                <Text style={es.label}>Date</Text>
                <View style={[es.input, es.dateRow]}>
                  <Ionicons name="calendar-outline" size={15} color={S.textSub} />
                  <Text style={es.dateText}>{tx.date}</Text>
                </View>
              </View>
            </ScrollView>

            <View style={es.actions}>
              <Pressable style={({ pressed }) => [es.deleteBtn, pressed && { opacity: 0.7 }]} onPress={handleDelete}>
                <Ionicons name="trash-outline" size={16} color={S.red} />
              </Pressable>
              <Pressable style={({ pressed }) => [es.saveBtn, !canSave && es.saveBtnOff, pressed && { opacity: 0.85 }]} onPress={handleSave} disabled={!canSave}>
                <Text style={[es.saveBtnText, !canSave && es.saveBtnTextOff]}>Save changes</Text>
              </Pressable>
            </View>
          </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HistoryScreen() {
  const insets        = useSafeAreaInsets();
  const fmt           = useFmt();
  const storeTxs      = useTransactionStore((s) => s.transactions);
  const updateInStore = useTransactionStore((s) => s.updateTransaction);
  const adjustBalance = useAccountStore((s) => s.adjustBalance);
  const accounts      = useAccountStore((s) => s.accounts);
  const allCategories = useAllCategories();

  const [editing,          setEditing]          = useState<Transaction | null>(null);
  const [search,           setSearch]           = useState('');
  const [filterVisible,    setFilterVisible]    = useState(false);
  const [filterType,       setFilterType]       = useState<FilterType>('all');
  const [filterPeriod,     setFilterPeriod]     = useState<FilterPeriod>('all');
  const [filterCategory,   setFilterCategory]   = useState<string | null>(null);
  const [filterAccountId,  setFilterAccountId]  = useState<string | null>(null);

  const activeFilterCount =
    (filterType !== 'all' ? 1 : 0) +
    (filterPeriod !== 'all' ? 1 : 0) +
    (filterCategory ? 1 : 0) +
    (filterAccountId ? 1 : 0);

  const filtered = useMemo(() => {
    let result = storeTxs as typeof storeTxs;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) => t.merchant.toLowerCase().includes(q) || t.category.toLowerCase().includes(q),
      );
    }
    if (filterType !== 'all')   result = result.filter((t) => t.type === filterType);
    if (filterCategory)         result = result.filter((t) => t.category === filterCategory);
    if (filterAccountId)        result = result.filter((t) => t.accountId === filterAccountId);

    const from = getPeriodFrom(filterPeriod);
    if (from !== null)          result = result.filter((t) => t.date >= from);

    return result.map(toDisplayTx);
  }, [storeTxs, search, filterType, filterCategory, filterAccountId, filterPeriod]);

  const sections = useMemo(() => groupByDate(filtered), [filtered]);

  const handleSave = (updated: Transaction) => {
    const isIncome = updated.type === 'income';
    const original = storeTxs.find((t) => t.id === updated.id);

    if (original && original.accountId !== updated.accountId) {
      const sign = isIncome ? 1 : -1;
      adjustBalance(original.accountId, -sign * original.amount);
      adjustBalance(updated.accountId,   sign * original.amount);
    }

    updateInStore(updated.id, {
      merchant:  updated.merchant,
      amount:    updated.amount,
      category:  isIncome ? 'Income' : updated.category,
      color:     isIncome ? S.green : updated.color,
      notes:     updated.note,
      accountId: updated.accountId,
    });
  };

  const handleDelete = (id: string) => { deleteTransaction(id); };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={S.text} />
        </Pressable>
        <Text style={styles.headerTitle}>History</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Search + Filter row */}
      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={16} color={S.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search transactions..."
            placeholderTextColor={S.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={S.textMuted} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
          onPress={() => setFilterVisible(true)}
          hitSlop={4}
        >
          <Ionicons name="options-outline" size={17} color={activeFilterCount > 0 ? '#fff' : S.textSub} />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Active filter chips */}
      {activeFilterCount > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsContent}
        >
          {filterPeriod !== 'all' && (
            <Pressable style={styles.activeChip} onPress={() => setFilterPeriod('all')}>
              <Text style={styles.activeChipText}>{PERIOD_OPTIONS.find((p) => p.key === filterPeriod)?.label}</Text>
              <Ionicons name="close" size={10} color={S.textSub} />
            </Pressable>
          )}
          {filterType !== 'all' && (
            <Pressable style={styles.activeChip} onPress={() => setFilterType('all')}>
              <Text style={styles.activeChipText}>{filterType === 'expense' ? 'Expenses' : 'Income'}</Text>
              <Ionicons name="close" size={10} color={S.textSub} />
            </Pressable>
          )}
          {filterCategory && (
            <Pressable style={styles.activeChip} onPress={() => setFilterCategory(null)}>
              <View style={[styles.activeChipDot, { backgroundColor: getCategoryColor(filterCategory) }]} />
              <Text style={styles.activeChipText}>{filterCategory}</Text>
              <Ionicons name="close" size={10} color={S.textSub} />
            </Pressable>
          )}
          {filterAccountId && (
            <Pressable style={styles.activeChip} onPress={() => setFilterAccountId(null)}>
              <View style={[styles.activeChipDot, { backgroundColor: accounts.find((a) => a.id === filterAccountId)?.color ?? S.dotGray }]} />
              <Text style={styles.activeChipText}>{accounts.find((a) => a.id === filterAccountId)?.name}</Text>
              <Ionicons name="close" size={10} color={S.textSub} />
            </Pressable>
          )}
        </ScrollView>
      )}

      {/* List */}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionTotal}>
              {fmt(section.data.reduce((s, t) => s + t.amount, 0))}
            </Text>
          </View>
        )}
        renderItem={({ item, index, section }) => {
          const isLast = index === section.data.length - 1;
          return (
            <Pressable
              style={({ pressed }) => [
                styles.txRow,
                !isLast && styles.txRowBorder,
                pressed && { backgroundColor: '#F9F8F6' },
              ]}
              onPress={() => setEditing(item)}
            >
              <View style={[styles.txDot, { backgroundColor: item.color }]} />
              <View style={styles.txInfo}>
                <Text style={styles.txMerchant}>{item.merchant}</Text>
                <Text style={styles.txCategory}>{item.type === 'income' ? 'Income' : item.category}</Text>
              </View>
              <View style={styles.txRight}>
                <Text style={[styles.txAmount, item.type === 'income' ? styles.txAmountIncome : styles.txAmountExpense]}>
                  {item.type === 'income' ? '+' : '−'}{fmt(item.amount)}
                </Text>
                <Ionicons name="chevron-forward" size={14} color={S.textMuted} />
              </View>
            </Pressable>
          );
        }}
        renderSectionFooter={() => <View style={styles.sectionGap} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={36} color={S.textMuted} />
            <Text style={styles.emptyTitle}>
              {search.trim() || activeFilterCount > 0 ? 'No results' : 'No transactions yet'}
            </Text>
            <Text style={styles.emptySub}>
              {search.trim() || activeFilterCount > 0
                ? 'Try adjusting your search or filters'
                : 'Log your first expense to get started'}
            </Text>
          </View>
        }
      />

      <EditSheet
        tx={editing}
        onClose={() => setEditing(null)}
        onSave={handleSave}
        onDelete={handleDelete}
      />

      <FilterSheet
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        filterType={filterType}       setFilterType={setFilterType}
        filterPeriod={filterPeriod}   setFilterPeriod={setFilterPeriod}
        filterCategory={filterCategory}   setFilterCategory={setFilterCategory}
        filterAccountId={filterAccountId} setFilterAccountId={setFilterAccountId}
      />
    </View>
  );
}

// ─── Filter Sheet Styles ──────────────────────────────────────────────────────

const fs = StyleSheet.create({
  root:  { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '82%',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 24,
  },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center',
  },
  titleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  title:    { fontSize: 20, fontWeight: '700', color: S.text, letterSpacing: -0.4 },
  clearAll: { fontSize: 14, fontWeight: '600', color: S.orange },
  scrollContent: { gap: 22, paddingBottom: 4 },
  section:      { gap: 10 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: S.textSub,
    letterSpacing: 0.6, textTransform: 'uppercase',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: S.radiusPill,
    backgroundColor: S.bgPage,
    borderWidth: 1, borderColor: S.border,
  },
  chipActiveOrange: { backgroundColor: S.orange, borderColor: S.orange },
  chipText:        { fontSize: 13, fontWeight: '600', color: S.text },
  chipTextActive:  { color: '#fff' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  doneBtn: {
    backgroundColor: S.orange, borderRadius: S.radiusPill,
    paddingVertical: 15, alignItems: 'center',
  },
  doneBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});

// ─── Edit Sheet Styles ────────────────────────────────────────────────────────

const es = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 24,
    gap: 12,
  },
  scrollContent: { gap: 14, paddingBottom: 4 },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: 2,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title:    { fontSize: 20, fontWeight: '700', color: S.text, letterSpacing: -0.4 },
  closeBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border,
    alignItems: 'center', justifyContent: 'center',
  },
  field: { gap: 8 },
  label: { fontSize: 12, fontWeight: '600', color: S.textSub },
  input: {
    backgroundColor: S.bgPage, borderRadius: 14, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: S.text, fontWeight: '500',
  },
  amountRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: S.bgPage, borderRadius: 14, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 14,
  },
  amountPrefix: { fontSize: 16, fontWeight: '600', color: S.textSub, marginRight: 4 },
  catGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip:  {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: S.radiusPill, borderWidth: 1, borderColor: S.border,
    backgroundColor: S.bgSurface,
  },
  catDot:     { width: 7, height: 7, borderRadius: 4 },
  catChipText:{ fontSize: 13, fontWeight: '500', color: S.text },
  dateRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateText: { fontSize: 15, fontWeight: '500', color: S.textSub },
  actions:  { flexDirection: 'row', gap: 10, marginTop: 4 },
  deleteBtn: {
    width: 52, height: 52, borderRadius: S.radiusMd,
    borderWidth: 1, borderColor: S.redSoft, backgroundColor: S.redSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  saveBtn: {
    flex: 1, height: 52, borderRadius: S.radiusPill,
    backgroundColor: S.orange, alignItems: 'center', justifyContent: 'center',
  },
  saveBtnOff:     { backgroundColor: S.border },
  saveBtnText:    { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  saveBtnTextOff: { color: S.textMuted },
});

// ─── Screen Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: S.bgPage },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: S.bgSurface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: S.text, letterSpacing: -0.4 },

  // Search row
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, marginBottom: 8, gap: 8,
  },
  searchWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusMd,
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border,
    paddingHorizontal: 14, paddingVertical: 11, gap: 8,
  },
  searchIcon:  { flexShrink: 0 },
  searchInput: {
    flex: 1, fontSize: 15, color: S.text, fontWeight: '400',
    padding: 0, textAlignVertical: 'center', includeFontPadding: false,
  },

  // Filter button
  filterBtn: {
    width: 44, height: 44, borderRadius: S.radiusMd,
    backgroundColor: S.bgSurface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border,
    alignItems: 'center', justifyContent: 'center',
  },
  filterBtnActive: { backgroundColor: S.orange, borderColor: S.orange },
  filterBadge: {
    position: 'absolute', top: -4, right: -4,
    minWidth: 15, height: 15, borderRadius: 8,
    backgroundColor: S.orange, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5, borderColor: S.bgPage,
  },
  filterBadgeText: { fontSize: 8, fontWeight: '800', color: '#fff' },

  // Active chips
  chipsScroll:  { marginBottom: 4, flexGrow: 0 },
  chipsContent: { paddingHorizontal: 16, gap: 5, flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  activeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 7, paddingVertical: 3,
    borderRadius: S.radiusPill,
    backgroundColor: S.bgSurface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border,
  },
  activeChipText: { fontSize: 11, fontWeight: '500', color: S.textSub },
  activeChipDot:  { width: 5, height: 5, borderRadius: 3 },

  // List
  listContent: { paddingHorizontal: 16 },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 10, paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: S.text, letterSpacing: -0.2 },
  sectionTotal: { fontSize: 12, fontWeight: '600', color: S.textMuted },
  txRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: S.bgSurface, gap: 12,
  },
  txRowBorder:  { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: S.border },
  txDot:        { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  txInfo:       { flex: 1, gap: 2 },
  txMerchant:   { fontSize: 15, fontWeight: '600', color: S.text },
  txCategory:   { fontSize: 12, color: S.textSub, fontWeight: '400' },
  txRight:      { flexDirection: 'row', alignItems: 'center', gap: 4 },
  txAmount:     { fontSize: 15, fontWeight: '600', color: S.text, letterSpacing: -0.2 },
  txAmountIncome:  { color: S.green },
  txAmountExpense: { color: S.red },
  sectionGap:   { height: 6 },
  empty:        { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyTitle:   { fontSize: 16, fontWeight: '600', color: S.text },
  emptySub:     { fontSize: 13, color: S.textMuted, fontWeight: '400', textAlign: 'center' },
});
