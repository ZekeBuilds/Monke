import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

const { width } = Dimensions.get('window');
const CARD_W = (width - 20 * 2 - 12) / 2;

// ─── Mock Data ────────────────────────────────────────────────────────────────

const ACCOUNTS = [
  { id: '1', name: 'GCash', type: 'Wallet', balance: 12400, color: S.dotBlue, filter: 'wallet' },
  { id: '2', name: 'Maya', type: 'Wallet', balance: 8200, color: S.dotPurple, filter: 'wallet' },
  { id: '3', name: 'Cash', type: 'Wallet', balance: 3500, color: S.dotBlack, filter: 'wallet' },
  { id: '4', name: 'BPI Credit', type: 'Credit', balance: 45000, color: S.dotRed, filter: 'credit' },
];

const TOTAL_NET_WORTH = ACCOUNTS.reduce((sum, a) => sum + a.balance, 0);
const WALLET_TOTAL = ACCOUNTS.filter((a) => a.filter === 'wallet').reduce((s, a) => s + a.balance, 0);
const CREDIT_TOTAL = ACCOUNTS.filter((a) => a.filter === 'credit').reduce((s, a) => s + a.balance, 0);

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'wallet', label: 'Wallet' },
  { key: 'credit', label: 'Credit' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0 });

// ─── Sub-components ───────────────────────────────────────────────────────────

function NetWorthCard() {
  return (
    <View style={styles.netWorthCard}>
      <Text style={styles.netWorthLabel}>TOTAL NET WORTH</Text>
      <Text style={styles.netWorthAmount}>{fmt(TOTAL_NET_WORTH)}</Text>

      <View style={styles.netBreakdownRow}>
        <View style={styles.netBreakdownItem}>
          <View style={[styles.netBreakdownDot, { backgroundColor: S.dotBlue }]} />
          <Text style={styles.netBreakdownLabel}>Wallets</Text>
          <Text style={styles.netBreakdownAmount}>{fmt(WALLET_TOTAL)}</Text>
        </View>
        <View style={styles.netBreakdownDivider} />
        <View style={styles.netBreakdownItem}>
          <View style={[styles.netBreakdownDot, { backgroundColor: S.dotRed }]} />
          <Text style={styles.netBreakdownLabel}>Credit</Text>
          <Text style={styles.netBreakdownAmount}>{fmt(CREDIT_TOTAL)}</Text>
        </View>
      </View>
    </View>
  );
}

function AccountCard({ account }: { account: (typeof ACCOUNTS)[number] }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.accountCard, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.accountIconWrap, { backgroundColor: account.color + '18' }]}>
        <View style={[styles.accountDot, { backgroundColor: account.color }]} />
      </View>
      <Text style={styles.accountName}>{account.name}</Text>
      <Text style={styles.accountBalance}>{fmt(account.balance)}</Text>
      <View style={styles.accountFooter}>
        <Text style={styles.accountType}>{account.type}</Text>
        <Text style={styles.accountArrow}>›</Text>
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
        contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
        showsVerticalScrollIndicator={false}
      >
        <NetWorthCard />

        {/* Filters */}
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => setActiveFilter(f.key)}
              style={[styles.filterPill, activeFilter === f.key && styles.filterPillActive]}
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

        {/* Account grid */}
        <View style={styles.grid}>
          {filtered.map((account) => (
            <AccountCard key={account.id} account={account} />
          ))}

          {/* Add card */}
          <Pressable
            style={({ pressed }) => [styles.accountCard, styles.addCard, pressed && { opacity: 0.7 }]}
          >
            <View style={styles.addIcon}>
              <Text style={styles.addIconText}>+</Text>
            </View>
            <Text style={styles.addCardLabel}>Add account</Text>
            <Text style={styles.addCardSub}>Connect or create</Text>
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
    borderWidth: 1,
    borderColor: S.border,
    backgroundColor: S.bgSurface,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.text,
  },
  content: {
    paddingHorizontal: 20,
    gap: 16,
  },

  // Net worth
  netWorthCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 6,
  },
  netWorthLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  netWorthAmount: {
    fontSize: 44,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -1.5,
    marginBottom: 6,
  },
  netBreakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgDarkCard,
    borderRadius: S.radiusMd,
    overflow: 'hidden',
    width: '100%',
  },
  netBreakdownItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 7,
  },
  netBreakdownDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  netBreakdownLabel: {
    fontSize: 12,
    color: S.textOnDarkSub,
    fontWeight: '500',
    flex: 1,
  },
  netBreakdownAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: S.textOnDark,
    letterSpacing: -0.2,
  },
  netBreakdownDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: S.borderDark,
    alignSelf: 'stretch',
  },

  // Filters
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
    backgroundColor: S.bgDark,
    borderColor: S.bgDark,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  filterLabelActive: {
    color: '#FFFFFF',
  },

  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  accountCard: {
    width: CARD_W,
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    padding: 18,
    gap: 4,
    ...S.shadowSm,
  },
  accountIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  accountDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  accountName: {
    fontSize: 13,
    fontWeight: '500',
    color: S.textSub,
  },
  accountBalance: {
    fontSize: 22,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.8,
    marginTop: 2,
  },
  accountFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  accountType: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
  },
  accountArrow: {
    fontSize: 16,
    color: S.textMuted,
    fontWeight: '300',
  },

  // Add card
  addCard: {
    borderWidth: 1.5,
    borderColor: S.border,
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    shadowColor: 'transparent',
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  addIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: S.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  addIconText: {
    fontSize: 18,
    color: S.textSub,
    fontWeight: '300',
    lineHeight: 20,
  },
  addCardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: S.textSub,
  },
  addCardSub: {
    fontSize: 11,
    color: S.textMuted,
    fontWeight: '400',
    marginTop: 1,
  },
});
