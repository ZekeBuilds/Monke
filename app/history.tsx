import React, { useState, useEffect } from 'react';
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
import type { Transaction as StoreTx } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Transaction {
  id: string;
  merchant: string;
  category: string;
  amount: number;
  color: string;
  type: 'expense' | 'income';
  date: string;       // display date string
  dateGroup: string;  // section header key
  note: string;
  accountId: string;
}

// ─── Helpers ─ store → display ────────────────────────────────────────────────

function toDisplayTx(tx: StoreTx): Transaction {
  const d = new Date(tx.date);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isToday = d.toDateString() === now.toDateString();
  const isYesterday = d.toDateString() === yesterday.toDateString();

  const dateStr = d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
  const dateGroup = isToday
    ? 'Today'
    : isYesterday
    ? 'Yesterday'
    : d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

  return {
    id: tx.id,
    merchant: tx.merchant,
    category: tx.category,
    amount: tx.amount,
    color: tx.color,
    date: dateStr,
    dateGroup,
    note: tx.notes,
    type: tx.type,
    accountId: tx.accountId,
  };
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { label: 'Food & Dining',  color: S.dotRed    },
  { label: 'Coffee',         color: S.dotAmber  },
  { label: 'Transport',      color: S.dotBlue   },
  { label: 'Groceries',      color: S.dotGreen  },
  { label: 'Subscriptions',  color: S.dotPurple },
  { label: 'Shopping',       color: S.dotBlack  },
  { label: 'Health',         color: S.dotBlue   },
  { label: 'Entertainment',  color: S.dotPurple },
  { label: 'Other',          color: S.dotGray   },
];


// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

function groupByDate(txs: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  for (const tx of txs) {
    const group = map.get(tx.dateGroup) ?? [];
    group.push(tx);
    map.set(tx.dateGroup, group);
  }
  return Array.from(map.entries()).map(([title, data]) => ({ title, data }));
}

function categoryColor(cat: string) {
  return CATEGORIES.find((c) => c.label === cat)?.color ?? S.dotGray;
}

// ─── Edit Sheet ───────────────────────────────────────────────────────────────

function EditSheet({
  tx,
  onClose,
  onSave,
  onDelete,
}: {
  tx: Transaction | null;
  onClose: () => void;
  onSave: (updated: Transaction) => void;
  onDelete: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const accounts = useAccountStore((s) => s.accounts);
  const [merchant,  setMerchant]  = useState(tx?.merchant ?? '');
  const [amount,    setAmount]    = useState(tx ? String(tx.amount) : '');
  const [category,  setCategory]  = useState(tx?.category ?? CATEGORIES[0].label);
  const [note,      setNote]      = useState(tx?.note ?? '');
  const [accountId, setAccountId] = useState(tx?.accountId ?? '');
  const { translateY, panHandlers } = useSwipeDismiss(onClose);

  const [kbHeight, setKbHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', (e) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKbHeight(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardWillHide', () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKbHeight(0);
    });
    return () => { show.remove(); hide.remove(); };
  }, []);

  // Reset when tx changes
  React.useEffect(() => {
    if (tx) {
      setMerchant(tx.merchant);
      setAmount(String(tx.amount));
      setCategory(tx.category);
      setNote(tx.note);
      setAccountId(tx.accountId);
    }
  }, [tx?.id]);

  if (!tx) return null;

  const canSave = merchant.trim().length > 0 && parseFloat(amount) > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave({
      ...tx,
      merchant: merchant.trim(),
      amount: parseFloat(amount),
      category,
      color: categoryColor(category),
      note,
      accountId,
    });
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

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={es.scrollContent}
            >
              {/* Merchant */}
              <View style={es.field}>
                <Text style={es.label}>Merchant</Text>
                <TextInput
                  style={es.input}
                  value={merchant}
                  onChangeText={setMerchant}
                  placeholder="e.g. Jollibee"
                  placeholderTextColor={S.textMuted}
                  autoFocus
                />
              </View>

              {/* Amount */}
              <View style={es.field}>
                <Text style={es.label}>Amount (₱)</Text>
                {Platform.OS === 'ios' && (
                  <InputAccessoryView nativeID="edit-amount">
                    <View />
                  </InputAccessoryView>
                )}
                <View style={es.amountRow}>
                  <Text style={es.amountPrefix}>₱</Text>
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

              {/* Category — expenses only */}
              {tx.type === 'expense' && (
                <View style={es.field}>
                  <Text style={es.label}>Category</Text>
                  <View style={es.catGrid}>
                    {CATEGORIES.map((c) => {
                      const active = category === c.label;
                      return (
                        <Pressable
                          key={c.label}
                          onPress={() => setCategory(c.label)}
                          style={[es.catChip, active && { backgroundColor: c.color, borderColor: c.color }]}
                        >
                          <View style={[es.catDot, { backgroundColor: active ? '#FFFFFF' : c.color }]} />
                          <Text style={[es.catChipText, active && { color: '#FFFFFF' }]}>{c.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Account */}
              <View style={es.field}>
                <Text style={es.label}>Account</Text>
                <View style={es.catGrid}>
                  {accounts.map((acc) => {
                    const active = accountId === acc.id;
                    return (
                      <Pressable
                        key={acc.id}
                        onPress={() => setAccountId(acc.id)}
                        style={[es.catChip, active && { backgroundColor: acc.color, borderColor: acc.color }]}
                      >
                        <View style={[es.catDot, { backgroundColor: active ? '#FFFFFF' : acc.color }]} />
                        <Text style={[es.catChipText, active && { color: '#FFFFFF' }]}>{acc.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Note */}
              <View style={es.field}>
                <Text style={es.label}>Note (optional)</Text>
                <TextInput
                  style={[es.input, { minHeight: 72, textAlignVertical: 'top', paddingTop: 12 }]}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Add a note..."
                  placeholderTextColor={S.textMuted}
                  multiline
                />
              </View>

              {/* Date (display only) */}
              <View style={es.field}>
                <Text style={es.label}>Date</Text>
                <View style={[es.input, es.dateRow]}>
                  <Ionicons name="calendar-outline" size={15} color={S.textSub} />
                  <Text style={es.dateText}>{tx.date}</Text>
                </View>
              </View>
            </ScrollView>

            {/* Actions */}
            <View style={es.actions}>
              <Pressable
                style={({ pressed }) => [es.deleteBtn, pressed && { opacity: 0.7 }]}
                onPress={handleDelete}
              >
                <Ionicons name="trash-outline" size={16} color={S.red} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [es.saveBtn, !canSave && es.saveBtnOff, pressed && { opacity: 0.85 }]}
                onPress={handleSave}
                disabled={!canSave}
              >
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
  const insets = useSafeAreaInsets();
  const storeTxs       = useTransactionStore((s) => s.transactions);
  const updateInStore  = useTransactionStore((s) => s.updateTransaction);
  const deleteInStore  = useTransactionStore((s) => s.deleteTransaction);

  const adjustBalance = useAccountStore((s) => s.adjustBalance);

  const [editing, setEditing] = useState<Transaction | null>(null);
  const [search,  setSearch]  = useState('');

  const txs = storeTxs.map(toDisplayTx);

  const filtered = search.trim()
    ? txs.filter(
        (t) =>
          t.merchant.toLowerCase().includes(search.toLowerCase()) ||
          t.category.toLowerCase().includes(search.toLowerCase()),
      )
    : txs;

  const sections = groupByDate(filtered);

  const handleSave = (updated: Transaction) => {
    const isIncome = updated.type === 'income';
    const original = storeTxs.find((t) => t.id === updated.id);

    // If account changed, move the balance effect between accounts
    if (original && original.accountId !== updated.accountId) {
      const sign = isIncome ? 1 : -1;
      adjustBalance(original.accountId, -sign * original.amount); // reverse old
      adjustBalance(updated.accountId,   sign * original.amount); // apply to new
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

  const handleDelete = (id: string) => {
    deleteInStore(id);
  };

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

      {/* Search */}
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
              {search.trim() ? 'No results' : 'No transactions yet'}
            </Text>
            <Text style={styles.emptySub}>
              {search.trim() ? 'Try a different search term' : 'Log your first expense to get started'}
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
    </View>
  );
}

// ─── Edit Sheet Styles ────────────────────────────────────────────────────────

const es = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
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
  scrollContent: {
    gap: 14,
    paddingBottom: 4,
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
    fontSize: 20,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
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
  field: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: S.textSub,
  },
  input: {
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: S.text,
    fontWeight: '500',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 14,
  },
  amountPrefix: {
    fontSize: 16,
    fontWeight: '600',
    color: S.textSub,
    marginRight: 4,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: S.radiusPill,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgSurface,
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: S.text,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '500',
    color: S.textSub,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  deleteBtn: {
    width: 52,
    height: 52,
    borderRadius: S.radiusMd,
    borderWidth: 1,
    borderColor: S.redSoft,
    backgroundColor: S.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
    height: 52,
    borderRadius: S.radiusPill,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnOff: {
    backgroundColor: S.border,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  saveBtnTextOff: {
    color: S.textMuted,
  },
});

// ─── Screen Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: S.bgSurface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusMd,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  searchIcon: {
    flexShrink: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: S.text,
    fontWeight: '400',
    padding: 0,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
  },
  sectionTotal: {
    fontSize: 12,
    fontWeight: '600',
    color: S.textMuted,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: S.bgSurface,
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
  txRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.2,
  },
  txAmountIncome: {
    color: S.green,
  },
  txAmountExpense: {
    color: S.red,
  },
  sectionGap: {
    height: 6,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: S.text,
  },
  emptySub: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
  },
});
