import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { S } from '@/constants/theme';

// ─── Helper row components ─────────────────────────────────────────────────────

interface RowItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  chevron?: boolean;
  last?: boolean;
  onPress?: () => void;
}

function RowItem({ icon, label, value, chevron, last, onPress }: RowItemProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
      style={[styles.row, !last && styles.rowBorder]}
    >
      <View style={styles.rowIconWrap}>
        <Ionicons name={icon} size={20} color={S.textSub} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        {chevron ? (
          <Ionicons name="chevron-forward" size={16} color={S.textMuted} style={styles.chevron} />
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

interface RowToggleProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}

function RowToggle({ icon, label, value, onChange, last }: RowToggleProps) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={styles.rowIconWrap}>
        <Ionicons name={icon} size={20} color={S.textSub} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: S.border, true: S.orange }}
        thumbColor={S.bgSurface}
        ios_backgroundColor={S.border}
      />
    </View>
  );
}

// ─── Section label ─────────────────────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [notificationsOn, setNotificationsOn] = useState(true);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={8}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color={S.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile & Settings</Text>
        {/* Spacer to center title */}
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 40 + insets.bottom }]}
      >
        {/* ── Section 1: Profile card ── */}
        <View style={[styles.profileCard, S.shadowSm]}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>J</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>Josh</Text>
            <Text style={styles.profileEmail}>josh@example.com</Text>
          </View>
          <TouchableOpacity style={styles.editPill} activeOpacity={0.7}>
            <Text style={styles.editPillText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* ── Section 2: Pro upgrade card ── */}
        <View style={[styles.proCard, S.shadowMd]}>
          <View style={styles.proLeft}>
            <Text style={styles.proFreeBadge}>FREE PLAN</Text>
            <Text style={styles.proTitle}>Upgrade to Pro</Text>
            <Text style={styles.proSub}>Unlock AI insights, unlimited history & more.</Text>
          </View>
          <TouchableOpacity style={styles.proCta} activeOpacity={0.85}>
            <Text style={styles.proCtaText}>₱149/mo →</Text>
          </TouchableOpacity>
        </View>

        {/* ── Section 3: Budget ── */}
        <SectionLabel label="BUDGET" />
        <View style={[styles.group, S.shadowSm]}>
          <RowItem
            icon="calendar-outline"
            label="Payday"
            value="15th of month"
            chevron
            onPress={() => {}}
          />
          <RowItem
            icon="wallet-outline"
            label="Monthly budget"
            value="₱15,000"
            chevron
            last
            onPress={() => {}}
          />
        </View>

        {/* ── Section 4: Preferences ── */}
        <SectionLabel label="PREFERENCES" />
        <View style={[styles.group, S.shadowSm]}>
          <RowItem
            icon="cash-outline"
            label="Currency"
            value="PHP"
            chevron
            onPress={() => {}}
          />
          <RowToggle
            icon="notifications-outline"
            label="Notifications"
            value={notificationsOn}
            onChange={setNotificationsOn}
            last
          />
        </View>

        {/* ── Section 5: App ── */}
        <SectionLabel label="APP" />
        <View style={[styles.group, S.shadowSm]}>
          <RowItem
            icon="star-outline"
            label="Rate Spent"
            chevron
            onPress={() => {}}
          />
          <RowItem
            icon="mail-outline"
            label="Contact support"
            chevron
            onPress={() => {}}
          />
          <RowItem
            icon="information-circle-outline"
            label="Version"
            value="1.0.0"
            last
          />
        </View>

        {/* ── Sign out ── */}
        <TouchableOpacity style={styles.signOutBtn} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={18} color={S.red} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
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

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: S.text,
    letterSpacing: -0.2,
  },

  // Scroll content
  scrollContent: {
    paddingHorizontal: 16,
  },

  // Section label
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textMuted,
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 4,
  },

  // Profile card
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    padding: 16,
    marginBottom: 12,
    gap: 14,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: S.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarInitial: {
    fontSize: 24,
    fontWeight: '800',
    color: S.textOnDark,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: S.text,
  },
  profileEmail: {
    fontSize: 13,
    color: S.textSub,
  },
  editPill: {
    borderWidth: 1.5,
    borderColor: S.border,
    borderRadius: S.radiusPill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  editPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: S.text,
  },

  // Pro upgrade card
  proCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 12,
  },
  proLeft: {
    flex: 1,
    gap: 4,
  },
  proFreeBadge: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: S.textOnDarkSub,
    textTransform: 'uppercase',
  },
  proTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: S.textOnDark,
    letterSpacing: -0.4,
  },
  proSub: {
    fontSize: 13,
    color: S.textOnDarkSub,
    lineHeight: 18,
  },
  proCta: {
    backgroundColor: S.textOnDark,
    borderRadius: S.radiusPill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexShrink: 0,
  },
  proCtaText: {
    fontSize: 13,
    fontWeight: '700',
    color: S.bgDark,
    whiteSpace: 'nowrap',
  } as any,

  // Group card
  group: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusXl,
    overflow: 'hidden',
    marginBottom: 4,
  },

  // Row
  row: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: S.border,
  },
  rowIconWrap: {
    width: 28,
    alignItems: 'center',
    marginRight: 12,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: S.text,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowValue: {
    fontSize: 14,
    color: S.textSub,
  },
  chevron: {
    marginLeft: 2,
  },

  // Sign out
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: S.red,
    borderRadius: S.radiusPill,
    height: 52,
    marginTop: 24,
    gap: 8,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
    color: S.red,
  },
});
