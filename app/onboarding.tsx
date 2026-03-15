import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { S } from '@/constants/theme';

const { width } = Dimensions.get('window');

// ─── Types ────────────────────────────────────────────────────────────────────

type BudgetPeriod = 'Daily' | 'Weekly' | 'Monthly';

// ─── Progress Dots ────────────────────────────────────────────────────────────

function ProgressDots({ total, current }: { total: number; current: number }) {
  return (
    <View style={pd.row}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            pd.dot,
            i === current && pd.dotActive,
            i < current  && pd.dotDone,
          ]}
        />
      ))}
    </View>
  );
}

const pd = StyleSheet.create({
  row:       { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: S.border },
  dotActive: { width: 22, borderRadius: 3, backgroundColor: S.orange },
  dotDone:   { backgroundColor: S.orangeSoft },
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
      <View style={s.stepWrap}>
        {/* Logo mark */}
        <View style={s.logoWrap}>
          <View style={s.logoBox}>
            <Text style={s.logoLetter}>S</Text>
          </View>
          <Text style={s.logoWordmark}>spent</Text>
        </View>

        {/* Heading */}
        <View style={s.headingWrap}>
          <Text style={s.heading}>What's your{'\n'}name?</Text>
          <Text style={s.subheading}>We'll make the app feel like it's yours.</Text>
        </View>

        {/* Input */}
        <View style={s.nameInputWrap}>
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
          {canContinue && (
            <View style={s.nameCheck}>
              <Text style={s.nameCheckText}>✓</Text>
            </View>
          )}
        </View>

        <View style={{ flex: 1 }} />

        <Pressable
          style={[s.cta, !canContinue && s.ctaDisabled]}
          onPress={() => canContinue && onNext(name.trim())}
          disabled={!canContinue}
        >
          <Text style={[s.ctaText, !canContinue && s.ctaTextDisabled]}>
            Continue
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── Step 2: Budget ───────────────────────────────────────────────────────────

const PERIOD_CONFIG: Record<BudgetPeriod, { desc: string; placeholder: string; hint: (v: number) => string }> = {
  Daily:   { desc: 'Great for strict day-to-day control',   placeholder: '500',   hint: v => `₱${(v * 30).toLocaleString('en-PH')} per month` },
  Weekly:  { desc: 'Popular for paycheck-based spending',   placeholder: '2,500', hint: v => `₱${(v * 4).toLocaleString('en-PH')} per month` },
  Monthly: { desc: 'Set it once, track all month long',     placeholder: '15,000', hint: v => `₱${Math.round(v / 7).toLocaleString('en-PH')} per day` },
};

function BudgetStep({ name, onNext }: { name: string; onNext: (period: BudgetPeriod, amount: number) => void }) {
  const [period, setPeriod] = useState<BudgetPeriod | null>(null);
  const [amount, setAmount] = useState('');
  const parsed    = parseFloat(amount.replace(/,/g, ''));
  const canContinue = period !== null && !isNaN(parsed) && parsed > 0;
  const config    = period ? PERIOD_CONFIG[period] : null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <View style={s.stepWrap}>
        <View style={s.headingWrap}>
          <Text style={s.eyebrow}>STEP 1 OF 3</Text>
          <Text style={s.heading}>How does{'\n'}{name} budget?</Text>
          <Text style={s.subheading}>Pick what fits your lifestyle. You can change this anytime.</Text>
        </View>

        {/* Period selector */}
        <View style={s.periodRow}>
          {(['Daily', 'Weekly', 'Monthly'] as BudgetPeriod[]).map(p => (
            <Pressable
              key={p}
              onPress={() => { setPeriod(p); setAmount(''); }}
              style={[s.periodCard, period === p && s.periodCardActive]}
            >
              <Text style={[s.periodLabel, period === p && s.periodLabelActive]}>{p}</Text>
              <Text style={[s.periodDesc, period === p && s.periodDescActive]}>
                {PERIOD_CONFIG[p].desc}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Amount input — appears after picking period */}
        {period && (
          <View style={s.amountCard}>
            <Text style={s.amountCardEyebrow}>{period.toUpperCase()} LIMIT</Text>
            <View style={s.amountRow}>
              <Text style={s.amountSign}>₱</Text>
              <TextInput
                style={s.amountBigInput}
                placeholder={config!.placeholder}
                placeholderTextColor={S.textOnDarkSub}
                value={amount}
                onChangeText={t => setAmount(t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                autoFocus
              />
            </View>
            {canContinue && (
              <Text style={s.amountHint}>{config!.hint(parsed)}</Text>
            )}
          </View>
        )}

        <View style={{ flex: 1 }} />

        <Pressable
          style={[s.cta, !canContinue && s.ctaDisabled]}
          onPress={() => canContinue && onNext(period!, parsed)}
          disabled={!canContinue}
        >
          <Text style={[s.ctaText, !canContinue && s.ctaTextDisabled]}>Continue</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── Step 3: Notifications ────────────────────────────────────────────────────

const NOTIF_FEATURES = [
  'Budget warnings before you overspend',
  'Subscription renewals a day early',
  'Weekly spending recap every Sunday',
  'Payday reminder to reset your budget',
];

function NotifStep({ onNext }: { onNext: (enabled: boolean) => void }) {
  return (
    <View style={s.stepWrap}>
      {/* Icon */}
      <View style={s.iconCircleWrap}>
        <View style={s.iconCircle}>
          <Text style={s.iconEmoji}>🔔</Text>
        </View>
      </View>

      <View style={s.headingWrap}>
        <Text style={s.eyebrow}>STEP 2 OF 3</Text>
        <Text style={s.heading}>Stay on{'\n'}track</Text>
        <Text style={s.subheading}>
          Spent sends smart nudges — not spam. Here's what you'd get:
        </Text>
      </View>

      <View style={s.featureList}>
        {NOTIF_FEATURES.map(f => (
          <View key={f} style={s.featureRow}>
            <View style={s.featureDot} />
            <Text style={s.featureText}>{f}</Text>
          </View>
        ))}
      </View>

      <View style={{ flex: 1 }} />

      <View style={s.twoButtons}>
        <Pressable style={s.cta} onPress={() => onNext(true)}>
          <Text style={s.ctaText}>Enable notifications</Text>
        </Pressable>
        <Pressable style={s.ctaOutline} onPress={() => onNext(false)}>
          <Text style={s.ctaOutlineText}>Maybe later</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Step 4: Pro Upsell ───────────────────────────────────────────────────────

const FREE_FEATURES  = ['Expense logging', '30-day history', '1 account', 'Basic monthly summary'];
const PRO_FEATURES   = ['Unlimited history', 'Multiple accounts', 'AI weekly insights', 'Subscriptions tracker', 'Per-category budgets', 'Receipt scanning', 'Spending personality'];

function ProStep({ onFinish }: { onFinish: (pro: boolean) => void }) {
  return (
    <View style={s.stepWrap}>
      <View style={s.headingWrap}>
        <Text style={s.eyebrow}>STEP 3 OF 3</Text>
        <Text style={s.heading}>Unlock the{'\n'}full Spent</Text>
        <Text style={s.subheading}>
          Start free, upgrade anytime. No pressure.
        </Text>
      </View>

      {/* Comparison cards */}
      <View style={s.planRow}>
        {/* Free */}
        <View style={s.planCard}>
          <Text style={s.planName}>Free</Text>
          <Text style={s.planPrice}>₱0</Text>
          <View style={s.planDivider} />
          {FREE_FEATURES.map(f => (
            <View key={f} style={s.planFeatureRow}>
              <Text style={s.planFeatureCheck}>✓</Text>
              <Text style={s.planFeatureText}>{f}</Text>
            </View>
          ))}
        </View>

        {/* Pro */}
        <View style={[s.planCard, s.planCardPro]}>
          <View style={s.proBadge}>
            <Text style={s.proBadgeText}>POPULAR</Text>
          </View>
          <Text style={[s.planName, s.planNamePro]}>Pro</Text>
          <View style={s.proPriceRow}>
            <Text style={s.planPrice}>₱149</Text>
            <Text style={s.planPricePer}>/mo</Text>
          </View>
          <View style={[s.planDivider, { backgroundColor: 'rgba(255,255,255,0.15)' }]} />
          {PRO_FEATURES.map(f => (
            <View key={f} style={s.planFeatureRow}>
              <Text style={[s.planFeatureCheck, { color: S.orangeBright }]}>✓</Text>
              <Text style={[s.planFeatureText, { color: S.textOnDark }]}>{f}</Text>
            </View>
          ))}
          <Text style={s.proAlt}>or ₱999/yr · ₱2,499 lifetime</Text>
        </View>
      </View>

      <View style={s.twoButtons}>
        <Pressable style={s.cta} onPress={() => onFinish(true)}>
          <Text style={s.ctaText}>Go Pro — ₱149/mo</Text>
        </Pressable>
        <Pressable style={s.ctaOutline} onPress={() => onFinish(false)}>
          <Text style={s.ctaOutlineText}>Start with Free</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

const TOTAL_STEPS = 4;

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [step,   setStep]   = useState(0);
  const [name,   setName]   = useState('');
  const [period, setPeriod] = useState<BudgetPeriod>('Monthly');
  const [budget, setBudget] = useState(15000);

  const goNext = () => setStep(i => i + 1);
  const goBack = () => setStep(i => Math.max(i - 1, 0));

  const handleFinish = () => {
    // TODO: persist name, period, budget, notif preference
    router.replace('/(tabs)');
  };

  return (
    <View style={[s.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 24) }]}>
      {/* Top bar */}
      <View style={s.topBar}>
        {step > 0 ? (
          <Pressable onPress={goBack} hitSlop={12}>
            <Text style={s.backText}>‹ Back</Text>
          </Pressable>
        ) : (
          <View style={{ width: 48 }} />
        )}

        <ProgressDots total={TOTAL_STEPS} current={step} />

        {/* Skip (steps 1-2 only) */}
        {step > 0 && step < 3 ? (
          <Pressable onPress={goNext} hitSlop={12}>
            <Text style={s.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View style={{ width: 48 }} />
        )}
      </View>

      {/* Step content */}
      <View style={s.content}>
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
          <NotifStep onNext={() => goNext()} />
        )}
        {step === 3 && (
          <ProStep onFinish={handleFinish} />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backText: {
    fontSize: 16,
    color: S.textSub,
    fontWeight: '500',
    width: 48,
  },
  skipText: {
    fontSize: 14,
    color: S.textMuted,
    fontWeight: '500',
    width: 48,
    textAlign: 'right',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },

  // Step wrapper
  stepWrap: {
    flex: 1,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 20,
  },

  // Logo (step 1)
  logoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: S.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    fontSize: 22,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -0.5,
  },
  logoWordmark: {
    fontSize: 22,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -0.8,
  },

  // Headings
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.orange,
    textTransform: 'uppercase',
  },
  headingWrap: {
    gap: 8,
  },
  heading: {
    fontSize: 38,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -1,
    lineHeight: 44,
  },
  subheading: {
    fontSize: 15,
    color: S.textSub,
    lineHeight: 23,
    fontWeight: '400',
  },

  // Name input
  nameInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgSurface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: S.border,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  nameInput: {
    flex: 1,
    fontSize: 26,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
    padding: 0,
  },
  nameCheck: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameCheckText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // Period selector
  periodRow: {
    gap: 10,
  },
  periodCard: {
    backgroundColor: S.bgSurface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: S.border,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 4,
  },
  periodCardActive: {
    borderColor: S.orange,
    backgroundColor: S.orangeSoft,
  },
  periodLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
  },
  periodLabelActive: {
    color: S.orange,
  },
  periodDesc: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
  },
  periodDescActive: {
    color: S.orange,
    opacity: 0.75,
  },

  // Amount card
  amountCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 22,
    gap: 8,
  },
  amountCardEyebrow: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  amountSign: {
    fontSize: 28,
    fontWeight: '700',
    color: S.textOnDarkSub,
    lineHeight: 52,
  },
  amountBigInput: {
    flex: 1,
    fontSize: 48,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -2,
    padding: 0,
  },
  amountHint: {
    fontSize: 13,
    color: S.textOnDarkSub,
    fontWeight: '400',
  },

  // Notification step
  iconCircleWrap: {
    alignItems: 'flex-start',
    marginTop: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: S.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 30,
  },
  featureList: {
    gap: 14,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  featureDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: S.orange,
    marginTop: 7,
    flexShrink: 0,
  },
  featureText: {
    flex: 1,
    fontSize: 15,
    color: S.text,
    fontWeight: '500',
    lineHeight: 22,
  },

  // Pro step
  planRow: {
    flexDirection: 'row',
    gap: 12,
  },
  planCard: {
    flex: 1,
    backgroundColor: S.bgSurface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: S.border,
    padding: 16,
    gap: 8,
  },
  planCardPro: {
    backgroundColor: S.bgDark,
    borderColor: S.bgDark,
  },
  proBadge: {
    alignSelf: 'flex-start',
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: -2,
  },
  proBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  planName: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.3,
  },
  planNamePro: {
    color: S.textOnDark,
  },
  planPrice: {
    fontSize: 26,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -0.8,
  },
  proPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  planPricePer: {
    fontSize: 13,
    color: S.textOnDarkSub,
    fontWeight: '500',
  },
  planDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: S.border,
  },
  planFeatureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  planFeatureCheck: {
    fontSize: 12,
    fontWeight: '700',
    color: S.orange,
    marginTop: 1,
    width: 14,
  },
  planFeatureText: {
    flex: 1,
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
    lineHeight: 18,
  },
  proAlt: {
    fontSize: 10,
    color: S.textOnDarkSub,
    fontWeight: '400',
    marginTop: 4,
    textAlign: 'center',
  },

  // CTAs
  twoButtons: {
    gap: 10,
  },
  cta: {
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: 'center',
  },
  ctaDisabled: {
    backgroundColor: S.border,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  ctaTextDisabled: {
    color: S.textMuted,
  },
  ctaOutline: {
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: S.border,
  },
  ctaOutlineText: {
    fontSize: 16,
    fontWeight: '600',
    color: S.textSub,
  },
});
