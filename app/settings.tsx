import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Switch,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Animated,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useSwipeDismiss } from '@/hooks/use-swipe-dismiss';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { S } from '@/constants/theme';
import { useUserStore } from '@/stores/user-store';
import { useBudgetStore } from '@/stores/budget-store';
import { useTransactionStore } from '@/stores/transaction-store';
import { useAccountStore } from '@/stores/account-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useDebtStore } from '@/stores/debt-store';
import { useFmt, useCurrencySymbol } from '@/lib/utils/currency';
import { CATEGORIES, useAllCategories } from '@/constants/categories';
import { useCategoryStore } from '@/stores/category-store';
import { requestNotificationPermissions } from '@/lib/notifications/permissions';
import { scheduleAllNotifications, cancelAllNotifications } from '@/lib/notifications/triggers';
import { getRemainingCalls, getResetTime } from '@/lib/ai/rate-limiter';
import type { BudgetPeriod, Currency } from '@/types';

const PERIOD_OPTIONS: BudgetPeriod[] = ['Daily', 'Weekly', 'Monthly'];

// ─── Types ────────────────────────────────────────────────────────────────────

type Plan = 'free' | 'pro';

// ─── Mock user state ──────────────────────────────────────────────────────────

const CURRENCY_OPTIONS: Currency[] = ['PHP', 'USD', 'SGD', 'JPY', 'EUR'];

// ─── Small primitives ─────────────────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

function RowItem({
  icon,
  label,
  value,
  chevron,
  last,
  destructive,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  chevron?: boolean;
  last?: boolean;
  destructive?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && onPress && { backgroundColor: '#F9F8F6' }]}
    >
      <Ionicons name={icon} size={18} color={destructive ? S.red : S.textSub} style={styles.rowIcon} />
      <Text style={[styles.rowLabel, destructive && { color: S.red }]}>{label}</Text>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        {chevron ? <Ionicons name="chevron-forward" size={15} color={S.textMuted} /> : null}
      </View>
    </Pressable>
  );
}

function RowToggle({
  icon,
  label,
  value,
  onChange,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Ionicons name={icon} size={18} color={S.textSub} style={styles.rowIcon} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: S.border, true: S.orange }}
        thumbColor={S.bgSurface}
        ios_backgroundColor={S.border}
      />
    </View>
  );
}

// ─── AI Usage Row ─────────────────────────────────────────────────────────────

const AI_LIMITS = { parse: 30, insights: 10, voice: 20, scan: 10, forecast: 3 } as const;
type AiType = keyof typeof AI_LIMITS;

function AiUsageRow({ icon, label, type, remaining, last }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  type: AiType;
  remaining: number;
  last?: boolean;
}) {
  const total    = AI_LIMITS[type];
  const used     = total - remaining;
  const pct      = Math.min(1, used / total);
  const barColor = pct >= 0.9 ? S.red : pct >= 0.65 ? S.amber : S.green;

  return (
    <View style={[aiRow.wrap, !last && aiRow.border]}>
      <Ionicons name={icon} size={14} color={S.textSub} />
      <Text style={aiRow.label}>{label}</Text>
      <View style={aiRow.bar}>
        <View style={[aiRow.barFill, { width: `${pct * 100}%` as any, backgroundColor: barColor }]} />
      </View>
      <Text style={[aiRow.count, remaining === 0 && { color: S.red }]}>
        {used}<Text style={aiRow.countTotal}>/{total}</Text>
      </Text>
    </View>
  );
}

const aiRow = StyleSheet.create({
  wrap:      { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  border:    { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: S.border },
  label:     { fontSize: 13, fontWeight: '500', color: S.text, width: 120 },
  bar:       { flex: 1, height: 3, borderRadius: 2, backgroundColor: S.border, overflow: 'hidden' },
  barFill:   { height: 3, borderRadius: 2 },
  count:     { fontSize: 12, fontWeight: '600', color: S.textSub, width: 36, textAlign: 'right' },
  countTotal:{ fontWeight: '400', color: S.textMuted },
});

// ─── Legal Content ────────────────────────────────────────────────────────────

const PRIVACY_POLICY = [
  {
    heading: 'Overview',
    body: 'Monke is built by Fourpixels. We take your privacy seriously. This app is designed to work entirely on your device — your financial data never leaves your phone unless you explicitly enable Pro sync.',
  },
  {
    heading: 'Data We Collect',
    body: 'Monke stores your transactions, accounts, budgets, and subscriptions locally on your device using encrypted on-device storage. We do not collect, transmit, or sell any of your personal or financial data.',
  },
  {
    heading: 'Pro Sync (Optional)',
    body: 'If you upgrade to Pro and enable cross-device sync, your data is encrypted and synced to our secure backend (Convex). This is strictly opt-in. You can delete your synced data at any time from Settings.',
  },
  {
    heading: 'Analytics',
    body: 'We may collect anonymous, non-identifiable usage analytics (e.g. app crashes, feature usage counts) to improve the app. This data cannot be linked to you or your financial activity.',
  },
  {
    heading: 'Data Deletion',
    body: 'You can delete all your local data at any time by uninstalling the app. Pro users can delete their synced data from Settings → Delete account.',
  },
  {
    heading: 'Contact',
    body: 'Questions about your privacy? Reach us at hello@fourpixels.dev',
  },
];

const TERMS_OF_SERVICE = [
  {
    heading: 'Acceptance',
    body: 'By downloading or using Monke, you agree to these Terms of Service. If you do not agree, please do not use the app. These terms are governed by the laws of the Republic of the Philippines.',
  },
  {
    heading: 'The Service',
    body: 'Monke is a personal expense tracking app developed by Fourpixels. It is provided "as is" for personal, non-commercial use. We reserve the right to modify, suspend, or discontinue the service at any time.',
  },
  {
    heading: 'Paid App',
    body: 'Monke is a paid app — a one-time purchase grants you full access to all features with no recurring charges. Refunds are handled by Google Play according to their refund policy. Fourpixels does not process refunds directly.',
  },
  {
    heading: 'Your Data',
    body: 'You own your data. Monke does not claim any ownership over your financial records. We will not share, sell, or use your data for advertising purposes.',
  },
  {
    heading: 'Accuracy',
    body: 'Monke is a personal finance tool for tracking purposes only. It is not a licensed financial advisor. Always verify important financial decisions with a qualified professional.',
  },
  {
    heading: 'Limitation of Liability',
    body: 'Fourpixels is not liable for any financial losses, data loss, or damages arising from the use of Monke. Use the app at your own discretion.',
  },
  {
    heading: 'Contact',
    body: 'Questions about these terms? Reach us at hello@fourpixels.dev',
  },
];

// ─── Legal Sheet ──────────────────────────────────────────────────────────────

function LegalSheet({
  type,
  onClose,
}: {
  type: 'privacy' | 'terms' | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { translateY, panHandlers } = useSwipeDismiss(type !== null, onClose);
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';
  const sections = isPrivacy ? PRIVACY_POLICY : TERMS_OF_SERVICE;
  const lastUpdated = 'March 2025';

  return (
    <Modal visible={type !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={legal.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[legal.sheet, { paddingBottom: Math.max(insets.bottom + 12, 28), transform: [{ translateY }] }]}>
          <View style={legal.handleWrap} {...panHandlers}>
            <View style={legal.handle} />
          </View>

          <View style={legal.titleRow}>
            <Text style={legal.title}>{title}</Text>
            <Pressable onPress={onClose} style={legal.closeBtn} hitSlop={14}>
              <Ionicons name="close" size={16} color={S.textSub} />
            </Pressable>
          </View>
          <Text style={legal.meta}>Fourpixels · Last updated {lastUpdated}</Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={legal.scrollContent}
          >
            {sections.map((s, i) => (
              <View key={i} style={legal.section}>
                <Text style={legal.sectionHeading}>{s.heading}</Text>
                <Text style={legal.sectionBody}>{s.body}</Text>
              </View>
            ))}
            <Pressable onPress={() => Linking.openURL('mailto:hello@fourpixels.dev')}>
              <Text style={legal.emailLink}>hello@fourpixels.dev</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Picker Modal ─────────────────────────────────────────────────────────────

function PickerModal<T extends string | number>({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
  renderLabel,
}: {
  visible: boolean;
  title: string;
  options: T[];
  selected: T;
  onSelect: (v: T) => void;
  onClose: () => void;
  renderLabel?: (v: T) => string;
}) {
  const insets = useSafeAreaInsets();
  const { translateY, panHandlers } = useSwipeDismiss(visible, onClose);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={pm.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[pm.sheet, { paddingBottom: Math.max(insets.bottom + 8, 24), transform: [{ translateY }] }]}>
          <View style={pm.handleWrap} {...panHandlers}>
            <View style={pm.handle} />
          </View>
          <Text style={pm.title}>{title}</Text>
          <ScrollView showsVerticalScrollIndicator={false} style={pm.scroll}>
            {options.map((opt, idx) => {
              const active = opt === selected;
              const isLast = idx === options.length - 1;
              return (
                <Pressable
                  key={String(opt)}
                  style={({ pressed }) => [pm.option, !isLast && pm.optionBorder, pressed && { backgroundColor: '#F9F8F6' }]}
                  onPress={() => { onSelect(opt); onClose(); }}
                >
                  <Text style={[pm.optionText, active && pm.optionTextActive]}>
                    {renderLabel ? renderLabel(opt) : String(opt)}
                  </Text>
                  {active && <Ionicons name="checkmark" size={17} color={S.orange} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Edit Name Modal ──────────────────────────────────────────────────────────

function EditNameModal({
  visible,
  current,
  onSave,
  onClose,
}: {
  visible: boolean;
  current: string;
  onSave: (name: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(current);
  const { translateY, panHandlers } = useSwipeDismiss(visible, onClose);
  React.useEffect(() => { if (visible) setDraft(current); }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={nm.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <KeyboardAvoidingView
          behavior="padding"
          style={{ width: '100%' }}
        >
          <Animated.View style={[nm.sheet, { paddingBottom: Math.max(insets.bottom + 8, 24), transform: [{ translateY }] }]}>
            <View style={nm.handleWrap} {...panHandlers}>
              <View style={nm.handle} />
            </View>
            <Text style={nm.title}>Your name</Text>
            <TextInput
              style={nm.input}
              value={draft}
              onChangeText={setDraft}
              autoFocus
              placeholder="Enter your name"
              placeholderTextColor={S.textMuted}
              returnKeyType="done"
              onSubmitEditing={() => { onSave(draft.trim()); onClose(); }}
            />
            <View style={nm.btnRow}>
              <Pressable style={nm.cancelBtn} onPress={onClose}>
                <Text style={nm.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[nm.saveBtn, !draft.trim() && { backgroundColor: S.border }]}
                disabled={!draft.trim()}
                onPress={() => { onSave(draft.trim()); onClose(); }}
              >
                <Text style={[nm.saveText, !draft.trim() && { color: S.textMuted }]}>Save</Text>
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ─── Category Color Palette ───────────────────────────────────────────────────

const CAT_COLORS = [
  S.dotRed, S.dotAmber, S.dotGreen, S.dotBlue, S.dotPurple,
  S.dotBlack, S.dotGray, S.orange, S.green, '#EC4899',
];

const CAT_ICONS = [
  'pricetag-outline', 'star-outline', 'heart-outline', 'flash-outline',
  'gift-outline', 'home-outline', 'school-outline', 'airplane-outline',
  'fitness-outline', 'game-controller-outline',
] as const;

// ─── Category Manager Sheet ───────────────────────────────────────────────────

function CategoryManagerSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const allCategories = useAllCategories();
  const customCategories = useCategoryStore((s) => s.customCategories);
  const addCategory = useCategoryStore((s) => s.addCategory);
  const deleteCategory = useCategoryStore((s) => s.deleteCategory);
  const { translateY, panHandlers } = useSwipeDismiss(visible, onClose);

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(CAT_COLORS[0]);
  const [newIcon, setNewIcon] = useState<string>(CAT_ICONS[0]);

  const resetAdd = () => { setAdding(false); setNewName(''); setNewColor(CAT_COLORS[0]); setNewIcon(CAT_ICONS[0]); };

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (allCategories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      Alert.alert('Already exists', `"${trimmed}" is already a category.`);
      return;
    }
    addCategory({ name: trimmed, color: newColor, icon: newIcon });
    resetAdd();
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Delete category', `Remove "${name}"? Past transactions using it will show as Other.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteCategory(id) },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={cm.overlay}
        behavior="padding"
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[cm.sheet, { paddingBottom: Math.max(insets.bottom + 8, 24), transform: [{ translateY }] }]}>
          <View style={cm.handleWrap} {...panHandlers}>
            <View style={cm.handle} />
          </View>

          <Text style={cm.title}>Categories</Text>
          <Text style={cm.sub}>Built-in categories can't be removed. Add your own below.</Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={cm.list}
          >
            {/* Built-in */}
            {CATEGORIES.filter((c) => c.name !== 'Transfer' && c.name !== 'Savings').map((cat) => (
              <View key={cat.name} style={cm.catRow}>
                <View style={[cm.catDot, { backgroundColor: cat.color }]} />
                <Text style={cm.catName}>{cat.name}</Text>
                <Text style={cm.catBuiltIn}>built-in</Text>
              </View>
            ))}

            {/* Custom */}
            {customCategories.map((cat) => (
              <View key={cat.id} style={cm.catRow}>
                <View style={[cm.catDot, { backgroundColor: cat.color }]} />
                <Text style={cm.catName}>{cat.name}</Text>
                <Pressable
                  onPress={() => handleDelete(cat.id, cat.name)}
                  hitSlop={10}
                  style={cm.catDelete}
                >
                  <Ionicons name="trash-outline" size={15} color={S.red} />
                </Pressable>
              </View>
            ))}
          </ScrollView>

          {/* Add form */}
          {adding ? (
            <View style={cm.addForm}>
              <TextInput
                style={cm.addInput}
                placeholder="Category name"
                placeholderTextColor={S.textMuted}
                value={newName}
                onChangeText={setNewName}
                autoFocus
                maxLength={24}
                returnKeyType="done"
                onSubmitEditing={handleAdd}
              />

              {/* Color picker */}
              <View style={cm.paletteRow}>
                {CAT_COLORS.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setNewColor(c)}
                    style={[cm.colorDot, { backgroundColor: c }, newColor === c && cm.colorDotActive]}
                  />
                ))}
              </View>

              {/* Icon picker */}
              <View style={cm.iconRow}>
                {CAT_ICONS.map((ic) => (
                  <Pressable
                    key={ic}
                    onPress={() => setNewIcon(ic)}
                    style={[cm.iconBtn, newIcon === ic && { backgroundColor: newColor + '22', borderColor: newColor }]}
                  >
                    <Ionicons name={ic as any} size={18} color={newIcon === ic ? newColor : S.textSub} />
                  </Pressable>
                ))}
              </View>

              <View style={cm.addActions}>
                <Pressable onPress={resetAdd} style={cm.cancelBtn}>
                  <Text style={cm.cancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleAdd}
                  style={[cm.saveBtn, !newName.trim() && { opacity: 0.45 }]}
                  disabled={!newName.trim()}
                >
                  <Text style={cm.saveText}>Add</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [cm.addBtn, pressed && { opacity: 0.7 }]}
              onPress={() => setAdding(true)}
            >
              <Ionicons name="add-circle-outline" size={18} color={S.orange} />
              <Text style={cm.addBtnText}>Add category</Text>
            </Pressable>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const cm = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 16,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 24,
  },
  list: { flexGrow: 0 },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: S.border },
  title: { fontSize: 17, fontWeight: '700', color: S.text, letterSpacing: -0.3 },
  sub: { fontSize: 13, color: S.textSub, marginTop: -10 },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
    gap: 12,
  },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  catName: { flex: 1, fontSize: 15, color: S.text, fontWeight: '500' },
  catBuiltIn: { fontSize: 12, color: S.textMuted },
  catDelete: { padding: 4 },
  addForm: { gap: 12 },
  addInput: {
    backgroundColor: S.bgPage,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: S.text,
    borderWidth: 1.5,
    borderColor: S.border,
  },
  paletteRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  colorDot: { width: 28, height: 28, borderRadius: 14 },
  colorDotActive: { borderWidth: 3, borderColor: '#111' },
  iconRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: S.border,
  },
  addActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, borderWidth: 1.5, borderColor: S.border },
  cancelText: { fontSize: 15, fontWeight: '600', color: S.textSub },
  saveBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, backgroundColor: S.orange },
  saveText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: S.border,
    borderRadius: 14,
    borderStyle: 'dashed',
  },
  addBtnText: { fontSize: 15, fontWeight: '600', color: S.orange },
});

// ─── Budget Modal ─────────────────────────────────────────────────────────────

function BudgetModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const globalLimit  = useBudgetStore((s) => s.globalLimit);
  const globalPeriod = useBudgetStore((s) => s.globalPeriod);
  const setGlobalLimit  = useBudgetStore((s) => s.setGlobalLimit);
  const setGlobalPeriod = useBudgetStore((s) => s.setGlobalPeriod);
  const symbol = useCurrencySymbol();
  const [draft,  setDraft]  = React.useState(String(globalLimit));
  const [period, setPeriod] = React.useState<BudgetPeriod>(globalPeriod);
  const { translateY, panHandlers } = useSwipeDismiss(visible, onClose);

  React.useEffect(() => {
    if (visible) { setDraft(String(globalLimit)); setPeriod(globalPeriod); }
  }, [visible]);

  const handleSave = () => {
    const n = parseFloat(draft);
    if (n > 0) { setGlobalLimit(n); setGlobalPeriod(period); }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={bm.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <KeyboardAvoidingView
          behavior="padding"
          style={{ width: '100%' }}
        >
          <Animated.View style={[bm.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28), transform: [{ translateY }] }]}>
            <View style={bm.handleWrap} {...panHandlers}>
              <View style={bm.handle} />
            </View>
            <Text style={bm.title}>Default budget</Text>

            <View style={bm.segRow}>
              {PERIOD_OPTIONS.map(p => (
                <Pressable
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[bm.seg, period === p && bm.segActive]}
                >
                  <Text style={[bm.segText, period === p && bm.segTextActive]}>{p}</Text>
                </Pressable>
              ))}
            </View>

            <View style={bm.amountRow}>
              <Text style={bm.prefix}>{symbol}</Text>
              <TextInput
                style={bm.input}
                value={draft}
                onChangeText={t => setDraft(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                autoFocus
                selectTextOnFocus
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
            </View>

            <View style={bm.btnRow}>
              <Pressable style={({ pressed }) => [bm.cancelBtn, pressed && { opacity: 0.6 }]} onPress={onClose}>
                <Text style={bm.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={({ pressed }) => [bm.saveBtn, pressed && { opacity: 0.85 }]} onPress={handleSave}>
                <Text style={bm.saveText}>Save</Text>
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const bm = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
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
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: 4,
  },
  title: { fontSize: 22, fontWeight: '700', color: S.text, letterSpacing: -0.5 },
  segRow: { flexDirection: 'row', gap: 8 },
  seg: {
    flex: 1, paddingVertical: 10, borderRadius: S.radiusMd,
    borderWidth: 1, borderColor: S.border, backgroundColor: S.bgPage, alignItems: 'center',
  },
  segActive: { backgroundColor: S.orange, borderColor: S.orange },
  segText: { fontSize: 13, fontWeight: '600', color: S.textSub },
  segTextActive: { color: '#FFFFFF' },
  amountRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: S.bgPage, borderRadius: S.radiusMd,
    borderWidth: 1, borderColor: S.border, paddingHorizontal: 16, marginTop: 4,
  },
  prefix: { fontSize: 22, fontWeight: '700', color: S.textSub, marginRight: 4 },
  input: {
    flex: 1, paddingVertical: 16,
    fontSize: 28, fontWeight: '700', color: S.text, letterSpacing: -0.8,
  },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1, paddingVertical: 16, borderRadius: S.radiusPill,
    alignItems: 'center', borderWidth: 1, borderColor: S.border, backgroundColor: S.bgPage,
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: S.textSub },
  saveBtn: { flex: 2, paddingVertical: 16, borderRadius: S.radiusPill, alignItems: 'center', backgroundColor: S.orange },
  saveText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  accessoryBar: {
    flexDirection: 'row', justifyContent: 'flex-end',
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: '#F2F2F7', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#C8C8CC',
  },
  accessoryDone: { fontSize: 16, fontWeight: '600', color: S.orange },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const fmt = useFmt();

  const name        = useUserStore((s) => s.displayName) || 'You';
  const storeName   = useUserStore((s) => s.setName);
  const currency    = useUserStore((s) => s.currency);
  const setCurrency = useUserStore((s) => s.setCurrency);
  const subsCountTowardBudget    = useUserStore((s) => s.subsCountTowardBudget);
  const setSubsCountTowardBudget = useUserStore((s) => s.setSubsCountTowardBudget);
  const loggingMode    = useUserStore((s) => s.loggingMode);
  const setLoggingMode = useUserStore((s) => s.setLoggingMode);
  const globalLimit  = useBudgetStore((s) => s.globalLimit);
  const globalPeriod = useBudgetStore((s) => s.globalPeriod);

  const notificationsEnabled  = useUserStore((s) => s.notificationsEnabled);
  const setNotificationsStore = useUserStore((s) => s.setNotifications);

  const handleToggleNotifications = async (val: boolean) => {
    if (val) {
      const granted = await requestNotificationPermissions();
      if (!granted) {
        Alert.alert('Permission required', 'Enable notifications in your device settings to receive alerts.');
        return;
      }
      setNotificationsStore(true);
      scheduleAllNotifications().catch(() => null);
    } else {
      setNotificationsStore(false);
      cancelAllNotifications().catch(() => null);
    }
  };


  const [editNameOpen,          setEditNameOpen]          = useState(false);
  const [budgetModalOpen,       setBudgetModalOpen]       = useState(false);
  const [currencyPickerOpen,    setCurrencyPickerOpen]    = useState(false);
  const [categoryManagerOpen,   setCategoryManagerOpen]   = useState(false);

  const [aiRemaining, setAiRemaining] = useState<Record<AiType, number> | null>(null);
  const [aiResetTime, setAiResetTime] = useState<number | null>(null);
  const [aiOpen,      setAiOpen]      = useState(false);
  React.useEffect(() => {
    Promise.all([
      getRemainingCalls('parse'),
      getRemainingCalls('insights'),
      getRemainingCalls('voice'),
      getRemainingCalls('scan'),
      getRemainingCalls('forecast'),
      getResetTime(),
    ]).then(([parse, insights, voice, scan, forecast, resetAt]) => {
      setAiRemaining({ parse, insights, voice, scan, forecast });
      setAiResetTime(resetAt as number | null);
    }).catch(() => {});
  }, []);

  const initials = name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) || '?';

  const transactions   = useTransactionStore((s) => s.transactions);
  const clearTxns      = useTransactionStore((s) => s.clearAll);
  const clearAccounts  = useAccountStore((s) => s.clearAll);
  const clearBudgets   = useBudgetStore((s) => s.clearAll);
  const clearSubs      = useSubscriptionStore((s) => s.clearAll);
  const clearDebts     = useDebtStore((s) => s.clearAll);
  const resetUser      = useUserStore((s) => s.reset);

  const handleResetData = () => {
    Alert.alert(
      'Reset all data',
      'This will delete all your transactions, accounts, budgets, and subscriptions. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () =>
            Alert.alert(
              'Are you sure?',
              'All your data will be permanently deleted.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, reset everything',
                  style: 'destructive',
                  onPress: () => {
                    clearTxns();
                    clearAccounts();
                    clearBudgets();
                    clearSubs();
                    clearDebts();
                    resetUser();
                  },
                },
              ],
            ),
        },
      ],
    );
  };

  const handleExportCSV = async () => {
    if (transactions.length === 0) {
      Alert.alert('No data', 'You have no transactions to export yet.');
      return;
    }
    const escape = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`;
    const header = 'Date,Merchant,Category,Type,Amount,Account,Notes';
    const rows = transactions.map((tx) => {
      const date = new Date(tx.date).toISOString().split('T')[0];
      return [
        date,
        escape(tx.merchant),
        escape(tx.category),
        tx.type,
        tx.amount.toFixed(2),
        escape(tx.accountId ?? ''),
        escape(tx.notes ?? ''),
      ].join(',');
    });
    const csv = [header, ...rows].join('\n');
    try {
      const filename = `monke-transactions-${new Date().toISOString().split('T')[0]}.csv`;
      const path = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });
      await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: 'Export transactions' });
    } catch {
      Alert.alert('Export failed', 'Could not export the CSV file.');
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={S.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 40 + insets.bottom }]}
      >
        {/* ── Profile hero ── */}
        <View style={styles.profileHero}>
          <View style={styles.profileAvatarWrap}>
            <Text style={styles.profileInitials}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{name}</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.7 }]}
            onPress={() => setEditNameOpen(true)}
          >
            <Ionicons name="pencil-outline" size={14} color="rgba(255,255,255,0.7)" />
          </Pressable>
        </View>

        {/* ── Plan card ── */}
        <View style={styles.proBadgeRow}>
          <Ionicons name="checkmark-circle" size={16} color={S.orange} />
          <Text style={styles.proBadgeText}>All features active</Text>
        </View>

        {/* ── Budget ── */}
        <SectionLabel label="Budget" />
        <View style={styles.group}>
          <RowItem
            icon="wallet-outline"
            label="Default budget"
            value={`${fmt(globalLimit)} / ${globalPeriod.toLowerCase()}`}
            chevron
            onPress={() => setBudgetModalOpen(true)}
          />
          <RowToggle
            icon="repeat-outline"
            label="Subscriptions count toward budget"
            value={subsCountTowardBudget}
            onChange={setSubsCountTowardBudget}
            last
          />
        </View>

        {/* ── Preferences ── */}
        <SectionLabel label="Preferences" />
        <View style={styles.group}>
          <RowItem
            icon="cash-outline"
            label="Currency"
            value={currency}
            chevron
            onPress={() => setCurrencyPickerOpen(true)}
          />
          <RowItem
            icon="pricetag-outline"
            label="Categories"
            chevron
            onPress={() => setCategoryManagerOpen(true)}
          />
          <RowToggle
            icon="sparkles-outline"
            label="Smart logging"
            value={loggingMode === 'smart'}
            onChange={(v) => setLoggingMode(v ? 'smart' : 'legacy')}
          />
          <RowToggle
            icon="notifications-outline"
            label="Notifications"
            value={notificationsEnabled}
            onChange={handleToggleNotifications}
            last
          />
        </View>

        {/* ── AI Usage ── */}
        <View style={styles.group}>
          <Pressable
            style={[styles.row, { paddingVertical: 13 }]}
            onPress={() => setAiOpen((v) => !v)}
          >
            <Ionicons name="sparkles-outline" size={18} color={S.textSub} style={{ marginRight: 10 }} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>AI Usage</Text>
            {aiResetTime ? (
              <Text style={[styles.rowValue, { fontSize: 11, marginRight: 6 }]}>
                {(() => {
                  const now = new Date();
                  const reset = new Date(aiResetTime);
                  const isToday = reset.toDateString() === now.toDateString();
                  const time = reset.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                  return isToday ? `Resets at ${time}` : `Resets tomorrow ${time}`;
                })()}
              </Text>
            ) : null}
            <Ionicons
              name={aiOpen ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={S.textMuted}
            />
          </Pressable>
          {aiOpen && (
            aiRemaining ? (
              <>
                <AiUsageRow icon="sparkles-outline"    label="Smart parsing"    type="parse"    remaining={aiRemaining.parse}    />
                <AiUsageRow icon="bulb-outline"        label="AI insights"      type="insights" remaining={aiRemaining.insights} />
                <AiUsageRow icon="mic-outline"         label="Voice logging"    type="voice"    remaining={aiRemaining.voice}    />
                <AiUsageRow icon="camera-outline"      label="Receipt scanning" type="scan"     remaining={aiRemaining.scan}     />
                <AiUsageRow icon="trending-up-outline" label="Budget forecast"  type="forecast" remaining={aiRemaining.forecast} last />
              </>
            ) : (
              <View style={[styles.row, { paddingTop: 0 }]}>
                <Text style={[styles.rowLabel, { color: S.textMuted, fontSize: 14 }]}>Loading...</Text>
              </View>
            )
          )}
        </View>

        {/* ── App ── */}
        <SectionLabel label="App" />
        <View style={styles.group}>
          <RowItem icon="star-outline"              label="Rate Monke"        chevron onPress={() => Linking.openURL('https://apps.apple.com')} />
          <RowItem icon="mail-outline"              label="Contact support"   chevron onPress={() => Linking.openURL('mailto:fourpixelsdev@gmail.com')} />
          <RowItem icon="document-text-outline"     label="Privacy policy"    chevron onPress={() => router.push('/privacy')} />
          <RowItem icon="shield-checkmark-outline"  label="Terms of service"  chevron onPress={() => router.push('/terms')} />
          <RowItem icon="information-circle-outline" label="Version"          value="1.0.0" last />
        </View>

        {/* ── Data ── */}
        <SectionLabel label="Data" />
        <View style={styles.group}>
          <RowItem
            icon="download-outline"
            label="Export transactions (CSV)"
            chevron
            onPress={handleExportCSV}
          />
          <RowItem
            icon="trash-outline"
            label="Reset all data"
            destructive
            last
            onPress={handleResetData}
          />
        </View>
      </ScrollView>

      {/* Pickers */}
      <PickerModal
        visible={currencyPickerOpen}
        title="Currency"
        options={CURRENCY_OPTIONS}
        selected={currency}
        onSelect={(v) => setCurrency(v as Currency)}
        onClose={() => setCurrencyPickerOpen(false)}
      />
      <EditNameModal
        visible={editNameOpen}
        current={name}
        onSave={storeName}
        onClose={() => setEditNameOpen(false)}
      />
      <BudgetModal
        visible={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
      />
      <CategoryManagerSheet
        visible={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
      />
    </View>
  );
}

// ─── Picker / name modal styles ───────────────────────────────────────────────

const pm = StyleSheet.create({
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
    maxHeight: '60%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 24,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: 14,
  },
  title: {
    fontSize: 18, fontWeight: '700', color: S.text,
    letterSpacing: -0.4, marginBottom: 12,
  },
  scroll: { flexGrow: 0 },
  option: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, justifyContent: 'space-between',
  },
  optionBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  optionText: {
    fontSize: 15, fontWeight: '500', color: S.text,
  },
  optionTextActive: {
    color: S.orange, fontWeight: '600',
  },
});

const nm = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: 20, paddingTop: 10, gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08, shadowRadius: 20, elevation: 24,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: 2,
  },
  title: { fontSize: 20, fontWeight: '700', color: S.text, letterSpacing: -0.4 },
  input: {
    backgroundColor: S.bgPage, borderRadius: 14, borderWidth: 1,
    borderColor: S.border, paddingHorizontal: 16, paddingVertical: 15,
    fontSize: 17, color: S.text, fontWeight: '500',
  },
  btnRow: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1, paddingVertical: 15, borderRadius: S.radiusPill,
    alignItems: 'center', borderWidth: 1, borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: S.textSub },
  saveBtn: {
    flex: 2, paddingVertical: 15, borderRadius: S.radiusPill,
    alignItems: 'center', backgroundColor: S.orange,
  },
  saveText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});

// ─── Legal sheet styles ───────────────────────────────────────────────────────

const legal = StyleSheet.create({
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
    maxHeight: '88%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 24,
    gap: 4,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 2,
  },
  title: {
    fontSize: 22, fontWeight: '700', color: S.text, letterSpacing: -0.5,
  },
  closeBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border,
    alignItems: 'center', justifyContent: 'center',
  },
  meta: {
    fontSize: 12, color: S.textMuted, fontWeight: '400', marginBottom: 8,
  },
  scrollContent: {
    gap: 20, paddingBottom: 8,
  },
  section: {
    gap: 5,
  },
  sectionHeading: {
    fontSize: 13, fontWeight: '700', color: S.text, letterSpacing: -0.1,
  },
  sectionBody: {
    fontSize: 13, color: S.textSub, fontWeight: '400', lineHeight: 20,
  },
  emailLink: {
    fontSize: 13, color: S.orange, fontWeight: '500',
  },
});

// ─── Screen styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: S.bgPage },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: S.bgSurface, borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border, alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18, fontWeight: '700', color: S.text, letterSpacing: -0.4,
  },

  content: {
    paddingHorizontal: 16, gap: 8,
  },

  sectionLabel: {
    fontSize: 12, fontWeight: '600', color: S.textMuted,
    paddingHorizontal: 4, marginTop: 4,
  },
  sectionNote: {
    fontSize: 11, color: S.textMuted, fontWeight: '400',
    paddingHorizontal: 4, marginTop: 6,
  },

  // Profile hero card
  profileHero: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileAvatarWrap: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  profileInitials: {
    fontSize: 20, fontWeight: '800', color: '#FFFFFF',
  },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 17, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.3 },
  profileEmail: { fontSize: 13, color: 'rgba(255,255,255,0.5)', fontWeight: '400' },
  editBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },

  // Plan card
  planCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  planLeft: { flex: 1, gap: 4 },
  planBadge: {
    alignSelf: 'flex-start',
    backgroundColor: S.bgPage,
    borderRadius: S.radiusPill,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  planBadgeText: {
    fontSize: 10, fontWeight: '700', color: S.textMuted, letterSpacing: 1,
  },
  planTitle: { fontSize: 16, fontWeight: '700', color: S.text, letterSpacing: -0.3 },
  planSub: { fontSize: 12, color: S.textSub, fontWeight: '400', lineHeight: 17 },
  planPricing: { alignItems: 'flex-end' },
  planPrice: { fontSize: 22, fontWeight: '800', color: S.orange, letterSpacing: -0.8 },
  planPriceSub: { fontSize: 11, color: S.textMuted, fontWeight: '400' },

  proBadgeRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 4,
  },
  proBadgeText: { fontSize: 13, fontWeight: '600', color: S.orange },

  // Group
  group: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    overflow: 'hidden',
  },

  // Row
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, minHeight: 50,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  rowIcon: { marginRight: 12, width: 20, textAlign: 'center' },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '500', color: S.text },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowValue: { fontSize: 14, color: S.textSub, fontWeight: '400' },
});
