import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
  Vibration,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

// ─── Mock Parse ───────────────────────────────────────────────────────────────

const MERCHANT_MAP: Record<string, { merchant: string; category: string; color: string }> = {
  starbucks: { merchant: 'Starbucks',      category: 'Coffee',         color: S.dotAmber  },
  sbux:      { merchant: 'Starbucks',      category: 'Coffee',         color: S.dotAmber  },
  coffee:    { merchant: 'Coffee',         category: 'Coffee',         color: S.dotAmber  },
  jollibee:  { merchant: 'Jollibee',       category: 'Food & Dining',  color: S.dotRed    },
  mcdo:      { merchant: "McDonald's",     category: 'Food & Dining',  color: S.dotRed    },
  mcdonalds: { merchant: "McDonald's",     category: 'Food & Dining',  color: S.dotRed    },
  kfc:       { merchant: 'KFC',            category: 'Food & Dining',  color: S.dotRed    },
  chowking:  { merchant: 'Chowking',       category: 'Food & Dining',  color: S.dotRed    },
  mang:      { merchant: 'Mang Inasal',    category: 'Food & Dining',  color: S.dotRed    },
  grab:      { merchant: 'Grab',           category: 'Transport',      color: S.dotBlue   },
  angkas:    { merchant: 'Angkas',         category: 'Transport',      color: S.dotBlue   },
  lrt:       { merchant: 'LRT',            category: 'Transport',      color: S.dotBlue   },
  mrt:       { merchant: 'MRT',            category: 'Transport',      color: S.dotBlue   },
  sm:        { merchant: 'SM Supermarket', category: 'Groceries',      color: S.dotGreen  },
  puregold:  { merchant: 'Puregold',       category: 'Groceries',      color: S.dotGreen  },
  robinsons: { merchant: 'Robinsons',      category: 'Groceries',      color: S.dotGreen  },
  lazada:    { merchant: 'Lazada',         category: 'Shopping',       color: S.dotPurple },
  shopee:    { merchant: 'Shopee',         category: 'Shopping',       color: S.dotPurple },
  netflix:   { merchant: 'Netflix',        category: 'Subscriptions',  color: S.dotRed    },
  spotify:   { merchant: 'Spotify',        category: 'Subscriptions',  color: S.dotGreen  },
  meralco:   { merchant: 'Meralco',        category: 'Bills',          color: S.dotAmber  },
  maynilad:  { merchant: 'Maynilad',       category: 'Bills',          color: S.dotBlue   },
};

// ─── Quick Recents ────────────────────────────────────────────────────────────

const RECENTS: { label: string; text: string }[] = [
  { label: 'Jollibee ₱199',    text: 'jollibee 199'    },
  { label: 'Grab ₱145',        text: 'grab 145'        },
  { label: 'Starbucks ₱185',   text: 'starbucks 185'   },
  { label: 'SM Supermarket ₱1,240', text: 'sm 1240'   },
  { label: 'Netflix ₱549',     text: 'netflix 549'     },
];

type ParseResult = { merchant: string; category: string; color: string; amount: number } | null;

function parseEntry(text: string): ParseResult {
  const lower = text.toLowerCase().trim();
  if (!lower) return null;
  const amountMatch = lower.match(/\d+(\.\d{1,2})?/);
  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[0]);
  if (amount <= 0) return null;
  for (const key of Object.keys(MERCHANT_MAP)) {
    if (lower.includes(key)) return { ...MERCHANT_MAP[key], amount };
  }
  const firstWord = lower.split(/\s+/)[0];
  if (firstWord && firstWord.length > 1) {
    return {
      merchant: firstWord.charAt(0).toUpperCase() + firstWord.slice(1),
      category: 'Other',
      color: S.dotGray,
      amount,
    };
  }
  return null;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ModalScreen() {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(true);
  const [text, setText] = useState('');
  const parsed = parseEntry(text);

  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(() => router.back(), 320);
  }, []);

  const handleLog = useCallback(() => {
    if (!parsed) return;
    Vibration.vibrate(45);
    handleClose();
  }, [parsed, handleClose]);

  return (
    <View style={styles.root}>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={handleClose}
      >
      <View style={styles.modalRoot}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kvWrap}
        pointerEvents="box-none"
      >
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 8, 28) }]}>
          <View style={styles.handle} />

          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Log expense</Text>
              <Text style={styles.subtitle}>Type naturally. AI parses the rest.</Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.55 }]}
              hitSlop={14}
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Quick recents */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentsRow}
            keyboardShouldPersistTaps="always"
          >
            {RECENTS.map((r) => (
              <Pressable
                key={r.text}
                style={({ pressed }) => [styles.recentChip, pressed && { opacity: 0.65 }]}
                onPress={() => setText(r.text)}
              >
                <Text style={styles.recentChipText}>{r.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <TextInput
            style={styles.input}
            placeholder="try: jollibee 150, grab 90..."
            placeholderTextColor={S.textMuted}
            value={text}
            onChangeText={setText}
            autoFocus
            multiline
            returnKeyType="done"
          />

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

          <Pressable
            style={({ pressed }) => [
              styles.cta,
              !parsed && styles.ctaDisabled,
              pressed && parsed && { opacity: 0.85 },
            ]}
            onPress={handleLog}
            disabled={!parsed}
          >
            <Text style={[styles.ctaText, !parsed && styles.ctaTextDisabled]}>
              Log Expense
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  kvWrap: {
    ...StyleSheet.absoluteFillObject,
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
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 28,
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
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  closeBtnText: {
    fontSize: 11,
    color: S.textSub,
    fontWeight: '600',
  },
  recentsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  recentChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
  },
  recentChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: S.text,
  },
  input: {
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    color: S.text,
    minHeight: 96,
    textAlignVertical: 'top',
    fontWeight: '400',
    lineHeight: 26,
  },
  preview: {
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  previewEmpty: {
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 18,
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
    backgroundColor: S.orange,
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
