import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { S } from '@/constants/theme';
import { useUserStore } from '@/stores/user-store';
import { useBudgetStore } from '@/stores/budget-store';
import { useAccountStore } from '@/stores/account-store';
import type { BudgetPeriod, AccountType } from '@/types';

const TOTAL_STEPS = 6;
const SYMBOL = '₱';

// ─── Animated Progress Bar ────────────────────────────────────────────────────

function ProgressBar({ step }: { step: number }) {
  const progress = useRef(new Animated.Value((step + 1) / TOTAL_STEPS)).current;

  React.useEffect(() => {
    Animated.spring(progress, {
      toValue: (step + 1) / TOTAL_STEPS,
      tension: 60,
      friction: 10,
      useNativeDriver: false,
    }).start();
  }, [step]);

  const widthPct = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={pb.track}>
      <Animated.View style={[pb.fill, { width: widthPct }]} />
    </View>
  );
}

const pb = StyleSheet.create({
  track: { height: 3, backgroundColor: S.border },
  fill:  { height: 3, backgroundColor: S.orange },
});

// ─── Step 1: Name ─────────────────────────────────────────────────────────────

function NameStep({ onNext }: { onNext: (name: string) => void }) {
  const [name, setName] = useState('');
  const canContinue = name.trim().length > 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Logo lockup */}
        <Text style={s.logoName}>monke.</Text>

        {/* Heading */}
        <View style={s.headingBlock}>
          <Text style={s.heading}>What do{'\n'}we call you?</Text>
          <Text style={s.sub}>We'll personalize the app just for you.</Text>
        </View>

        {/* Big underlined input */}
        <View style={s.nameBlock}>
          <TextInput
            style={s.nameInput}
            placeholder="Your first name"
            placeholderTextColor={S.textMuted}
            value={name}
            onChangeText={setName}
            autoFocus
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={() => canContinue && onNext(name.trim())}
          />
          <View style={[s.nameLine, canContinue && s.nameLineActive]} />
          {canContinue && (
            <Text style={s.nameHint}>Nice to meet you, {name.trim()} 👋</Text>
          )}
        </View>
      </ScrollView>

      <Pressable
        style={[s.cta, !canContinue && s.ctaOff]}
        onPress={() => canContinue && onNext(name.trim())}
        disabled={!canContinue}
      >
        <Text style={[s.ctaLabel, !canContinue && s.ctaLabelOff]}>Continue</Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

// ─── Step 2: Budget ───────────────────────────────────────────────────────────

type PeriodConfig = {
  key: BudgetPeriod;
  label: string;
  sub: string;
  placeholder: string;
  hint: (v: number) => string;
};

function getPeriods(symbol: string): PeriodConfig[] {
  return [
    {
      key: 'Daily',
      label: 'Daily',
      sub: 'Perfect for strict day-to-day control',
      placeholder: '500',
      hint: v => `About ${symbol}${(v * 30).toLocaleString()} a month`,
    },
    {
      key: 'Weekly',
      label: 'Weekly',
      sub: 'Great for paycheck-based planning',
      placeholder: '2,500',
      hint: v => `About ${symbol}${(v * 4).toLocaleString()} a month`,
    },
    {
      key: 'Monthly',
      label: 'Monthly',
      sub: 'Set it once, track all month long',
      placeholder: '15,000',
      hint: v => `About ${symbol}${Math.round(v / 30).toLocaleString()} per day`,
    },
  ];
}

function BudgetStep({
  name,
  onNext,
}: {
  name: string;
  onNext: (period: BudgetPeriod, amount: number) => void;
}) {
  const PERIODS = getPeriods(SYMBOL);
  const [period, setPeriod] = useState<BudgetPeriod | null>(null);
  const [amount, setAmount] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const parsed = parseFloat(amount.replace(/,/g, ''));
  const canContinue = period !== null && !isNaN(parsed) && parsed > 0;
  const cfg = PERIODS.find(p => p.key === period);

  const handleSelectPeriod = (key: BudgetPeriod) => {
    setPeriod(key);
    setAmount('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={s.headingBlock}>
          <Text style={s.heading}>How do you{'\n'}budget?</Text>
          <Text style={s.sub}>
            Pick what works for {name}. You can change this anytime.
          </Text>
        </View>

        <View style={s.periodList}>
          {PERIODS.map(p => {
            const active = period === p.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => handleSelectPeriod(p.key)}
                style={[s.periodCard, active && s.periodCardActive]}
              >
                <View style={s.periodTop}>
                  <Text style={[s.periodLabel, active && s.periodLabelActive]}>
                    {p.label}
                  </Text>
                  <View style={[s.periodRadio, active && s.periodRadioActive]}>
                    {active && <View style={s.periodRadioInner} />}
                  </View>
                </View>
                <Text style={[s.periodSub, active && s.periodSubActive]}>{p.sub}</Text>

                {active && (
                  <View style={s.periodAmountWrap}>
                    <View style={s.periodDivider} />
                    <Text style={s.periodAmountLabel}>{p.key.toUpperCase()} LIMIT</Text>
                    <View style={s.periodAmountRow}>
                      <Text style={s.periodPeso}>{SYMBOL}</Text>
                      <TextInput
                        style={s.periodAmountInput}
                        placeholder={p.placeholder}
                        placeholderTextColor="rgba(0,0,0,0.18)"
                        value={amount}
                        onChangeText={t => setAmount(t.replace(/[^0-9.]/g, ''))}
                        keyboardType="decimal-pad"
                        returnKeyType="done"
                        onSubmitEditing={() => canContinue && onNext(period!, parsed)}
                        autoFocus
                      />
                    </View>
                    {canContinue && cfg && (
                      <Text style={s.periodHint}>{cfg.hint(parsed)}</Text>
                    )}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Continue — always at bottom, never scrolls away */}
      <Pressable
        style={[s.cta, !canContinue && s.ctaOff, { marginBottom: 4 }]}
        onPress={() => canContinue && onNext(period!, parsed)}
        disabled={!canContinue}
      >
        <Text style={[s.ctaLabel, !canContinue && s.ctaLabelOff]}>Continue</Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

// ─── Step 3: Subscriptions count toward budget ────────────────────────────────

const SUBS_OPTIONS = [
  {
    value: true,
    label: 'Include them',
    icon: 'funnel-outline' as const,
    title: 'Everything in one budget',
    desc: 'Netflix, Spotify, and others chip away at your budget just like regular spending.',
    bullets: ['One number tells the full story', 'Easier to stay accountable', 'Great if subscriptions are a big chunk of your spending'],
    barSpend: 0.44,
    barSubs: 0.19,
    barLabel: '₱9,500 of ₱15,000 used',
  },
  {
    value: false,
    label: 'Track separately',
    icon: 'layers-outline' as const,
    title: 'Separate views, less noise',
    desc: 'Your budget tracks only active spending. Subscriptions live on their own dedicated tab.',
    bullets: ['Budget feels cleaner day-to-day', 'Subscriptions on a separate screen', 'Good if subs are fixed and predictable'],
    barSpend: 0.44,
    barSubs: 0,
    barLabel: '₱6,600 of ₱15,000 used',
  },
] as const;

function SubsCountStep({ onNext }: { onNext: (count: boolean) => void }) {
  const [selected, setSelected] = useState<boolean>(true);
  const current = SUBS_OPTIONS.find(o => o.value === selected)!;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={s.headingBlock}>
          <Text style={s.heading}>Subs &{'\n'}budget?</Text>
          <Text style={s.sub}>Should subscriptions count toward your budget?</Text>
        </View>

        {/* Segmented selector */}
        <View style={s.seg}>
          {SUBS_OPTIONS.map(opt => (
            <Pressable
              key={String(opt.value)}
              style={[s.segBtn, selected === opt.value && s.segBtnActive]}
              onPress={() => setSelected(opt.value)}
            >
              <Text style={[s.segBtnText, selected === opt.value && s.segBtnTextActive]}>
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Info card */}
        <View style={s.subsCard}>
          <View style={s.subsCardTop}>
            <View style={s.subsCardIconWrap}>
              <Ionicons name={current.icon} size={22} color={S.orange} />
            </View>
            <Text style={s.subsCardTitle}>{current.title}</Text>
          </View>
          <Text style={s.subsCardDesc}>{current.desc}</Text>

          {/* Mini budget bar mockup */}
          <View style={s.subsMockWrap}>
            <Text style={s.subsMockLabel}>BUDGET PREVIEW</Text>
            <View style={s.subsMockBar}>
              <View style={[s.subsMockFill, { flex: current.barSpend }]} />
              {current.barSubs > 0 && (
                <View style={[s.subsMockSubsFill, { flex: current.barSubs }]} />
              )}
              <View style={{ flex: 1 - current.barSpend - current.barSubs }} />
            </View>
            <View style={s.subsMockLegend}>
              <View style={s.subsMockLegendItem}>
                <View style={[s.subsMockDot, { backgroundColor: S.orange }]} />
                <Text style={s.subsMockLegendText}>Spending</Text>
              </View>
              {current.barSubs > 0 && (
                <View style={s.subsMockLegendItem}>
                  <View style={[s.subsMockDot, { backgroundColor: S.orange + '60' }]} />
                  <Text style={s.subsMockLegendText}>Subscriptions</Text>
                </View>
              )}
              <Text style={s.subsMockAmount}>{current.barLabel}</Text>
            </View>
          </View>

          {/* Bullets */}
          <View style={s.subsBullets}>
            {current.bullets.map(b => (
              <View key={b} style={s.subsBulletRow}>
                <View style={s.subsBulletDot} />
                <Text style={s.subsBulletText}>{b}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <Pressable style={s.cta} onPress={() => onNext(selected)}>
        <Text style={s.ctaLabel}>Continue</Text>
      </Pressable>
    </View>
  );
}

// ─── Step 4: Logging mode ─────────────────────────────────────────────────────

// Static mock of the actual modal sheet — Smart (AI text) mode
function SmartModalPreview() {
  return (
    <View style={mp.sheet} pointerEvents="none">
      <View style={mp.handle} />
      {/* Type toggle + mode badge */}
      <View style={mp.titleRow}>
        <View style={mp.typeSwitch}>
          <View style={[mp.typeSeg, { backgroundColor: S.red }]}>
            <Text style={[mp.typeSegText, { color: '#fff' }]}>− Expense</Text>
          </View>
          <View style={mp.typeSeg}>
            <Text style={mp.typeSegText}>+ Income</Text>
          </View>
        </View>
        <View style={mp.badgeRow}>
          <View style={mp.aiBadge}>
            <Ionicons name="sparkles-outline" size={9} color={S.orange} />
            <Text style={mp.aiBadgeText}>AI</Text>
          </View>
          <View style={mp.closeBtn}>
            <Ionicons name="close" size={13} color={S.textSub} />
          </View>
        </View>
      </View>
      {/* Mode tabs */}
      <View style={mp.modeTabs}>
        {(['Type', 'Voice', 'Scan'] as const).map((label, i) => {
          const icon = i === 0 ? 'pencil-outline' : i === 1 ? 'mic-outline' : 'camera-outline';
          const active = i === 0;
          return (
            <View key={label} style={[mp.modeTab, active && mp.modeTabActive]}>
              <Ionicons name={icon as any} size={12} color={active ? S.orange : S.textMuted} />
              <Text style={[mp.modeTabText, active && { color: S.orange }]}>{label}</Text>
            </View>
          );
        })}
      </View>
      {/* Text input */}
      <View style={mp.input}>
        <Text style={mp.inputText}>jollibee 150, grab 90</Text>
        <View style={mp.cursor} />
      </View>
      {/* Preview card */}
      <View style={mp.preview}>
        <Text style={mp.previewLabel}>PREVIEW</Text>
        <View style={mp.previewRow}>
          <Text style={mp.previewMerchant}>Jollibee, Grab</Text>
          <View style={mp.catBadge}>
            <Text style={mp.catBadgeText}>2 entries</Text>
          </View>
          <Text style={mp.previewAmount}>−₱240</Text>
        </View>
      </View>
      {/* Account chips */}
      <View style={mp.accountRow}>
        {['GCash', 'Cash', 'Maya'].map((a, i) => (
          <View key={a} style={[mp.accountChip, i === 0 && mp.accountChipActive]}>
            <Text style={[mp.accountChipText, i === 0 && mp.accountChipTextActive]}>{a}</Text>
          </View>
        ))}
      </View>
      {/* Log button */}
      <View style={mp.logBtn}>
        <Text style={mp.logBtnText}>Log</Text>
      </View>
    </View>
  );
}

// Static mock — Manual mode
function ManualModalPreview() {
  return (
    <View style={mp.sheet} pointerEvents="none">
      <View style={mp.handle} />
      <View style={mp.titleRow}>
        <View style={mp.typeSwitch}>
          <View style={[mp.typeSeg, { backgroundColor: S.red }]}>
            <Text style={[mp.typeSegText, { color: '#fff' }]}>− Expense</Text>
          </View>
          <View style={mp.typeSeg}>
            <Text style={mp.typeSegText}>+ Income</Text>
          </View>
        </View>
        <View style={mp.badgeRow}>
          <View style={[mp.aiBadge, { backgroundColor: S.bgPage }]}>
            <Ionicons name="pencil-outline" size={9} color={S.textMuted} />
            <Text style={[mp.aiBadgeText, { color: S.textMuted }]}>Manual</Text>
          </View>
          <View style={mp.closeBtn}>
            <Ionicons name="close" size={13} color={S.textSub} />
          </View>
        </View>
      </View>
      <View style={mp.modeTabs}>
        {(['Type', 'Voice', 'Scan'] as const).map((label, i) => {
          const icon = i === 0 ? 'pencil-outline' : i === 1 ? 'mic-outline' : 'camera-outline';
          const active = i === 0;
          return (
            <View key={label} style={[mp.modeTab, active && mp.modeTabActive]}>
              <Ionicons name={icon as any} size={12} color={active ? S.orange : S.textMuted} />
              <Text style={[mp.modeTabText, active && { color: S.orange }]}>{label}</Text>
            </View>
          );
        })}
      </View>
      {/* Amount row */}
      <View style={mp.amountRow}>
        <Text style={mp.amountPrefix}>₱</Text>
        <Text style={mp.amountValue}>150</Text>
      </View>
      {/* Description */}
      <View style={mp.descRow}>
        <Text style={mp.descText}>Jollibee</Text>
      </View>
      {/* Category strip */}
      <View style={mp.catStrip}>
        {[{name:'Food & Dining', color: S.dotAmber}, {name:'Transport', color: S.dotBlue}, {name:'Groceries', color: S.dotGreen}].map((cat, i) => (
          <View key={cat.name} style={[mp.catChip, i === 0 && { backgroundColor: cat.color + '18', borderColor: cat.color }]}>
            <Text style={[mp.catChipText, i === 0 && { color: cat.color, fontWeight: '700' }]}>{cat.name}</Text>
          </View>
        ))}
      </View>
      {/* Account chips */}
      <View style={mp.accountRow}>
        {['GCash', 'Cash', 'Maya'].map((a, i) => (
          <View key={a} style={[mp.accountChip, i === 0 && mp.accountChipActive]}>
            <Text style={[mp.accountChipText, i === 0 && mp.accountChipTextActive]}>{a}</Text>
          </View>
        ))}
      </View>
      <View style={mp.logBtn}>
        <Text style={mp.logBtnText}>Log</Text>
      </View>
    </View>
  );
}

const mp = StyleSheet.create({
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 11,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    marginTop: 14,
    overflow: 'hidden',
  },
  handle: {
    width: 32, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: -2,
  },
  titleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  typeSwitch: {
    flexDirection: 'row', backgroundColor: S.bgPage,
    borderRadius: S.radiusPill, borderWidth: 1, borderColor: S.border,
    padding: 2, gap: 2,
  },
  typeSeg: {
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: S.radiusPill, alignItems: 'center',
  },
  typeSegText: { fontSize: 11, fontWeight: '600', color: S.textMuted },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: S.orange + '18', borderRadius: S.radiusPill,
    paddingHorizontal: 7, paddingVertical: 3,
    borderWidth: 1, borderColor: S.border,
  },
  aiBadgeText: { fontSize: 10, fontWeight: '600', color: S.orange },
  closeBtn: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border,
    alignItems: 'center', justifyContent: 'center',
  },
  modeTabs: {
    flexDirection: 'row', backgroundColor: S.bgPage,
    borderRadius: 10, borderWidth: 1, borderColor: S.border,
    padding: 2, gap: 2,
  },
  modeTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 4, paddingVertical: 6, borderRadius: 8,
  },
  modeTabActive: {
    backgroundColor: S.bgSurface,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  modeTabText: { fontSize: 11, fontWeight: '600', color: S.textMuted },
  // Smart: text input
  input: {
    backgroundColor: S.bgPage, borderRadius: 13, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 14, paddingVertical: 11,
    flexDirection: 'row', alignItems: 'center', gap: 2,
  },
  inputText: { fontSize: 15, color: S.text, fontWeight: '400', flex: 1 },
  cursor: { width: 1.5, height: 15, backgroundColor: S.orange, borderRadius: 1 },
  preview: {
    backgroundColor: S.bgPage, borderRadius: 12, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 14, paddingVertical: 10, gap: 5,
  },
  previewLabel: { fontSize: 8, fontWeight: '700', letterSpacing: 1.4, color: S.textMuted },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  previewMerchant: { fontSize: 13, fontWeight: '500', color: S.text, flex: 1 },
  catBadge: { backgroundColor: S.bgPage, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 1, borderColor: S.border },
  catBadgeText: { fontSize: 10, fontWeight: '500', color: S.textSub },
  previewAmount: { fontSize: 13, fontWeight: '600', color: S.red },
  // Manual: amount row
  amountRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: S.bgPage, borderRadius: 13, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  amountPrefix: { fontSize: 18, fontWeight: '700', color: S.textSub, marginRight: 4 },
  amountValue: { fontSize: 24, fontWeight: '700', color: S.text, letterSpacing: -0.8 },
  descRow: {
    backgroundColor: S.bgPage, borderRadius: 12, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  descText: { fontSize: 13, color: S.text, fontWeight: '400' },
  catStrip: { flexDirection: 'row', gap: 6 },
  catChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9,
    borderWidth: 1, borderColor: S.border, backgroundColor: S.bgPage,
  },
  catChipText: { fontSize: 11, fontWeight: '500', color: S.textMuted },
  // Shared
  accountRow: { flexDirection: 'row', gap: 5 },
  accountChip: {
    paddingHorizontal: 11, paddingVertical: 6,
    borderRadius: S.radiusPill, borderWidth: 1, borderColor: S.border, backgroundColor: S.bgPage,
  },
  accountChipActive: { backgroundColor: S.bgDark, borderColor: S.bgDark },
  accountChipText: { fontSize: 12, fontWeight: '600', color: S.textSub },
  accountChipTextActive: { color: '#fff' },
  logBtn: {
    backgroundColor: S.orange, borderRadius: S.radiusPill,
    paddingVertical: 13, alignItems: 'center',
  },
  logBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});

function LoggingModeStep({ onNext }: { onNext: (mode: 'smart' | 'legacy') => void }) {
  const [mode, setMode] = useState<'smart' | 'legacy'>('smart');

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[s.scrollContent, { gap: 16 }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={s.headingBlock}>
          <Text style={s.heading}>How do you{'\n'}want to log?</Text>
          <Text style={s.sub}>You can change this anytime in settings.</Text>
        </View>

        {/* Segmented selector */}
        <View style={s.seg}>
          <Pressable
            style={[s.segBtn, mode === 'smart' && s.segBtnActive]}
            onPress={() => setMode('smart')}
          >
            <Text style={[s.segBtnText, mode === 'smart' && s.segBtnTextActive]}>Smart</Text>
          </Pressable>
          <Pressable
            style={[s.segBtn, mode === 'legacy' && s.segBtnActive]}
            onPress={() => setMode('legacy')}
          >
            <Text style={[s.segBtnText, mode === 'legacy' && s.segBtnTextActive]}>Manual</Text>
          </Pressable>
        </View>

        {/* Preview swaps based on selection */}
        {mode === 'smart' ? <SmartModalPreview /> : <ManualModalPreview />}
      </ScrollView>

      <Pressable style={s.cta} onPress={() => onNext(mode)}>
        <Text style={s.ctaLabel}>Continue</Text>
      </Pressable>
    </View>
  );
}

// ─── Step 5: Accounts ─────────────────────────────────────────────────────────

type PresetEntry = {
  id:       string;
  name:     string;
  color:    string;
  type:     AccountType;
  included: boolean;
  balance:  string;
};

type CustomEntry = {
  id:      string;
  name:    string;
  color:   string;
  balance: string;
};

export type AccountSetupResult = {
  presets: PresetEntry[];
  custom:  CustomEntry[];
};

const PRESET_ENTRIES: Omit<PresetEntry, 'included' | 'balance'>[] = [
  { id: 'cash',  name: 'Cash',  color: S.dotGreen,  type: 'cash'   },
  { id: 'gcash', name: 'GCash', color: S.dotBlue,   type: 'wallet' },
  { id: 'maya',  name: 'Maya',  color: S.dotPurple, type: 'wallet' },
];

const PALETTE = [S.dotGreen, S.dotBlue, S.dotPurple, S.dotAmber, S.dotRed, S.orange, S.dotGray];

function acctUid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function AccountsStep({ symbol, onNext }: { symbol: string; onNext: (result: AccountSetupResult) => void }) {
  const [presets,   setPresets]   = useState<PresetEntry[]>(
    PRESET_ENTRIES.map(a => ({ ...a, included: true, balance: '' }))
  );
  const [custom,    setCustom]    = useState<CustomEntry[]>([]);
  const [showAdd,   setShowAdd]   = useState(false);
  const [newName,   setNewName]   = useState('');
  const [newBal,    setNewBal]    = useState('');
  const [newColor,  setNewColor]  = useState(PALETTE[0]);

  const toggle = (id: string) =>
    setPresets(p => p.map(a => a.id === id ? { ...a, included: !a.included } : a));

  const setBal = (id: string, v: string) =>
    setPresets(p => p.map(a => a.id === id ? { ...a, balance: v.replace(/[^0-9.]/g, '') } : a));

  const addCustom = () => {
    if (!newName.trim()) return;
    setCustom(c => [...c, {
      id: acctUid(),
      name: newName.trim(),
      color: newColor,
      balance: newBal.replace(/[^0-9.]/g, ''),
    }]);
    setNewName(''); setNewBal(''); setNewColor(PALETTE[0]); setShowAdd(false);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={s.headingBlock}>
          <Text style={s.heading}>Your{'\n'}accounts.</Text>
          <Text style={s.sub}>
            Set starting balances so Monke knows where you stand. Tap to exclude any you don't use.
          </Text>
        </View>

        {/* Preset + custom account rows */}
        <View style={s.acctList}>
          {presets.map(entry => (
            <Pressable
              key={entry.id}
              onPress={() => toggle(entry.id)}
              style={[s.acctRow, !entry.included && s.acctRowOff]}
            >
              <View style={[s.acctDot, { backgroundColor: entry.color }]} />
              <Text style={[s.acctName, !entry.included && s.acctNameOff]}>{entry.name}</Text>
              <View style={{ flex: 1 }} />
              {entry.included && (
                <Pressable onPress={e => e.stopPropagation()} style={s.acctBalWrap}>
                  <Text style={s.acctPeso}>{symbol}</Text>
                  <TextInput
                    style={s.acctBalInput}
                    placeholder="0"
                    placeholderTextColor={S.textMuted}
                    value={entry.balance}
                    onChangeText={v => setBal(entry.id, v)}
                    keyboardType="decimal-pad"
                  />
                </Pressable>
              )}
              <View style={[s.acctCheck, entry.included && s.acctCheckActive]}>
                {entry.included && <View style={s.acctCheckInner} />}
              </View>
            </Pressable>
          ))}

          {custom.map(c => (
            <View key={c.id} style={s.acctRow}>
              <View style={[s.acctDot, { backgroundColor: c.color }]} />
              <Text style={s.acctName}>{c.name}</Text>
              <View style={{ flex: 1 }} />
              <Text style={s.acctCustomBal}>
                {symbol}{parseFloat(c.balance || '0').toLocaleString()}
              </Text>
              <Pressable
                onPress={() => setCustom(cc => cc.filter(x => x.id !== c.id))}
                hitSlop={12}
                style={s.acctRemove}
              >
                <Ionicons name="close" size={14} color={S.textMuted} />
              </Pressable>
            </View>
          ))}
        </View>

        {/* Add account */}
        {showAdd ? (
          <View style={s.addCard}>
            <View style={s.paletteRow}>
              {PALETTE.map(color => (
                <Pressable
                  key={color}
                  onPress={() => setNewColor(color)}
                  style={[s.paletteDot, { backgroundColor: color }, newColor === color && s.paletteDotActive]}
                />
              ))}
            </View>
            <TextInput
              style={s.addNameInput}
              placeholder="Account name (e.g. BDO, Seabank)"
              placeholderTextColor={S.textMuted}
              value={newName}
              onChangeText={setNewName}
              autoCapitalize="words"
              returnKeyType="next"
              autoFocus
            />
            <View style={s.addBalRow}>
              <Text style={s.acctPeso}>{symbol}</Text>
              <TextInput
                style={s.addBalInput}
                placeholder="Starting balance"
                placeholderTextColor={S.textMuted}
                value={newBal}
                onChangeText={v => setNewBal(v.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                returnKeyType="done"
                onSubmitEditing={addCustom}
              />
            </View>
            <View style={s.addActions}>
              <Pressable
                onPress={() => { setShowAdd(false); setNewName(''); setNewBal(''); }}
                style={s.addCancel}
              >
                <Text style={s.addCancelLabel}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={addCustom}
                style={[s.addConfirm, !newName.trim() && s.ctaOff]}
                disabled={!newName.trim()}
              >
                <Text style={[s.addConfirmLabel, !newName.trim() && s.ctaLabelOff]}>Add</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable onPress={() => setShowAdd(true)} style={s.addAccountBtn}>
            <Ionicons name="add-circle-outline" size={18} color={S.orange} />
            <Text style={s.addAccountLabel}>Add account</Text>
          </Pressable>
        )}

      </ScrollView>

      <Pressable
        style={s.cta}
        onPress={() => onNext({ presets, custom })}
      >
        <Text style={s.ctaLabel}>Continue</Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

// ─── Step 6: Notifications ────────────────────────────────────────────────────

const NOTIFS = [
  { title: 'Budget alerts',            desc: 'Know when you\'re close to your limit before it\'s too late.' },
  { title: 'Subscription reminders',   desc: 'Get a heads up a day before any renewal charges.' },
  { title: 'Weekly recap',             desc: 'A tidy Sunday summary of where your money went.' },
  { title: 'Payday prompt',            desc: 'Reset and plan right after your salary lands.' },
];

function NotifStep({ onNext }: { onNext: (enabled: boolean) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={s.headingBlock}>
          <Text style={s.heading}>Know before{'\n'}you overspend.</Text>
          <Text style={s.sub}>Smart nudges — not spam. Here's what you'll get:</Text>
        </View>

        <View style={s.notifList}>
          {NOTIFS.map(n => (
            <View key={n.title} style={s.notifRow}>
              <View style={s.notifBar} />
              <View style={s.notifBody}>
                <Text style={s.notifTitle}>{n.title}</Text>
                <Text style={s.notifDesc}>{n.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={s.btnStack}>
        <Pressable style={s.cta} onPress={() => onNext(true)}>
          <Text style={s.ctaLabel}>Enable notifications</Text>
        </Pressable>
        <Pressable style={s.ghost} onPress={() => onNext(false)}>
          <Text style={s.ghostLabel}>Maybe later</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Root Screen ──────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [step,           setStep]           = useState(0);
  const [name,           setName]           = useState('');
  const [period,         setPeriod]         = useState<BudgetPeriod>('Monthly');
  const [budget,         setBudget]         = useState(15000);
  const [subsCount,      setSubsCount]      = useState(false);
  const [loggingModeVal, setLoggingModeVal] = useState<'smart' | 'legacy'>('smart');
  const [acctSetup,      setAcctSetup]      = useState<AccountSetupResult | null>(null);

  const {
    setName: saveUserName,
    setCurrency,
    setNotifications,
    setSubsCountTowardBudget,
    setLoggingMode,
    completeOnboarding,
  } = useUserStore();
  const { setGlobalPeriod, setGlobalLimit } = useBudgetStore();
  const { updateAccount, deleteAccount, addAccount } = useAccountStore();

  const goNext = () => setStep(i => i + 1);
  const goBack = () => setStep(i => Math.max(i - 1, 0));

  const handleFinish = (notifEnabled: boolean) => {
    saveUserName(name);
    setCurrency('PHP');
    setNotifications(notifEnabled);
    setGlobalPeriod(period);
    setGlobalLimit(budget);
    setSubsCountTowardBudget(subsCount);
    setLoggingMode(loggingModeVal);

    if (acctSetup) {
      acctSetup.presets.forEach(p => {
        if (!p.included) {
          deleteAccount(p.id);
        } else {
          const bal = parseFloat(p.balance || '0') || 0;
          updateAccount(p.id, { balance: bal });
        }
      });
      acctSetup.custom.forEach(c => {
        addAccount({
          name:      c.name,
          type:      'wallet',
          balance:   parseFloat(c.balance || '0') || 0,
          color:     c.color,
          isDefault: false,
        });
      });
    }

    completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      {/* Full-width progress bar — flush to top */}
      <ProgressBar step={step} />

      {/* Top navigation */}
      <View style={s.topBar}>
        <Pressable
          onPress={goBack}
          hitSlop={16}
          style={[s.navBtn, step === 0 && s.navBtnHidden]}
          disabled={step === 0}
        >
          <Text style={s.backLabel}>Back</Text>
        </Pressable>

        <Text style={s.stepCounter}>{step + 1} of {TOTAL_STEPS}</Text>

        <Pressable
          onPress={goNext}
          hitSlop={16}
          style={[s.navBtn, s.navBtnRight, (step === 0 || step >= 5) && s.navBtnHidden]}
          disabled={step === 0 || step >= 5}
        >
          <Text style={s.skipLabel}>Skip</Text>
        </Pressable>
      </View>

      {/* Step content */}
      <View style={[s.content, { paddingBottom: Math.max(insets.bottom, 32) }]}>
        {step === 0 && (
          <NameStep onNext={n => { setName(n); goNext(); }} />
        )}
        {step === 1 && (
          <BudgetStep
            name={name}
            onNext={(p, a) => { setPeriod(p); setBudget(a); goNext(); }}
          />
        )}
        {step === 2 && (
          <SubsCountStep onNext={(count) => { setSubsCount(count); goNext(); }} />
        )}
        {step === 3 && (
          <LoggingModeStep onNext={(mode) => { setLoggingModeVal(mode); goNext(); }} />
        )}
        {step === 4 && (
          <AccountsStep symbol={SYMBOL} onNext={(result) => { setAcctSetup(result); goNext(); }} />
        )}
        {step === 5 && (
          <NotifStep onNext={(enabled) => { handleFinish(enabled); }} />
        )}
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 6,
  },
  navBtn: {
    width: 52,
  },
  navBtnRight: {
    alignItems: 'flex-end',
  },
  navBtnHidden: {
    opacity: 0,
    pointerEvents: 'none',
  },
  backLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: S.textSub,
  },
  skipLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: S.textMuted,
  },
  stepCounter: {
    fontSize: 13,
    fontWeight: '500',
    color: S.textMuted,
    letterSpacing: 0.3,
  },

  content: {
    flex: 1,
    paddingHorizontal: 24,
  },

  // Step wrapper (for non-scroll steps)
  stepWrap: {
    flex: 1,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 32,
  },

  // Scroll content (for scroll steps)
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 16,
    gap: 28,
  },

  // ─── Step 1: Name ───────────────────────────────────────────────────

  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: S.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: {
    fontSize: 20,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -0.5,
  },
  logoName: {
    fontSize: 20,
    fontWeight: '800',
    color: S.orange,
    letterSpacing: -0.8,
  },

  headingBlock: {
    gap: 10,
  },
  heading: {
    fontSize: 44,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -1.8,
    lineHeight: 50,
  },
  sub: {
    fontSize: 15,
    color: S.textSub,
    lineHeight: 24,
    fontWeight: '400',
  },

  nameBlock: {
    marginTop: 8,
    gap: 12,
  },
  nameInput: {
    fontSize: 36,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -1,
    padding: 0,
    paddingBottom: 16,
  },
  nameLine: {
    height: 2,
    backgroundColor: S.border,
    borderRadius: 1,
  },
  nameLineActive: {
    backgroundColor: S.orange,
  },
  nameHint: {
    fontSize: 14,
    color: S.orange,
    fontWeight: '500',
  },

  // ─── Step 2: Budget ─────────────────────────────────────────────────

  periodList: {
    gap: 12,
  },
  periodCard: {
    backgroundColor: S.bgSurface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: S.border,
    padding: 20,
    ...S.shadowSm,
  },
  periodCardActive: {
    borderColor: S.orange,
  },
  periodTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  periodLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  periodLabelActive: {
    color: S.orange,
  },
  periodRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodRadioActive: {
    borderColor: S.orange,
  },
  periodRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: S.orange,
  },
  periodSub: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
  },
  periodSubActive: {
    color: S.textSub,
  },
  periodAmountWrap: {
    marginTop: 16,
    gap: 10,
  },
  periodDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: S.border,
    marginBottom: 4,
  },
  periodAmountLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textMuted,
  },
  periodAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  periodPeso: {
    fontSize: 28,
    fontWeight: '600',
    color: S.textSub,
    lineHeight: 56,
  },
  periodAmountInput: {
    flex: 1,
    fontSize: 52,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -2,
    padding: 0,
  },
  periodHint: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
  },

  // ─── Step 3: Subs info card ──────────────────────────────────────────

  subsCard: {
    backgroundColor: S.bgSurface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: S.border,
    padding: 18,
    gap: 14,
    ...S.shadowSm,
  },
  subsCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  subsCardIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: S.orange + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subsCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
    flex: 1,
  },
  subsCardDesc: {
    fontSize: 14,
    color: S.textSub,
    lineHeight: 22,
    fontWeight: '400',
  },
  subsMockWrap: {
    gap: 8,
    paddingTop: 2,
  },
  subsMockLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: S.textMuted,
  },
  subsMockBar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: S.border,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  subsMockFill: {
    backgroundColor: S.orange,
    borderRadius: 5,
  },
  subsMockSubsFill: {
    backgroundColor: S.orange + '55',
  },
  subsMockLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  subsMockLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  subsMockDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  subsMockLegendText: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '500',
  },
  subsMockAmount: {
    fontSize: 12,
    color: S.textMuted,
    fontWeight: '400',
    marginLeft: 'auto',
  },
  subsBullets: {
    gap: 8,
    paddingTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: S.border,
  },
  subsBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  subsBulletDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: S.orange,
    marginTop: 7,
  },
  subsBulletText: {
    flex: 1,
    fontSize: 13,
    color: S.textSub,
    lineHeight: 20,
    fontWeight: '400',
  },

  // ─── Step 5: Notifications ───────────────────────────────────────────

  notifList: {
    gap: 0,
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  notifBar: {
    width: 3,
    borderRadius: 2,
    backgroundColor: S.orange,
    minHeight: 40,
  },
  notifBody: {
    flex: 1,
    gap: 4,
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
  },
  notifDesc: {
    fontSize: 13,
    color: S.textSub,
    lineHeight: 20,
    fontWeight: '400',
  },

  // ─── Shared CTAs ────────────────────────────────────────────────────

  btnStack: {
    gap: 10,
    paddingBottom: 4,
  },
  cta: {
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingVertical: 18,
    alignItems: 'center',
    ...S.shadowSm,
  },
  ctaOff: {
    backgroundColor: S.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  ctaLabelOff: {
    color: S.textMuted,
  },
  ghost: {
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: 'center',
  },
  ghostLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: S.textSub,
  },

  // ─── Step 5: Accounts ───────────────────────────────────────────────

  acctList: {
    gap: 10,
  },
  acctRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgSurface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: S.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    ...S.shadowSm,
  },
  acctRowOff: {
    opacity: 0.45,
  },
  acctDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  acctName: {
    fontSize: 16,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.2,
  },
  acctNameOff: {
    color: S.textMuted,
  },
  acctBalWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  acctPeso: {
    fontSize: 14,
    fontWeight: '600',
    color: S.textSub,
  },
  acctBalInput: {
    fontSize: 16,
    fontWeight: '700',
    color: S.text,
    minWidth: 60,
    maxWidth: 100,
    padding: 0,
    textAlign: 'right',
  },
  acctCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acctCheckActive: {
    borderColor: S.orange,
  },
  acctCheckInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: S.orange,
  },
  acctCustomBal: {
    fontSize: 14,
    fontWeight: '600',
    color: S.textSub,
  },
  acctRemove: {
    padding: 2,
  },
  addCard: {
    backgroundColor: S.bgSurface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: S.orange,
    padding: 20,
    gap: 14,
    ...S.shadowSm,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 10,
  },
  paletteDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  paletteDotActive: {
    borderWidth: 2.5,
    borderColor: S.text,
  },
  addNameInput: {
    fontSize: 16,
    fontWeight: '600',
    color: S.text,
    borderBottomWidth: 1.5,
    borderBottomColor: S.border,
    paddingBottom: 8,
    padding: 0,
  },
  addBalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addBalInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: S.text,
    borderBottomWidth: 1.5,
    borderBottomColor: S.border,
    paddingBottom: 8,
    padding: 0,
  },
  addActions: {
    flexDirection: 'row',
    gap: 10,
  },
  addCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: 'center',
  },
  addCancelLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: S.textSub,
  },
  addConfirm: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: S.orange,
    alignItems: 'center',
    ...S.shadowSm,
  },
  addConfirmLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: S.border,
    borderStyle: 'dashed',
  },
  addAccountLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: S.orange,
  },

  // ─── Segmented control (Subs + Logging steps) ───────────────────────

  seg: {
    flexDirection: 'row',
    backgroundColor: S.bgSurface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    padding: 3,
    gap: 3,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  segBtnActive: {
    backgroundColor: S.orange,
  },
  segBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: S.textMuted,
    letterSpacing: -0.2,
  },
  segBtnTextActive: {
    color: '#FFFFFF',
  },
  segDesc: {
    fontSize: 14,
    color: S.textSub,
    lineHeight: 22,
    fontWeight: '400',
    textAlign: 'center',
  },
});
