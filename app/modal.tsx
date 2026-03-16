import React, { useState, useCallback, useEffect, useRef } from 'react';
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
  Dimensions,
  Keyboard,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
  FadeIn,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  useAudioRecorder,
  RecordingPresets,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

const SCREEN = Dimensions.get('window');

// ─── Types ────────────────────────────────────────────────────────────────────

type InputMode = 'text' | 'voice' | 'receipt';
type TxType    = 'expense' | 'income';
type ParseResult = { merchant: string; category: string; color: string; amount: number } | null;

// ─── Data ─────────────────────────────────────────────────────────────────────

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

const ACCOUNTS = [
  { id: 'cash',  label: 'Cash'  },
  { id: 'gcash', label: 'GCash' },
  { id: 'maya',  label: 'Maya'  },
  { id: 'bdo',   label: 'BDO'   },
];


// ─── Parser ───────────────────────────────────────────────────────────────────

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

// ─── Receipt Scanner ──────────────────────────────────────────────────────────

const FINDER_W = SCREEN.width * 0.78;
const FINDER_H = FINDER_W * 1.45;
const CORNER = 24;
const CORNER_T = 3;

function ReceiptScanner({
  onClose,
  onResult,
}: {
  onClose: () => void;
  onResult: (text: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  const scanY = useSharedValue(0);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []);

  useEffect(() => {
    scanY.value = withRepeat(
      withTiming(FINDER_H - 2, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => cancelAnimation(scanY);
  }, []);

  const scanLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanY.value }],
  }));

  const handleCapture = async () => {
    if (!cameraRef.current || scanning) return;
    setScanning(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await cameraRef.current.takePictureAsync({ quality: 0.7 });
      // TODO: send photo to OCR/AI endpoint → parse receipt
      // For now: mock result after brief delay
      setTimeout(() => {
        onResult('jollibee 199');
        setScanning(false);
      }, 900);
    } catch {
      setScanning(false);
    }
  };

  if (!permission) return null;

  if (!permission.granted) {
    return (
      <View style={sc.permWrap}>
        <Ionicons name="camera-outline" size={48} color="rgba(255,255,255,0.4)" />
        <Text style={sc.permTitle}>Camera access needed</Text>
        <Text style={sc.permSub}>To scan receipts, allow camera access.</Text>
        <Pressable style={sc.permBtn} onPress={requestPermission}>
          <Text style={sc.permBtnText}>Allow Camera</Text>
        </Pressable>
        <Pressable onPress={onClose} hitSlop={16} style={{ marginTop: 12 }}>
          <Text style={sc.permCancel}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={sc.root}>
      {/* Live camera feed */}
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />

      {/* Dark overlay outside viewfinder */}
      <View style={sc.overlayTop} />
      <View style={sc.overlayRow}>
        <View style={sc.overlaySide} />
        <View style={sc.finder}>
          {/* Corner brackets */}
          <View style={[sc.corner, sc.cornerTL]}>
            <View style={[sc.cornerH, { backgroundColor: S.orange }]} />
            <View style={[sc.cornerV, { backgroundColor: S.orange }]} />
          </View>
          <View style={[sc.corner, sc.cornerTR]}>
            <View style={[sc.cornerH, { backgroundColor: S.orange }]} />
            <View style={[sc.cornerV, sc.cornerVR, { backgroundColor: S.orange }]} />
          </View>
          <View style={[sc.corner, sc.cornerBL]}>
            <View style={[sc.cornerH, sc.cornerHB, { backgroundColor: S.orange }]} />
            <View style={[sc.cornerV, { backgroundColor: S.orange }]} />
          </View>
          <View style={[sc.corner, sc.cornerBR]}>
            <View style={[sc.cornerH, sc.cornerHB, { backgroundColor: S.orange }]} />
            <View style={[sc.cornerV, sc.cornerVR, { backgroundColor: S.orange }]} />
          </View>

          {/* Animated scan line */}
          <Animated.View style={[sc.scanLine, scanLineStyle]} />
        </View>
        <View style={sc.overlaySide} />
      </View>
      <View style={sc.overlayBottom} />

      {/* Top bar */}
      <View style={[sc.topBar, { top: insets.top + 12 }]}>
        <Pressable onPress={onClose} hitSlop={16} style={sc.topBtn}>
          <Ionicons name="close" size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={sc.topLabel}>Scan Receipt</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Bottom controls */}
      <View style={[sc.bottomBar, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={sc.instruction}>Point camera at your receipt</Text>
        <Pressable
          style={[sc.captureBtn, scanning && sc.captureBtnScanning]}
          onPress={handleCapture}
          disabled={scanning}
        >
          <View style={sc.captureBtnInner} />
        </Pressable>
        {scanning && <Text style={sc.scanningLabel}>Scanning...</Text>}
      </View>
    </View>
  );
}

// ─── Voice Input ──────────────────────────────────────────────────────────────

function VoiceInput({ onResult, onCancel }: { onResult: (text: string) => void; onCancel: () => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording,  setRecording]  = useState(false);
  const [processing, setProcessing] = useState(false);
  const [seconds,    setSeconds]    = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ring1 = useSharedValue(1);
  const ring2 = useSharedValue(1);

  const startPulse = () => {
    ring1.value = withRepeat(withSequence(
      withTiming(1.3, { duration: 550, easing: Easing.out(Easing.ease) }),
      withTiming(1,   { duration: 550, easing: Easing.in(Easing.ease) }),
    ), -1);
    ring2.value = withRepeat(withSequence(
      withTiming(1,   { duration: 275 }),
      withTiming(1.6, { duration: 650, easing: Easing.out(Easing.ease) }),
      withTiming(1,   { duration: 650, easing: Easing.in(Easing.ease) }),
    ), -1);
  };

  const stopPulse = () => {
    cancelAnimation(ring1); ring1.value = withTiming(1, { duration: 150 });
    cancelAnimation(ring2); ring2.value = withTiming(1, { duration: 150 });
  };

  const r1Style = useAnimatedStyle(() => ({ transform: [{ scale: ring1.value }], opacity: 0.15 }));
  const r2Style = useAnimatedStyle(() => ({ transform: [{ scale: ring2.value }], opacity: 0.08 }));

  const startRecording = async () => {
    const { granted } = await requestRecordingPermissionsAsync();
    if (!granted) return;
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    setRecording(true);
    setSeconds(0);
    startPulse();
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };

  const stopRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    stopPulse();
    setRecording(false);
    setProcessing(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await recorder.stop();
    // TODO: send recorder.uri to speech-to-text API (requires dev build)
    setTimeout(() => { setProcessing(false); onResult(''); }, 600);
  };

  useEffect(() => {
    startRecording();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recorder.stop().catch(() => null);
    };
  }, []);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <View style={vo.wrap}>
      {processing ? (
        <View style={vo.processingWrap}>
          <Ionicons name="sparkles-outline" size={32} color={S.orange} />
          <Text style={vo.processingText}>Processing...</Text>
          <Text style={vo.processingNote}>Voice transcription requires a dev build</Text>
        </View>
      ) : (
        <>
          <Text style={vo.timer}>{fmt(seconds)}</Text>
          <View style={vo.micOuter}>
            <Animated.View style={[vo.ring, vo.ring2, r2Style, { backgroundColor: S.orange }]} />
            <Animated.View style={[vo.ring, vo.ring1, r1Style, { backgroundColor: S.orange }]} />
            <Pressable style={vo.micBtn} onPress={stopRecording}>
              <Ionicons name="stop" size={28} color="#FFFFFF" />
            </Pressable>
          </View>
          <Text style={vo.hint}>Tap to stop recording</Text>
        </>
      )}
      <Pressable onPress={onCancel} style={vo.cancelBtn} hitSlop={12}>
        <Text style={vo.cancelText}>Cancel</Text>
      </Pressable>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ModalScreen() {
  const insets = useSafeAreaInsets();
  const [visible,    setVisible]    = useState(true);
  const [mode,       setMode]       = useState<InputMode>('text');
  const [text,       setText]       = useState('');
  const [accountIdx, setAccountIdx] = useState(0);
  const [txType,     setTxType]     = useState<TxType>('expense');
  const [logged,     setLogged]     = useState<ParseResult>(null);
  const parsed = parseEntry(text);

  const isExpense = txType === 'expense';
  const typeColor = isExpense ? S.red : S.green;

  const handleTextChange = (val: string) => {
    setText(val);
    const lower = val.toLowerCase();
    if (val.trimStart().startsWith('+') || lower.includes('income') || lower.includes('salary') || lower.includes('freelance')) {
      setTxType('income');
    } else if (val.trimStart().startsWith('-') || lower.includes('expense')) {
      setTxType('expense');
    }
  };

  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(() => router.back(), 320);
  }, []);

  const handleLog = useCallback(async () => {
    if (!parsed) return;
    Keyboard.dismiss();
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLogged(parsed);
    setTimeout(() => {
      setVisible(false);
      setTimeout(() => router.back(), 320);
    }, 700);
  }, [parsed]);

  const handleVoiceResult = useCallback((result: string) => {
    setText(result);
    setMode('text');
  }, []);

  const handleReceiptResult = useCallback((result: string) => {
    setText(result);
    setMode('text');
  }, []);

  const isLogging = mode === 'text' && !!parsed;

  return (
    <View style={styles.root}>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={handleClose}
      >
        {/* ── Receipt — full screen ── */}
        {mode === 'receipt' ? (
          <ReceiptScanner onClose={() => setMode('text')} onResult={handleReceiptResult} />
        ) : (
          <View style={styles.modalRoot}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={[styles.kvWrap, { pointerEvents: 'box-none' }]}
            >
              <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 8, 24) }]}>
                <View style={styles.handle} />

                {/* Type toggle + close */}
                <View style={styles.titleRow}>
                  <View style={styles.typeSwitch}>
                    {(['expense', 'income'] as TxType[]).map((t) => {
                      const active = txType === t;
                      const color  = t === 'expense' ? S.red : S.green;
                      return (
                        <Pressable
                          key={t}
                          onPress={() => setTxType(t)}
                          style={[styles.typeSeg, active && { backgroundColor: color }]}
                        >
                          <Text style={[styles.typeSegText, active && styles.typeSegTextActive]}>
                            {t === 'expense' ? '− Expense' : '+ Income'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Pressable
                    onPress={handleClose}
                    style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.55 }]}
                    hitSlop={14}
                  >
                    <Ionicons name="close" size={16} color={S.textSub} />
                  </Pressable>
                </View>

                {/* ── Mode switcher ── */}
                <View style={styles.modeTabs}>
                  {(['text', 'voice', 'receipt'] as InputMode[]).map((m) => {
                    const icon = m === 'text' ? 'pencil-outline' : m === 'voice' ? 'mic-outline' : 'camera-outline';
                    const label = m === 'text' ? 'Type' : m === 'voice' ? 'Voice' : 'Scan';
                    const active = mode === m;
                    return (
                      <Pressable
                        key={m}
                        style={[styles.modeTab, active && styles.modeTabActive]}
                        onPress={() => setMode(m)}
                      >
                        <Ionicons name={icon} size={15} color={active ? S.orange : S.textMuted} />
                        <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* ── Text mode ── */}
                {mode === 'text' && (
                  <>
                    <TextInput
                      style={styles.input}
                      placeholder="jollibee 150, grab 90..."
                      placeholderTextColor={S.textMuted}
                      value={text}
                      onChangeText={handleTextChange}
                      autoFocus
                      multiline
                      returnKeyType="done"
                    />


                    {parsed ? (
                      <Animated.View entering={FadeIn.duration(200)} style={styles.preview}>
                        <Text style={styles.previewLabel}>AI PREVIEW</Text>
                        <View style={styles.previewRow}>
                          <Text style={styles.previewMerchant}>{parsed.merchant}</Text>
                          <View style={styles.previewRight}>
                            <View style={[styles.catBadge, { backgroundColor: parsed.color + '22' }]}>
                              <Text style={[styles.catBadgeText, { color: parsed.color }]}>
                                {parsed.category}
                              </Text>
                            </View>
                            <Text style={[styles.previewAmount, { color: typeColor }]}>
                              {isExpense ? '−' : '+'} ₱{parsed.amount.toLocaleString('en-PH')}
                            </Text>
                          </View>
                        </View>
                      </Animated.View>
                    ) : null}
                  </>
                )}

                {/* ── Voice mode ── */}
                {mode === 'voice' && (
                  <VoiceInput
                    onResult={handleVoiceResult}
                    onCancel={() => setMode('text')}
                  />
                )}

                {/* ── Account row ── */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.accountChips}
                  keyboardShouldPersistTaps="always"
                >
                  {ACCOUNTS.map((a, i) => (
                    <Pressable
                      key={a.id}
                      style={[styles.accountChip, accountIdx === i && styles.accountChipActive]}
                      onPress={() => setAccountIdx(i)}
                    >
                      <Text style={[styles.accountChipText, accountIdx === i && styles.accountChipTextActive]}>
                        {a.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {/* ── Log button / success ── */}
                {logged ? (
                  <Animated.View entering={FadeIn.duration(100)} style={styles.logBtnSuccess}>
                    <Ionicons name="checkmark" size={24} color="#FFFFFF" />
                  </Animated.View>
                ) : (
                  <Pressable
                    style={({ pressed }) => [
                      styles.logBtn,
                      !isLogging && styles.logBtnDisabled,
                      pressed && isLogging && { opacity: 0.85 },
                    ]}
                    onPress={handleLog}
                    disabled={!isLogging}
                  >
                    <Text style={[styles.logBtnText, !isLogging && styles.logBtnTextDisabled]}>
                      Log {txType}
                    </Text>
                    <Ionicons name="arrow-up" size={16} color={isLogging ? '#FFFFFF' : S.textMuted} />
                  </Pressable>
                )}
              </View>
            </KeyboardAvoidingView>
          </View>
        )}
      </Modal>
    </View>
  );
}

// ─── Sheet styles ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  kvWrap: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 28,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: S.border, alignSelf: 'center', marginBottom: 2,
  },
  titleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  typeSwitch: {
    flexDirection: 'row',
    backgroundColor: S.bgPage,
    borderRadius: S.radiusPill,
    borderWidth: 1,
    borderColor: S.border,
    padding: 3,
    gap: 2,
  },
  typeSeg: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: S.radiusPill,
    alignItems: 'center',
  },
  typeSegText: {
    fontSize: 12, fontWeight: '600', color: S.textMuted,
  },
  typeSegTextActive: {
    color: '#FFFFFF',
  },
  closeBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border,
    alignItems: 'center', justifyContent: 'center',
  },

  // Mode tabs
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: S.bgPage,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: S.border,
    padding: 3,
    gap: 2,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  modeTabActive: { backgroundColor: S.bgSurface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
  modeTabText: { fontSize: 13, fontWeight: '600', color: S.textMuted },
  modeTabTextActive: { color: S.orange },

  // Input
  input: {
    backgroundColor: S.bgPage, borderRadius: 16, borderWidth: 1, borderColor: S.border,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 17, color: S.text,
    minHeight: 88, textAlignVertical: 'top', fontWeight: '400', lineHeight: 26,
  },

  // Preview
  preview: {
    backgroundColor: S.bgPage, borderRadius: 14, borderWidth: 1,
    borderColor: S.border, paddingHorizontal: 16, paddingVertical: 13, gap: 7,
  },
  previewLabel: {
    fontSize: 9, fontWeight: '700', letterSpacing: 1.5,
    color: S.textMuted, textTransform: 'uppercase',
  },
  previewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  previewMerchant: { fontSize: 17, fontWeight: '700', color: S.text, letterSpacing: -0.3 },
  previewRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  catBadgeText: { fontSize: 12, fontWeight: '600', letterSpacing: 0.1 },
  previewAmount: { fontSize: 18, fontWeight: '800', color: S.text, letterSpacing: -0.5 },

  accountChips: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  accountChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border,
  },
  accountChipActive: { backgroundColor: S.bgDark, borderColor: S.bgDark },
  accountChipText: { fontSize: 13, fontWeight: '600', color: S.textSub },
  accountChipTextActive: { color: '#FFFFFF' },

  logBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 16, borderRadius: 18,
    backgroundColor: S.orange,
  },
  logBtnDisabled: { backgroundColor: S.border },
  logBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.1 },
  logBtnTextDisabled: { color: S.textMuted },

  logBtnSuccess: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, borderRadius: 18,
    backgroundColor: S.green,
  },
});

// ─── Receipt scanner styles ───────────────────────────────────────────────────

const OVERLAY_SIDE = (SCREEN.width - FINDER_W) / 2;
const OVERLAY_V = (SCREEN.height - FINDER_H) / 2;

const sc = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },

  // Overlay panels that darken outside the viewfinder
  overlayTop: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: OVERLAY_V, backgroundColor: 'rgba(0,0,0,0.62)',
  },
  overlayRow: {
    position: 'absolute', top: OVERLAY_V, left: 0, right: 0,
    height: FINDER_H, flexDirection: 'row',
  },
  overlaySide: { width: OVERLAY_SIDE, backgroundColor: 'rgba(0,0,0,0.62)' },
  overlayBottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    top: OVERLAY_V + FINDER_H, backgroundColor: 'rgba(0,0,0,0.62)',
  },

  // Viewfinder
  finder: {
    width: FINDER_W, height: FINDER_H,
    borderRadius: 16, overflow: 'hidden',
  },

  // Corner brackets
  corner: { position: 'absolute', width: CORNER, height: CORNER },
  cornerTL: { top: 0, left: 0 },
  cornerTR: { top: 0, right: 0 },
  cornerBL: { bottom: 0, left: 0 },
  cornerBR: { bottom: 0, right: 0 },
  cornerH: { position: 'absolute', top: 0, left: 0, width: CORNER, height: CORNER_T, borderRadius: 2 },
  cornerHB: { top: undefined, bottom: 0 },
  cornerV: { position: 'absolute', top: 0, left: 0, width: CORNER_T, height: CORNER, borderRadius: 2 },
  cornerVR: { left: undefined, right: 0 },

  // Scan line
  scanLine: {
    position: 'absolute', left: 8, right: 8, height: 2, borderRadius: 1,
    backgroundColor: S.orange,
    shadowColor: S.orange, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9, shadowRadius: 6, elevation: 6,
  },

  // Top bar
  topBar: {
    position: 'absolute', left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 20,
  },
  topBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center', justifyContent: 'center',
  },
  topLabel: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.3 },

  // Bottom controls
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    alignItems: 'center', gap: 16,
  },
  instruction: { fontSize: 14, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  captureBtn: {
    width: 68, height: 68, borderRadius: 34,
    borderWidth: 3, borderColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
  },
  captureBtnScanning: { borderColor: S.orange },
  captureBtnInner: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#FFFFFF',
  },
  scanningLabel: { fontSize: 13, color: S.orange, fontWeight: '600' },

  // Permission screen
  permWrap: {
    flex: 1, backgroundColor: '#0A0A0A',
    alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 40,
  },
  permTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.4 },
  permSub: { fontSize: 14, color: 'rgba(255,255,255,0.5)', textAlign: 'center', lineHeight: 21 },
  permBtn: {
    marginTop: 8, paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: 999, backgroundColor: S.orange,
  },
  permBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  permCancel: { fontSize: 14, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },
});

// ─── Voice input styles ───────────────────────────────────────────────────────

const MIC_SIZE = 68;
const RING_BASE = MIC_SIZE;

const vo = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 20, gap: 14 },
  timer: { fontSize: 32, fontWeight: '700', color: S.text, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  micOuter: {
    width: RING_BASE * 2, height: RING_BASE * 2,
    alignItems: 'center', justifyContent: 'center',
  },
  ring: { position: 'absolute', borderRadius: 999 },
  ring1: { width: RING_BASE * 1.4, height: RING_BASE * 1.4 },
  ring2: { width: RING_BASE * 1.75, height: RING_BASE * 1.75 },
  micBtn: {
    width: MIC_SIZE, height: MIC_SIZE, borderRadius: MIC_SIZE / 2,
    backgroundColor: '#EF4444',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#EF4444', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45, shadowRadius: 12, elevation: 12, zIndex: 10,
  },
  hint: { fontSize: 13, color: S.textSub, fontWeight: '400' },
  cancelBtn: { paddingVertical: 4 },
  cancelText: { fontSize: 13, color: S.textMuted, fontWeight: '500' },
  processingWrap: { alignItems: 'center', gap: 8, paddingVertical: 28 },
  processingText: { fontSize: 16, fontWeight: '600', color: S.text },
  processingNote: { fontSize: 12, color: S.textMuted, fontWeight: '400', textAlign: 'center' },
});
