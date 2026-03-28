import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable,
  Modal, TextInput, KeyboardAvoidingView, Platform, Alert,
  PanResponder, Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { S } from '@/constants/theme';
import { useDebtStore, type DebtDirection, type Debt } from '@/stores/debt-store';
import { useAccountStore } from '@/stores/account-store';
import { saveTransaction } from '@/lib/storage/transactions';
import { getCategoryColor } from '@/constants/categories';
import { parseUtang, looksLikeUtang } from '@/lib/parsers/utang-parser';
import { useFmt, useCurrencySymbol } from '@/lib/utils/currency';

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7)  return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

// ─── Drag-to-dismiss hook ─────────────────────────────────────────────────────

function useDragSheet(onClose: () => void) {
  const translateY = useRef(new Animated.Value(0)).current;

  const panHandlers = useRef(
    PanResponder.create({
      // Claim gesture immediately so sheet tracks finger from the first pixel
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 80 || gs.vy > 0.8) {
          // Slide sheet off the bottom, then close
          // Don't setValue(0) here — animationType="none" so no second animation
          Animated.timing(translateY, {
            toValue: 600,
            duration: 220,
            useNativeDriver: true,
          }).start(() => { onClose(); });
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

  const reset = useCallback(() => { translateY.stopAnimation(); translateY.setValue(0); }, [translateY]);

  return { translateY, panHandlers, reset };
}

// ─── Account Picker Row ───────────────────────────────────────────────────────

function AccountPicker({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const accounts = useAccountStore((s) => s.accounts);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ap.scroll} contentContainerStyle={ap.row}>
      {accounts.map((acc) => {
        const active = acc.id === selectedId;
        return (
          <Pressable
            key={acc.id}
            onPress={() => onSelect(acc.id)}
            style={[ap.chip, active && { backgroundColor: acc.color, borderColor: acc.color }]}
          >
            <View style={[ap.dot, { backgroundColor: active ? '#fff' : acc.color }]} />
            <Text style={[ap.label, active && { color: '#fff' }]}>{acc.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const ap = StyleSheet.create({
  scroll: { marginHorizontal: -20, paddingHorizontal: 20 },
  row:    { flexDirection: 'row', gap: 8, paddingRight: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: S.radiusPill, borderWidth: 1, borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  dot:   { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 13, fontWeight: '600', color: S.textSub },
});

// ─── Add Debt Modal ───────────────────────────────────────────────────────────

function AddDebtModal({
  visible,
  onClose,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (direction: DebtDirection, person: string, amount: number, reason: string, accountId: string) => void;
}) {
  const fmt = useFmt();
  const symbol = useCurrencySymbol();
  const accounts       = useAccountStore((s) => s.accounts);
  const defaultAccount = useAccountStore((s) => s.getDefault)();

  const [input, setInput]         = useState('');
  const [direction, setDirection] = useState<DebtDirection>('owed_to_me');
  const [person, setPerson]       = useState('');
  const [amount, setAmount]       = useState('');
  const [reason, setReason]       = useState('');
  const [accountId, setAccountId] = useState(defaultAccount?.id ?? accounts[0]?.id ?? '');
  const [parsed, setParsed]       = useState<{ person: string; amount: number; reason: string; direction: DebtDirection } | null>(null);

  const { translateY, panHandlers, reset } = useDragSheet(onClose);

  useEffect(() => {
    if (visible) {
      if (defaultAccount) setAccountId(defaultAccount.id);
      // Spring the sheet in from below (replaces animationType="slide")
      translateY.setValue(400);
      Animated.spring(translateY, { toValue: 0, tension: 65, friction: 12, useNativeDriver: true }).start();
    }
  }, [visible]);

  const handleInputChange = useCallback((text: string) => {
    setInput(text);
    setParsed(null);
    if (looksLikeUtang(text)) {
      const result = parseUtang(text);
      if (result) {
        setParsed(result);
        setPerson(result.person);
        setAmount(String(result.amount));
        setReason(result.reason);
        setDirection(result.direction);
      }
    }
  }, []);

  const handleClose = () => {
    reset();
    setInput(''); setParsed(null); setPerson(''); setAmount(''); setReason('');
    setDirection('owed_to_me');
    onClose();
  };

  const handleSave = () => {
    const n = parseFloat(amount || '0');
    const p = person.trim();
    if (!p || n <= 0) {
      Alert.alert('Missing info', 'Enter a person name and amount.');
      return;
    }
    if (!accountId) {
      Alert.alert('Pick an account', 'Choose which account this came from or went to.');
      return;
    }
    onAdd(direction, p, n, reason.trim(), accountId);
    handleClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View style={am.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Animated.View style={[am.sheet, { transform: [{ translateY }] }]}>
          <View style={am.handleArea} {...panHandlers}>
            <View style={am.handle} />
          </View>

          <Text style={am.title}>Add Utang</Text>

          {/* Direction */}
          <View style={am.dirRow}>
            <Pressable
              onPress={() => setDirection('owed_to_me')}
              style={[am.dirBtn, direction === 'owed_to_me' && am.dirBtnGreen]}
            >
              <Ionicons name="arrow-down-outline" size={14} color={direction === 'owed_to_me' ? '#fff' : S.textSub} />
              <Text style={[am.dirText, direction === 'owed_to_me' && am.dirTextActive]}>They owe me</Text>
            </Pressable>
            <Pressable
              onPress={() => setDirection('i_owe')}
              style={[am.dirBtn, direction === 'i_owe' && am.dirBtnRed]}
            >
              <Ionicons name="arrow-up-outline" size={14} color={direction === 'i_owe' ? '#fff' : S.textSub} />
              <Text style={[am.dirText, direction === 'i_owe' && am.dirTextActive]}>I owe them</Text>
            </Pressable>
          </View>

          {/* Smart input */}
          <View style={am.inputWrap}>
            <TextInput
              style={am.smartInput}
              placeholder='"utang sa si Jake 500 Jollibee"'
              placeholderTextColor={S.textMuted}
              value={input}
              onChangeText={handleInputChange}
              returnKeyType="done"
              autoCorrect={false}
            />
            {parsed && (
              <View style={am.parsedBadge}>
                <Ionicons name="checkmark-circle" size={13} color={S.green} />
                <Text style={am.parsedText}>
                  {parsed.direction === 'owed_to_me' ? `${parsed.person} owes you` : `You owe ${parsed.person}`}
                  {' '}{fmt(parsed.amount)}{parsed.reason ? ` · ${parsed.reason}` : ''}
                </Text>
              </View>
            )}
          </View>

          {/* Manual fields */}
          <View style={am.manualRow}>
            <TextInput
              style={[am.field, { flex: 2 }]}
              placeholder="Person"
              placeholderTextColor={S.textMuted}
              value={person}
              onChangeText={setPerson}
              autoCorrect={false}
              autoCapitalize="words"
            />
            <View style={am.amountField}>
              <Text style={am.peso}>{symbol}</Text>
              <TextInput
                style={am.amountInput}
                placeholder="0"
                placeholderTextColor={S.textMuted}
                value={amount}
                onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                returnKeyType="done"
              />
            </View>
          </View>

          <TextInput
            style={am.field}
            placeholder="Reason (optional) — Jollibee, palengke..."
            placeholderTextColor={S.textMuted}
            value={reason}
            onChangeText={setReason}
            autoCorrect={false}
          />

          {/* Account picker */}
          <Text style={am.accountLabel}>
            {direction === 'owed_to_me' ? 'Deducted from' : 'Added to'}
          </Text>
          <AccountPicker selectedId={accountId} onSelect={setAccountId} />

          <View style={am.btnRow}>
            <Pressable style={({ pressed }) => [am.cancelBtn, pressed && { opacity: 0.6 }]} onPress={handleClose}>
              <Text style={am.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={({ pressed }) => [am.saveBtn, pressed && { opacity: 0.85 }]} onPress={handleSave}>
              <Text style={am.saveText}>Save</Text>
            </Pressable>
          </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Pay / Partial Payment Modal ──────────────────────────────────────────────

function PayModal({
  debt,
  onClose,
  onPay,
  onSettle,
  onDelete,
}: {
  debt: Debt | null;
  onClose: () => void;
  onPay: (id: string, amount: number) => void;
  onSettle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [payAmount, setPayAmount] = useState('');
  const fmt = useFmt();
  const symbol = useCurrencySymbol();
  const accounts = useAccountStore((s) => s.accounts);
  const [payAccountId, setPayAccountId] = useState('');

  const { translateY, panHandlers, reset } = useDragSheet(onClose);

  useEffect(() => {
    if (debt) {
      const acc = useAccountStore.getState();
      setPayAccountId(debt.accountId ?? acc.getDefault()?.id ?? accounts[0]?.id ?? '');
      // Spring the sheet in from below
      translateY.setValue(400);
      Animated.spring(translateY, { toValue: 0, tension: 65, friction: 12, useNativeDriver: true }).start();
    }
  }, [debt?.id]);

  const handleClose = () => { reset(); setPayAmount(''); onClose(); };

  const handlePay = () => {
    if (!debt) return;
    const n = parseFloat(payAmount || '0');
    if (n <= 0) { Alert.alert('Enter an amount', 'How much was paid?'); return; }
    if (n > debt.remaining) { Alert.alert('Too much', `Max payment is ${fmt(debt.remaining)}.`); return; }
    onPay(debt.id, n);
    const txType = debt.direction === 'owed_to_me' ? 'income' : 'expense';
    saveTransaction({
      rawText: `Payment from ${debt.person}`,
      merchant: debt.person,
      category: 'Transfer',
      amount: n,
      quantity: 1,
      type: txType,
      accountId: payAccountId,
      date: Date.now(),
      status: 'parsed',
      parseTier: 1,
      notes: `Partial payment · ${debt.reason || 'utang'}`,
      color: getCategoryColor('Transfer'),
      affectedBudget: false,
    });
    handleClose();
  };

  const handleFullSettle = () => {
    if (!debt) return;
    onSettle(debt.id);
    const txType = debt.direction === 'owed_to_me' ? 'income' : 'expense';
    saveTransaction({
      rawText: `Settled with ${debt.person}`,
      merchant: debt.person,
      category: 'Transfer',
      amount: debt.remaining,
      quantity: 1,
      type: txType,
      accountId: payAccountId,
      date: Date.now(),
      status: 'parsed',
      parseTier: 1,
      notes: `Full settlement · ${debt.reason || 'utang'}`,
      color: getCategoryColor('Transfer'),
      affectedBudget: false,
    });
    handleClose();
  };

  const handleDelete = () => {
    if (!debt) return;
    Alert.alert('Delete debt?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { onDelete(debt.id); handleClose(); } },
    ]);
  };

  if (!debt) return null;

  const paid    = debt.amount - debt.remaining;
  const paidPct = debt.amount > 0 ? paid / debt.amount : 0;

  return (
    <Modal visible={!!debt} transparent animationType="none" onRequestClose={handleClose}>
      <View style={am.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Animated.View style={[am.sheet, { transform: [{ translateY }] }]}>
          <View style={am.handleArea} {...panHandlers}>
            <View style={am.handle} />
          </View>

          {/* Header */}
          <View style={pm.header}>
            <View style={{ flex: 1 }}>
              <Text style={pm.name}>{debt.person}</Text>
              <Text style={pm.sub}>
                {debt.direction === 'owed_to_me' ? 'Owes you' : 'You owe'}
                {debt.reason ? ` · ${debt.reason}` : ''}
              </Text>
            </View>
            <Pressable onPress={handleDelete} hitSlop={12} style={pm.deleteBtn}>
              <Ionicons name="trash-outline" size={18} color={S.red} />
            </Pressable>
          </View>

          {/* Progress */}
          <View style={pm.progressWrap}>
            <View style={pm.progressRow}>
              <View>
                <Text style={pm.progressLabel}>Remaining</Text>
                <Text style={pm.remaining}>{fmt(debt.remaining)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={pm.progressLabel}>of {fmt(debt.amount)}</Text>
                {paid > 0 && <Text style={pm.paidLabel}>{fmt(paid)} paid</Text>}
              </View>
            </View>
            <View style={pm.bar}>
              <View style={[pm.barFill, { width: `${paidPct * 100}%` as any }]} />
            </View>
          </View>

          {/* Amount input */}
          <View style={pm.amountRow}>
            <Text style={am.peso}>{symbol}</Text>
            <TextInput
              style={pm.amountIn}
              placeholder="Amount paid"
              placeholderTextColor={S.textMuted}
              value={payAmount}
              onChangeText={(t) => setPayAmount(t.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
          </View>

          {/* Account */}
          <Text style={am.accountLabel}>
            {debt.direction === 'owed_to_me' ? 'Received into' : 'Paid from'}
          </Text>
          <AccountPicker selectedId={payAccountId} onSelect={setPayAccountId} />

          {/* Actions */}
          <View style={am.btnRow}>
            <Pressable style={({ pressed }) => [am.cancelBtn, pressed && { opacity: 0.6 }]} onPress={handleClose}>
              <Text style={am.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={({ pressed }) => [am.saveBtn, pressed && { opacity: 0.85 }]} onPress={handlePay}>
              <Text style={am.saveText}>Record Payment</Text>
            </Pressable>
          </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Debt Row ─────────────────────────────────────────────────────────────────

function DebtRow({ debt, onPress }: { debt: Debt; onPress: () => void }) {
  const fmt = useFmt();
  const isOwedToMe = debt.direction === 'owed_to_me';
  const paidPct    = debt.amount > 0 ? (debt.amount - debt.remaining) / debt.amount : 0;
  const accName    = useAccountStore((s) => s.accounts).find((a) => a.id === debt.accountId)?.name;

  return (
    <Pressable
      style={({ pressed }) => [dr.row, pressed && { backgroundColor: '#F9F8F6' }, debt.settled && dr.settled]}
      onPress={debt.settled ? undefined : onPress}
    >
      <View style={[dr.dirDot, { backgroundColor: isOwedToMe ? S.green : S.red }]} />
      <View style={dr.info}>
        <View style={dr.topRow}>
          <Text style={[dr.person, debt.settled && { color: S.textMuted }]}>{debt.person}</Text>
          {debt.settled
            ? <Text style={dr.settledBadge}>Settled</Text>
            : paidPct > 0 && <Text style={dr.partialBadge}>{Math.round(paidPct * 100)}% paid</Text>
          }
        </View>
        <Text style={dr.meta}>
          {isOwedToMe ? 'Owes you' : 'You owe'}
          {debt.reason ? ` · ${debt.reason}` : ''}
          {accName ? ` · ${accName}` : ''}
          {' · '}{timeAgo(debt.date)}
        </Text>
      </View>
      <View style={dr.amountCol}>
        <Text style={[dr.amount, debt.settled && { color: S.textMuted }]}>
          {fmt(debt.remaining)}
        </Text>
        {!debt.settled && paidPct > 0 && (
          <Text style={dr.strikethrough}>{fmt(debt.amount)}</Text>
        )}
      </View>
      {!debt.settled && <Ionicons name="chevron-forward" size={14} color={S.textMuted} />}
    </Pressable>
  );
}

const dr = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 18, paddingVertical: 14, gap: 12,
    backgroundColor: S.bgSurface,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: S.border,
  },
  settled:     { opacity: 0.45 },
  dirDot:      { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  info:        { flex: 1, gap: 2 },
  topRow:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  person:      { fontSize: 15, fontWeight: '600', color: S.text },
  meta:        { fontSize: 12, color: S.textSub },
  settledBadge: {
    fontSize: 10, fontWeight: '600', color: S.green,
    backgroundColor: S.greenSoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
  },
  partialBadge: {
    fontSize: 10, fontWeight: '600', color: S.amber,
    backgroundColor: S.amberSoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
  },
  amountCol:    { alignItems: 'flex-end', gap: 2 },
  amount:       { fontSize: 15, fontWeight: '700', color: S.text, letterSpacing: -0.2 },
  strikethrough: { fontSize: 11, color: S.textMuted, textDecorationLine: 'line-through' },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function DebtsScreen() {
  const insets = useSafeAreaInsets();
  const fmt = useFmt();
  const [tab, setTab]               = useState<'active' | 'settled'>('active');
  const [addVisible, setAddVisible] = useState(false);
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);

  const debts            = useDebtStore((s) => s.debts);
  const addDebt          = useDebtStore((s) => s.addDebt);
  const payDebt          = useDebtStore((s) => s.payDebt);
  const settleDebt       = useDebtStore((s) => s.settleDebt);
  const deleteDebt       = useDebtStore((s) => s.deleteDebt);
  const getTotalOwedToMe = useDebtStore((s) => s.getTotalOwedToMe);
  const getTotalIOwe     = useDebtStore((s) => s.getTotalIOwe);

  const owedToMe = getTotalOwedToMe();
  const iOwe     = getTotalIOwe();
  const net      = owedToMe - iOwe;

  const active  = debts.filter((d) => !d.settled);
  const settled = debts.filter((d) => d.settled);
  const list    = tab === 'active' ? active : settled;

  const handleAdd = useCallback((
    direction: DebtDirection, person: string, amount: number, reason: string, accountId: string,
  ) => {
    addDebt({ direction, person, amount, reason, date: Date.now(), accountId });
    saveTransaction({
      rawText: `Utang ${direction === 'owed_to_me' ? 'sa si' : 'ko kay'} ${person}${reason ? ` (${reason})` : ''}`,
      merchant: person,
      category: 'Transfer',
      amount,
      quantity: 1,
      type: direction === 'i_owe' ? 'income' : 'expense',
      accountId,
      date: Date.now(),
      status: 'parsed',
      parseTier: 1,
      notes: reason,
      color: getCategoryColor('Transfer'),
      affectedBudget: false,
    });
  }, [addDebt]);

  return (
    <View style={[sc.root, { paddingTop: insets.top }]}>
      <View style={sc.nav}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={sc.backBtn}>
          <Ionicons name="chevron-back" size={22} color={S.text} />
        </Pressable>
        <Text style={sc.navTitle}>Utang Tracker</Text>
        <Pressable onPress={() => setAddVisible(true)} style={sc.addBtn}>
          <Ionicons name="add" size={24} color={S.orange} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Balance card */}
        <View style={sc.balanceCard}>
          <View style={sc.balRow}>
            <View style={sc.balItem}>
              <Text style={sc.balLabel}>They owe you</Text>
              <Text style={sc.balAmount}>{fmt(owedToMe)}</Text>
            </View>
            <View style={sc.balDivider} />
            <View style={sc.balItem}>
              <Text style={sc.balLabel}>You owe</Text>
              <Text style={[sc.balAmount, { opacity: 0.75 }]}>{fmt(iOwe)}</Text>
            </View>
          </View>
          <View style={sc.netRow}>
            <Text style={sc.netLabel}>Net balance</Text>
            <Text style={sc.netAmount}>{net >= 0 ? '+' : '−'}{fmt(Math.abs(net))}</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={sc.tabs}>
          {(['active', 'settled'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[sc.tab, tab === t && sc.tabActive]}>
              <Text style={[sc.tabText, tab === t && sc.tabTextActive]}>
                {t === 'active' ? `Active (${active.length})` : `Settled (${settled.length})`}
              </Text>
            </Pressable>
          ))}
        </View>

        {list.length === 0 ? (
          <View style={sc.empty}>
            <Ionicons name="receipt-outline" size={32} color={S.textMuted} />
            <Text style={sc.emptyTitle}>
              {tab === 'active' ? 'No active debts' : 'No settled debts yet'}
            </Text>
            <Text style={sc.emptySub}>
              {tab === 'active' ? 'Tap + to log an utang.' : 'Tap a debt to record payments.'}
            </Text>
          </View>
        ) : (
          <View style={sc.list}>
            {list.map((debt) => (
              <DebtRow key={debt.id} debt={debt} onPress={() => setPayingDebt(debt)} />
            ))}
          </View>
        )}

        <View style={{ height: insets.bottom + 100 }} />
      </ScrollView>

      <Pressable style={[sc.fab, { bottom: insets.bottom + 24 }]} onPress={() => setAddVisible(true)}>
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </Pressable>

      <AddDebtModal visible={addVisible} onClose={() => setAddVisible(false)} onAdd={handleAdd} />

      <PayModal
        debt={payingDebt}
        onClose={() => setPayingDebt(null)}
        onPay={payDebt}
        onSettle={settleDebt}
        onDelete={deleteDebt}
      />
    </View>
  );
}

// ─── Screen styles ────────────────────────────────────────────────────────────

const sc = StyleSheet.create({
  root: { flex: 1, backgroundColor: S.bgPage },
  nav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  addBtn:  { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  navTitle: { fontSize: 17, fontWeight: '700', color: S.text, letterSpacing: -0.3 },

  balanceCard: {
    backgroundColor: S.bgDark, marginHorizontal: 20, borderRadius: S.radiusXl,
    padding: 20, gap: 14, marginBottom: 12,
  },
  balRow:    { flexDirection: 'row', gap: 16 },
  balItem:   { flex: 1, gap: 4 },
  balLabel:  { fontSize: 12, color: 'rgba(255,255,255,0.55)', fontWeight: '500' },
  balAmount: { fontSize: 26, fontWeight: '800', color: '#FFFFFF', letterSpacing: -1 },
  balDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.18)', alignSelf: 'stretch' },
  netRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)', paddingTop: 14,
  },
  netLabel:  { fontSize: 13, color: 'rgba(255,255,255,0.55)', fontWeight: '500' },
  netAmount: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },

  tabs: {
    flexDirection: 'row', marginHorizontal: 20, marginBottom: 8,
    backgroundColor: S.bgSurface, borderRadius: S.radiusMd, padding: 3,
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border,
  },
  tab:           { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: S.radiusSm - 2 },
  tabActive:     { backgroundColor: S.bgPage },
  tabText:       { fontSize: 13, fontWeight: '500', color: S.textSub },
  tabTextActive: { color: S.text, fontWeight: '600' },

  list: {
    marginHorizontal: 20, backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg, overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth, borderColor: S.border,
  },
  empty: { alignItems: 'center', paddingVertical: 56, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: S.text },
  emptySub:   { fontSize: 13, color: S.textMuted, textAlign: 'center' },

  fab: {
    position: 'absolute', right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: S.orange, alignItems: 'center', justifyContent: 'center',
    elevation: 8, shadowColor: S.orange,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 12,
  },
});

// ─── Shared modal styles ──────────────────────────────────────────────────────

const am = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: S.bgSurface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingBottom: 36, gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08, shadowRadius: 20, elevation: 24,
  },
  handleArea: {
    alignItems: 'center', paddingTop: 10, paddingBottom: 4,
    marginHorizontal: -20,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: S.border,
  },
  title:        { fontSize: 22, fontWeight: '700', color: S.text, letterSpacing: -0.5 },
  accountLabel: { fontSize: 13, fontWeight: '600', color: S.text, marginBottom: -4 },

  dirRow: { flexDirection: 'row', gap: 8 },
  dirBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 11, borderRadius: S.radiusMd, borderWidth: 1, borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  dirBtnGreen:  { backgroundColor: S.green, borderColor: S.green },
  dirBtnRed:    { backgroundColor: S.red,   borderColor: S.red },
  dirText:      { fontSize: 13, fontWeight: '600', color: S.textSub },
  dirTextActive: { color: '#FFFFFF' },

  inputWrap: {
    backgroundColor: S.bgPage, borderRadius: S.radiusMd, borderWidth: 1,
    borderColor: S.border, paddingHorizontal: 14, paddingVertical: 4, gap: 4,
  },
  smartInput:  { fontSize: 15, color: S.text, paddingVertical: 10 },
  parsedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 8 },
  parsedText:  { fontSize: 12, color: S.green, fontWeight: '500', flex: 1 },

  manualRow: { flexDirection: 'row', gap: 8 },
  field: {
    backgroundColor: S.bgPage, borderRadius: S.radiusMd, borderWidth: 1,
    borderColor: S.border, paddingHorizontal: 14, paddingVertical: 13,
    fontSize: 15, color: S.text,
  },
  amountField: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: S.bgPage, borderRadius: S.radiusMd, borderWidth: 1,
    borderColor: S.border, paddingLeft: 12, paddingRight: 8,
  },
  peso:        { fontSize: 16, fontWeight: '700', color: S.textSub, marginRight: 2 },
  amountInput: { flex: 1, fontSize: 18, fontWeight: '700', color: S.text, paddingVertical: 13 },

  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1, paddingVertical: 16, borderRadius: S.radiusPill, alignItems: 'center',
    borderWidth: 1, borderColor: S.border, backgroundColor: S.bgPage,
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: S.textSub },
  saveBtn:    { flex: 2, paddingVertical: 16, borderRadius: S.radiusPill, alignItems: 'center', backgroundColor: S.orange },
  saveText:   { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});

// ─── Pay modal styles ─────────────────────────────────────────────────────────

const pm = StyleSheet.create({
  header:    { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  name:      { fontSize: 20, fontWeight: '700', color: S.text, letterSpacing: -0.4 },
  sub:       { fontSize: 13, color: S.textSub, marginTop: 2 },
  deleteBtn: { padding: 4 },

  progressWrap: {
    backgroundColor: S.bgPage, borderRadius: S.radiusMd, borderWidth: 1,
    borderColor: S.border, padding: 14, gap: 8,
  },
  progressRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  progressLabel: { fontSize: 11, color: S.textMuted, fontWeight: '500', marginBottom: 2 },
  remaining:     { fontSize: 24, fontWeight: '800', color: S.text, letterSpacing: -1 },
  paidLabel:     { fontSize: 11, color: S.green, fontWeight: '500' },
  bar:           { height: 5, backgroundColor: S.border, borderRadius: 3, overflow: 'hidden' },
  barFill:       { height: '100%', backgroundColor: S.green, borderRadius: 3 },

  amountRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: S.bgPage, borderRadius: S.radiusMd, borderWidth: 1,
    borderColor: S.border, paddingLeft: 12, paddingRight: 8,
  },
  amountIn: { flex: 1, fontSize: 22, fontWeight: '700', color: S.text, paddingVertical: 14 },
});
