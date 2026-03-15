import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const ACCOUNTS = [
  { id: '1', name: 'GCash',      type: 'E-Wallet', balance: 12400, color: S.dotBlue,   filter: 'wallet' },
  { id: '2', name: 'Maya',       type: 'E-Wallet', balance: 8200,  color: S.dotPurple, filter: 'wallet' },
  { id: '3', name: 'Cash',       type: 'Cash',     balance: 3500,  color: S.dotBlack,  filter: 'wallet' },
  { id: '4', name: 'BPI Credit', type: 'Credit',   balance: 45000, color: S.dotRed,    filter: 'credit' },
];

const TOTAL    = ACCOUNTS.reduce((s, a) => s + a.balance, 0);
const WALLETS  = ACCOUNTS.filter((a) => a.filter === 'wallet').reduce((s, a) => s + a.balance, 0);
const CREDIT   = ACCOUNTS.filter((a) => a.filter === 'credit').reduce((s, a) => s + a.balance, 0);

const FILTERS = [
  { key: 'all',    label: 'All' },
  { key: 'wallet', label: 'Wallets' },
  { key: 'credit', label: 'Credit' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroCard() {
  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroLabel}>TOTAL BALANCE</Text>
      <Text style={styles.heroAmount}>{fmt(TOTAL)}</Text>

      <View style={styles.heroBreakdown}>
        <View style={styles.heroStat}>
          <View style={[styles.heroStatDot, { backgroundColor: S.dotBlue }]} />
          <View>
            <Text style={styles.heroStatLabel}>Wallets</Text>
            <Text style={styles.heroStatValue}>{fmt(WALLETS)}</Text>
          </View>
        </View>
        <View style={styles.heroBreakdownDivider} />
        <View style={styles.heroStat}>
          <View style={[styles.heroStatDot, { backgroundColor: S.dotRed }]} />
          <View>
            <Text style={styles.heroStatLabel}>Credit</Text>
            <Text style={styles.heroStatValue}>{fmt(CREDIT)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function AccountRow({
  account,
  isLast,
}: {
  account: (typeof ACCOUNTS)[number];
  isLast: boolean;
}) {
  const initial = account.name.charAt(0).toUpperCase();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        !isLast && styles.rowBorder,
        pressed && { backgroundColor: '#F9F8F6' },
      ]}
    >
      <View style={[styles.acctIcon, { backgroundColor: account.color + '18' }]}>
        <Text style={[styles.acctInitial, { color: account.color }]}>{initial}</Text>
      </View>

      <View style={styles.acctInfo}>
        <Text style={styles.acctName}>{account.name}</Text>
        <Text style={styles.acctType}>{account.type}</Text>
      </View>

      <View style={styles.acctRight}>
        <Text style={styles.acctBalance}>{fmt(account.balance)}</Text>
        <Ionicons name="chevron-forward" size={16} color={S.textMuted} />
      </View>
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AccountsScreen() {
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState('all');

  const filtered =
    activeFilter === 'all'
      ? ACCOUNTS
      : ACCOUNTS.filter((a) => a.filter === activeFilter);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Accounts</Text>
        <Pressable style={styles.addBtn}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <HeroCard />

        {/* Filter tabs */}
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => setActiveFilter(f.key)}
              style={[
                styles.filterPill,
                activeFilter === f.key && styles.filterPillActive,
              ]}
            >
              <Text
                style={[
                  styles.filterLabel,
                  activeFilter === f.key && styles.filterLabelActive,
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Account list */}
        <View style={styles.list}>
          {filtered.map((account, idx) => (
            <AccountRow
              key={account.id}
              account={account}
              isLast={idx === filtered.length - 1}
            />
          ))}

          {/* Add account row */}
          <Pressable
            style={({ pressed }) => [styles.addRow, pressed && { opacity: 0.7 }]}
          >
            <View style={styles.addRowIcon}>
              <Ionicons name="add" size={20} color={S.textMuted} />
            </View>
            <Text style={styles.addRowLabel}>Add account</Text>
          </Pressable>
        </View>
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.5,
  },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: S.orange,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    paddingHorizontal: 20,
    gap: 14,
  },

  // ── Hero ─────────────────────────────────────────────────────────────────────
  heroCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 24,
    gap: 16,
  },
  heroLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  heroAmount: {
    fontSize: 42,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.5,
    lineHeight: 46,
    marginTop: -4,
  },
  heroBreakdown: {
    flexDirection: 'row',
    backgroundColor: S.bgDarkCard,
    borderRadius: S.radiusMd,
    overflow: 'hidden',
  },
  heroStat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  heroStatDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  heroStatLabel: {
    fontSize: 11,
    color: S.textOnDarkSub,
    fontWeight: '500',
    marginBottom: 2,
  },
  heroStatValue: {
    fontSize: 15,
    fontWeight: '700',
    color: S.textOnDark,
    letterSpacing: -0.3,
  },
  heroBreakdownDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: S.borderDark,
    alignSelf: 'stretch',
  },

  // ── Filters ──────────────────────────────────────────────────────────────────
  filters: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: S.bgSurface,
    borderWidth: 1,
    borderColor: S.border,
  },
  filterPillActive: {
    backgroundColor: S.orange,
    borderColor: S.orange,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  filterLabelActive: {
    color: '#FFFFFF',
  },

  // ── Account list ─────────────────────────────────────────────────────────────
  list: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    overflow: 'hidden',
    ...S.shadowSm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 15,
    gap: 14,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  acctIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  acctInitial: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  acctInfo: {
    flex: 1,
    gap: 3,
  },
  acctName: {
    fontSize: 15,
    fontWeight: '600',
    color: S.text,
    letterSpacing: -0.1,
  },
  acctType: {
    fontSize: 12,
    color: S.textSub,
    fontWeight: '400',
  },
  acctRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  acctBalance: {
    fontSize: 16,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.4,
  },

  // ── Add row ──────────────────────────────────────────────────────────────────
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: S.border,
  },
  addRowIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: S.bgPage,
    borderWidth: 1.5,
    borderColor: S.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRowLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: S.textMuted,
  },
});
