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
import { getCurrencySymbol } from '@/lib/utils/currency';
import type { BudgetPeriod, AccountType, Currency } from '@/types';

const TOTAL_STEPS = 7;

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
      behavior="padding"
      style={{ flex: 1 }}
    >
      <View style={s.stepWrap}>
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

        <View style={{ flex: 1 }} />

        <Pressable
          style={[s.cta, !canContinue && s.ctaOff]}
          onPress={() => canContinue && onNext(name.trim())}
          disabled={!canContinue}
        >
          <Text style={[s.ctaLabel, !canContinue && s.ctaLabelOff]}>Continue</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── Step 2: Currency ─────────────────────────────────────────────────────────

const CURRENCY_LIST: { code: Currency; symbol: string; name: string; flag: string }[] = [
  { code: 'PHP', symbol: '₱',  name: 'Philippine Peso',  flag: '🇵🇭' },
  { code: 'USD', symbol: '$',  name: 'US Dollar',        flag: '🇺🇸' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', flag: '🇸🇬' },
  { code: 'JPY', symbol: '¥',  name: 'Japanese Yen',     flag: '🇯🇵' },
  { code: 'EUR', symbol: '€',  name: 'Euro',             flag: '🇪🇺' },
];

function CurrencyStep({ onNext }: { onNext: (currency: Currency) => void }) {
  return (
    <View style={s.stepWrap}>
      <View style={s.headingBlock}>
        <Text style={s.heading}>Your{'\n'}currency.</Text>
        <Text style={s.sub}>Pick what you spend in. You can change this in settings anytime.</Text>
      </View>
      <View style={s.currencyList}>
        {CURRENCY_LIST.map(c => (
          <Pressable
            key={c.code}
            style={({ pressed }) => [s.currencyRow, pressed && { opacity: 0.7 }]}
            onPress={() => onNext(c.code)}
          >
            <Text style={s.currencyFlag}>{c.flag}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.currencyName}>{c.name}</Text>
            </View>
            <Text style={s.currencySymbol}>{c.symbol}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ─── Step 3: Budget ───────────────────────────────────────────────────────────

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
  symbol,
  onNext,
}: {
  name: string;
  symbol: string;
  onNext: (period: BudgetPeriod, amount: number) => void;
}) {
  const PERIODS = getPeriods(symbol);
  const [period, setPeriod] = useState<BudgetPeriod | null>(null);
  const [amount, setAmount] = useState('');
  const parsed = parseFloat(amount.replace(/,/g, ''));
  const canContinue = period !== null && !isNaN(parsed) && parsed > 0;
  const cfg = PERIODS.find(p => p.key === period);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1 }}
    >
      <ScrollView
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
                onPress={() => { setPeriod(p.key); setAmount(''); }}
                style={[s.periodCard, active && s.periodCardActive]}
              >
                {/* Card top row */}
                <View style={s.periodTop}>
                  <Text style={[s.periodLabel, active && s.periodLabelActive]}>
                    {p.label}
                  </Text>
                  <View style={[s.periodRadio, active && s.periodRadioActive]}>
                    {active && <View style={s.periodRadioInner} />}
                  </View>
                </View>
                <Text style={[s.periodSub, active && s.periodSubActive]}>{p.sub}</Text>

                {/* Expanded amount input */}
                {active && (
                  <View style={s.periodAmountWrap}>
                    <View style={s.periodDivider} />
                    <Text style={s.periodAmountLabel}>{p.key.toUpperCase()} LIMIT</Text>
                    <View style={s.periodAmountRow}>
                      <Text style={s.periodPeso}>{symbol}</Text>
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

        <Pressable
          style={[s.cta, !canContinue && s.ctaOff, { marginTop: 8 }]}
          onPress={() => canContinue && onNext(period!, parsed)}
          disabled={!canContinue}
        >
          <Text style={[s.ctaLabel, !canContinue && s.ctaLabelOff]}>Continue</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Step 3: Subscriptions count toward budget ────────────────────────────────

function SubsCountStep({ onNext }: { onNext: (count: boolean) => void }) {
  return (
    <View style={s.stepWrap}>
      <View style={s.headingBlock}>
        <Text style={s.heading}>Subs &{'\n'}budget?</Text>
        <Text style={s.sub}>
          Should subscriptions like Netflix and Spotify count toward your spending budget?
        </Text>
      </View>

      <View style={s.choiceList}>
        <Pressable style={s.choiceCard} onPress={() => onNext(true)}>
          <View style={s.choiceTop}>
            <Text style={s.choiceTitle}>Yes, include them</Text>
            <Text style={s.choiceEmoji}>📊</Text>
          </View>
          <Text style={s.choiceSub}>Subscription charges reduce your available budget.</Text>
        </Pressable>
        <Pressable style={s.choiceCard} onPress={() => onNext(false)}>
          <View style={s.choiceTop}>
            <Text style={s.choiceTitle}>No, track separately</Text>
            <Text style={s.choiceEmoji}>🗂️</Text>
          </View>
          <Text style={s.choiceSub}>Subscriptions are tracked on their own, budget stays clean.</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Step 4: Logging mode ─────────────────────────────────────────────────────

function LoggingModeStep({ onNext }: { onNext: (mode: 'smart' | 'legacy') => void }) {
  return (
    <View style={s.stepWrap}>
      <View style={s.headingBlock}>
        <Text style={s.heading}>How do you{'\n'}want to log?</Text>
        <Text style={s.sub}>You can change this anytime in settings.</Text>
      </View>

      <View style={s.choiceList}>
        <Pressable style={s.choiceCard} onPress={() => onNext('smart')}>
          <View style={s.choiceTop}>
            <Text style={s.choiceTitle}>Smart</Text>
            <Text style={s.choiceEmoji}>✦</Text>
          </View>
          <Text style={s.choiceSub}>
            Type naturally — "jollibee 150, grab 90" — and AI parses everything for you.
          </Text>
        </Pressable>
        <Pressable style={s.choiceCard} onPress={() => onNext('legacy')}>
          <View style={s.choiceTop}>
            <Text style={s.choiceTitle}>Manual</Text>
            <Text style={s.choiceEmoji}>📝</Text>
          </View>
          <Text style={s.choiceSub}>
            Fill in the merchant, amount, and category yourself. Classic and simple.
          </Text>
        </Pressable>
      </View>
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
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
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

        <Pressable
          style={[s.cta, { marginTop: 8 }]}
          onPress={() => onNext({ presets, custom })}
        >
          <Text style={s.ctaLabel}>Continue</Text>
        </Pressable>
      </ScrollView>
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
    <View style={s.stepWrap}>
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

      <View style={{ flex: 1 }} />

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
  const [currency,       setCurrencyVal]    = useState<Currency>('PHP');
  const [period,         setPeriod]         = useState<BudgetPeriod>('Monthly');
  const [budget,         setBudget]         = useState(15000);
  const [subsCount,      setSubsCount]      = useState(false);
  const [loggingModeVal, setLoggingModeVal] = useState<'smart' | 'legacy'>('smart');
  const [acctSetup,      setAcctSetup]      = useState<AccountSetupResult | null>(null);

  const symbol = getCurrencySymbol(currency);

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
    setCurrency(currency);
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
          style={[s.navBtn, s.navBtnRight, (step === 0 || step >= 6) && s.navBtnHidden]}
          disabled={step === 0 || step >= 6}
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
          <CurrencyStep onNext={c => { setCurrencyVal(c); goNext(); }} />
        )}
        {step === 2 && (
          <BudgetStep
            name={name}
            symbol={symbol}
            onNext={(p, a) => { setPeriod(p); setBudget(a); goNext(); }}
          />
        )}
        {step === 3 && (
          <SubsCountStep onNext={(count) => { setSubsCount(count); goNext(); }} />
        )}
        {step === 4 && (
          <LoggingModeStep onNext={(mode) => { setLoggingModeVal(mode); goNext(); }} />
        )}
        {step === 5 && (
          <AccountsStep symbol={symbol} onNext={(result) => { setAcctSetup(result); goNext(); }} />
        )}
        {step === 6 && (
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
    color: S.text,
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

  // ─── Steps 3–4: Choice cards (subs / logging) ───────────────────────

  choiceList: {
    gap: 12,
  },
  choiceCard: {
    backgroundColor: S.bgSurface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: S.border,
    padding: 20,
    gap: 8,
    ...S.shadowSm,
  },
  choiceTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  choiceTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: S.text,
    letterSpacing: -0.3,
  },
  choiceEmoji: {
    fontSize: 22,
  },
  choiceSub: {
    fontSize: 14,
    color: S.textSub,
    lineHeight: 22,
    fontWeight: '400' as const,
  },

  // ─── Step 2: Currency ────────────────────────────────────────────────

  currencyList: {
    gap: 10,
  },
  currencyRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: S.bgSurface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: S.border,
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 14,
    ...S.shadowSm,
  },
  currencyFlag: {
    fontSize: 24,
  },
  currencyName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: S.text,
    letterSpacing: -0.2,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: S.textMuted,
  },

  // ─── Step 6: Notifications ───────────────────────────────────────────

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
});
