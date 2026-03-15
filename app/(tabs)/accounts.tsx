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
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

// ─── Types ────────────────────────────────────────────────────────────────────

type AccountType = 'E-Wallet' | 'Credit' | 'Cash';
type FilterKey   = 'all' | 'wallet' | 'credit';

interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  color: string;
  filter: 'wallet' | 'credit';
}

interface Tx {
  id: string;
  note: string;
  amount: number;
  date: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const INITIAL: Account[] = [
  { id: '1', name: 'GCash',      type: 'E-Wallet', balance: 12400, color: S.dotBlue,   filter: 'wallet' },
  { id: '2', name: 'Maya',       type: 'E-Wallet', balance: 8200,  color: S.dotPurple, filter: 'wallet' },
  { id: '3', name: 'Cash',       type: 'Cash',     balance: 3500,  color: '#111110',   filter: 'wallet' },
  { id: '4', name: 'BPI Credit', type: 'Credit',   balance: 45000, color: S.dotRed,    filter: 'credit' },
];

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all',    label: 'All' },
  { key: 'wallet', label: 'Wallets' },
  { key: 'credit', label: 'Credit' },
];

const ACCOUNT_TYPES: AccountType[] = ['E-Wallet', 'Credit', 'Cash'];

const COLORS = [S.dotBlue, S.dotPurple, S.dotGreen, S.dotRed, S.dotAmber, '#111110'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Add Account Sheet ────────────────────────────────────────────────────────

function AddAccountSheet({
  visible,
  onClose,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (a: Account) => void;
}) {
  const insets = useSafeAreaInsets();
  const [name,    setName]    = useState('');
  const [type,    setType]    = useState<AccountType>('E-Wallet');
  const [balance, setBalance] = useState('');
  const [color,   setColor]   = useState(S.dotBlue);

  const reset = () => { setName(''); setType('E-Wallet'); setBalance(''); setColor(S.dotBlue); };

  const handleClose = () => { reset(); onClose(); };

  const handleAdd = () => {
    const amount = parseFloat(balance.replace(/[^0-9.]/g, ''));
    if (!name.trim() || isNaN(amount) || amount < 0) return;
    onAdd({
      id: Date.now().toString(),
      name: name.trim(),
      type,
      balance: amount,
      color,
      filter: type === 'Credit' ? 'credit' : 'wallet',
    });
    handleClose();
  };

  const canAdd = name.trim().length > 0 && balance.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.root}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={sh.kvWrap}
          pointerEvents="box-none"
        >
          <View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28) }]}>
            <View style={sh.handle} />

            <View style={sh.titleRow}>
              <Text style={sh.title}>Add Account</Text>
              <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
                <Text style={sh.closeBtnText}>✕</Text>
              </Pressable>
            </View>

            {/* Name */}
            <View style={sh.field}>
              <Text style={sh.label}>ACCOUNT NAME</Text>
              <TextInput
                style={sh.input}
                placeholder="GCash, BDO, Cash..."
                placeholderTextColor={S.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            {/* Type */}
            <View style={sh.field}>
              <Text style={sh.label}>TYPE</Text>
              <View style={sh.segments}>
                {ACCOUNT_TYPES.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    style={[sh.segment, type === t && sh.segmentOn]}
                  >
                    <Text style={[sh.segmentText, type === t && sh.segmentTextOn]}>{t}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Balance */}
            <View style={sh.field}>
              <Text style={sh.label}>STARTING BALANCE</Text>
              <View style={sh.amountRow}>
                <Text style={sh.amountPrefix}>₱</Text>
                <TextInput
                  style={[sh.input, { flex: 1, marginBottom: 0 }]}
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
              <Text style={sh.label}>COLOR</Text>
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
              <Text style={[sh.ctaText, !canAdd && sh.ctaTextOff]}>Add Account</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Account Detail Sheet ─────────────────────────────────────────────────────

function AccountDetailSheet({
  account,
  txs,
  onClose,
  onDelete,
  onAddTx,
}: {
  account: Account | null;
  txs: Tx[];
  onClose: () => void;
  onDelete: (id: string) => void;
  onAddTx: (accountId: string, tx: Tx) => void;
}) {
  const insets = useSafeAreaInsets();
  const [addOpen, setAddOpen] = useState(false);
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');

  const resetForm = () => { setNote(''); setAmount(''); setAddOpen(false); };

  const handleClose = () => { resetForm(); onClose(); };

  const canLog = note.trim().length > 0 && parseFloat(amount) > 0;

  const handleLog = () => {
    if (!account || !canLog) return;
    const today = new Date();
    const date = today.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
    onAddTx(account.id, {
      id: Date.now().toString(),
      note: note.trim(),
      amount: parseFloat(amount),
      date,
    });
    resetForm();
  };

  if (!account) return null;

  return (
    <Modal visible={!!account} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.root}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ justifyContent: 'flex-end' }}
          pointerEvents="box-none"
        >
        <View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28) }]}>
          <View style={sh.handle} />

          <View style={sh.titleRow}>
            <Text style={sh.title}>{account.name}</Text>
            <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
              <Text style={sh.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Balance hero */}
          <View style={det.balanceCard}>
            <Text style={det.balanceLabel}>BALANCE</Text>
            <Text style={det.balance}>{fmt(account.balance)}</Text>
            <Text style={det.balanceType}>{account.type}</Text>
          </View>

          {/* Add transaction */}
          {!addOpen ? (
            <Pressable
              style={({ pressed }) => [det.addBtn, pressed && { opacity: 0.75 }]}
              onPress={() => setAddOpen(true)}
            >
              <Ionicons name="add-circle-outline" size={18} color={S.orange} />
              <Text style={det.addBtnText}>Log transaction</Text>
            </Pressable>
          ) : (
            <View style={det.addForm}>
              <TextInput
                style={[sh.input, { flex: 1 }]}
                placeholder="Description"
                placeholderTextColor={S.textMuted}
                value={note}
                onChangeText={setNote}
                autoFocus
                returnKeyType="next"
              />
              <View style={det.addFormRow}>
                <View style={det.amountWrap}>
                  <Text style={det.amountSign}>₱</Text>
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
                  <Text style={det.cancelBtnText}>✕</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Transaction list */}
          {txs.length > 0 ? (
            <View style={det.txList}>
              {txs.slice().reverse().map((tx, idx) => (
                <View
                  key={tx.id}
                  style={[det.txRow, idx < txs.length - 1 && det.txRowBorder]}
                >
                  <View style={[det.txIcon, { backgroundColor: account.color + '18' }]}>
                    <Text style={[det.txInitial, { color: account.color }]}>
                      {tx.note.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={det.txInfo}>
                    <Text style={det.txNote}>{tx.note}</Text>
                    <Text style={det.txDate}>{tx.date}</Text>
                  </View>
                  <Text style={det.txAmount}>−{fmt(tx.amount)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={det.emptyTx}>
              <Ionicons name="receipt-outline" size={26} color={S.textMuted} />
              <Text style={det.emptyTxText}>No transactions yet</Text>
            </View>
          )}

          {/* Delete */}
          <Pressable
            style={({ pressed }) => [det.deleteBtn, pressed && { opacity: 0.7 }]}
            onPress={() => { onDelete(account.id); handleClose(); }}
          >
            <Ionicons name="trash-outline" size={15} color={S.red} />
            <Text style={det.deleteBtnText}>Delete account</Text>
          </Pressable>
        </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AccountsScreen() {
  const insets = useSafeAreaInsets();
  const [accounts,      setAccounts]      = useState<Account[]>(INITIAL);
  const [txMap,         setTxMap]         = useState<Record<string, Tx[]>>({});
  const [activeFilter,  setActiveFilter]  = useState<FilterKey>('all');
  const [showAdd,       setShowAdd]       = useState(false);
  const [detailAccount, setDetailAccount] = useState<Account | null>(null);

  const total   = accounts.reduce((s, a) => s + a.balance, 0);
  const wallets = accounts.filter((a) => a.filter === 'wallet').reduce((s, a) => s + a.balance, 0);
  const credit  = accounts.filter((a) => a.filter === 'credit').reduce((s, a) => s + a.balance, 0);

  const filtered = activeFilter === 'all'
    ? accounts
    : accounts.filter((a) => a.filter === activeFilter);

  const handleAdd = (a: Account) => setAccounts((prev) => [...prev, a]);

  const handleDelete = (id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    setTxMap((prev) => { const next = { ...prev }; delete next[id]; return next; });
  };

  const handleAddTx = (accountId: string, tx: Tx) => {
    setTxMap((prev) => ({
      ...prev,
      [accountId]: [...(prev[accountId] ?? []), tx],
    }));
    setAccounts((prev) =>
      prev.map((a) => a.id === accountId ? { ...a, balance: a.balance - tx.amount } : a)
    );
    // keep detailAccount balance in sync
    setDetailAccount((prev) =>
      prev?.id === accountId ? { ...prev, balance: prev.balance - tx.amount } : prev
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Accounts</Text>
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
          onPress={() => setShowAdd(true)}
        >
          <Text style={styles.addBtnText}>+ Add</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>TOTAL BALANCE</Text>
          <Text style={styles.heroAmount}>{fmt(total)}</Text>
          <View style={styles.heroBreakdown}>
            <View style={styles.heroStat}>
              <View style={[styles.heroStatDot, { backgroundColor: S.dotBlue }]} />
              <View>
                <Text style={styles.heroStatLabel}>Wallets</Text>
                <Text style={styles.heroStatValue}>{fmt(wallets)}</Text>
              </View>
            </View>
            <View style={styles.heroBreakdownDivider} />
            <View style={styles.heroStat}>
              <View style={[styles.heroStatDot, { backgroundColor: S.dotRed }]} />
              <View>
                <Text style={styles.heroStatLabel}>Credit</Text>
                <Text style={styles.heroStatValue}>{fmt(credit)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Filters */}
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => setActiveFilter(f.key)}
              style={[styles.filterPill, activeFilter === f.key && styles.filterPillActive]}
            >
              <Text style={[styles.filterLabel, activeFilter === f.key && styles.filterLabelActive]}>
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* List */}
        <View style={styles.list}>
          {filtered.map((account, idx) => {
            const isLast = idx === filtered.length - 1;
            return (
              <Pressable
                key={account.id}
                style={({ pressed }) => [
                  styles.row,
                  !isLast && styles.rowBorder,
                  pressed && { backgroundColor: '#F9F8F6' },
                ]}
                onPress={() => setDetailAccount(account)}
              >
                <View style={[styles.acctIcon, { backgroundColor: account.color + '18' }]}>
                  <Text style={[styles.acctInitial, { color: account.color }]}>
                    {account.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.acctInfo}>
                  <Text style={styles.acctName}>{account.name}</Text>
                  <Text style={styles.acctType}>{account.type}</Text>
                </View>
                <View style={styles.acctRight}>
                  <Text style={styles.acctBalance}>{fmt(account.balance)}</Text>
                  <Ionicons name="chevron-forward" size={16} color={S.textMuted} />
                </View>
              </Pressable>
            );
          })}

          {/* Add row inside list */}
          <Pressable
            style={({ pressed }) => [styles.addRow, pressed && { opacity: 0.6 }]}
            onPress={() => setShowAdd(true)}
          >
            <View style={styles.addRowIcon}>
              <Ionicons name="add" size={20} color={S.textMuted} />
            </View>
            <Text style={styles.addRowLabel}>Add account</Text>
          </Pressable>
        </View>
      </ScrollView>

      <AddAccountSheet
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onAdd={handleAdd}
      />
      <AccountDetailSheet
        account={detailAccount}
        txs={detailAccount ? (txMap[detailAccount.id] ?? []) : []}
        onClose={() => setDetailAccount(null)}
        onDelete={handleDelete}
        onAddTx={handleAddTx}
      />
    </View>
  );
}

// ─── Sheet styles (shared between modals) ─────────────────────────────────────

const sh = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  kvWrap: {
    justifyContent: 'flex-end',
  },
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
  closeBtnText: {
    fontSize: 11,
    color: S.textSub,
    fontWeight: '600',
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: S.textMuted,
    textTransform: 'uppercase',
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
    gap: 4,
  },
  amountPrefix: {
    fontSize: 16,
    fontWeight: '600',
    color: S.textSub,
  },
  segments: {
    flexDirection: 'row',
    gap: 8,
  },
  segment: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgSurface,
  },
  segmentOn: {
    backgroundColor: S.orange,
    borderColor: S.orange,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  segmentTextOn: {
    color: '#FFFFFF',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  colorDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotOn: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  cta: {
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  ctaOff: {
    backgroundColor: S.border,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  ctaTextOff: {
    color: S.textMuted,
  },
});

// ─── Detail styles ────────────────────────────────────────────────────────────

const det = StyleSheet.create({
  balanceCard: {
    backgroundColor: S.bgDark,
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 4,
  },
  balanceLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  balance: {
    fontSize: 36,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.2,
    lineHeight: 40,
  },
  balanceType: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '400',
    marginTop: 2,
  },

  // Add transaction
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: S.orange,
  },
  addForm: {
    gap: 10,
  },
  addFormRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amountWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 12,
  },
  amountSign: {
    fontSize: 15,
    fontWeight: '600',
    color: S.textSub,
    marginRight: 2,
  },
  amountInput: {
    flex: 1,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
  },
  logBtn: {
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: S.orange,
  },
  logBtnOff: {
    backgroundColor: S.border,
  },
  logBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logBtnTextOff: {
    color: S.textMuted,
  },
  cancelBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 11,
    color: S.textSub,
    fontWeight: '600',
  },

  // Transaction list
  txList: {
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  txRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  txIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  txInitial: {
    fontSize: 14,
    fontWeight: '700',
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txNote: {
    fontSize: 14,
    fontWeight: '600',
    color: S.text,
  },
  txDate: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
  },

  emptyTx: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  emptyTxText: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.redSoft,
    backgroundColor: S.redSoft,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: S.red,
  },
});

// ─── Screen styles ────────────────────────────────────────────────────────────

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
  addBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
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
    gap: 14,
  },
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 24,
    gap: 16,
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
    marginTop: -4,
  },
  heroBreakdown: {
    flexDirection: 'row',
    backgroundColor: S.bgDarkCard,
    borderRadius: S.radiusMd,
    overflow: 'hidden',
  },
  heroStat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  heroStatDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  heroStatLabel: {
    fontSize: 11,
    color: S.textOnDarkSub,
    fontWeight: '500',
    marginBottom: 2,
  },
  heroStatValue: {
    fontSize: 15,
    fontWeight: '700',
    color: S.textOnDark,
    letterSpacing: -0.3,
  },
  heroBreakdownDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: S.borderDark,
    alignSelf: 'stretch',
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: S.bgSurface,
    borderWidth: 1,
    borderColor: S.border,
  },
  filterPillActive: {
    backgroundColor: S.orange,
    borderColor: S.orange,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  filterLabelActive: {
    color: '#FFFFFF',
  },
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
    paddingVertical: 15,
    gap: 14,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  acctIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  acctInitial: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  acctInfo: {
    flex: 1,
    gap: 3,
  },
  acctName: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.1,
  },
  acctType: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  acctRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  acctBalance: {
    fontSize: 16,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
  },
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
    borderRadius: 14,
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
});
