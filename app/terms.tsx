import { ScrollView, StyleSheet, Text, View, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { S } from '@/constants/theme';

const SECTIONS = [
  {
    heading: 'Acceptance',
    body: 'By downloading or using Monke, you agree to these Terms of Service. If you do not agree, please do not use the app. These terms are governed by the laws of the Republic of the Philippines.',
  },
  {
    heading: 'The Service',
    body: 'Monke is a personal expense tracking app developed by Fourpixels. It is provided "as is" for personal, non-commercial use. We reserve the right to modify, suspend, or discontinue the service at any time.',
  },
  {
    heading: 'Paid App',
    body: 'Monke is a paid app — a one-time purchase grants you full access to all features with no recurring charges. Refunds are handled by Google Play according to their refund policy. Fourpixels does not process refunds directly.',
  },
  {
    heading: 'Your Data',
    body: 'You own your data. Monke does not claim any ownership over your financial records. We will not share, sell, or use your data for advertising purposes. You can reset all your data at any time from Settings → Reset Data.',
  },
  {
    heading: 'Accuracy',
    body: 'Monke is a personal finance tool for tracking purposes only. It is not a licensed financial advisor. Always verify important financial decisions with a qualified professional.',
  },
  {
    heading: 'Limitation of Liability',
    body: 'Fourpixels is not liable for any financial losses, data loss, or damages arising from the use of Monke. Use the app at your own discretion.',
  },
];

export default function TermsOfServiceScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={S.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Terms of Service</Text>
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
          <Text style={styles.sectionBody}>Questions about these terms? We're happy to help.</Text>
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
