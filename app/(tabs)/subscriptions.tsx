import React, { useState, useEffect, useCallback } from 'react';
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
  Dimensions,
  Animated as RNAnimated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useSwipeDismiss } from '@/hooks/use-swipe-dismiss';
import { S } from '@/constants/theme';
import { useSubscriptionStore } from '@/stores/subscription-store';
import type { Subscription, Frequency } from '@/types';

// ─── Constants ────────────────────────────────────────────────────────────────

const COLOR_OPTIONS = [S.dotRed, S.dotBlue, S.dotGreen, S.dotAmber, S.dotPurple, '#888888'];
const FREQ_OPTIONS: Frequency[] = ['Monthly', 'Weekly', 'Yearly'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

const isActive = (s: Subscription) => s.status === 'active';

function monthlyAmount(sub: Subscription): number {
  if (sub.frequency === 'Weekly') return sub.amount * 4.33;
  if (sub.frequency === 'Yearly') return sub.amount / 12;
  return sub.amount;
}

// ─── Calendar Picker ──────────────────────────────────────────────────────────

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function CalendarPicker({ selected, onChange }: { selected: Date | null; onChange: (d: Date) => void }) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(selected?.getFullYear() ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(selected?.getMonth() ?? today.getMonth());

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const isSelected = (day: number) =>
    selected !== null &&
    selected.getFullYear() === viewYear &&
    selected.getMonth() === viewMonth &&
    selected.getDate() === day;

  const isToday = (day: number) =>
    today.getFullYear() === viewYear &&
    today.getMonth() === viewMonth &&
    today.getDate() === day;

  return (
    <View style={cal.wrap}>
      <View style={cal.nav}>
        <Pressable onPress={prevMonth} hitSlop={12} style={cal.navBtn}>
          <Text style={cal.navArrow}>‹</Text>
        </Pressable>
        <Text style={cal.monthLabel}>{MONTHS[viewMonth]} {viewYear}</Text>
        <Pressable onPress={nextMonth} hitSlop={12} style={cal.navBtn}>
          <Text style={cal.navArrow}>›</Text>
        </Pressable>
      </View>

      <View style={cal.row}>
        {DAYS.map(d => (
          <View key={d} style={cal.cell}>
            <Text style={cal.dayHeader}>{d}</Text>
          </View>
        ))}
      </View>

      {Array.from({ length: cells.length / 7 }, (_, row) => (
        <View key={row} style={cal.row}>
          {cells.slice(row * 7, row * 7 + 7).map((day, col) => (
            <Pressable
              key={col}
              style={cal.cell}
              onPress={() => day && onChange(new Date(viewYear, viewMonth, day))}
              disabled={!day}
            >
              {day ? (
                <View style={[cal.dayWrap, isSelected(day) && cal.daySelected, isToday(day) && !isSelected(day) && cal.dayToday]}>
                  <Text style={[cal.dayText, isSelected(day) && cal.dayTextSelected, isToday(day) && !isSelected(day) && cal.dayTextToday]}>
                    {day}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

// ─── Custom Toggle ────────────────────────────────────────────────────────────

const TRACK_W = 44;
const TRACK_H = 26;
const THUMB_SIZE = 22;
const THUMB_ON = TRACK_W - THUMB_SIZE - 2;
const THUMB_OFF = 2;

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const offset = useSharedValue(value ? THUMB_ON : THUMB_OFF);

  useEffect(() => {
    offset.value = withSpring(value ? THUMB_ON : THUMB_OFF, {
      damping: 16,
      stiffness: 320,
    });
  }, [value]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));

  return (
    <Pressable
      onPress={() => onChange(!value)}
      hitSlop={8}
      style={[styles.track, { backgroundColor: value ? S.orange : S.border }]}
    >
      <Animated.View style={[styles.thumb, thumbStyle]} />
    </Pressable>
  );
}

// ─── Add Subscription Sheet ───────────────────────────────────────────────────

function AddSubSheet({
  visible,
  onClose,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (sub: Omit<Subscription, 'id'>) => void;
}) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('Monthly');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [color, setColor] = useState(S.dotBlue);

  const reset = () => {
    setName('');
    setAmount('');
    setFrequency('Monthly');
    setStartDate(null);
    setColor(S.dotBlue);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const canSave = name.trim().length > 0 && parseFloat(amount) > 0;
  const { translateY, panHandlers } = useSwipeDismiss(handleClose);

  const handleSave = useCallback(() => {
    if (!canSave) return;
    const due = startDate
      ? startDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
      : 'TBD';
    onAdd({
      name: name.trim(),
      amount: parseFloat(amount),
      frequency,
      dueDate: due,
      nextDue: startDate ? startDate.getTime() : Date.now(),
      color,
      status: 'active',
      autoDetected: false,
    });
    reset();
    onClose();
  }, [name, amount, frequency, startDate, color, canSave]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={sh.kvWrap}>
          <RNAnimated.View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28), transform: [{ translateY }] }]}>
            <View style={sh.handleWrap} {...panHandlers}>
              <View style={sh.handle} />
            </View>

            <View style={sh.titleRow}>
              <Text style={sh.title}>Add Subscription</Text>
              <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
                <Text style={sh.closeBtnText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={sh.scrollContent}
            >
              <Text style={sh.fieldLabel}>SERVICE NAME</Text>
              <TextInput
                style={sh.input}
                placeholder="Netflix, Spotify, iCloud..."
                placeholderTextColor={S.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
                returnKeyType="next"
              />

              <Text style={sh.fieldLabel}>AMOUNT (₱)</Text>
              <TextInput
                style={sh.input}
                placeholder="0"
                placeholderTextColor={S.textMuted}
                value={amount}
                onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                returnKeyType="done"
              />

              <Text style={sh.fieldLabel}>FREQUENCY</Text>
              <View style={sh.segRow}>
                {FREQ_OPTIONS.map((f) => (
                  <Pressable
                    key={f}
                    onPress={() => setFrequency(f)}
                    style={[sh.seg, frequency === f && sh.segActive]}
                  >
                    <Text style={[sh.segText, frequency === f && sh.segTextActive]}>{f}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={sh.fieldLabel}>START DATE</Text>
              <CalendarPicker selected={startDate} onChange={setStartDate} />

              <Text style={sh.fieldLabel}>COLOR</Text>
              <View style={sh.colorRow}>
                {COLOR_OPTIONS.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    style={[sh.colorDot, { backgroundColor: c }, color === c && sh.colorDotSelected]}
                  >
                    {color === c && <Text style={sh.colorCheck}>✓</Text>}
                  </Pressable>
                ))}
              </View>

              <Pressable
                style={[sh.cta, !canSave && sh.ctaDisabled]}
                onPress={handleSave}
                disabled={!canSave}
              >
                <Text style={[sh.ctaText, !canSave && sh.ctaTextDisabled]}>
                  Add Subscription
                </Text>
              </Pressable>
            </ScrollView>
          </RNAnimated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Subscription Detail Sheet ────────────────────────────────────────────────

function SubDetailSheet({
  sub,
  visible,
  onClose,
  onDelete,
  onToggle,
  onEdit,
}: {
  sub: Subscription | null;
  visible: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, val: boolean) => void;
  onEdit: (id: string, updates: Partial<Subscription>) => void;
}) {
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editFreq, setEditFreq] = useState<Frequency>('Monthly');
  const [editColor, setEditColor] = useState(S.dotBlue);

  React.useEffect(() => {
    if (sub) {
      setEditName(sub.name);
      setEditAmount(String(sub.amount));
      setEditFreq(sub.frequency);
      setEditColor(sub.color);
      setEditing(false);
    }
  }, [sub?.id]);

  const handleClose = () => {
    setEditing(false);
    onClose();
  };

  const { translateY, panHandlers: detailPanHandlers } = useSwipeDismiss(handleClose);

  if (!sub) return null;

  const active = isActive(sub);
  const initial = sub.name.charAt(0).toUpperCase();
  const canSave = editName.trim().length > 0 && parseFloat(editAmount) > 0;

  const handleSave = () => {
    if (!canSave) return;
    onEdit(sub.id, {
      name: editName.trim(),
      amount: parseFloat(editAmount),
      frequency: editFreq,
      color: editColor,
    });
    setEditing(false);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={sh.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={sh.kvWrap}>
          <RNAnimated.View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28), transform: [{ translateY }] }]}>
            <View style={sh.handleWrap} {...detailPanHandlers}>
              <View style={sh.handle} />
            </View>

            <View style={sh.titleRow}>
              <Text style={sh.title}>{editing ? 'Edit Subscription' : sub.name}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {!editing && (
                  <Pressable
                    onPress={() => setEditing(true)}
                    style={[sh.closeBtn, { backgroundColor: S.orangeSoft }]}
                    hitSlop={14}
                  >
                    <Ionicons name="pencil" size={13} color={S.orange} />
                  </Pressable>
                )}
                <Pressable onPress={handleClose} style={sh.closeBtn} hitSlop={14}>
                  <Text style={sh.closeBtnText}>✕</Text>
                </Pressable>
              </View>
            </View>

            {editing ? (
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={sh.scrollContent}
              >
                <Text style={sh.fieldLabel}>SERVICE NAME</Text>
                <TextInput
                  style={sh.input}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Netflix, Spotify..."
                  placeholderTextColor={S.textMuted}
                  autoFocus
                />

                <Text style={sh.fieldLabel}>AMOUNT (₱)</Text>
                <TextInput
                  style={sh.input}
                  value={editAmount}
                  onChangeText={(t) => setEditAmount(t.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={S.textMuted}
                  returnKeyType="done"
                />

                <Text style={sh.fieldLabel}>FREQUENCY</Text>
                <View style={sh.segRow}>
                  {FREQ_OPTIONS.map((f) => (
                    <Pressable
                      key={f}
                      onPress={() => setEditFreq(f)}
                      style={[sh.seg, editFreq === f && sh.segActive]}
                    >
                      <Text style={[sh.segText, editFreq === f && sh.segTextActive]}>{f}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={sh.fieldLabel}>COLOR</Text>
                <View style={sh.colorRow}>
                  {COLOR_OPTIONS.map((c) => (
                    <Pressable
                      key={c}
                      onPress={() => setEditColor(c)}
                      style={[sh.colorDot, { backgroundColor: c }, editColor === c && sh.colorDotSelected]}
                    >
                      {editColor === c && <Text style={sh.colorCheck}>✓</Text>}
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  style={[sh.cta, !canSave && sh.ctaDisabled]}
                  onPress={handleSave}
                  disabled={!canSave}
                >
                  <Text style={[sh.ctaText, !canSave && sh.ctaTextDisabled]}>Save changes</Text>
                </Pressable>
                <Pressable onPress={() => setEditing(false)} style={det.cancelEditBtn}>
                  <Text style={det.cancelEditText}>Cancel</Text>
                </Pressable>
              </ScrollView>
            ) : (
              <>
                <View style={[det.serviceCard, { backgroundColor: sub.color + '12' }]}>
                  <View style={[det.serviceIconLg, { backgroundColor: sub.color + '22' }]}>
                    <Text style={[det.serviceInitialLg, { color: sub.color }]}>{initial}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={det.serviceName}>{sub.name}</Text>
                    <Text style={det.serviceMeta}>{sub.frequency} · Due {sub.dueDate}</Text>
                  </View>
                  <Toggle value={active} onChange={(val) => onToggle(sub.id, val)} />
                </View>

                <View style={det.amountCard}>
                  <Text style={det.amountLabel}>MONTHLY COST</Text>
                  <Text style={det.amountValue}>{fmt(Math.round(monthlyAmount(sub)))}</Text>
                  <Text style={det.amountYearly}>{fmt(Math.round(monthlyAmount(sub) * 12))} per year</Text>
                </View>

                <View style={det.statusRow}>
                  <View style={[det.statusDot, { backgroundColor: active ? S.dotGreen : S.border }]} />
                  <Text style={det.statusText}>{active ? 'Active' : 'Paused'}</Text>
                </View>

                <Pressable
                  style={det.deleteBtn}
                  onPress={() => { onDelete(sub.id); handleClose(); }}
                >
                  <Text style={det.deleteBtnText}>Remove Subscription</Text>
                </Pressable>
              </>
            )}
          </RNAnimated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard({ subs }: { subs: Subscription[] }) {
  const activeSubs = subs.filter(isActive);
  const total = activeSubs.reduce((sum, s) => sum + monthlyAmount(s), 0);
  const paused = subs.length - activeSubs.length;

  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroLabel}>Monthly total</Text>
      <Text style={styles.heroAmount}>{fmt(Math.round(total))}</Text>
      <View style={styles.heroFooterRow}>
        <View style={styles.heroPill}>
          <Text style={styles.heroPillText}>{activeSubs.length} active</Text>
        </View>
        {paused > 0 && (
          <View style={[styles.heroPill, styles.heroPillMuted]}>
            <Text style={[styles.heroPillText, styles.heroPillTextMuted]}>{paused} paused</Text>
          </View>
        )}
        <Text style={styles.heroYearly}>{fmt(Math.round(total * 12))}/yr</Text>
      </View>
    </View>
  );
}

function InsightCard({ subs }: { subs: Subscription[] }) {
  const paused = subs.filter((s) => !isActive(s));
  if (paused.length === 0) return null;

  const sub = paused[0];
  return (
    <View style={styles.insightCard}>
      <Text style={styles.insightLabel}>{sub.name} is paused · due {sub.dueDate}.</Text>
      <Text style={styles.insightBody}>Consider cancelling if you're no longer using it.</Text>
    </View>
  );
}

function SubRow({
  sub,
  onToggle,
  onPress,
  isLast,
}: {
  sub: Subscription;
  onToggle: (id: string, val: boolean) => void;
  onPress: (sub: Subscription) => void;
  isLast: boolean;
}) {
  const active = isActive(sub);
  return (
    <Pressable
      style={({ pressed }) => [
        styles.subRow,
        !isLast && styles.subRowBorder,
        !active && styles.subRowPaused,
        pressed && { opacity: 0.7 },
      ]}
      onPress={() => onPress(sub)}
    >
      <View style={[styles.subDot, { backgroundColor: sub.color }]} />

      <View style={styles.subInfo}>
        <Text style={styles.subName}>{sub.name}</Text>
        <Text style={styles.subMeta}>
          {sub.frequency} · Due {sub.dueDate}
        </Text>
      </View>

      <View style={styles.subRight}>
        <Text style={styles.subAmount}>{fmt(sub.amount)}</Text>
        <Toggle value={active} onChange={(val) => onToggle(sub.id, val)} />
      </View>
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

function SubscriptionsScreenInner() {
  const insets = useSafeAreaInsets();
  const subs              = useSubscriptionStore((s) => s.subscriptions);
  const addSubscription   = useSubscriptionStore((s) => s.addSubscription);
  const deleteSubscription = useSubscriptionStore((s) => s.deleteSubscription);
  const updateSubscription = useSubscriptionStore((s) => s.updateSubscription);

  const [addVisible, setAddVisible] = useState(false);
  const [detailSub, setDetailSub]   = useState<Subscription | null>(null);

  const handleToggle = (id: string, val: boolean) => {
    updateSubscription(id, { status: val ? 'active' : 'paused' });
  };

  const handleAdd = (sub: Omit<Subscription, 'id'>) => {
    addSubscription(sub);
  };

  const handleDelete = (id: string) => {
    deleteSubscription(id);
  };

  const handleEdit = (id: string, updates: Partial<Subscription>) => {
    updateSubscription(id, updates);
  };

  const handleRowPress = (sub: Subscription) => {
    setDetailSub(sub);
  };

  // Keep detailSub in sync when store updates (e.g. toggle from detail sheet)
  useEffect(() => {
    if (detailSub) {
      const updated = subs.find((s) => s.id === detailSub.id);
      if (updated) setDetailSub(updated);
      else setDetailSub(null);
    }
  }, [subs]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Subscriptions</Text>
        <Pressable style={styles.addBtn} onPress={() => setAddVisible(true)}>
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <HeroCard subs={subs} />
        <InsightCard subs={subs} />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All subscriptions</Text>
        </View>

        {subs.length > 0 && (
          <View style={styles.subList}>
            {subs.map((sub, idx) => (
              <SubRow
                key={sub.id}
                sub={sub}
                onToggle={handleToggle}
                onPress={handleRowPress}
                isLast={idx === subs.length - 1}
              />
            ))}
          </View>
        )}

        <Pressable
          style={({ pressed }) => [styles.addSubCard, { opacity: pressed ? 0.6 : 1 }]}
          onPress={() => setAddVisible(true)}
        >
          <Ionicons name="add" size={22} color={S.textMuted} />
          <Text style={styles.addSubCardLabel}>Add subscription</Text>
        </Pressable>
      </ScrollView>

      <AddSubSheet
        visible={addVisible}
        onClose={() => setAddVisible(false)}
        onAdd={handleAdd}
      />

      <SubDetailSheet
        sub={detailSub}
        visible={detailSub !== null}
        onClose={() => setDetailSub(null)}
        onDelete={handleDelete}
        onToggle={handleToggle}
        onEdit={handleEdit}
      />
    </View>
  );
}

// ─── Shared sheet styles ──────────────────────────────────────────────────────

const sh = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  kvWrap: {
    width: '100%',
  },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '92%',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 28,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 4,
  },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: S.border,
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
  input: {
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    color: S.text,
    fontWeight: '400',
  },
  segRow: {
    flexDirection: 'row',
    gap: 8,
  },
  seg: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgPage,
    alignItems: 'center',
  },
  segActive: {
    backgroundColor: S.orange,
    borderColor: S.orange,
  },
  segText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  segTextActive: {
    color: '#FFFFFF',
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

// ─── Calendar styles ──────────────────────────────────────────────────────────

const CAL_CELL = Math.floor((Dimensions.get('window').width - 40 - 40) / 7);

const cal = StyleSheet.create({
  wrap: {
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  navBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navArrow: {
    fontSize: 22,
    color: S.textSub,
    fontWeight: '300',
    lineHeight: 26,
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    width: CAL_CELL,
    height: CAL_CELL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayHeader: {
    fontSize: 11,
    fontWeight: '600',
    color: S.textMuted,
    letterSpacing: 0.3,
  },
  dayWrap: {
    width: CAL_CELL - 4,
    height: CAL_CELL - 4,
    borderRadius: (CAL_CELL - 4) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: { backgroundColor: S.orange },
  dayToday: { backgroundColor: S.orangeSoft },
  dayText: {
    fontSize: 13,
    fontWeight: '500',
    color: S.text,
  },
  dayTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  dayTextToday: { color: S.orange, fontWeight: '700' },
});

// ─── Detail sheet styles ──────────────────────────────────────────────────────

const det = StyleSheet.create({
  serviceCard: {
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  serviceIconLg: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  serviceInitialLg: {
    fontSize: 22,
    fontWeight: '700',
  },
  serviceName: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
    marginBottom: 3,
  },
  serviceMeta: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
  },
  amountCard: {
    backgroundColor: S.bgDark,
    borderRadius: 16,
    padding: 18,
    gap: 4,
  },
  amountLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  amountValue: {
    fontSize: 34,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1,
    lineHeight: 38,
  },
  amountYearly: {
    fontSize: 13,
    color: S.textOnDarkSub,
    fontWeight: '400',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 14,
    color: S.textSub,
    fontWeight: '500',
  },
  deleteBtn: {
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    marginTop: 4,
  },
  deleteBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#DC2626',
  },
  cancelEditBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelEditText: {
    fontSize: 14,
    fontWeight: '500',
    color: S.textMuted,
  },
});

// ─── Main styles ──────────────────────────────────────────────────────────────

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
  content: {
    paddingHorizontal: 20,
    gap: 10,
  },

  // ── Hero ──────────────────────────────────────────────────────────────────
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 22,
    gap: 12,
  },
  heroLabel: {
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
  heroFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: -2,
  },
  heroPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroPillMuted: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  heroPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
  },
  heroPillTextMuted: {
    color: 'rgba(255,255,255,0.4)',
  },
  heroYearly: {
    marginLeft: 'auto',
    fontSize: 13,
    fontWeight: '500',
    color: S.textOnDarkSub,
  },

  // ── Insight ────────────────────────────────────────────────────────────────
  insightCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 4,
  },
  insightLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: S.text,
    lineHeight: 21,
  },
  insightBody: {
    fontSize: 13,
    fontWeight: '400',
    color: S.textSub,
    lineHeight: 19,
  },

  // ── Section header ────────────────────────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Sub list ──────────────────────────────────────────────────────────────
  subList: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 15,
    gap: 12,
  },
  subRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  subRowPaused: {
    opacity: 0.4,
  },
  subDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  subInfo: {
    flex: 1,
    gap: 3,
  },
  subName: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.1,
  },
  subMeta: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  subRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  subAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },

  // ── Add subscription card ─────────────────────────────────────────────────
  addSubCard: {
    borderRadius: S.radiusXl,
    minHeight: 80,
    borderWidth: 1.5,
    borderColor: S.border,
    borderStyle: 'dashed',
    backgroundColor: S.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  addSubCardLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: S.textMuted,
  },

  // ── Toggle ────────────────────────────────────────────────────────────────
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
});

export default function SubscriptionsScreen() {
  return <SubscriptionsScreenInner />;
}
