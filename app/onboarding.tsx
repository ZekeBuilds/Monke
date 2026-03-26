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
import { S } from '@/constants/theme';
import { useUserStore } from '@/stores/user-store';
import { useBudgetStore } from '@/stores/budget-store';
import type { BudgetPeriod } from '@/types';

const TOTAL_STEPS = 5;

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

// ─── Step 2: Budget ───────────────────────────────────────────────────────────

type PeriodConfig = {
  key: BudgetPeriod;
  label: string;
  sub: string;
  placeholder: string;
  hint: (v: number) => string;
};

const PERIODS: PeriodConfig[] = [
  {
    key: 'Daily',
    label: 'Daily',
    sub: 'Perfect for strict day-to-day control',
    placeholder: '500',
    hint: v => `About ₱${(v * 30).toLocaleString('en-PH')} a month`,
  },
  {
    key: 'Weekly',
    label: 'Weekly',
    sub: 'Great for paycheck-based planning',
    placeholder: '2,500',
    hint: v => `About ₱${(v * 4).toLocaleString('en-PH')} a month`,
  },
  {
    key: 'Monthly',
    label: 'Monthly',
    sub: 'Set it once, track all month long',
    placeholder: '15,000',
    hint: v => `About ₱${Math.round(v / 30).toLocaleString('en-PH')} per day`,
  },
];

function BudgetStep({
  name,
  onNext,
}: {
  name: string;
  onNext: (period: BudgetPeriod, amount: number) => void;
}) {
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
                      <Text style={s.periodPeso}>₱</Text>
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

// ─── Step 5: Notifications ────────────────────────────────────────────────────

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

// ─── Step 4: Pro ──────────────────────────────────────────────────────────────

const PRO_FEATURES = [
  'Unlimited transaction history',
  'Multiple accounts & wallets',
  'AI-powered weekly insights',
  'Subscriptions tracker',
  'Per-category budgets',
  'Receipt photo scanning',
  'Spending personality report',
];

function ProStep({ onFinish }: { onFinish: (pro: boolean) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={s.headingBlock}>
          <Text style={s.heading}>Unlock{'\n'}everything.</Text>
          <Text style={s.sub}>No pressure — but here's what you're missing on Free.</Text>
        </View>

        {/* Pro card */}
        <View style={s.proCard}>
          <View style={s.proCardTop}>
            <View>
              <View style={s.proBadge}>
                <Text style={s.proBadgeText}>MOST POPULAR</Text>
              </View>
              <Text style={s.proName}>Pro</Text>
            </View>
            <View style={s.proPriceWrap}>
              <View style={s.proPriceRow}>
                <Text style={s.proPeso}>₱</Text>
                <Text style={s.proPrice}>149</Text>
              </View>
              <Text style={s.proPriceSub}>/month</Text>
            </View>
          </View>

          <View style={s.proSep} />

          <View style={s.proFeatures}>
            {PRO_FEATURES.map(f => (
              <View key={f} style={s.proFeatureRow}>
                <View style={s.proFeatureDot} />
                <Text style={s.proFeatureText}>{f}</Text>
              </View>
            ))}
          </View>

          <Text style={s.proAlt}>or ₱999/yr  ·  ₱2,499 lifetime</Text>
        </View>

        {/* Free note */}
        <View style={s.freeNote}>
          <Text style={s.freeNoteLabel}>Free plan</Text>
          <Text style={s.freeNoteText}>
            30-day history  ·  1 account  ·  Basic monthly summary
          </Text>
        </View>

        {/* CTAs */}
        <View style={s.btnStack}>
          <Pressable style={s.cta} onPress={() => onFinish(true)}>
            <Text style={s.ctaLabel}>Go Pro — ₱149/mo</Text>
          </Pressable>
          <Pressable style={s.ghost} onPress={() => onFinish(false)}>
            <Text style={s.ghostLabel}>Start with Free</Text>
          </Pressable>
        </View>
      </ScrollView>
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

  const {
    setName: saveUserName,
    setNotifications,
    setSubsCountTowardBudget,
    setLoggingMode,
    completeOnboarding,
  } = useUserStore();
  const { setGlobalPeriod, setGlobalLimit } = useBudgetStore();

  const goNext = () => setStep(i => i + 1);
  const goBack = () => setStep(i => Math.max(i - 1, 0));

  const handleFinish = (notifEnabled: boolean) => {
    saveUserName(name);
    setNotifications(notifEnabled);
    setGlobalPeriod(period);
    setGlobalLimit(budget);
    setSubsCountTowardBudget(subsCount);
    setLoggingMode(loggingModeVal);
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
          style={[s.navBtn, s.navBtnRight, (step === 0 || step >= 4) && s.navBtnHidden]}
          disabled={step === 0 || step >= 4}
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

  // ─── Step 4: Pro ────────────────────────────────────────────────────

  proCard: {
    backgroundColor: S.bgDark,
    borderRadius: 24,
    padding: 24,
    gap: 14,
  },
  proCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  proBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  proBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: 1.5,
  },
  proName: {
    fontSize: 28,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -0.8,
  },
  proPriceWrap: {
    alignItems: 'flex-end',
    paddingTop: 6,
  },
  proPriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 1,
  },
  proPeso: {
    fontSize: 16,
    fontWeight: '700',
    color: S.textOnDark,
    marginTop: 4,
  },
  proPrice: {
    fontSize: 38,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.5,
    lineHeight: 42,
  },
  proPriceSub: {
    fontSize: 13,
    color: S.textOnDarkSub,
    fontWeight: '400',
    textAlign: 'right',
  },
  proSep: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  proFeatures: {
    gap: 10,
  },
  proFeatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  proFeatureDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  proFeatureText: {
    fontSize: 14,
    color: S.textOnDark,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  proAlt: {
    fontSize: 11,
    color: S.textOnDarkSub,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: 2,
  },

  freeNote: {
    paddingHorizontal: 4,
    gap: 6,
  },
  freeNoteLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: S.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  freeNoteText: {
    fontSize: 14,
    color: S.textSub,
    fontWeight: '400',
    lineHeight: 22,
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
});
