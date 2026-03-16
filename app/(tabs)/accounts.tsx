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

interface Account {
  id: string;
  name: string;
  balance: number;
  color: string;
}

interface Tx {
  id: string;
  note: string;
  amount: number;
  date: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const INITIAL: Account[] = [
  { id: '1', name: 'GCash',      balance: 12400, color: S.dotBlue   },
  { id: '2', name: 'Maya',       balance: 8200,  color: S.dotPurple },
  { id: '3', name: 'Cash',       balance: 3500,  color: S.dotGreen  },
  { id: '4', name: 'BPI Credit', balance: 45000, color: S.dotRed    },
];

const COLORS = [S.dotBlue, S.dotPurple, S.dotGreen, S.dotRed, S.dotAmber, S.dotGray];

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
  const [balance, setBalance] = useState('');
  const [color,   setColor]   = useState(S.dotBlue);

  const reset = () => { setName(''); setBalance(''); setColor(S.dotBlue); };

  const handleClose = () => { reset(); onClose(); };

  const handleAdd = () => {
    const amount = parseFloat(balance.replace(/[^0-9.]/g, ''));
    if (!name.trim() || isNaN(amount) || amount < 0) return;
    onAdd({
      id: Date.now().toString(),
      name: name.trim(),
      balance: amount,
      color,
    });
    handleClose();
  };

  const canAdd = name.trim().length > 0 && balance.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.root}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[sh.kvWrap, { pointerEvents: 'box-none' }]}
        >
          <View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28) }]}>
            <View style={sh.handle} />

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
                placeholder="GCash, BDO, Cash..."
                placeholderTextColor={S.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            {/* Balance */}
            <View style={sh.field}>
              <Text style={sh.label}>Starting balance (₱)</Text>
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
          style={{ justifyContent: 'flex-end', pointerEvents: 'box-none' }}
        >
        <View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28) }]}>
          <View style={sh.handle} />

          <View style={sh.titleRow}>
            <Text style={sh.title}>{account.name}</Text>
            <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
              <Ionicons name="close" size={14} color={S.textSub} />
            </Pressable>
          </View>

          {/* Balance hero */}
          <View style={[det.balanceCard, { backgroundColor: account.color }]}>
            <Text style={det.balanceLabel}>Balance</Text>
            <Text style={det.balance}>{fmt(account.balance)}</Text>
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
                  <Ionicons name="close" size={14} color={S.textSub} />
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
                  <View style={[det.txDot, { backgroundColor: account.color }]} />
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
  const [showAdd,       setShowAdd]       = useState(false);
  const [detailAccount, setDetailAccount] = useState<Account | null>(null);

  const total = accounts.reduce((s, a) => s + a.balance, 0);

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
          <Text style={styles.heroAmount}>{fmt(total)}</Text>
          <Text style={styles.heroSub}>{accounts.length} account{accounts.length !== 1 ? 's' : ''}</Text>
        </View>

        {/* Cards grid */}
        <View style={styles.grid}>
          {accounts.map((account) => (
            <Pressable
              key={account.id}
              style={({ pressed }) => [styles.card, { opacity: pressed ? 0.88 : 1 }]}
              onPress={() => setDetailAccount(account)}
            >
              <View style={styles.cardBg}>
                <View style={styles.cardTop}>
                  <View style={[styles.cardIcon, { backgroundColor: account.color }]} />
                  <Ionicons name="chevron-forward" size={14} color={S.textMuted} />
                </View>
                <Text style={styles.cardBalance}>{fmt(account.balance)}</Text>
                <Text style={styles.cardName}>{account.name}</Text>
              </View>
            </Pressable>
          ))}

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

        {accounts.length === 0 && (
          <View style={styles.emptyHint}>
            <Text style={styles.emptyHintText}>Add your first account to get started — GCash, cash, bank, anything.</Text>
          </View>
        )}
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

// ─── Sheet styles ─────────────────────────────────────────────────────────────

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
    gap: 4,
  },
  amountPrefix: {
    fontSize: 16,
    fontWeight: '600',
    color: S.textSub,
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
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 6,
  },
  balanceLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.6)',
  },
  balance: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1.2,
    lineHeight: 40,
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

  // Transaction list
  txList: {
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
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
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    gap: 14,
  },
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 24,
    gap: 6,
  },
  heroEyebrow: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
  },
  heroAmount: {
    fontSize: 46,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2,
    lineHeight: 50,
    marginTop: -2,
  },
  heroSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '400',
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '47.5%',
  },
  cardBg: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    padding: 18,
    gap: 12,
    minHeight: 130,
    justifyContent: 'space-between',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  cardBalance: {
    fontSize: 20,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -0.8,
    lineHeight: 24,
  },
  cardName: {
    fontSize: 12,
    fontWeight: '500',
    color: S.textSub,
    marginTop: -4,
  },
  addCard: {
    borderRadius: S.radiusXl,
    minHeight: 130,
    borderWidth: 1.5,
    borderColor: S.border,
    borderStyle: 'dashed',
    backgroundColor: S.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addCardLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: S.textMuted,
  },

  // Empty hint
  emptyHint: {
    paddingHorizontal: 8,
    paddingTop: 4,
  },
  emptyHintText: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
    lineHeight: 20,
    textAlign: 'center',
  },
});
