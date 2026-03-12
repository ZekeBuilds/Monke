import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

// ─── Mock Parse ───────────────────────────────────────────────────────────────

const MERCHANT_MAP: Record<string, { merchant: string; category: string; color: string }> = {
  starbucks: { merchant: 'Starbucks', category: 'Coffee', color: S.dotAmber },
  sbux: { merchant: 'Starbucks', category: 'Coffee', color: S.dotAmber },
  coffee: { merchant: 'Coffee', category: 'Coffee', color: S.dotAmber },
  jollibee: { merchant: 'Jollibee', category: 'Food & Dining', color: S.dotRed },
  mcdo: { merchant: "McDonald's", category: 'Food & Dining', color: S.dotRed },
  mcdonalds: { merchant: "McDonald's", category: 'Food & Dining', color: S.dotRed },
  kfc: { merchant: 'KFC', category: 'Food & Dining', color: S.dotRed },
  chowking: { merchant: 'Chowking', category: 'Food & Dining', color: S.dotRed },
  mang: { merchant: 'Mang Inasal', category: 'Food & Dining', color: S.dotRed },
  grab: { merchant: 'Grab', category: 'Transport', color: S.dotBlue },
  angkas: { merchant: 'Angkas', category: 'Transport', color: S.dotBlue },
  lrt: { merchant: 'LRT', category: 'Transport', color: S.dotBlue },
  mrt: { merchant: 'MRT', category: 'Transport', color: S.dotBlue },
  sm: { merchant: 'SM Supermarket', category: 'Groceries', color: S.dotGreen },
  puregold: { merchant: 'Puregold', category: 'Groceries', color: S.dotGreen },
  robinsons: { merchant: 'Robinsons', category: 'Groceries', color: S.dotGreen },
  lazada: { merchant: 'Lazada', category: 'Shopping', color: S.dotPurple },
  shopee: { merchant: 'Shopee', category: 'Shopping', color: S.dotPurple },
  netflix: { merchant: 'Netflix', category: 'Subscriptions', color: S.dotRed },
  spotify: { merchant: 'Spotify', category: 'Subscriptions', color: S.dotGreen },
  meralco: { merchant: 'Meralco', category: 'Bills', color: S.dotAmber },
  maynilad: { merchant: 'Maynilad', category: 'Bills', color: S.dotBlue },
};

type ParseResult = {
  merchant: string;
  category: string;
  color: string;
  amount: number;
} | null;

function parseEntry(text: string): ParseResult {
  const lower = text.toLowerCase().trim();
  if (!lower) return null;

  const amountMatch = lower.match(/\d+(\.\d{1,2})?/);
  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[0]);
  if (amount <= 0) return null;

  for (const key of Object.keys(MERCHANT_MAP)) {
    if (lower.includes(key)) {
      return { ...MERCHANT_MAP[key], amount };
    }
  }

  const words = lower.split(/\s+/);
  const firstWord = words[0];
  if (firstWord && firstWord.length > 1) {
    const merchant = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
    return { merchant, category: 'Other', color: S.dotGray, amount };
  }

  return null;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

type Method = 'type' | 'voice' | 'photo';
const METHODS: { key: Method; label: string }[] = [
  { key: 'type', label: 'Type' },
  { key: 'voice', label: 'Voice' },
  { key: 'photo', label: 'Photo' },
];

export default function ModalScreen() {
  const insets = useSafeAreaInsets();
  const [method, setMethod] = useState<Method>('type');
  const [text, setText] = useState('');
  const parsed = parseEntry(text);

  const handleLog = useCallback(() => {
    if (!parsed) return;
    router.back();
  }, [parsed]);

  return (
    <View style={styles.root}>
      <Pressable style={styles.backdrop} onPress={() => router.back()} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.sheetWrap}
      >
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28) }]}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Title row */}
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Log expense</Text>
              <Text style={styles.subtitle}>Type naturally. AI parses the rest.</Text>
            </View>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.6 }]}
              hitSlop={12}
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Method tabs */}
          <View style={styles.tabs}>
            {METHODS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setMethod(m.key)}
                style={[styles.tab, method === m.key && styles.tabActive]}
              >
                <Text style={[styles.tabLabel, method === m.key && styles.tabLabelActive]}>
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Input */}
          {method === 'type' ? (
            <TextInput
              style={styles.input}
              placeholder="jollibee 199, grab 90..."
              placeholderTextColor={S.textMuted}
              value={text}
              onChangeText={setText}
              autoFocus
              multiline
              returnKeyType="done"
            />
          ) : (
            <Pressable style={styles.mediaPlaceholder}>
              <Text style={styles.mediaIcon}>{method === 'voice' ? '🎙' : '📷'}</Text>
              <Text style={styles.mediaLabel}>
                {method === 'voice' ? 'Tap to start recording' : 'Take a photo of your receipt'}
              </Text>
            </Pressable>
          )}

          {/* AI Preview */}
          {parsed ? (
            <View style={styles.preview}>
              <Text style={styles.previewLabel}>AI PREVIEW</Text>
              <View style={styles.previewRow}>
                <Text style={styles.previewMerchant}>{parsed.merchant}</Text>
                <View style={styles.previewRight}>
                  <View style={[styles.catBadge, { backgroundColor: parsed.color + '22' }]}>
                    <Text style={[styles.catBadgeText, { color: parsed.color }]}>
                      {parsed.category}
                    </Text>
                  </View>
                  <Text style={styles.previewAmount}>
                    ₱{parsed.amount.toLocaleString('en-PH')}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.previewEmpty}>
              <Text style={styles.previewEmptyText}>
                Start typing and AI will parse your expense
              </Text>
            </View>
          )}

          {/* CTA */}
          <Pressable
            style={({ pressed }) => [
              styles.cta,
              !parsed && styles.ctaDisabled,
              pressed && parsed && { opacity: 0.85 },
            ]}
            onPress={handleLog}
            disabled={!parsed}
          >
            <Text style={[styles.ctaText, !parsed && styles.ctaTextDisabled]}>Log Expense</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheetWrap: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: S.bgPage,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 14,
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
    alignItems: 'flex-start',
    gap: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.6,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
    marginTop: 2,
    lineHeight: 18,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: S.bgSurface,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  closeBtnText: {
    fontSize: 11,
    color: S.textSub,
    fontWeight: '500',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: S.bgSurface,
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: S.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 999,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: S.textSub,
  },
  tabLabelActive: {
    fontWeight: '700',
    color: S.text,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    color: S.text,
    minHeight: 88,
    textAlignVertical: 'top',
    fontWeight: '400',
    lineHeight: 24,
  },
  mediaPlaceholder: {
    backgroundColor: S.bgSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    borderStyle: 'dashed',
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mediaIcon: {
    fontSize: 26,
  },
  mediaLabel: {
    fontSize: 13,
    color: S.textSub,
    fontWeight: '400',
  },
  preview: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  previewEmpty: {
    backgroundColor: S.bgSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  previewEmptyText: {
    fontSize: 13,
    color: S.textMuted,
    fontWeight: '400',
    textAlign: 'center',
  },
  previewLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textMuted,
    textTransform: 'uppercase',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewMerchant: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
  },
  previewRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  catBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  previewAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: S.text,
    letterSpacing: -0.5,
  },
  cta: {
    backgroundColor: S.bgDark,
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: 'center',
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
