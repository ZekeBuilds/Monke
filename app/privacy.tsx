import { ScrollView, StyleSheet, Text, View, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { S } from '@/constants/theme';

const SECTIONS = [
  {
    heading: 'Overview',
    body: 'Monke is built by Fourpixels. We take your privacy seriously. This app is designed to work entirely on your device — your financial data is stored locally and is never sold or shared with third parties.',
  },
  {
    heading: 'Data We Collect',
    body: 'Monke stores your transactions, accounts, budgets, and subscriptions locally on your device using encrypted on-device storage. We do not collect, transmit, or sell any of your personal or financial data.',
  },
  {
    heading: 'AI Parsing',
    body: 'When you log an expense, Monke may send your input text to an AI service to help parse merchant names and categories. This data is not stored by us beyond the immediate request and is never linked to your identity.',
  },
  {
    heading: 'No Account Required',
    body: 'Monke does not require you to create an account. There is no sign-in, no email address collected, and no personal profile stored on our servers.',
  },
  {
    heading: 'Analytics & Tracking',
    body: 'We do not use any third-party analytics, advertising SDKs, or tracking tools. We do not track your behavior inside the app.',
  },
  {
    heading: 'Your Data Rights',
    body: 'You are in full control of your data. You can reset all your data at any time from Settings → Reset Data. Uninstalling the app also permanently removes all locally stored data from your device.',
  },
  {
    heading: "Children's Privacy",
    body: 'Monke is not directed at children under 13. We do not knowingly collect any information from children.',
  },
  {
    heading: 'Changes to This Policy',
    body: 'We may update this Privacy Policy from time to time. Any changes will be reflected in the app. Continued use of Monke after changes constitutes acceptance of the updated policy.',
  },
];

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={S.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 40 + insets.bottom }]}
      >
        <Text style={styles.meta}>Fourpixels · Last updated March 2026</Text>

        {SECTIONS.map((section, i) => (
          <View key={i} style={styles.group}>
            <Text style={styles.sectionHeading}>{section.heading}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
          </View>
        ))}

        <View style={styles.group}>
          <Text style={styles.sectionHeading}>Contact</Text>
          <Text style={styles.sectionBody}>Questions about your privacy? We're happy to help.</Text>
          <Pressable
            onPress={() => Linking.openURL('mailto:fourpixelsdev@gmail.com')}
            style={({ pressed }) => [styles.emailBtn, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="mail-outline" size={14} color={S.orange} />
            <Text style={styles.emailText}>fourpixelsdev@gmail.com</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: S.bgPage },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: S.bgSurface, borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border, alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18, fontWeight: '700', color: S.text, letterSpacing: -0.4,
  },

  content: {
    paddingHorizontal: 16, paddingTop: 4, gap: 8,
  },
  meta: {
    fontSize: 12, fontWeight: '500', color: S.textMuted,
    paddingHorizontal: 4, marginBottom: 4,
  },

  group: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: S.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 5,
  },
  sectionHeading: {
    fontSize: 13, fontWeight: '700', color: S.text, letterSpacing: -0.1,
  },
  sectionBody: {
    fontSize: 13, color: S.textSub, fontWeight: '400', lineHeight: 20,
  },
  emailBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start', marginTop: 4,
    paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: S.orangeSoft, borderRadius: 8,
    borderWidth: 1, borderColor: S.orangeBorder,
  },
  emailText: {
    fontSize: 12, fontWeight: '600', color: S.orange,
  },
});
