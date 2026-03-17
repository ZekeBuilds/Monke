import React, { useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { useSwipeDismiss } from '@/hooks/use-swipe-dismiss';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { S } from '@/constants/theme';
import { getCategoryColor } from '@/constants/categories';
import { useTransactionStore } from '@/stores/transaction-store';
import { usePro } from '@/hooks/use-pro';

// ─── Types ────────────────────────────────────────────────────────────────────

const PERIODS = ['Week', 'Month', 'Year'] as const;
type Period = (typeof PERIODS)[number];

interface TrendBar { label: string; amount: number }

interface InsightsData {
  total: number;
  transactions: number;
  avgDay: number;
  topCategory: string;
  vsLast: number;
  breakdown: { category: string; amount: number; pct: number; color: string }[];
  trend: TrendBar[];
}

// ─── Date helpers ─────────────────────────────────────────────────────────────

function getPeriodRange(period: Period, offset = 0): { from: number; to: number; days: number } {
  const now = new Date();
  if (period === 'Week') {
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() - offset * 7);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);
    return { from: startOfWeek.getTime(), to: endOfWeek.getTime(), days: 7 };
  }
  if (period === 'Month') {
    const year = now.getFullYear();
    const month = now.getMonth() - offset;
    const start = new Date(year, month, 1, 0, 0, 0, 0);
    const end   = new Date(year, month + 1, 0, 23, 59, 59, 999);
    return { from: start.getTime(), to: end.getTime(), days: end.getDate() };
  }
  const year  = now.getFullYear() - offset;
  const start = new Date(year, 0, 1, 0, 0, 0, 0);
  const end   = new Date(year, 11, 31, 23, 59, 59, 999);
  return { from: start.getTime(), to: end.getTime(), days: 365 };
}

function buildTrend(expenses: { date: number; amount: number }[], period: Period): TrendBar[] {
  if (period === 'Week') {
    const buckets = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => ({ label, amount: 0 }));
    for (const tx of expenses) buckets[new Date(tx.date).getDay()].amount += tx.amount;
    return buckets;
  }
  if (period === 'Month') {
    const buckets = ['W1', 'W2', 'W3', 'W4', 'W5'].map((label) => ({ label, amount: 0 }));
    for (const tx of expenses) {
      const weekIdx = Math.min(Math.floor((new Date(tx.date).getDate() - 1) / 7), 4);
      buckets[weekIdx].amount += tx.amount;
    }
    return buckets.filter((b, i) => i < 4 || b.amount > 0);
  }
  const buckets = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((label) => ({ label, amount: 0 }));
  for (const tx of expenses) buckets[new Date(tx.date).getMonth()].amount += tx.amount;
  return buckets;
}

// ─── Data hook ────────────────────────────────────────────────────────────────

function useInsightsData(period: Period): InsightsData {
  const transactions = useTransactionStore((s) => s.transactions);
  return useMemo(() => {
    const { from, to, days } = getPeriodRange(period, 0);
    const { from: prevFrom, to: prevTo } = getPeriodRange(period, 1);
    const current  = transactions.filter((tx) => tx.type === 'expense' && tx.date >= from && tx.date <= to);
    const previous = transactions.filter((tx) => tx.type === 'expense' && tx.date >= prevFrom && tx.date <= prevTo);
    const total     = current.reduce((s, tx) => s + tx.amount, 0);
    const prevTotal = previous.reduce((s, tx) => s + tx.amount, 0);
    const avgDay    = days > 0 ? Math.round(total / days) : 0;
    const vsLast    = prevTotal > 0 ? Math.round(((total - prevTotal) / prevTotal) * 100) : 0;
    const catMap    = new Map<string, number>();
    for (const tx of current) catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
    const breakdown = Array.from(catMap.entries())
      .map(([category, amount]) => ({ category, amount, pct: total > 0 ? Math.round((amount / total) * 100) : 0, color: getCategoryColor(category) }))
      .sort((a, b) => b.amount - a.amount);
    return { total, transactions: current.length, avgDay, topCategory: breakdown[0]?.category ?? '—', vsLast, breakdown, trend: buildTrend(current, period) };
  }, [transactions, period]);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── AI Personality (generated from data) ─────────────────────────────────────

const PERSONALITY_TYPES: Record<string, string> = {
  'Food & Dining': 'The Foodie',
  'Transport':     'The Commuter',
  'Groceries':     'The Home Cook',
  'Coffee':        'The Caffeine Addict',
  'Shopping':      'The Shopaholic',
  'Bills':         'The Responsible Adult',
  'Entertainment': 'The Experience Seeker',
  'Subscriptions': 'The Digital Native',
  'Health':        'The Wellness Warrior',
};

function generatePersonality(data: InsightsData, period: Period): { title: string; analysis: string } {
  if (data.breakdown.length === 0) {
    return { title: 'No data yet', analysis: 'Log some expenses this period and your spending personality will appear here.' };
  }

  const top = data.breakdown[0];
  const p   = period.toLowerCase();
  const title = PERSONALITY_TYPES[top.category] ?? 'The Balanced Spender';
  const lines: string[] = [];

  // Opening
  if (top.pct >= 50) {
    lines.push(`Based on your spending this ${p}, you're ${title}. ${top.category} dominates your budget at ${top.pct}% — that's more than half of everything you spent.`);
  } else if (top.pct >= 35) {
    lines.push(`Based on your spending this ${p}, you're ${title}. ${top.category} leads your budget by a wide margin, taking up ${top.pct}% of your total.`);
  } else {
    const second = data.breakdown[1];
    lines.push(`Based on your spending this ${p}, you're ${title}. ${top.category} leads at ${top.pct}%${second ? `, followed by ${second.category} at ${second.pct}%` : ''}.`);
  }

  // Context line
  if (data.vsLast > 20) {
    lines.push(`Your spending is up ${data.vsLast}% from last ${p} — worth reviewing if this aligns with where you want to be.`);
  } else if (data.vsLast < -15) {
    lines.push(`You've pulled back ${Math.abs(data.vsLast)}% from last ${p}. That kind of discipline compounds over time.`);
  } else if (data.breakdown.length >= 2) {
    const combined = data.breakdown[0].pct + data.breakdown[1].pct;
    lines.push(`Your top two categories account for ${combined}% of your spending — consider if that balance feels intentional.`);
  }

  // Closing nudge
  if (data.avgDay > 0 && period !== 'Year') {
    lines.push(`At ${fmt(data.avgDay)} per day, small daily choices are driving most of your numbers.`);
  }

  return { title, analysis: lines.join(' ') };
}

// ─── AI Tips (prescriptive) ───────────────────────────────────────────────────

function generateTips(data: InsightsData, period: Period): string[] {
  if (data.transactions === 0) return ['Start logging your expenses and I\'ll give you personalized tips here.'];
  const p   = period.toLowerCase();
  const out: string[] = [];

  // Spending trend tip
  if (data.vsLast > 25) {
    out.push(`Your spending is up ${data.vsLast}% vs last ${p}. Try to identify one category you can cut back on for the rest of the period.`);
  } else if (data.vsLast < -20) {
    out.push(`You spent ${Math.abs(data.vsLast)}% less than last ${p}. Keep it up — consistency compounds.`);
  }

  // Top category tip
  if (data.breakdown[0]) {
    const top = data.breakdown[0];
    if (top.pct >= 45) {
      out.push(`Limit your ${top.category} spending — it's ${top.pct}% of your budget. Set a daily cap and stick to it.`);
    } else if (top.pct >= 30) {
      out.push(`${top.category} is your biggest spend at ${top.pct}%. Consider if that matches your priorities this ${p}.`);
    }
  }

  // Two-category concentration
  if (data.breakdown.length >= 2) {
    const combined = data.breakdown[0].pct + data.breakdown[1].pct;
    if (combined >= 65) {
      out.push(`${data.breakdown[0].category} and ${data.breakdown[1].category} together account for ${combined}% of your spending. Diversifying your budget could give you more financial flexibility.`);
    }
  }

  // Daily average tip
  if (data.avgDay > 0 && period === 'Month') {
    out.push(`At ${fmt(data.avgDay)}/day, small daily decisions are driving most of your numbers. Even cutting ${fmt(Math.round(data.avgDay * 0.15))}/day saves you ${fmt(Math.round(data.avgDay * 0.15 * 30))} a month.`);
  }

  // Fallback
  if (out.length === 0) {
    out.push(`Your spending looks controlled this ${p}. Keep logging consistently to build a clearer financial picture.`);
  }

  return out.slice(0, 3);
}

// ─── Trend Chart ──────────────────────────────────────────────────────────────

function TrendChart({ trend }: { trend: TrendBar[] }) {
  const max = Math.max(...trend.map((b) => b.amount), 1);
  return (
    <View style={tc.bars}>
      {trend.map((bar) => {
        const isPeak = bar.amount === max && bar.amount > 0;
        const h = bar.amount > 0 ? Math.max((bar.amount / max) * 100, 6) : 0;
        return (
          <View key={bar.label} style={tc.col}>
            <View style={tc.track}>
              <View style={[tc.bar, { height: `${h}%` as any }, isPeak && tc.barPeak]} />
            </View>
            <Text style={[tc.label, isPeak && tc.labelPeak]}>{bar.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

// ─── Pro Blur Gate ────────────────────────────────────────────────────────────

function ProBlurGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <View style={blur.wrap}>
      <View pointerEvents="none">{children}</View>
      <BlurView intensity={10} tint="light" style={StyleSheet.absoluteFill}>
        <View style={blur.overlay}>
          <Pressable
            style={({ pressed }) => [blur.btn, pressed && { opacity: 0.8 }]}
            onPress={() => router.push('/pro' as any)}
          >
            <Text style={blur.btnText}>Unlock with Pro</Text>
          </Pressable>
        </View>
      </BlurView>
    </View>
  );
}

// ─── Personality Card ─────────────────────────────────────────────────────────

function PersonalityCard({ title, analysis }: { title: string; analysis: string }) {
  return (
    <View style={styles.aiCard}>
      <View style={styles.aiHeader}>
        <Text style={styles.aiChip}>Spending Personality</Text>
      </View>
      <Text style={styles.personalityTitle}>{title}</Text>
      <Text style={styles.personalityAnalysis}>{analysis}</Text>
    </View>
  );
}

// ─── AI Insights Card ─────────────────────────────────────────────────────────

function AITipsCard({ tips }: { tips: string[] }) {
  return (
    <View style={styles.aiCard}>
      <View style={styles.aiHeader}>
        <Text style={styles.aiChip}>Monke AI Tips</Text>
        <Text style={styles.aiSub}>Based on your data</Text>
      </View>
      <View style={{ gap: 12 }}>
        {tips.map((tip, i) => (
          <View key={i} style={styles.aiRow}>
            <View style={styles.aiDot} />
            <Text style={styles.aiText}>{tip}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Shareable Recap Card ─────────────────────────────────────────────────────

function WrappedCard({ period, data }: { period: Period; data: InsightsData }) {
  const isUp  = data.vsLast > 0;
  const top3  = data.breakdown.slice(0, 3);
  const month = new Date().toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });

  return (
    <View style={wc.card}>
      <View style={wc.topBar} />

      <View style={wc.headerRow}>
        <Text style={wc.brand}>monke</Text>
        <Text style={wc.dateLabel}>{month}</Text>
      </View>

      <Text style={wc.recapLabel}>{period.toUpperCase()}LY RECAP</Text>

      <View style={wc.heroSection}>
        <Text style={wc.heroAmount}>{fmt(data.total)}</Text>
        <Text style={wc.heroSub}>total spent</Text>
        {data.vsLast !== 0 && (
          <View style={[wc.vsBadge, isUp ? wc.vsBadgeUp : wc.vsBadgeDown]}>
            <Text style={[wc.vsText, isUp ? wc.vsUp : wc.vsDown]}>
              {isUp ? '↑' : '↓'} {Math.abs(data.vsLast)}% vs last {period.toLowerCase()}
            </Text>
          </View>
        )}
      </View>

      <View style={wc.divider} />

      {top3.length > 0 && (
        <View style={wc.catSection}>
          {top3.map((item) => (
            <View key={item.category} style={wc.catRow}>
              <View style={wc.catTrack}>
                <View style={[wc.catBar, { width: `${item.pct}%` as any, backgroundColor: item.color }]} />
              </View>
              <Text style={wc.catName}>{item.category}</Text>
              <Text style={wc.catAmt}>{fmt(item.amount)}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={wc.statsRow}>
        <View style={wc.stat}>
          <Text style={wc.statVal}>{data.transactions}</Text>
          <Text style={wc.statLbl}>transactions</Text>
        </View>
        <View style={wc.statDiv} />
        <View style={wc.stat}>
          <Text style={wc.statVal}>{fmt(data.avgDay)}</Text>
          <Text style={wc.statLbl}>avg / day</Text>
        </View>
        <View style={wc.statDiv} />
        <View style={wc.stat}>
          <Text style={wc.statVal} numberOfLines={1}>{data.topCategory}</Text>
          <Text style={wc.statLbl}>top category</Text>
        </View>
      </View>

      <Text style={wc.footer}>monke.app</Text>
    </View>
  );
}

// ─── Share Modal ──────────────────────────────────────────────────────────────

function ShareModal({ visible, period, data, onClose }: { visible: boolean; period: Period; data: InsightsData; onClose: () => void }) {
  const shotRef = useRef<View>(null);
  const [saving, setSaving] = useState(false);
  const { translateY, panHandlers } = useSwipeDismiss(onClose);

  const handleShare = async () => {
    if (!shotRef.current) return;
    setSaving(true);
    try {
      const uri = await captureRef(shotRef, { format: 'png', quality: 1.0 });
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) { Alert.alert('Sharing not available'); return; }
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your Monke recap' });
    } catch { Alert.alert('Error', 'Could not share image.'); }
    finally { setSaving(false); }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sm.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[sm.sheet, { transform: [{ translateY }] }]}>
          <View style={sm.handleWrap} {...panHandlers}>
            <View style={sm.handle} />
          </View>
          <Text style={sm.title}>Your recap</Text>
          <Text style={sm.sub}>Share your {period.toLowerCase()}ly spending card</Text>
          <View ref={shotRef} collapsable={false} style={sm.cardWrap}>
            <WrappedCard period={period} data={data} />
          </View>
          <View style={sm.btnRow}>
            <Pressable style={({ pressed }) => [sm.cancelBtn, pressed && { opacity: 0.6 }]} onPress={onClose}>
              <Text style={sm.cancelText}>Close</Text>
            </Pressable>
            <Pressable style={({ pressed }) => [sm.shareBtn, pressed && { opacity: 0.85 }]} onPress={handleShare} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={sm.shareText}>Share</Text>}
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────

function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {sub && <Text style={styles.sectionSub}>{sub}</Text>}
    </View>
  );
}

// ─── Hero Card ────────────────────────────────────────────────────────────────

function HeroCard({ period, data, onShare, isPro }: { period: Period; data: InsightsData; onShare: () => void; isPro: boolean }) {
  const isUp = data.vsLast > 0;
  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <Text style={styles.heroEyebrow}>This {period.toLowerCase()}</Text>
        {isPro && (
          <Pressable style={({ pressed }) => [styles.heroShareBtn, pressed && { opacity: 0.7 }]} onPress={onShare}>
            <Text style={styles.heroShareText}>Share recap</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.heroAmount}>{fmt(data.total)}</Text>

      {data.vsLast !== 0 ? (
        <Text style={[styles.heroVs, isUp ? styles.heroVsUp : styles.heroVsDown]}>
          {isUp ? '↑' : '↓'} {Math.abs(data.vsLast)}% vs last {period.toLowerCase()}
        </Text>
      ) : (
        <View style={{ height: 18 }} />
      )}

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{data.transactions}</Text>
          <Text style={styles.statLabel}>Transactions</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{fmt(data.avgDay)}</Text>
          <Text style={styles.statLabel}>Avg / day</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue} numberOfLines={1}>{data.topCategory}</Text>
          <Text style={styles.statLabel}>Top category</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const router  = useRouter();
  const { isPro } = usePro();
  const [period, setPeriod] = useState<Period>('Week');
  const [shareOpen, setShareOpen] = useState(false);
  const data        = useInsightsData(period);
  const personality = useMemo(() => generatePersonality(data, period), [data, period]);
  const aiTips      = useMemo(() => generateTips(data, period), [data, period]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Insights</Text>
        <View style={styles.periodTabs}>
          {PERIODS.map((p) => (
            <Pressable key={p} onPress={() => setPeriod(p)} style={[styles.periodTab, period === p && styles.periodTabActive]}>
              <Text style={[styles.periodTabLabel, period === p && styles.periodTabLabelActive]}>{p}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 120 }]} showsVerticalScrollIndicator={false}>

        {/* ── Free: Hero ── */}
        <HeroCard period={period} data={data} onShare={() => setShareOpen(true)} isPro={isPro} />

        {isPro ? (
          <>
            {/* ── Pro order: AI → Trend → Breakdown → Personality → Tips ── */}

            <Pressable
              style={({ pressed }) => [styles.chatCard, pressed && { opacity: 0.85 }]}
              onPress={() => router.push('/ai-chat' as any)}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.chatTitle}>Chat with Monke AI</Text>
                <Text style={styles.chatSub}>Ask anything about your spending</Text>
              </View>
              <Text style={styles.chatArrow}>→</Text>
            </Pressable>

            <SectionHeader title="Spending Trend" />
            <View style={styles.card}>
              <TrendChart trend={data.trend} />
            </View>

            {data.breakdown.length > 0 ? (
              <>
                <SectionHeader title="Breakdown" sub={`${data.breakdown.length} categories`} />
                <View style={styles.breakdownList}>
                  {data.breakdown.map((item, idx) => (
                    <View key={item.category} style={[styles.breakdownRow, idx < data.breakdown.length - 1 && styles.breakdownRowBorder]}>
                      <View style={[styles.breakdownDot, { backgroundColor: item.color }]} />
                      <Text style={styles.breakdownCategory}>{item.category}</Text>
                      <View style={styles.breakdownRight}>
                        <View style={styles.breakdownBarWrap}>
                          <View style={[styles.breakdownBar, { width: `${item.pct}%` as any, backgroundColor: item.color }]} />
                        </View>
                        <Text style={styles.breakdownPct}>{item.pct}%</Text>
                        <Text style={styles.breakdownAmount}>{fmt(item.amount)}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>No data yet</Text>
                <Text style={styles.emptySub}>Log some expenses to see your breakdown.</Text>
              </View>
            )}

            <SectionHeader title="Spending Personality" />
            <PersonalityCard title={personality.title} analysis={personality.analysis} />

            <SectionHeader title="AI Tips" sub="What to do" />
            <AITipsCard tips={aiTips} />
          </>
        ) : (
          <>
            {/* ── Free order: Chat → Breakdown → locked sections ── */}

            <SectionHeader title="Chat with Monke AI" />
            <ProBlurGate>
              <View style={styles.chatCard}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.chatTitle}>Chat with Monke AI</Text>
                  <Text style={styles.chatSub}>Ask anything about your spending</Text>
                </View>
                <Text style={styles.chatArrow}>→</Text>
              </View>
            </ProBlurGate>

            {data.breakdown.length > 0 ? (
              <>
                <SectionHeader title="Breakdown" sub={`${data.breakdown.length} categories`} />
                <View style={styles.breakdownList}>
                  {data.breakdown.map((item, idx) => (
                    <View key={item.category} style={[styles.breakdownRow, idx < data.breakdown.length - 1 && styles.breakdownRowBorder]}>
                      <View style={[styles.breakdownDot, { backgroundColor: item.color }]} />
                      <Text style={styles.breakdownCategory}>{item.category}</Text>
                      <View style={styles.breakdownRight}>
                        <View style={styles.breakdownBarWrap}>
                          <View style={[styles.breakdownBar, { width: `${item.pct}%` as any, backgroundColor: item.color }]} />
                        </View>
                        <Text style={styles.breakdownPct}>{item.pct}%</Text>
                        <Text style={styles.breakdownAmount}>{fmt(item.amount)}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>No data yet</Text>
                <Text style={styles.emptySub}>Log some expenses to see your breakdown.</Text>
              </View>
            )}

            <SectionHeader title="Spending Trend" />
            <View style={styles.card}>
              <TrendChart trend={data.trend} />
            </View>

            <SectionHeader title="Spending Personality" />
            <ProBlurGate>
              <PersonalityCard title={personality.title} analysis={personality.analysis} />
            </ProBlurGate>

            <SectionHeader title="AI Tips" sub="What to do" />
            <ProBlurGate>
              <AITipsCard tips={aiTips} />
            </ProBlurGate>
          </>
        )}


      </ScrollView>

      <ShareModal visible={shareOpen} period={period} data={data} onClose={() => setShareOpen(false)} />
    </View>
  );
}

// ─── Trend Chart Styles ───────────────────────────────────────────────────────

const tc = StyleSheet.create({
  bars:     { flexDirection: 'row', alignItems: 'flex-end', height: 96, gap: 5 },
  col:      { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 },
  track:    { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar:      { width: '100%', backgroundColor: S.border, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barPeak:  { backgroundColor: S.orange },
  label:    { fontSize: 9, fontWeight: '500', color: S.textMuted, textAlign: 'center' },
  labelPeak:{ color: S.orange, fontWeight: '700' },
});

// ─── Pro Blur Gate Styles ─────────────────────────────────────────────────────

const blur = StyleSheet.create({
  wrap: {
    borderRadius: S.radiusLg,
    overflow: 'hidden',
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: -0.1,
  },
});

// ─── Wrapped Card Styles ──────────────────────────────────────────────────────

const wc = StyleSheet.create({
  card:      { backgroundColor: '#111110', borderRadius: 24, padding: 24, gap: 18, width: 320 },
  topBar:    { height: 3, backgroundColor: S.orange, borderRadius: 999, width: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand:     { fontSize: 14, fontWeight: '800', color: '#FFF', letterSpacing: -0.3 },
  dateLabel: { fontSize: 11, fontWeight: '400', color: 'rgba(255,255,255,0.35)' },
  recapLabel:{ fontSize: 9, fontWeight: '700', letterSpacing: 2.5, color: S.orange },
  heroSection: { gap: 4 },
  heroAmount:{ fontSize: 52, fontWeight: '800', color: '#FFF', letterSpacing: -2.5, lineHeight: 56 },
  heroSub:   { fontSize: 12, fontWeight: '400', color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  vsBadge:   { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 6 },
  vsBadgeUp:   { backgroundColor: 'rgba(255,255,255,0.08)' },
  vsBadgeDown: { backgroundColor: 'rgba(248,113,113,0.15)' },
  vsText:    { fontSize: 12, fontWeight: '600' },
  vsUp:      { color: 'rgba(255,255,255,0.55)' },
  vsDown:    { color: '#FCA5A5' },
  divider:   { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)' },
  catSection:{ gap: 10 },
  catRow:    { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catTrack:  { width: 60, height: 3, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 999, overflow: 'hidden' },
  catBar:    { height: 3, borderRadius: 999 },
  catName:   { flex: 1, fontSize: 12, fontWeight: '500', color: 'rgba(255,255,255,0.6)' },
  catAmt:    { fontSize: 12, fontWeight: '700', color: '#FFF' },
  statsRow:  { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, overflow: 'hidden' },
  stat:      { flex: 1, paddingVertical: 12, paddingHorizontal: 8, gap: 3, alignItems: 'center' },
  statDiv:   { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)' },
  statVal:   { fontSize: 13, fontWeight: '700', color: '#FFF', letterSpacing: -0.3 },
  statLbl:   { fontSize: 9, fontWeight: '400', color: 'rgba(255,255,255,0.35)' },
  footer:    { fontSize: 10, color: 'rgba(255,255,255,0.2)', fontWeight: '500', textAlign: 'center', letterSpacing: 0.5 },
});

// ─── Share Modal Styles ───────────────────────────────────────────────────────

const sm = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:     { backgroundColor: S.bgSurface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40, alignItems: 'center', gap: 14 },
  handleWrap: { alignItems: 'center', paddingVertical: 6, marginTop: -6, marginBottom: -2 },
  handle:    { width: 36, height: 4, borderRadius: 999, backgroundColor: S.border },
  title:     { fontSize: 18, fontWeight: '700', color: S.text, letterSpacing: -0.4 },
  sub:       { fontSize: 13, color: S.textSub, fontWeight: '400', textAlign: 'center', marginTop: -4 },
  cardWrap:  { borderRadius: 24, overflow: 'hidden', marginVertical: 4 },
  btnRow:    { flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 },
  cancelBtn: { flex: 1, paddingVertical: 15, borderRadius: 999, backgroundColor: S.bgPage, borderWidth: 1, borderColor: S.border, alignItems: 'center' },
  cancelText:{ fontSize: 14, fontWeight: '600', color: S.textSub },
  shareBtn:  { flex: 2, paddingVertical: 15, borderRadius: 999, backgroundColor: S.orange, alignItems: 'center' },
  shareText: { fontSize: 14, fontWeight: '700', color: '#FFF' },
});

// ─── Screen Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: S.bgPage },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 24, fontWeight: '700', color: S.text, letterSpacing: -0.5 },
  periodTabs: {
    flexDirection: 'row',
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusPill,
    borderWidth: 1,
    borderColor: S.border,
    padding: 3,
    gap: 2,
  },
  periodTab:            { paddingHorizontal: 12, paddingVertical: 6, borderRadius: S.radiusPill },
  periodTabActive:      { backgroundColor: S.orange },
  periodTabLabel:       { fontSize: 12, fontWeight: '600', color: S.textSub },
  periodTabLabelActive: { color: '#FFF' },
  content: { paddingHorizontal: 20, gap: 10 },

  // Hero
  heroCard: { backgroundColor: S.bgDark, borderRadius: S.radiusXl, padding: 22, gap: 8 },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroEyebrow: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.45)' },
  heroShareBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  heroShareText: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.7)', letterSpacing: -0.1 },
  heroAmount: { fontSize: 46, fontWeight: '800', color: '#FFF', letterSpacing: -2, lineHeight: 50, marginTop: 2 },
  heroVs:     { fontSize: 13, fontWeight: '500' },
  heroVsUp:   { color: 'rgba(255,255,255,0.5)' },
  heroVsDown: { color: '#F87171' },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: S.radiusMd,
    overflow: 'hidden',
    marginTop: 6,
  },
  statItem:    { flex: 1, paddingVertical: 14, paddingHorizontal: 10, gap: 3 },
  statDivider: { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)' },
  statValue:   { fontSize: 15, fontWeight: '700', color: '#FFF', letterSpacing: -0.3 },
  statLabel:   { fontSize: 11, fontWeight: '400', color: 'rgba(255,255,255,0.4)' },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: S.text, letterSpacing: -0.3 },
  sectionSub:   { fontSize: 12, color: S.textMuted, fontWeight: '500' },

  // Breakdown
  breakdownList: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
  },
  breakdownRow:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, gap: 12 },
  breakdownRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: S.border },
  breakdownDot:       { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  breakdownCategory:  { flex: 1, fontSize: 14, fontWeight: '500', color: S.text },
  breakdownRight:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  breakdownBarWrap:   { width: 60, height: 3, backgroundColor: S.border, borderRadius: S.radiusPill, overflow: 'hidden' },
  breakdownBar:       { height: 3, borderRadius: S.radiusPill },
  breakdownPct:       { fontSize: 11, fontWeight: '500', color: S.textMuted, width: 28, textAlign: 'right' },
  breakdownAmount:    { fontSize: 13, fontWeight: '600', color: S.text, letterSpacing: -0.2, minWidth: 64, textAlign: 'right' },

  // Generic card
  card: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    padding: 18,
  },

  // AI / Personality shared card
  aiCard: {
    backgroundColor: S.bgInsight,
    borderRadius: S.radiusLg,
    borderWidth: 1,
    borderColor: S.bgInsightBorder,
    padding: 18,
    gap: 12,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiChip: {
    fontSize: 10,
    fontWeight: '700',
    color: S.amber,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  aiSub: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
  },

  // Personality
  personalityTitle:    { fontSize: 20, fontWeight: '800', color: S.text, letterSpacing: -0.5 },
  personalityAnalysis: { fontSize: 13, color: S.textSub, fontWeight: '400', lineHeight: 21 },

  // AI insights rows
  aiRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  aiDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: S.amber, marginTop: 8, flexShrink: 0 },
  aiText:{ flex: 1, fontSize: 13, color: S.text, fontWeight: '400', lineHeight: 20 },

  // Empty state
  emptyState: { alignItems: 'center', paddingTop: 48, paddingBottom: 8, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: S.text },
  emptySub:   { fontSize: 13, color: S.textMuted, textAlign: 'center' },

  // Chat entry card
  chatCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: 1.5,
    borderColor: S.orange,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chatTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
  },
  chatSub: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  chatArrow: {
    fontSize: 18,
    color: S.orange,
    fontWeight: '500',
  },
});
