import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { S } from '@/constants/theme';

// ─── Constants ────────────────────────────────────────────────────────────────

const PAYDAY_OPTIONS = [1, 5, 7, 10, 15, 20, 25, 30];

const STEPS = ['welcome', 'payday', 'budget'] as const;
type Step = (typeof STEPS)[number];

// ─── Step: Welcome ────────────────────────────────────────────────────────────

function WelcomeStep({ onNext }: { onNext: () => void }) {
  return (
    <View style={styles.stepWrap}>
      <View style={styles.logoWrap}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoText}>S</Text>
        </View>
      </View>

      <View style={styles.stepText}>
        <Text style={styles.stepTitle}>Meet Spent</Text>
        <Text style={styles.stepSub}>
          The expense tracker that actually fits how Filipinos spend — GCash, Jollibee, payday budgets, and all.
        </Text>
      </View>

      <View style={styles.featureList}>
        {[
          { icon: '⚡', text: 'Log expenses in seconds by typing naturally' },
          { icon: '📊', text: 'Track budgets per category automatically' },
          { icon: '🔁', text: 'Never miss a subscription renewal' },
          { icon: '✨', text: 'AI-powered insights every week' },
        ].map(f => (
          <View key={f.text} style={styles.featureRow}>
            <Text style={styles.featureIcon}>{f.icon}</Text>
            <Text style={styles.featureText}>{f.text}</Text>
          </View>
        ))}
      </View>

      <Pressable style={styles.cta} onPress={onNext}>
        <Text style={styles.ctaText}>Get started</Text>
      </Pressable>
    </View>
  );
}

// ─── Step: Payday ─────────────────────────────────────────────────────────────

function PaydayStep({ onNext }: { onNext: (day: number) => void }) {
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <View style={styles.stepWrap}>
      <View style={styles.stepText}>
        <Text style={styles.stepEyebrow}>STEP 1 OF 2</Text>
        <Text style={styles.stepTitle}>When's payday?</Text>
        <Text style={styles.stepSub}>
          Spent resets your budget on payday so your "safe to spend" number is always accurate.
        </Text>
      </View>

      <View style={styles.paydayGrid}>
        {PAYDAY_OPTIONS.map(day => (
          <Pressable
            key={day}
            onPress={() => setSelected(day)}
            style={[styles.paydayPill, selected === day && styles.paydayPillActive]}
          >
            <Text style={[styles.paydayNum, selected === day && styles.paydayNumActive]}>
              {day}
            </Text>
            <Text style={[styles.paydaySuffix, selected === day && styles.paydaySuffixActive]}>
              {day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th'}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.paydayNote}>
        <Text style={styles.paydayNoteText}>
          Semi-monthly (e.g. 15th & 30th)? Pick your first payday — you can configure both later.
        </Text>
      </View>

      <Pressable
        style={[styles.cta, !selected && styles.ctaDisabled]}
        onPress={() => selected && onNext(selected)}
        disabled={!selected}
      >
        <Text style={[styles.ctaText, !selected && styles.ctaTextDisabled]}>Continue</Text>
      </Pressable>
    </View>
  );
}

// ─── Step: Budget ─────────────────────────────────────────────────────────────

function BudgetStep({ payday, onFinish }: { payday: number; onFinish: (budget: number) => void }) {
  const [amount, setAmount] = useState('');
  const parsed = parseFloat(amount);
  const canFinish = !isNaN(parsed) && parsed > 0;

  const SUGGESTIONS = [10000, 15000, 20000, 30000];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <View style={styles.stepWrap}>
        <View style={styles.stepText}>
          <Text style={styles.stepEyebrow}>STEP 2 OF 2</Text>
          <Text style={styles.stepTitle}>Monthly budget</Text>
          <Text style={styles.stepSub}>
            How much do you want to spend each month? Don't overthink it — you can change this anytime.
          </Text>
        </View>

        {/* Big amount input */}
        <View style={styles.amountCard}>
          <Text style={styles.amountCardLabel}>MY MONTHLY BUDGET</Text>
          <View style={styles.amountRow}>
            <Text style={styles.amountPrefix}>₱</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor={S.textOnDarkSub}
              value={amount}
              onChangeText={t => setAmount(t.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              autoFocus
            />
          </View>
          {canFinish && (
            <Text style={styles.amountHint}>
              That's ₱{Math.round(parsed / 30).toLocaleString('en-PH')} per day
            </Text>
          )}
        </View>

        {/* Quick suggestions */}
        <View style={styles.suggestRow}>
          {SUGGESTIONS.map(s => (
            <Pressable
              key={s}
              onPress={() => setAmount(String(s))}
              style={[styles.suggestPill, amount === String(s) && styles.suggestPillActive]}
            >
              <Text style={[styles.suggestText, amount === String(s) && styles.suggestTextActive]}>
                ₱{(s / 1000).toFixed(0)}k
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>YOUR SETUP</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Payday</Text>
            <Text style={styles.summaryVal}>
              {payday}{payday === 1 ? 'st' : payday === 2 ? 'nd' : payday === 3 ? 'rd' : 'th'} of every month
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Monthly budget</Text>
            <Text style={styles.summaryVal}>
              {canFinish ? `₱${parsed.toLocaleString('en-PH')}` : '—'}
            </Text>
          </View>
        </View>

        <Pressable
          style={[styles.cta, !canFinish && styles.ctaDisabled]}
          onPress={() => canFinish && onFinish(parsed)}
          disabled={!canFinish}
        >
          <Text style={[styles.ctaText, !canFinish && styles.ctaTextDisabled]}>Start tracking →</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [stepIdx, setStepIdx] = useState(0);
  const [payday, setPayday]   = useState(15);

  const step = STEPS[stepIdx];
  const isFirst = stepIdx === 0;

  const goNext = () => setStepIdx(i => Math.min(i + 1, STEPS.length - 1));
  const goBack = () => setStepIdx(i => Math.max(i - 1, 0));

  const handleFinish = () => {
    // TODO: save payday + budget to store / Supabase
    router.replace('/(tabs)');
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Top bar */}
      <View style={styles.topBar}>
        {!isFirst ? (
          <Pressable onPress={goBack} hitSlop={12} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ Back</Text>
          </Pressable>
        ) : (
          <View style={styles.backBtn} />
        )}

        {/* Progress dots */}
        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === stepIdx && styles.dotActive, i < stepIdx && styles.dotDone]}
            />
          ))}
        </View>

        <View style={styles.backBtn} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 'welcome' && <WelcomeStep onNext={goNext} />}
        {step === 'payday'  && <PaydayStep  onNext={d => { setPayday(d); goNext(); }} />}
        {step === 'budget'  && <BudgetStep  payday={payday} onFinish={handleFinish} />}
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.bgPage,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  backBtn: {
    width: 60,
  },
  backBtnText: {
    fontSize: 15,
    color: S.textSub,
    fontWeight: '500',
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: S.border,
  },
  dotActive: {
    width: 20,
    backgroundColor: S.orange,
    borderRadius: 3,
  },
  dotDone: {
    backgroundColor: S.orangeSoft,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },

  // Step wrapper
  stepWrap: {
    flex: 1,
    gap: 24,
    paddingTop: 16,
  },

  // Logo (welcome)
  logoWrap: {
    alignItems: 'center',
    paddingTop: 16,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: S.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...S.shadowMd,
  },
  logoText: {
    fontSize: 38,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1,
  },

  // Step text block
  stepEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.orange,
    textTransform: 'uppercase',
    marginBottom: -12,
  },
  stepTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -0.8,
    lineHeight: 38,
  },
  stepSub: {
    fontSize: 15,
    color: S.textSub,
    lineHeight: 23,
    fontWeight: '400',
  },
  stepText: {
    gap: 8,
  },

  // Feature list (welcome)
  featureList: {
    gap: 14,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  featureIcon: {
    fontSize: 22,
    width: 32,
    textAlign: 'center',
  },
  featureText: {
    flex: 1,
    fontSize: 15,
    color: S.text,
    fontWeight: '500',
    lineHeight: 22,
  },

  // Payday grid
  paydayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  paydayPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: S.border,
    backgroundColor: S.bgSurface,
    gap: 1,
  },
  paydayPillActive: {
    backgroundColor: S.orange,
    borderColor: S.orange,
  },
  paydayNum: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
  },
  paydayNumActive: {
    color: '#FFFFFF',
  },
  paydaySuffix: {
    fontSize: 11,
    fontWeight: '600',
    color: S.textMuted,
  },
  paydaySuffixActive: {
    color: 'rgba(255,255,255,0.75)',
  },
  paydayNote: {
    backgroundColor: S.bgSurface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: S.border,
  },
  paydayNoteText: {
    fontSize: 13,
    color: S.textSub,
    lineHeight: 20,
  },

  // Budget step
  amountCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 24,
    gap: 8,
  },
  amountCardLabel: {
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
  amountPrefix: {
    fontSize: 32,
    fontWeight: '700',
    color: S.textOnDarkSub,
  },
  amountInput: {
    flex: 1,
    fontSize: 44,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.5,
    padding: 0,
  },
  amountHint: {
    fontSize: 13,
    color: S.textOnDarkSub,
    fontWeight: '400',
  },
  suggestRow: {
    flexDirection: 'row',
    gap: 10,
  },
  suggestPill: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: S.border,
    backgroundColor: S.bgSurface,
    alignItems: 'center',
  },
  suggestPillActive: {
    backgroundColor: S.orangeSoft,
    borderColor: S.orange,
  },
  suggestText: {
    fontSize: 14,
    fontWeight: '600',
    color: S.textSub,
  },
  suggestTextActive: {
    color: S.orange,
  },
  summaryCard: {
    backgroundColor: S.bgSurface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: S.border,
    gap: 10,
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textMuted,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryKey: {
    fontSize: 14,
    color: S.textSub,
    fontWeight: '400',
  },
  summaryVal: {
    fontSize: 14,
    fontWeight: '600',
    color: S.text,
  },

  // CTA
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
    letterSpacing: 0.2,
  },
  ctaTextDisabled: {
    color: S.textMuted,
  },
});
