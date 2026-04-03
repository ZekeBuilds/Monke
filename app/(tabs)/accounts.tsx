import React, { useState, useMemo, useRef, useEffect } from 'react';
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
  Animated,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';
import { useAccountStore } from '@/stores/account-store';
import { useTransactionStore } from '@/stores/transaction-store';
import { saveTransaction } from '@/lib/storage/transactions';
import { getCategoryColor } from '@/constants/categories';
import { useFmt, useCurrencySymbol } from '@/lib/utils/currency';
import type { Account, Transaction } from '@/types';

function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

const COLORS = [S.dotBlue, S.dotPurple, S.dotGreen, S.dotRed, S.dotAmber, S.dotGray];

// ─── Add Account Sheet ────────────────────────────────────────────────────────

function AddAccountSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const symbol = useCurrencySymbol();
  const addAccount = useAccountStore((s) => s.addAccount);
  const [name,    setName]    = useState('');
  const [balance, setBalance] = useState('');
  const [color,   setColor]   = useState(S.dotBlue);

  const reset = () => { setName(''); setBalance(''); setColor(S.dotBlue); };
  const handleClose = () => { translateY.stopAnimation(); translateY.setValue(0); reset(); onClose(); };

  useEffect(() => {
    if (visible) { translateY.stopAnimation(); translateY.setValue(0); }
  }, [visible]);

  const handleAdd = () => {
    const amount = parseFloat(balance.replace(/[^0-9.]/g, '')) || 0;
    if (!name.trim()) return;
    addAccount({ name: name.trim(), balance: amount, color, type: 'cash', isDefault: false });
    handleClose();
  };

  const canAdd = name.trim().length > 0;

  const translateY = useRef(new Animated.Value(0)).current;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gs) => { if (gs.dy > 0) translateY.setValue(gs.dy); },
    onPanResponderRelease: (_, gs) => {
      if (gs.dy > 100 || gs.vy > 0.4) { handleClose(); }
      else { Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start(); }
    },
  })).current;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior="padding" style={sh.kvWrap}>
          <Animated.View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28), transform: [{ translateY }] }]}>
            <View style={sh.handleWrap} {...pan.panHandlers}>
              <View style={sh.handle} />
            </View>

            <View style={sh.titleRow}>
              <Text style={sh.title}>Add account</Text>
              <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
                <Ionicons name="close" size={14} color={S.textSub} />
              </Pressable>
            </View>

            {/* Name */}
            <View style={sh.field}>
              <Text style={sh.label}>Account name</Text>
              <TextInput
                style={sh.input}
                placeholder="GCash, BDO, Maya..."
                placeholderTextColor={S.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            {/* Balance */}
            <View style={sh.field}>
              <Text style={sh.label}>Starting balance ({symbol})</Text>
              <View style={sh.amountRow}>
                <Text style={sh.amountPrefix}>{symbol}</Text>
                <TextInput
                  style={[sh.input, { flex: 1, marginBottom: 0, borderWidth: 0, backgroundColor: 'transparent' }]}
                  placeholder="0"
                  placeholderTextColor={S.textMuted}
                  value={balance}
                  onChangeText={setBalance}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Color */}
            <View style={sh.field}>
              <Text style={sh.label}>Color</Text>
              <View style={sh.colorRow}>
                {COLORS.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    style={[sh.colorDot, { backgroundColor: c }, color === c && sh.colorDotOn]}
                  >
                    {color === c && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable
              style={[sh.cta, !canAdd && sh.ctaOff]}
              onPress={handleAdd}
              disabled={!canAdd}
            >
              <Text style={[sh.ctaText, !canAdd && sh.ctaTextOff]}>Add account</Text>
            </Pressable>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Account Detail Sheet ─────────────────────────────────────────────────────

function AccountDetailSheet({
  account,
  onClose,
}: {
  account: Account | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const fmt = useFmt();
  const symbol = useCurrencySymbol();
  const deleteAccount  = useAccountStore((s) => s.deleteAccount);
  const updateAccount  = useAccountStore((s) => s.updateAccount);
  const adjustBalance  = useAccountStore((s) => s.adjustBalance);
  const addTransaction = useTransactionStore((s) => s.addTransaction);
  const transactions   = useTransactionStore((s) => s.transactions);
  const [addOpen,   setAddOpen]   = useState(false);
  const [note,      setNote]      = useState('');
  const [amount,    setAmount]    = useState('');
  const [txType,    setTxType]    = useState<'expense' | 'income'>('expense');
  const [isEditing, setIsEditing] = useState(false);
  const [editName,  setEditName]  = useState('');
  const [editColor, setEditColor] = useState('');
  const [editBal,   setEditBal]   = useState('');

  const resetForm = () => { setNote(''); setAmount(''); setAddOpen(false); setTxType('expense'); };
  const handleClose = () => { translateY.stopAnimation(); translateY.setValue(0); resetForm(); setIsEditing(false); onClose(); };

  useEffect(() => {
    if (account) { translateY.stopAnimation(); translateY.setValue(0); }
  }, [account?.id]);

  const translateY = useRef(new Animated.Value(0)).current;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gs) => { if (gs.dy > 0) translateY.setValue(gs.dy); },
    onPanResponderRelease: (_, gs) => {
      if (gs.dy > 100 || gs.vy > 0.4) { handleClose(); }
      else { Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start(); }
    },
  })).current;

  const openEdit = () => {
    if (!account) return;
    setEditName(account.name);
    setEditColor(account.color);
    setEditBal(String(account.balance));
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!account) return;
    const newBalance = parseFloat(editBal.replace(/[^0-9.\-]/g, '')) || 0;
    const delta = newBalance - account.balance;

    updateAccount(account.id, {
      name:  editName.trim() || account.name,
      color: editColor,
    });

    if (Math.abs(delta) > 0.001) {
      addTransaction({
        rawText:        'Balance adjustment',
        merchant:       'Balance adjustment',
        category:       'Other',
        amount:         Math.abs(delta),
        quantity:       1,
        type:           delta > 0 ? 'income' : 'expense',
        accountId:      account.id,
        date:           Date.now(),
        status:         'parsed',
        parseTier:      1,
        notes:          '',
        color:          editColor || account.color,
        affectedBudget: false,
      });
      adjustBalance(account.id, delta);
    }

    setIsEditing(false);
  };

  const accountTxs = useMemo(() => {
    if (!account) return [];
    return transactions
      .filter((tx) => tx.accountId === account.id)
      .sort((a, b) => b.date - a.date);
  }, [account?.id, transactions]);

  const canLog = note.trim().length > 0 && parseFloat(amount) > 0;

  const handleLog = () => {
    if (!account || !canLog) return;
    const amt = parseFloat(amount);
    saveTransaction({
      rawText:   note.trim(),
      merchant:  note.trim(),
      category:  'Other',
      amount:    amt,
      quantity:  1,
      type:      txType,
      accountId: account.id,
      date:      Date.now(),
      status:    'parsed',
      parseTier: 1,
      notes:     '',
      color:     getCategoryColor('Other'),
    });
    resetForm();
  };

  if (!account) return null;

  const isNegative = account.balance < 0;
  const isCash = account.id === 'cash';

  return (
    <Modal visible={!!account} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior="padding" style={sh.kvWrap}>
          <Animated.View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28), transform: [{ translateY }] }]}>
            <View style={sh.handleWrap} {...pan.panHandlers}>
              <View style={sh.handle} />
            </View>

            <View style={sh.titleRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={[det.accentDot, { backgroundColor: isEditing ? editColor : account.color }]} />
                <Text style={sh.title}>{account.name}</Text>
                {isCash && (
                  <View style={det.defaultBadge}>
                    <Text style={det.defaultBadgeText}>Default</Text>
                  </View>
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {!isEditing && (
                  <Pressable onPress={openEdit} style={det.editBtn} hitSlop={10}>
                    <Ionicons name="pencil-outline" size={13} color={S.textSub} />
                  </Pressable>
                )}
                <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
                  <Ionicons name="close" size={14} color={S.textSub} />
                </Pressable>
              </View>
            </View>

            {/* ── Edit mode ── */}
            {isEditing ? (
              <View style={{ gap: 12 }}>
                <View style={sh.field}>
                  <Text style={sh.label}>Account name</Text>
                  <TextInput
                    style={sh.input}
                    value={editName}
                    onChangeText={setEditName}
                    autoFocus
                    placeholder="Account name"
                    placeholderTextColor={S.textMuted}
                  />
                </View>
                <View style={sh.field}>
                  <Text style={sh.label}>Balance ({symbol})</Text>
                  <View style={sh.amountRow}>
                    <Text style={sh.amountPrefix}>{symbol}</Text>
                    <TextInput
                      style={[sh.input, { flex: 1, marginBottom: 0, borderWidth: 0, backgroundColor: 'transparent' }]}
                      value={editBal}
                      onChangeText={setEditBal}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={S.textMuted}
                    />
                  </View>
                </View>
                <View style={sh.field}>
                  <Text style={sh.label}>Color</Text>
                  <View style={sh.colorRow}>
                    {COLORS.map((c) => (
                      <Pressable
                        key={c}
                        onPress={() => setEditColor(c)}
                        style={[sh.colorDot, { backgroundColor: c }, editColor === c && sh.colorDotOn]}
                      >
                        {editColor === c && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
                      </Pressable>
                    ))}
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable style={[sh.cta, { flex: 1, backgroundColor: S.border }]} onPress={() => setIsEditing(false)}>
                    <Text style={[sh.ctaText, { color: S.textSub }]}>Cancel</Text>
                  </Pressable>
                  <Pressable style={[sh.cta, { flex: 2 }]} onPress={handleSaveEdit}>
                    <Text style={sh.ctaText}>Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : addOpen ? (
              /* ── Compact quick-log form — keyboard-safe ── */
              <View style={det.addForm}>
                <View style={det.typeRow}>
                  {(['expense', 'income'] as const).map((t) => {
                    const active = txType === t;
                    const color  = t === 'expense' ? S.red : S.green;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => setTxType(t)}
                        style={[det.typeSeg, active && { backgroundColor: color }]}
                      >
                        <Text style={[det.typeSegText, active && det.typeSegTextActive]}>
                          {t === 'expense' ? '− Expense' : '+ Income'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <TextInput
                  style={sh.input}
                  placeholder="Description"
                  placeholderTextColor={S.textMuted}
                  value={note}
                  onChangeText={setNote}
                  autoFocus
                  returnKeyType="next"
                />
                <View style={det.addFormRow}>
                  <View style={det.amountWrap}>
                    <Text style={det.amountSign}>{symbol}</Text>
                    <TextInput
                      style={[sh.input, det.amountInput]}
                      placeholder="0"
                      placeholderTextColor={S.textMuted}
                      value={amount}
                      onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                    />
                  </View>
                  <Pressable
                    style={[det.logBtn, !canLog && det.logBtnOff]}
                    onPress={handleLog}
                    disabled={!canLog}
                  >
                    <Text style={[det.logBtnText, !canLog && det.logBtnTextOff]}>Log</Text>
                  </Pressable>
                  <Pressable onPress={resetForm} hitSlop={8} style={det.cancelBtn}>
                    <Ionicons name="close" size={14} color={S.textSub} />
                  </Pressable>
                </View>
              </View>
            ) : (
              <>
            {/* Balance hero */}
            <View style={[det.balanceCard, { backgroundColor: isNegative ? S.redSoft : account.color + '18', borderColor: isNegative ? S.red + '44' : account.color + '33' }]}>
              <Text style={[det.balanceLabel, { color: isNegative ? S.red : S.textSub }]}>Balance</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[det.balance, { color: isNegative ? S.red : S.text }]}>
                  {isNegative ? '−' : ''}{fmt(Math.abs(account.balance))}
                </Text>
                {isNegative && (
                  <View style={det.overdraftBadge}>
                    <Ionicons name="warning-outline" size={12} color={S.red} />
                    <Text style={det.overdraftText}>Overdraft</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Transaction list */}
            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
              <Pressable
                style={({ pressed }) => [det.addBtn, pressed && { opacity: 0.75 }]}
                onPress={() => setAddOpen(true)}
              >
                <Ionicons name="add-circle-outline" size={18} color={S.orange} />
                <Text style={det.addBtnText}>Quick log</Text>
              </Pressable>

              {accountTxs.length > 0 ? (
                <View style={[det.txList, { marginTop: 12 }]}>
                  {accountTxs.map((tx, idx) => {
                    const isExpense = tx.type === 'expense';
                    return (
                      <View
                        key={tx.id}
                        style={[det.txRow, idx < accountTxs.length - 1 && det.txRowBorder]}
                      >
                        <View style={[det.txDot, { backgroundColor: tx.color || account.color }]} />
                        <View style={det.txInfo}>
                          <Text style={det.txNote}>{tx.merchant}</Text>
                          <Text style={det.txDate}>{fmtDate(tx.date)}</Text>
                        </View>
                        <Text style={[det.txAmount, { color: isExpense ? S.red : S.green }]}>
                          {isExpense ? '−' : '+'}{fmt(tx.amount)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={det.emptyTx}>
                  <Ionicons name="receipt-outline" size={26} color={S.textMuted} />
                  <Text style={det.emptyTxText}>No transactions yet</Text>
                </View>
              )}

              {/* Delete */}
              {!isCash && (
                <Pressable
                  style={({ pressed }) => [det.deleteBtn, { marginTop: 12 }, pressed && { opacity: 0.7 }]}
                  onPress={() => { deleteAccount(account.id); handleClose(); }}
                >
                  <Ionicons name="trash-outline" size={15} color={S.red} />
                  <Text style={det.deleteBtnText}>Delete account</Text>
                </Pressable>
              )}
            </ScrollView>
              </>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AccountsScreen() {
  const insets   = useSafeAreaInsets();
  const fmt = useFmt();
  const accounts = useAccountStore((s) => s.accounts);
  const [showAdd,        setShowAdd]        = useState(false);
  const [detailId,       setDetailId]       = useState<string | null>(null);
  const detailAccount = detailId ? (accounts.find((a) => a.id === detailId) ?? null) : null;

  const total = accounts.reduce((sum, a) => sum + a.balance, 0);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Accounts</Text>
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
          onPress={() => setShowAdd(true)}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>Total balance</Text>
          <Text style={styles.heroAmount}>
            {total < 0 ? '−' : ''}{fmt(Math.abs(total))}
          </Text>
          <Text style={styles.heroSub}>{accounts.length} account{accounts.length !== 1 ? 's' : ''}</Text>
        </View>

        {/* Cards grid */}
        <View style={styles.grid}>
          {accounts.map((account) => {
            const neg = account.balance < 0;
            return (
              <Pressable
                key={account.id}
                style={({ pressed }) => [styles.card, { opacity: pressed ? 0.88 : 1 }]}
                onPress={() => setDetailId(account.id)}
              >
                <View style={[styles.cardBg, neg && styles.cardBgNeg]}>
                  <View style={styles.cardTop}>
                    <View style={[styles.cardIcon, { backgroundColor: account.color }]} />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      {neg && <Ionicons name="warning-outline" size={12} color={S.red} />}
                      <Ionicons name="chevron-forward" size={14} color={S.textMuted} />
                    </View>
                  </View>
                  <Text style={[styles.cardBalance, neg && { color: S.red }]}>
                    {neg ? '−' : ''}{fmt(Math.abs(account.balance))}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.cardName}>{account.name}</Text>
                    {account.isDefault && <View style={styles.defaultDot} />}
                  </View>
                </View>
              </Pressable>
            );
          })}

          {/* Add card */}
          <Pressable
            style={({ pressed }) => [styles.card, { opacity: pressed ? 0.6 : 1 }]}
            onPress={() => setShowAdd(true)}
          >
            <View style={styles.addCard}>
              <Ionicons name="add" size={22} color={S.textMuted} />
              <Text style={styles.addCardLabel}>Add account</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <AddAccountSheet
        visible={showAdd}
        onClose={() => setShowAdd(false)}
      />
      <AccountDetailSheet
        account={detailAccount}
        onClose={() => setDetailId(null)}
      />
    </View>
  );
}

// ─── Sheet styles ─────────────────────────────────────────────────────────────

const sh = StyleSheet.create({
  root:  { flex: 1, justifyContent: 'flex-end' },
  kvWrap: { width: '100%' },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 24,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: 2,
  },
  titleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  title: { fontSize: 20, fontWeight: '700', color: S.text, letterSpacing: -0.4 },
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
    paddingHorizontal: 14, gap: 4,
  },
  amountPrefix: { fontSize: 16, fontWeight: '600', color: S.textSub },
  colorRow: { flexDirection: 'row', gap: 12 },
  colorDot: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: 'center', justifyContent: 'center',
  },
  colorDotOn: {
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 4, elevation: 4,
  },
  cta: {
    backgroundColor: S.orange, borderRadius: 999,
    paddingVertical: 16, alignItems: 'center', marginTop: 4,
  },
  ctaOff: { backgroundColor: S.border },
  ctaText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  ctaTextOff: { color: S.textMuted },
});

// ─── Detail styles ─────────────────────────────────────────────────────────────

const det = StyleSheet.create({
  accentDot: { width: 10, height: 10, borderRadius: 5 },
  editBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border,
    alignItems: 'center', justifyContent: 'center',
  },
  defaultBadge: {
    backgroundColor: S.orange + '22', borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  defaultBadgeText: { fontSize: 10, fontWeight: '700', color: S.orange },

  balanceCard: {
    borderRadius: 18, paddingHorizontal: 20, paddingVertical: 18,
    gap: 6, borderWidth: 1,
  },
  balanceLabel: { fontSize: 12, fontWeight: '500' },
  balance: { fontSize: 36, fontWeight: '800', letterSpacing: -1.2, lineHeight: 40 },
  overdraftBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: S.red + '18', borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  overdraftText: { fontSize: 10, fontWeight: '700', color: S.red },

  // Quick log form
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 13, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1, borderColor: S.border, backgroundColor: S.bgPage,
  },
  addBtnText: { fontSize: 14, fontWeight: '600', color: S.orange },
  addForm: { gap: 10 },
  typeRow: {
    flexDirection: 'row', backgroundColor: S.bgPage,
    borderRadius: 999, borderWidth: 1, borderColor: S.border,
    padding: 3, gap: 2,
  },
  typeSeg: {
    flex: 1, paddingVertical: 6, paddingHorizontal: 12,
    borderRadius: 999, alignItems: 'center',
  },
  typeSegText: { fontSize: 12, fontWeight: '600', color: S.textMuted },
  typeSegTextActive: { color: '#FFFFFF' },
  addFormRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  amountWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: S.bgPage, borderRadius: 14, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 12,
  },
  amountSign: { fontSize: 15, fontWeight: '600', color: S.textSub, marginRight: 2 },
  amountInput: { flex: 1, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0 },
  logBtn: { paddingHorizontal: 20, paddingVertical: 13, borderRadius: 14, backgroundColor: S.orange },
  logBtnOff: { backgroundColor: S.border },
  logBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  logBtnTextOff: { color: S.textMuted },
  cancelBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border,
    alignItems: 'center', justifyContent: 'center',
  },

  // Transaction list
  txList: {
    backgroundColor: S.bgPage, borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border, overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 13, gap: 12,
  },
  txRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: S.border },
  txDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  txInfo: { flex: 1, gap: 2 },
  txNote: { fontSize: 14, fontWeight: '600', color: S.text },
  txDate: { fontSize: 11, color: S.textMuted, fontWeight: '400' },
  txAmount: { fontSize: 14, fontWeight: '700', letterSpacing: -0.2 },

  emptyTx: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  emptyTxText: { fontSize: 13, color: S.textMuted, fontWeight: '400' },

  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 14, borderWidth: 1,
    borderColor: S.redSoft, backgroundColor: S.redSoft,
  },
  deleteBtnText: { fontSize: 14, fontWeight: '600', color: S.red },
});

// ─── Screen styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: S.bgPage },
  header: {
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 24, fontWeight: '700', color: S.text, letterSpacing: -0.5 },
  addBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: S.orange, alignItems: 'center', justifyContent: 'center',
  },
  content: { paddingHorizontal: 20, gap: 14 },
  heroCard: {
    backgroundColor: S.bgDark, borderRadius: S.radiusXl, padding: 24, gap: 6,
  },
  heroEyebrow: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.5)' },
  heroAmount: {
    fontSize: 46, fontWeight: '800', color: '#FFFFFF',
    letterSpacing: -2, lineHeight: 50, marginTop: -2,
  },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.4)', fontWeight: '400', marginTop: 4 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47.5%' },
  cardBg: {
    backgroundColor: S.bgSurface, borderRadius: S.radiusXl,
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border,
    padding: 18, gap: 12, minHeight: 130, justifyContent: 'space-between',
  },
  cardBgNeg: { borderColor: S.red + '55', backgroundColor: S.redSoft },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardIcon: { width: 28, height: 28, borderRadius: 14 },
  cardBalance: { fontSize: 20, fontWeight: '800', color: S.text, letterSpacing: -0.8, lineHeight: 24 },
  cardName: { fontSize: 12, fontWeight: '500', color: S.textSub },
  defaultDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: S.orange },
  addCard: {
    borderRadius: S.radiusXl, minHeight: 130, borderWidth: 1.5, borderColor: S.border,
    borderStyle: 'dashed', backgroundColor: S.bgSurface,
    alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  addCardLabel: { fontSize: 13, fontWeight: '500', color: S.textMuted },
});
