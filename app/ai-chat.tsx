import React, { useState, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { S } from '@/constants/theme';
import { useTransactionStore } from '@/stores/transaction-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useAccountStore } from '@/stores/account-store';
import type { Transaction, Subscription, Account } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: 'user' | 'ai';
  text: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) => '₱' + Math.round(n).toLocaleString('en-PH');

function getMonthRange(offset = 0) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - offset, 1, 0, 0, 0, 0);
  const end   = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0, 23, 59, 59, 999);
  return { from: start.getTime(), to: end.getTime(), days: end.getDate() };
}

function getWeekRange() {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay());
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { from: start.getTime(), to: end.getTime() };
}

function subMonthly(sub: Subscription): number {
  if (sub.frequency === 'Weekly') return sub.amount * 4.33;
  if (sub.frequency === 'Yearly') return sub.amount / 12;
  return sub.amount;
}

// ─── Groq chat call ───────────────────────────────────────────────────────────
// Sends the user's question + financial context to Groq. max_tokens=150 keeps
// responses short. Falls back to local processQuery if key is missing or fails.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.1-8b-instant';

async function callGroqChat(
  userMessage: string,
  ctx: { transactions: Transaction[]; subscriptions: Subscription[]; accounts: Account[] },
): Promise<string> {
  const API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
  if (!API_KEY) throw new Error('no key');

  const expenses = ctx.transactions.filter((tx) => tx.type === 'expense');
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
  const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
  const monthExp   = expenses.filter((tx) => tx.date >= monthStart && tx.date <= monthEnd);
  const total      = monthExp.reduce((s, tx) => s + tx.amount, 0);

  const catMap = new Map<string, number>();
  for (const tx of monthExp) catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
  const breakdown = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([c, a]) => `${c} ₱${Math.round(a).toLocaleString('en-PH')}`)
    .join(', ');

  const totalBal = ctx.accounts.reduce((s, a) => s + a.balance, 0);
  const activeSubs = ctx.subscriptions.filter((s) => s.status === 'active');
  const subMonthTotal = activeSubs.reduce((sum, s) => {
    if (s.frequency === 'Weekly') return sum + s.amount * 4.33;
    if (s.frequency === 'Yearly') return sum + s.amount / 12;
    return sum + s.amount;
  }, 0);

  const contextLine = [
    `This month: ₱${Math.round(total).toLocaleString('en-PH')} spent (${monthExp.length} transactions).`,
    breakdown ? `Categories: ${breakdown}.` : '',
    `Account balance: ₱${Math.round(totalBal).toLocaleString('en-PH')}.`,
    activeSubs.length > 0 ? `${activeSubs.length} active subs ≈ ₱${Math.round(subMonthTotal).toLocaleString('en-PH')}/mo.` : '',
  ].filter(Boolean).join(' ');

  const systemPrompt = `You are Monke AI, a short and direct Filipino personal finance assistant. Reply in max 2-3 short sentences. No bullet lists. Use Philippine Peso (₱). User's data: ${contextLine}`;

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: 150,
      temperature: 0.7,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userMessage },
      ],
    }),
  });

  if (!res.ok) throw new Error(`groq ${res.status}`);
  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content?.trim() ?? '';
  if (!text) throw new Error('empty response');
  return text;
}

// ─── Category keywords ────────────────────────────────────────────────────────

const CAT_KEYWORDS: Record<string, string[]> = {
  'Food & Dining':  ['food', 'dining', 'eat', 'restaurant', 'lunch', 'dinner', 'breakfast', 'merienda', 'jollibee', 'mcdo', 'mcdonald', 'kfc', 'chowking', 'grab food', 'foodpanda', 'takeout'],
  'Transport':      ['transport', 'grab', 'commute', 'taxi', 'bus', 'jeep', 'jeepney', 'mrt', 'lrt', 'fare', 'angkas', 'ride'],
  'Groceries':      ['grocery', 'groceries', 'market', 'supermarket', 'puregold', 'robinsons', 'shopwise', 'landers'],
  'Coffee':         ['coffee', 'starbucks', 'cbtl', 'cafe', 'café', 'milk tea', 'milktea', 'boba'],
  'Shopping':       ['shopping', 'shop', 'clothes', 'clothing', 'lazada', 'shopee', 'zalora', 'uniqlo'],
  'Bills':          ['bill', 'bills', 'electric', 'water', 'internet', 'meralco', 'pldt', 'globe', 'smart', 'converge', 'utility'],
  'Health':         ['health', 'medicine', 'doctor', 'hospital', 'pharmacy', 'clinic', 'watsons', 'mercury'],
  'Entertainment':  ['entertainment', 'movie', 'cinema', 'gaming', 'game', 'concert'],
  'Subscriptions':  ['subscription', 'subscriptions', 'subs', 'recurring', 'netflix', 'spotify', 'disney', 'youtube'],
};

// ─── Query engine ─────────────────────────────────────────────────────────────

function processQuery(
  input: string,
  ctx: { transactions: Transaction[]; subscriptions: Subscription[]; accounts: Account[] }
): string {
  const q = input.toLowerCase().trim();
  const { transactions, subscriptions, accounts } = ctx;
  const expenses = transactions.filter((tx) => tx.type === 'expense');

  const isWeek = q.includes('week') || q.includes('this week');
  const isPrev = q.includes('last month') || q.includes('previous month');
  const range  = isWeek ? getWeekRange() : isPrev ? getMonthRange(1) : getMonthRange(0);
  const { days } = isPrev ? getMonthRange(1) : isWeek ? { days: 7 } : getMonthRange(0);
  const label  = isWeek ? 'this week' : isPrev ? 'last month' : 'this month';

  const periodExp = expenses.filter((tx) => tx.date >= range.from && tx.date <= range.to);
  const total     = periodExp.reduce((s, tx) => s + tx.amount, 0);

  const catMap = new Map<string, number>();
  for (const tx of periodExp) catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
  const catList = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);

  // Greetings
  if (/^(hi|hey|hello|sup|yo|good morning|good afternoon|kamusta|musta)/.test(q)) {
    return `Hey! Ask me anything — category totals, spending trends, subscriptions, or tips to spend smarter.`;
  }

  // Category-specific
  for (const [category, keywords] of Object.entries(CAT_KEYWORDS)) {
    if (keywords.some((kw) => q.includes(kw))) {
      const amt   = catMap.get(category) ?? 0;
      if (amt === 0) return `No ${category} expenses logged ${label}.`;
      const pct   = total > 0 ? Math.round((amt / total) * 100) : 0;
      const count = periodExp.filter((tx) => tx.category === category).length;
      const avgDay = days > 0 ? Math.round(amt / days) : 0;
      let r = `${fmt(amt)} on ${category} ${label} — ${pct}% of your total across ${count} transaction${count !== 1 ? 's' : ''}.`;
      if (pct > 40) r += `\n\nThat's a big chunk. Consider a daily limit to keep it in check.`;
      else if (avgDay > 0) r += `\n\nAbout ${fmt(avgDay)}/day.`;
      return r;
    }
  }

  // Total / how much
  if (q.includes('how much') || q.includes('total') || q.includes('spent') || q.includes('spend')) {
    if (periodExp.length === 0) return `No expenses logged ${label} yet.`;
    const avgDay = days > 0 ? Math.round(total / days) : 0;
    return `${fmt(total)} spent ${label} across ${periodExp.length} transaction${periodExp.length !== 1 ? 's' : ''}.\n\nAbout ${fmt(avgDay)}/day.`;
  }

  // Top / biggest
  if (q.includes('top') || q.includes('most') || q.includes('biggest') || q.includes('highest') || q.includes('where')) {
    if (catList.length === 0) return `No expenses logged ${label} yet.`;
    const [topCat, topAmt] = catList[0];
    const pct = total > 0 ? Math.round((topAmt / total) * 100) : 0;
    let r = `Your top category ${label} is ${topCat} — ${fmt(topAmt)} (${pct}% of total).`;
    if (catList.length > 1) r += `\n\nFollowed by ${catList[1][0]} at ${fmt(catList[1][1])}.`;
    return r;
  }

  // On track / projection
  if (q.includes('on track') || q.includes('budget') || q.includes('pace') || q.includes('project') || q.includes('rate') || q.includes('doing')) {
    if (total === 0) return `No expenses this month yet.`;
    const now = new Date();
    const day = now.getDate();
    const daysInMonth = getMonthRange(0).days;
    const projected = Math.round((total / day) * daysInMonth);
    return `${fmt(total)} spent so far (day ${day} of ${daysInMonth}).\n\nAt this pace → ${fmt(projected)} by month-end. ${daysInMonth - day} days left.`;
  }

  // Subscriptions
  if (q.includes('subscription') || q.includes('recurring') || q.includes('subs') || q.includes('netflix') || q.includes('spotify')) {
    const active = subscriptions.filter((s) => s.status === 'active');
    if (active.length === 0) return `No active subscriptions tracked. Add them in the Subscriptions tab.`;
    const monthly = active.reduce((sum, s) => sum + subMonthly(s), 0);
    const biggest = [...active].sort((a, b) => subMonthly(b) - subMonthly(a))[0];
    return `${active.length} active subscription${active.length !== 1 ? 's' : ''} costing about ${fmt(monthly)}/month.\n\nBiggest: ${biggest.name} at ${fmt(subMonthly(biggest))}/month.`;
  }

  // Balance / accounts
  if (q.includes('balance') || q.includes('account') || q.includes('gcash') || q.includes('maya') || q.includes('how much do i have') || q.includes('left')) {
    if (accounts.length === 0) return `No accounts set up yet. Go to the Accounts tab to add one.`;
    const totalBal = accounts.reduce((s, a) => s + a.balance, 0);
    if (accounts.length === 1) return `${accounts[0].name} balance: ${fmt(accounts[0].balance)}.`;
    return `Total across ${accounts.length} accounts: ${fmt(totalBal)}\n\n${accounts.map((a) => `${a.name}: ${fmt(a.balance)}`).join('\n')}`;
  }

  // Tips
  if (q.includes('tip') || q.includes('advice') || q.includes('suggest') || q.includes('help me') || q.includes('what should') || q.includes('recommend') || q.includes('improve') || q.includes('save')) {
    if (catList.length === 0) return `Log your expenses first and I'll give you tips based on your actual spending.`;
    const [topCat, topAmt] = catList[0];
    const pct = total > 0 ? Math.round((topAmt / total) * 100) : 0;
    if (pct > 45) {
      const dailyLimit = Math.round((topAmt / new Date().getDate()) * 0.8);
      return `Your biggest opportunity: ${topCat} is ${pct}% of your budget.\n\nTry a daily limit of ${fmt(dailyLimit)} for ${topCat}. That alone could save you meaningfully by month-end.`;
    }
    const active = subscriptions.filter((s) => s.status === 'active');
    if (active.length >= 3) {
      const monthly = active.reduce((sum, s) => sum + subMonthly(s), 0);
      return `You have ${active.length} active subscriptions costing ${fmt(monthly)}/month.\n\nReview if you're actively using all of them.`;
    }
    return `Your spending looks fairly balanced. Keep logging consistently — the more data I have, the sharper my advice gets.`;
  }

  // Comparison
  if (q.includes('compare') || q.includes('vs') || q.includes('versus') || q.includes('difference') || q.includes('change')) {
    const thisM = getMonthRange(0);
    const lastM = getMonthRange(1);
    const thisTotal = expenses.filter((tx) => tx.date >= thisM.from && tx.date <= thisM.to).reduce((s, tx) => s + tx.amount, 0);
    const lastTotal = expenses.filter((tx) => tx.date >= lastM.from && tx.date <= lastM.to).reduce((s, tx) => s + tx.amount, 0);
    if (lastTotal === 0) return `No data for last month to compare against yet.`;
    const diff = thisTotal - lastTotal;
    const pct  = Math.round((Math.abs(diff) / lastTotal) * 100);
    return `This month: ${fmt(thisTotal)}\nLast month: ${fmt(lastTotal)}\n\n${diff > 0 ? '↑' : '↓'} ${pct}% — ${fmt(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than last month.`;
  }

  // Fallback
  return `I can help with:\n\n· How much did I spend on food?\n· What's my top category?\n· Am I on track this month?\n· How are my subscriptions?\n· Any tips for me?`;
}

// ─── Suggestion chips ─────────────────────────────────────────────────────────

const SUGGESTIONS = [
  'How much did I spend this month?',
  'What\'s my top category?',
  'Am I on track?',
  'Any tips for me?',
  'How are my subscriptions?',
  'Compare this month vs last',
];

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AIChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput]     = useState('');
  const [typing, setTyping]   = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const inputRef  = useRef<TextInput>(null);

  const transactions  = useTransactionStore((s) => s.transactions);
  const subscriptions = useSubscriptionStore((s) => s.subscriptions);
  const accounts      = useAccountStore((s) => s.accounts);
  const ctx = useMemo(() => ({ transactions, subscriptions, accounts }), [transactions, subscriptions, accounts]);

  const hasMessages = messages.length > 0;

  const send = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setInput('');

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

    try {
      const response = await callGroqChat(trimmed, ctx);
      setMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), role: 'ai', text: response }]);
    } catch {
      // Fallback to local query engine if AI is unavailable
      const response = processQuery(trimmed, ctx);
      setMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), role: 'ai', text: response }]);
    } finally {
      setTyping(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    }
  }, [ctx]);

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <View style={styles.headerMid}>
          <Text style={styles.headerTitle}>Monke AI</Text>
          <View style={styles.onlineDot} />
        </View>
        <View style={styles.betaWrap}>
          <Text style={styles.betaText}>BETA</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            !hasMessages && styles.scrollContentCentered,
            { paddingBottom: 16 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {!hasMessages ? (
            /* ── Welcome / empty state ── */
            <View style={styles.welcome}>
              <View style={styles.welcomeAvatar}>
                <Text style={styles.welcomeAvatarText}>M</Text>
              </View>
              <Text style={styles.welcomeTitle}>Ask me anything</Text>
              <Text style={styles.welcomeSub}>
                Your personal finance assistant.{'\n'}Ask about spending, tips, or trends.
              </Text>
              <View style={styles.chips}>
                {SUGGESTIONS.map((s) => (
                  <Pressable
                    key={s}
                    style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
                    onPress={() => send(s)}
                  >
                    <Text style={styles.chipText}>{s}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            /* ── Messages ── */
            <View style={styles.messages}>
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const prevSameRole = idx > 0 && messages[idx - 1].role === msg.role;
                return (
                  <View key={msg.id} style={[styles.msgRow, isUser && styles.msgRowUser]}>
                    {!isUser && !prevSameRole && (
                      <Text style={styles.aiLabel}>Monke AI</Text>
                    )}
                    <View style={[
                      styles.bubble,
                      isUser ? styles.bubbleUser : styles.bubbleAI,
                      prevSameRole && (isUser ? styles.bubbleUserStacked : styles.bubbleAIStacked),
                    ]}>
                      <Text style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>
                        {msg.text}
                      </Text>
                    </View>
                  </View>
                );
              })}

              {/* Typing */}
              {typing && (
                <View style={styles.msgRow}>
                  <Text style={styles.aiLabel}>Monke AI</Text>
                  <View style={[styles.bubble, styles.bubbleAI]}>
                    <Text style={styles.typingDots}>· · ·</Text>
                  </View>
                </View>
              )}

              {/* Follow-up chips after last AI message */}
              {!typing && messages.length > 0 && messages[messages.length - 1].role === 'ai' && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.followUpRow}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {SUGGESTIONS.slice(0, 4).map((s) => (
                    <Pressable
                      key={s}
                      style={({ pressed }) => [styles.chipSmall, pressed && { opacity: 0.7 }]}
                      onPress={() => send(s)}
                    >
                      <Text style={styles.chipSmallText}>{s}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>
          )}
        </ScrollView>

        {/* Input bar */}
        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <TextInput
            ref={inputRef}
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about your spending..."
            placeholderTextColor={S.textMuted}
            returnKeyType="send"
            onSubmitEditing={() => send(input)}
            multiline={false}
          />
          <Pressable
            style={({ pressed }) => [
              styles.sendBtn,
              (!input.trim() || typing) && styles.sendBtnOff,
              pressed && { opacity: 0.8 },
            ]}
            onPress={() => send(input)}
            disabled={!input.trim() || typing}
          >
            <Text style={[styles.sendText, (!input.trim() || typing) && styles.sendTextOff]}>
              Send
            </Text>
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
    backgroundColor: S.bgPage,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: S.bgSurface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '600', color: S.textSub },
  headerMid: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: S.text, letterSpacing: -0.3 },
  onlineDot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: S.green,
  },
  betaWrap: {
    width: 60, alignItems: 'flex-end',
    backgroundColor: S.amberSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'center',
  },
  betaText: { fontSize: 9, fontWeight: '800', color: S.amber, letterSpacing: 1 },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24 },
  scrollContentCentered: { flex: 1, justifyContent: 'center' },

  // Welcome
  welcome: { alignItems: 'center', gap: 12, paddingHorizontal: 8 },
  welcomeAvatar: {
    width: 56, height: 56, borderRadius: 18,
    backgroundColor: S.bgDark,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 4,
  },
  welcomeAvatarText: { fontSize: 22, fontWeight: '800', color: '#FFF' },
  welcomeTitle: { fontSize: 22, fontWeight: '800', color: S.text, letterSpacing: -0.6 },
  welcomeSub: {
    fontSize: 14, color: S.textSub, textAlign: 'center',
    lineHeight: 21, fontWeight: '400',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 },
  chip: {
    backgroundColor: S.bgSurface,
    borderWidth: 1, borderColor: S.border,
    borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 9,
  },
  chipText: { fontSize: 13, fontWeight: '500', color: S.text },

  // Messages
  messages: { gap: 4 },
  msgRow: { alignItems: 'flex-start', gap: 3 },
  msgRowUser: { alignItems: 'flex-end' },
  aiLabel: { fontSize: 11, fontWeight: '600', color: S.amber, marginBottom: 2, marginLeft: 2, letterSpacing: 0.3 },

  bubble: {
    maxWidth: '80%',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  bubbleAI: {
    backgroundColor: S.bgSurface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    borderTopLeftRadius: 6,
    alignSelf: 'flex-start',
  },
  bubbleAIStacked: { borderTopLeftRadius: 20 },
  bubbleUser: {
    backgroundColor: S.orange,
    borderTopRightRadius: 6,
    alignSelf: 'flex-end',
  },
  bubbleUserStacked: { borderTopRightRadius: 20 },
  bubbleText: { fontSize: 14, color: S.text, lineHeight: 22, fontWeight: '400' },
  bubbleTextUser: { color: '#FFF', fontWeight: '500' },

  typingDots: { fontSize: 18, color: S.textMuted, letterSpacing: 4 },

  // Follow-up chips
  followUpRow: { marginTop: 8, marginLeft: 2 },
  chipSmall: {
    backgroundColor: S.bgSurface,
    borderWidth: 1, borderColor: S.border,
    borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 7,
    flexShrink: 0,
  },
  chipSmallText: { fontSize: 12, fontWeight: '500', color: S.text },

  // Input bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: S.border,
    backgroundColor: S.bgSurface,
  },
  input: {
    flex: 1,
    backgroundColor: S.bgPage,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 14,
    color: S.text,
    borderWidth: 1,
    borderColor: S.border,
  },
  sendBtn: {
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  sendBtnOff: { backgroundColor: S.border },
  sendText: { fontSize: 14, fontWeight: '700', color: '#FFF' },
  sendTextOff: { color: S.textMuted },
});
