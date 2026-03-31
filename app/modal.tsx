import React, { useState, useCallback, useEffect, useRef } from "react";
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
  Animated as RNAnimated,
  PanResponder,
  InputAccessoryView,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
  FadeIn,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import {
  useAudioRecorder,
  RecordingPresets,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
} from "expo-audio";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { S } from "@/constants/theme";
import { CATEGORIES, useAllCategories, getCategoryColor } from "@/constants/categories";
import { parseEntry, parseEntryFast } from "@/lib/ai/parse-entry";
import { transcribeAudio } from "@/lib/ai/transcribe";
import { scanReceipt } from "@/lib/ai/scan-receipt";
import { saveTransaction } from "@/lib/storage/transactions";
import { scheduleAllNotifications } from "@/lib/notifications/triggers";
import { useAccountStore } from "@/stores/account-store";
import { useUserStore } from "@/stores/user-store";
import { useDebtStore } from "@/stores/debt-store";
import { useFmt, useCurrencySymbol } from "@/lib/utils/currency";
import { looksLikeUtang, parseUtang } from "@/lib/parsers/utang-parser";
import type { ParsedEntry, InputMode } from "@/types";

type TxType = "expense" | "income";

const SCREEN = Dimensions.get("window");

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
      withTiming(FINDER_H - 2, {
        duration: 1800,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true,
    );
    return () => cancelAnimation(scanY);
  }, []);

  const scanLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanY.value }],
  }));

  const [scanError, setScanError] = useState<string | null>(null);

  const handleCapture = async () => {
    if (!cameraRef.current || scanning) return;
    setScanning(true);
    setScanError(null);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      // Low quality is fine for OCR and keeps payload small (~200-400KB base64)
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.2,
        base64: true,
        exif: false,
      });
      if (!photo.base64) throw new Error('No image data returned');
      const text = await scanReceipt(photo.base64);
      if (text) {
        onResult(text);
      } else {
        setScanError("No receipt detected. Try again.");
        setScanning(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Scan failed';
      setScanError(msg);
      setScanning(false);
    }
  };

  if (!permission) return null;

  if (!permission.granted) {
    return (
      <View style={sc.permWrap}>
        <Ionicons
          name="camera-outline"
          size={48}
          color="rgba(255,255,255,0.4)"
        />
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
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
      />

      <View style={sc.overlayTop} />
      <View style={sc.overlayRow}>
        <View style={sc.overlaySide} />
        <View style={sc.finder}>
          <View style={[sc.corner, sc.cornerTL]}>
            <View style={[sc.cornerH, { backgroundColor: S.orange }]} />
            <View style={[sc.cornerV, { backgroundColor: S.orange }]} />
          </View>
          <View style={[sc.corner, sc.cornerTR]}>
            <View style={[sc.cornerH, { backgroundColor: S.orange }]} />
            <View
              style={[sc.cornerV, sc.cornerVR, { backgroundColor: S.orange }]}
            />
          </View>
          <View style={[sc.corner, sc.cornerBL]}>
            <View
              style={[sc.cornerH, sc.cornerHB, { backgroundColor: S.orange }]}
            />
            <View style={[sc.cornerV, { backgroundColor: S.orange }]} />
          </View>
          <View style={[sc.corner, sc.cornerBR]}>
            <View
              style={[sc.cornerH, sc.cornerHB, { backgroundColor: S.orange }]}
            />
            <View
              style={[sc.cornerV, sc.cornerVR, { backgroundColor: S.orange }]}
            />
          </View>

          <Animated.View style={[sc.scanLine, scanLineStyle]} />
        </View>
        <View style={sc.overlaySide} />
      </View>
      <View style={sc.overlayBottom} />

      <View style={[sc.topBar, { top: insets.top + 12 }]}>
        <Pressable onPress={onClose} hitSlop={16} style={sc.topBtn}>
          <Ionicons name="close" size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={sc.topLabel}>Scan Receipt</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={[sc.bottomBar, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={sc.instruction}>
          {scanError ?? "Point camera at your receipt"}
        </Text>
        <Pressable
          style={[sc.captureBtn, scanning && sc.captureBtnScanning]}
          onPress={handleCapture}
          disabled={scanning}
        >
          <View style={sc.captureBtnInner} />
        </Pressable>
        {scanning && <Text style={sc.scanningLabel}>Reading receipt...</Text>}
      </View>
    </View>
  );
}

// ─── Voice Input ──────────────────────────────────────────────────────────────

function VoiceInput({
  onResult,
  onCancel,
}: {
  onResult: (text: string) => void;
  onCancel: () => void;
}) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ring1 = useSharedValue(1);
  const ring2 = useSharedValue(1);

  const startPulse = () => {
    ring1.value = withRepeat(
      withSequence(
        withTiming(1.3, { duration: 550, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 550, easing: Easing.in(Easing.ease) }),
      ),
      -1,
    );
    ring2.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 275 }),
        withTiming(1.6, { duration: 650, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 650, easing: Easing.in(Easing.ease) }),
      ),
      -1,
    );
  };

  const stopPulse = () => {
    cancelAnimation(ring1);
    ring1.value = withTiming(1, { duration: 150 });
    cancelAnimation(ring2);
    ring2.value = withTiming(1, { duration: 150 });
  };

  const r1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1.value }],
    opacity: 0.15,
  }));
  const r2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2.value }],
    opacity: 0.08,
  }));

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
    setVoiceError(null);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await recorder.stop();
    try {
      const uri = recorder.uri;
      if (!uri) throw new Error('No recording file');
      const transcript = await transcribeAudio(uri);
      if (transcript) {
        onResult(transcript);
      } else {
        setProcessing(false);
        setVoiceError("Nothing heard. Try again.");
      }
    } catch (err) {
      setProcessing(false);
      setVoiceError(err instanceof Error ? err.message : 'Transcription failed. Try again.');
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recorder.stop().catch(() => null);
    };
  }, []);

  const fmt = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <View style={vo.wrap}>
      {processing ? (
        <View style={vo.processingWrap}>
          <Ionicons name="sparkles-outline" size={32} color={S.orange} />
          <Text style={vo.processingText}>Transcribing...</Text>
        </View>
      ) : voiceError ? (
        <View style={vo.processingWrap}>
          <Ionicons name="alert-circle-outline" size={32} color={S.textMuted} />
          <Text style={vo.processingText}>{voiceError}</Text>
          <Pressable onPress={startRecording} style={vo.retryBtn}>
            <Text style={vo.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : !recording ? (
        <>
          <View style={vo.micOuter}>
            <Pressable style={vo.micBtn} onPress={startRecording}>
              <Ionicons name="mic" size={28} color="#FFFFFF" />
            </Pressable>
          </View>
          <Text style={vo.hint}>Tap to start recording</Text>
        </>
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
          <Text style={vo.hint}>Tap to stop</Text>
        </>
      )}
      <Pressable onPress={onCancel} style={vo.cancelBtn} hitSlop={12}>
        <Text style={vo.cancelText}>Cancel</Text>
      </Pressable>
    </View>
  );
}

// ─── Legacy Input ─────────────────────────────────────────────────────────────

function LegacyInput({
  txType,
  amount,
  setAmount,
  description,
  setDescription,
  category,
  setCategory,
}: {
  txType: TxType;
  amount: string;
  setAmount: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
}) {
  const symbol = useCurrencySymbol();
  const allCategories = useAllCategories();
  const expenseCategories = allCategories.filter(
    (c) => c.name !== "Transfer" && c.name !== "Savings"
  );
  const isIncome = txType === "income";
  const descRef = useRef<any>(null);

  return (
    <View style={leg.wrap}>
      {/* Empty accessory view removes the Next/Done toolbar above decimal-pad keyboard on iOS */}
      {Platform.OS === "ios" && (
        <InputAccessoryView nativeID="legacy-amount">
          <View />
        </InputAccessoryView>
      )}

      {/* Amount */}
      <View style={leg.amountRow}>
        <Text style={leg.amountPrefix}>{symbol}</Text>
        <TextInput
          style={leg.amountInput}
          placeholder="0"
          placeholderTextColor={S.textMuted}
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ""))}
          keyboardType="decimal-pad"
          inputAccessoryViewID="legacy-amount"
          autoFocus
          returnKeyType="next"
          onSubmitEditing={() => descRef.current?.focus()}
        />
      </View>

      {/* Description */}
      <TextInput
        ref={descRef}
        style={leg.descInput}
        placeholder={
          isIncome ? "Source (salary, freelance...)" : "Description (optional)"
        }
        placeholderTextColor={S.textMuted}
        value={description}
        onChangeText={setDescription}
        returnKeyType="done"
      />

      {/* Category strip — expense only */}
      {!isIncome && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={leg.catStrip}
          keyboardShouldPersistTaps="handled"
        >
          {expenseCategories.map((cat) => {
            const active = category === cat.name;
            return (
              <Pressable
                key={cat.name}
                onPress={() => setCategory(cat.name)}
                style={[
                  leg.catChip,
                  active && {
                    backgroundColor: cat.color + "18",
                    borderColor: cat.color,
                  },
                ]}
              >
                <Ionicons
                  name={cat.icon as any}
                  size={14}
                  color={active ? cat.color : S.textMuted}
                />
                <Text
                  style={[
                    leg.catChipText,
                    active && { color: cat.color, fontWeight: "700" },
                  ]}
                  numberOfLines={1}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ModalScreen() {
  const insets = useSafeAreaInsets();
  const fmt = useFmt();
  const loggingMode    = useUserStore((s) => s.loggingMode);
  const setLoggingMode = useUserStore((s) => s.setLoggingMode);
  const isLegacy = loggingMode === "legacy";

  const [visible, setVisible] = useState(true);
  const [mode, setMode] = useState<InputMode>("text");
  const [text, setText] = useState("");
  const [parsedEntries, setParsedEntries] = useState<ParsedEntry[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<
    string | undefined
  >();
  const [txType, setTxType] = useState<TxType>("expense");
  const [logged, setLogged] = useState(false);
  const [isParsing, setIsParsing] = useState(false);

  const [categoryOverride, setCategoryOverride] = useState<string | null>(null);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const allCategories = useAllCategories();

  // Legacy mode state
  const [legacyAmount, setLegacyAmount] = useState("");
  const [legacyDesc, setLegacyDesc] = useState("");
  const [legacyCategory, setLegacyCategory] = useState("Food & Dining");

  // Track keyboard so we can collapse bottom padding when it's open
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const accounts = useAccountStore((s) => s.accounts);
  const addDebt  = useDebtStore((s) => s.addDebt);
  const parseSeq = useRef(0); // incremented each time we fire a parse; stale results are discarded

  // Default to first account
  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts.length]);

  // Swipe-to-dismiss
  const translateY = useRef(new RNAnimated.Value(0)).current;
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 100 || gs.vy > 0.4) {
          handleClose();
        } else {
          RNAnimated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  // Phase 1 — Tier 1 only (sync, 150 ms debounce).
  // Shows instant results for known merchants without waiting for AI.
  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed || !/\d/.test(trimmed)) {
      setParsedEntries([]);
      setIsParsing(false);
      return;
    }
    setIsParsing(true);
    const timer = setTimeout(() => {
      const fast = parseEntryFast(trimmed, { accountId: selectedAccountId });
      if (fast.length > 0) setParsedEntries(fast);
    }, 150);
    return () => clearTimeout(timer);
  }, [text, selectedAccountId]);

  // Phase 2 — Full parse with AI fallback (300 ms debounce).
  // Fires after typing pauses; overwrites Phase 1 result with richer data.
  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed || !/\d/.test(trimmed)) {
      setIsParsing(false);
      return;
    }
    const seq = ++parseSeq.current;
    const timer = setTimeout(async () => {
      const results = await parseEntry(trimmed, {
        accountId: selectedAccountId,
      });
      if (parseSeq.current !== seq) return; // stale — user typed more, discard
      if (results.length > 0) setParsedEntries(results);
      setIsParsing(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [text, selectedAccountId]);

  const isExpense = txType === "expense";
  const typeColor = isExpense ? S.red : S.green;

  const handleTextChange = (val: string) => {
    setText(val);
    setCategoryOverride(null);
    setShowCategoryPicker(false);
    const lower = val.toLowerCase();

    // Income / expense detection
    if (
      val.trimStart().startsWith("+") ||
      lower.includes("income") ||
      lower.includes("salary") ||
      lower.includes("freelance")
    ) {
      setTxType("income");
    } else if (val.trimStart().startsWith("-") || lower.includes("expense")) {
      setTxType("expense");
    }

    // Utang auto-type: i_owe = I received money (income), owed_to_me = I gave (expense)
    if (looksLikeUtang(lower)) {
      const utang = parseUtang(lower);
      if (utang) {
        setTxType(utang.direction === 'i_owe' ? 'income' : 'expense');
      }
    }

    // Account detection — update chip in real-time (longest name wins)
    const sorted = [...accounts].sort((a, b) => b.name.length - a.name.length);
    for (const acc of sorted) {
      const name = acc.name.toLowerCase().trim();
      if (!name) continue;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
        setSelectedAccountId(acc.id);
        return;
      }
    }
  };

  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(() => router.back(), 320);
  }, []);

  const handleLog = useCallback(async () => {
    Keyboard.dismiss();
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const isIncome = txType === "income";

    if (isLegacy) {
      const amt = parseFloat(legacyAmount);
      if (!(amt > 0)) return;
      const cat = isIncome ? "Income" : legacyCategory;
      saveTransaction({
        rawText: legacyDesc || legacyAmount,
        merchant: legacyDesc.trim() || (isIncome ? "Income" : "Expense"),
        category: cat,
        amount: amt,
        quantity: 1,
        type: txType,
        accountId: selectedAccountId ?? "",
        date: Date.now(),
        status: "parsed",
        parseTier: 1,
        notes: "",
        color: isIncome ? S.green : getCategoryColor(cat),
      });
    } else {
      if (parsedEntries.length === 0) return;
      for (const entry of parsedEntries) {
        saveTransaction({
          rawText: text,
          merchant: entry.merchant,
          category: isIncome ? "Income" : (categoryOverride ?? entry.category),
          amount: entry.amount,
          quantity: entry.quantity,
          type: txType,
          accountId: entry.accountId ?? selectedAccountId ?? "",
          date: entry.date,
          status: "parsed",
          parseTier: entry.parseTier,
          notes: "",
          color: isIncome ? S.green : (categoryOverride ? getCategoryColor(categoryOverride) : entry.color),
        });
      }
    }

    // ── Utang detection ─────────────────────────────────────────────────────
    // If the input looks like an utang, also create a debt record.
    // i_owe   → user received money → income transaction
    // owed_to_me → user gave money  → expense transaction
    const rawForUtang = isLegacy ? legacyDesc : text;
    if (looksLikeUtang(rawForUtang)) {
      const utang = parseUtang(rawForUtang);
      if (utang) {
        addDebt({
          direction: utang.direction,
          person:    utang.person,
          amount:    utang.amount,
          reason:    utang.reason,
          date:      Date.now(),
          accountId: selectedAccountId ?? undefined,
        });
      }
    }

    scheduleAllNotifications().catch(() => null);
    setLogged(true);
    setTimeout(() => {
      setVisible(false);
      setTimeout(() => router.back(), 320);
    }, 700);
  }, [
    isLegacy,
    legacyAmount,
    legacyDesc,
    legacyCategory,
    parsedEntries,
    text,
    txType,
    selectedAccountId,
    addDebt,
  ]);

  const handleVoiceResult = useCallback(
    (result: string) => {
      if (isLegacy) setLegacyDesc(result);
      else setText(result);
      setMode("text");
    },
    [isLegacy],
  );

  const handleReceiptResult = useCallback(
    (result: string) => {
      if (isLegacy) setLegacyDesc(result);
      else setText(result);
      setMode("text");
    },
    [isLegacy],
  );

  const first = parsedEntries[0];
  const multiCount = parsedEntries.length;
  const isLogging =
    mode === "text" &&
    (isLegacy ? parseFloat(legacyAmount) > 0 : parsedEntries.length > 0);

  return (
    <View style={styles.root}>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={handleClose}
      >
        {/* ── Receipt — full screen ── */}
        {mode === "receipt" ? (
          <ReceiptScanner
            onClose={() => setMode("text")}
            onResult={handleReceiptResult}
          />
        ) : (
          <KeyboardAvoidingView
            behavior="padding"
            style={{ flex: 1 }}
          >
            <View style={styles.modalRoot}>
              <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
              <RNAnimated.View
                style={[
                  styles.sheet,
                  {
                    paddingBottom: keyboardVisible
                      ? 8
                      : Math.max(insets.bottom + 8, 24),
                    transform: [{ translateY }],
                  },
                ]}
              >
                <View style={styles.handleWrap} {...panResponder.panHandlers}>
                  <View style={styles.handle} />
                </View>

                {/* Type toggle + close */}
                <View style={styles.titleRow}>
                  <View style={styles.typeSwitch}>
                    {(["expense", "income"] as TxType[]).map((t) => {
                      const active = txType === t;
                      const color = t === "expense" ? S.red : S.green;
                      return (
                        <Pressable
                          key={t}
                          onPress={() => setTxType(t)}
                          style={[
                            styles.typeSeg,
                            active && { backgroundColor: color },
                          ]}
                        >
                          <Text
                            style={[
                              styles.typeSegText,
                              active && styles.typeSegTextActive,
                            ]}
                          >
                            {t === "expense" ? "− Expense" : "+ Income"}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.titleRowRight}>
                    <Pressable
                      onPress={() => setLoggingMode(isLegacy ? "smart" : "legacy")}
                      style={({ pressed }) => [styles.logModeBtn, pressed && { opacity: 0.6 }]}
                      hitSlop={10}
                    >
                      <Ionicons
                        name={isLegacy ? "pencil-outline" : "sparkles-outline"}
                        size={11}
                        color={isLegacy ? S.textMuted : S.orange}
                      />
                      <Text style={[styles.logModeBtnText, !isLegacy && { color: S.orange }]}>
                        {isLegacy ? "Manual" : "AI"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={handleClose}
                      style={({ pressed }) => [
                        styles.closeBtn,
                        pressed && { opacity: 0.55 },
                      ]}
                      hitSlop={14}
                    >
                      <Ionicons name="close" size={16} color={S.textSub} />
                    </Pressable>
                  </View>
                </View>

                {/* ── Mode switcher ── */}
                <View style={styles.modeTabs}>
                  {(["text", "voice", "receipt"] as InputMode[]).map((m) => {
                    const icon =
                      m === "text"
                        ? "pencil-outline"
                        : m === "voice"
                          ? "mic-outline"
                          : "camera-outline";
                    const label =
                      m === "text" ? "Type" : m === "voice" ? "Voice" : "Scan";
                    const active = mode === m;
                    return (
                      <Pressable
                        key={m}
                        style={[styles.modeTab, active && styles.modeTabActive]}
                        onPress={() => setMode(m)}
                      >
                        <Ionicons
                          name={icon}
                          size={15}
                          color={active ? S.orange : S.textMuted}
                        />
                        <Text
                          style={[
                            styles.modeTabText,
                            active && styles.modeTabTextActive,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* ── Text mode ── */}
                {mode === "text" &&
                  (isLegacy ? (
                    <LegacyInput
                      txType={txType}
                      amount={legacyAmount}
                      setAmount={setLegacyAmount}
                      description={legacyDesc}
                      setDescription={setLegacyDesc}
                      category={legacyCategory}
                      setCategory={setLegacyCategory}
                    />
                  ) : (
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

                      {first ? (
                        <Animated.View
                          entering={FadeIn.duration(200)}
                          style={styles.preview}
                        >
                          <View style={styles.previewLabelRow}>
                            <Text style={styles.previewLabel}>
                              {multiCount > 1
                                ? `${multiCount} ENTRIES DETECTED`
                                : "PREVIEW"}
                            </Text>
                            {isParsing && <View style={styles.parsingDot} />}
                            {!isParsing &&
                              parsedEntries.some((e) => e.parseTier === 3) && (
                                <View style={styles.aiBadge}>
                                  <Text style={styles.aiBadgeText}>AI</Text>
                                </View>
                              )}
                          </View>
                          <View style={styles.previewRow}>
                            <Text style={styles.previewMerchant} numberOfLines={1} ellipsizeMode="tail">
                              {multiCount > 1
                                ? parsedEntries.map((e) => e.merchant).join(", ")
                                : first.merchant}
                            </Text>
                            <View style={styles.previewRight}>
                              {multiCount === 1 && txType === "expense" && (
                                <Pressable
                                  onPress={() => setShowCategoryPicker((v) => !v)}
                                  style={({ pressed }) => [
                                    styles.catBadge,
                                    { backgroundColor: (categoryOverride ? getCategoryColor(categoryOverride) : first.color) + "22" },
                                    pressed && { opacity: 0.7 },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.catBadgeText,
                                      { color: categoryOverride ? getCategoryColor(categoryOverride) : first.color },
                                    ]}
                                  >
                                    {categoryOverride ?? first.category}
                                  </Text>
                                  <Ionicons
                                    name="chevron-down"
                                    size={9}
                                    color={categoryOverride ? getCategoryColor(categoryOverride) : first.color}
                                    style={{ marginLeft: 2, opacity: 0.7 }}
                                  />
                                </Pressable>
                              )}
                              <Text
                                style={[
                                  styles.previewAmount,
                                  { color: typeColor },
                                ]}
                              >
                                {isExpense ? "−" : "+"}{fmt(parsedEntries.reduce((s, e) => s + e.amount, 0))}
                              </Text>
                            </View>
                          </View>
                        </Animated.View>
                      ) : null}
                      {showCategoryPicker && first && multiCount === 1 && txType === "expense" && (
                        <Animated.View entering={FadeIn.duration(150)}>
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={styles.catPickerRow}
                          >
                            {allCategories.filter((c) => c.name !== "Income").map((cat) => {
                              const active = (categoryOverride ?? first.category) === cat.name;
                              return (
                                <Pressable
                                  key={cat.name}
                                  onPress={() => {
                                    setCategoryOverride(cat.name);
                                    setShowCategoryPicker(false);
                                  }}
                                  style={[
                                    styles.catPickerChip,
                                    active && { backgroundColor: cat.color + "22", borderColor: cat.color },
                                  ]}
                                >
                                  <Text style={[styles.catPickerChipText, active && { color: cat.color }]}>
                                    {cat.name}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </ScrollView>
                        </Animated.View>
                      )}
                      {!first && isParsing && (
                        <Animated.View
                          entering={FadeIn.duration(150)}
                          style={styles.parsingRow}
                        >
                          <View style={styles.parsingDot} />
                          <Text style={styles.parsingText}>Parsing...</Text>
                        </Animated.View>
                      )}
                    </>
                  ))}

                {/* ── Voice mode ── */}
                {mode === "voice" && (
                  <VoiceInput
                    onResult={handleVoiceResult}
                    onCancel={() => setMode("text")}
                  />
                )}

                {/* ── Account row ── */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.accountChips}
                  keyboardShouldPersistTaps="always"
                >
                  {accounts.map((a) => (
                    <Pressable
                      key={a.id}
                      style={[
                        styles.accountChip,
                        selectedAccountId === a.id && styles.accountChipActive,
                      ]}
                      onPress={() => setSelectedAccountId(a.id)}
                    >
                      <Text
                        style={[
                          styles.accountChipText,
                          selectedAccountId === a.id &&
                            styles.accountChipTextActive,
                        ]}
                      >
                        {a.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {/* ── Log button / success ── */}
                {logged ? (
                  <Animated.View
                    entering={FadeIn.duration(100)}
                    style={styles.logBtnSuccess}
                  >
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
                    <Text
                      style={[
                        styles.logBtnText,
                        !isLogging && styles.logBtnTextDisabled,
                      ]}
                    >
                      {first?.type === "income" || txType === "income"
                        ? "Log income"
                        : multiCount > 1
                          ? `Log ${multiCount} entries`
                          : "Log expense"}
                    </Text>
                    <Ionicons
                      name="arrow-up"
                      size={16}
                      color={isLogging ? "#FFFFFF" : S.textMuted}
                    />
                  </Pressable>
                )}
              </RNAnimated.View>
            </View>
          </KeyboardAvoidingView>
        )}
      </Modal>
    </View>
  );
}

// ─── Sheet styles ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  handleWrap: {
    alignItems: "center",
    paddingVertical: 6,
    marginTop: -6,
    marginBottom: -2,
  },
  sheet: {
    backgroundColor: S.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 14,
    shadowColor: "#000",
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
    alignSelf: "center",
    marginBottom: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  typeSwitch: {
    flexDirection: "row",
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
    alignItems: "center",
  },
  typeSegText: {
    fontSize: 12,
    fontWeight: "600",
    color: S.textMuted,
  },
  typeSegTextActive: {
    color: "#FFFFFF",
  },
  titleRowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logModeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: S.radiusPill,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
  },
  logModeBtnText: {
    fontSize: 11,
    fontWeight: "600",
    color: S.textMuted,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: "center",
    justifyContent: "center",
  },

  // Mode tabs
  modeTabs: {
    flexDirection: "row",
    backgroundColor: S.bgPage,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: S.border,
    padding: 3,
    gap: 2,
  },
  modeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  modeTabActive: {
    backgroundColor: S.bgSurface,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  modeTabText: { fontSize: 13, fontWeight: "600", color: S.textMuted },
  modeTabTextActive: { color: S.orange },

  // Input
  input: {
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    color: S.text,
    minHeight: 88,
    textAlignVertical: "top",
    fontWeight: "400",
    lineHeight: 26,
  },

  // Preview
  preview: {
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 7,
  },
  previewLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  previewLabel: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: S.textMuted,
    textTransform: "uppercase",
  },
  aiBadge: {
    backgroundColor: S.orange + "22",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  aiBadgeText: {
    fontSize: 8,
    fontWeight: "800",
    color: S.orange,
    letterSpacing: 0.8,
  },
  parsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: S.textMuted,
    opacity: 0.5,
  },
  parsingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: 4,
  },
  parsingText: {
    fontSize: 12,
    color: S.textMuted,
    fontWeight: "500",
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  previewMerchant: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: S.text,
    letterSpacing: -0.3,
  },
  previewRight: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0 },
  catBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, maxWidth: 130 },
  catBadgeText: { fontSize: 12, fontWeight: "600", letterSpacing: 0.1 },
  catPickerRow: { flexDirection: "row", gap: 6, paddingVertical: 2 },
  catPickerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
  },
  catPickerChipText: { fontSize: 12, fontWeight: "600", color: S.textMuted },
  previewAmount: {
    fontSize: 18,
    fontWeight: "800",
    color: S.text,
    letterSpacing: -0.5,
  },

  accountChips: { flexDirection: "row", gap: 6, alignItems: "center" },
  accountChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: S.bgPage,
    borderWidth: 1,
    borderColor: S.border,
  },
  accountChipActive: { backgroundColor: S.bgDark, borderColor: S.bgDark },
  accountChipText: { fontSize: 13, fontWeight: "600", color: S.textSub },
  accountChipTextActive: { color: "#FFFFFF" },

  logBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 16,
    borderRadius: 18,
    backgroundColor: S.orange,
  },
  logBtnDisabled: { backgroundColor: S.border },
  logBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.1,
  },
  logBtnTextDisabled: { color: S.textMuted },

  logBtnSuccess: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 18,
    backgroundColor: S.green,
  },
});

// ─── Receipt scanner styles ───────────────────────────────────────────────────

const OVERLAY_SIDE = (SCREEN.width - FINDER_W) / 2;
const OVERLAY_V = (SCREEN.height - FINDER_H) / 2;

const sc = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },

  overlayTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: OVERLAY_V,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  overlayRow: {
    position: "absolute",
    top: OVERLAY_V,
    left: 0,
    right: 0,
    height: FINDER_H,
    flexDirection: "row",
  },
  overlaySide: { width: OVERLAY_SIDE, backgroundColor: "rgba(0,0,0,0.62)" },
  overlayBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    top: OVERLAY_V + FINDER_H,
    backgroundColor: "rgba(0,0,0,0.62)",
  },

  finder: {
    width: FINDER_W,
    height: FINDER_H,
    borderRadius: 16,
    overflow: "hidden",
  },

  corner: { position: "absolute", width: CORNER, height: CORNER },
  cornerTL: { top: 0, left: 0 },
  cornerTR: { top: 0, right: 0 },
  cornerBL: { bottom: 0, left: 0 },
  cornerBR: { bottom: 0, right: 0 },
  cornerH: {
    position: "absolute",
    top: 0,
    left: 0,
    width: CORNER,
    height: CORNER_T,
    borderRadius: 2,
  },
  cornerHB: { top: undefined, bottom: 0 },
  cornerV: {
    position: "absolute",
    top: 0,
    left: 0,
    width: CORNER_T,
    height: CORNER,
    borderRadius: 2,
  },
  cornerVR: { left: undefined, right: 0 },

  scanLine: {
    position: "absolute",
    left: 8,
    right: 8,
    height: 2,
    borderRadius: 1,
    backgroundColor: S.orange,
    shadowColor: S.orange,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 6,
  },

  topBar: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  topBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  topLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 16,
  },
  instruction: {
    fontSize: 14,
    color: "rgba(255,255,255,0.6)",
    fontWeight: "500",
  },
  captureBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  captureBtnScanning: { borderColor: S.orange },
  captureBtnInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
  },
  scanningLabel: { fontSize: 13, color: S.orange, fontWeight: "600" },

  permWrap: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 40,
  },
  permTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.4,
  },
  permSub: {
    fontSize: 14,
    color: "rgba(255,255,255,0.5)",
    textAlign: "center",
    lineHeight: 21,
  },
  permBtn: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: S.orange,
  },
  permBtnText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
  permCancel: {
    fontSize: 14,
    color: "rgba(255,255,255,0.4)",
    fontWeight: "500",
  },
});

// ─── Legacy input styles ──────────────────────────────────────────────────────

const leg = StyleSheet.create({
  wrap: { gap: 10 },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: S.bgPage,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
  },
  amountPrefix: {
    fontSize: 22,
    fontWeight: "700",
    color: S.textSub,
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: "700",
    color: S.text,
    letterSpacing: -0.8,
    paddingVertical: 12,
  },
  descInput: {
    backgroundColor: S.bgPage,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: S.text,
    fontWeight: "400",
  },
  catStrip: {
    flexDirection: "row",
    gap: 7,
    paddingRight: 4,
  },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgPage,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: "500",
    color: S.textMuted,
  },
});

// ─── Voice input styles ───────────────────────────────────────────────────────

const MIC_SIZE = 68;
const RING_BASE = MIC_SIZE;

const vo = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: 20, gap: 14 },
  timer: {
    fontSize: 32,
    fontWeight: "700",
    color: S.text,
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },
  micOuter: {
    width: RING_BASE * 2,
    height: RING_BASE * 2,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: { position: "absolute", borderRadius: 999 },
  ring1: { width: RING_BASE * 1.4, height: RING_BASE * 1.4 },
  ring2: { width: RING_BASE * 1.75, height: RING_BASE * 1.75 },
  micBtn: {
    width: MIC_SIZE,
    height: MIC_SIZE,
    borderRadius: MIC_SIZE / 2,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 12,
    zIndex: 10,
  },
  hint: { fontSize: 13, color: S.textSub, fontWeight: "400" },
  cancelBtn: { paddingVertical: 4 },
  cancelText: { fontSize: 13, color: S.textMuted, fontWeight: "500" },
  processingWrap: { alignItems: "center", gap: 8, paddingVertical: 28 },
  processingText: { fontSize: 16, fontWeight: "600", color: S.text, textAlign: "center" },
  retryBtn: {
    marginTop: 4,
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryText: { fontSize: 14, fontWeight: "700", color: "#FFF" },
});
