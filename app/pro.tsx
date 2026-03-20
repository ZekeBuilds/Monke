import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import Purchases, { PurchasesError } from "react-native-purchases";
import { useUserStore } from "@/stores/user-store";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { S } from "@/constants/theme";

const PERKS = [
  "Unlimited transaction history",
  "AI weekly insights + shareable recap",
  "Voice logging + receipt scanning",
  "Spending personality report",
  "Cross-device sync",
  "iOS home screen widget",
];

export default function ProScreen() {
  const insets = useSafeAreaInsets();
  const [purchasing, setPurchasing] = useState(false);

  async function handlePurchase(packageType: string) {
    try {
      setPurchasing(true);
      const offerings = await Purchases.getOfferings();
      const pkg = offerings.current?.availablePackages.find(
        (p) => p.packageType === packageType,
      );
      if (!pkg) throw new Error("Package not found");
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      if (customerInfo.entitlements.active["pro"]) {
        useUserStore.getState().setPlan("pro");
        router.back();
      }
    } catch (e) {
      if (!(e instanceof PurchasesError) || !e.userCancelled) {
        alert("Purchase failed. Please try again.");
      }
    } finally {
      setPurchasing(false);
    }
  }

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Close button row */}
        <Pressable
          style={styles.closeBtn}
          onPress={() => router.back()}
          hitSlop={12}
        >
          <Ionicons name="close" size={20} color={S.text} />
        </Pressable>

        <Text style={styles.tag}>UPGRADE TO PRO</Text>
        <Text style={styles.title}>Unlock the full{"\n"}Monke experience.</Text>
        <Text style={styles.desc}>
          Everything you need to understand and control your spending.
        </Text>

        {/* Perks */}
        <View style={styles.perksCard}>
          {PERKS.map((perk) => (
            <View key={perk} style={styles.perkRow}>
              <View style={styles.perkDot} />
              <Text style={styles.perkText}>{perk}</Text>
            </View>
          ))}
        </View>

        {/* Price card */}
        <View style={styles.priceCard}>
          <View style={styles.priceCardTop}>
            <View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>MOST POPULAR</Text>
              </View>
              <Text style={styles.proLabel}>Pro</Text>
            </View>
            <View style={styles.priceBlock}>
              <View style={styles.priceRow}>
                <Text style={styles.pricePeso}>₱</Text>
                <Text style={styles.priceNum}>149</Text>
              </View>
              <Text style={styles.pricePeriod}>/month</Text>
            </View>
          </View>
          <View style={styles.priceDivider} />
          <Text style={styles.priceAlt}>or ₱999/yr</Text>
        </View>

        {/* CTA */}
        <Pressable
          style={({ pressed }) => [styles.ctaBtn, pressed && { opacity: 0.85 }]}
          onPress={() => handlePurchase("$rc_monthly")}
          disabled={purchasing}
        >
          <Text style={styles.ctaText}>
            {purchasing ? "Processing..." : "Go Pro — ₱149/mo"}
          </Text>
        </Pressable>

        <Text style={styles.fine}>Cancel anytime. No hidden charges.</Text>

        <Pressable
          onPress={async () => {
            try {
              const info = await Purchases.restorePurchases();
              if (info.entitlements.active["pro"]) {
                useUserStore.getState().setPlan("pro");
                router.back();
              }
            } catch {
              alert("Restore failed. Please try again.");
            }
          }}
          style={{ marginTop: 4 }}
        >
          <Text style={styles.fine}>Restore purchases</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: S.bgPage },

  content: { paddingHorizontal: 24, paddingTop: 20, gap: 14 },

  closeBtn: {
    alignSelf: "flex-end",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: S.bgSurface,
    borderWidth: 1,
    borderColor: S.border,
    alignItems: "center",
    justifyContent: "center",
  },

  tag: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    color: S.orange,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: S.text,
    letterSpacing: -1.2,
    lineHeight: 38,
  },
  desc: {
    fontSize: 14,
    color: S.textSub,
    lineHeight: 22,
    marginTop: -2,
  },

  perksCard: {
    backgroundColor: S.bgSurface,
    borderRadius: S.radiusLg,
    borderWidth: 1,
    borderColor: S.border,
    padding: 18,
    gap: 11,
    ...S.shadowSm,
  },
  perkRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  perkDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: S.orange },
  perkText: { fontSize: 14, fontWeight: "500", color: S.text, flex: 1 },

  priceCard: {
    backgroundColor: S.bgDark,
    borderRadius: S.radiusXl,
    padding: 20,
    gap: 10,
  },
  priceCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#FFF",
    letterSpacing: 1.5,
  },
  proLabel: {
    fontSize: 24,
    fontWeight: "800",
    color: "#FFF",
    letterSpacing: -0.5,
  },
  priceBlock: { alignItems: "flex-end" },
  priceRow: { flexDirection: "row", alignItems: "flex-start", gap: 1 },
  pricePeso: { fontSize: 15, fontWeight: "700", color: "#FFF", marginTop: 4 },
  priceNum: {
    fontSize: 34,
    fontWeight: "800",
    color: "#FFF",
    letterSpacing: -1.2,
    lineHeight: 38,
  },
  pricePeriod: { fontSize: 13, color: "rgba(255,255,255,0.6)" },
  priceDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  priceAlt: {
    fontSize: 12,
    color: "rgba(255,255,255,0.55)",
    textAlign: "center",
  },

  ctaBtn: {
    backgroundColor: S.orange,
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: "center",
    ...S.shadowSm,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFF",
    letterSpacing: 0.2,
  },

  fine: {
    fontSize: 12,
    color: S.textMuted,
    textAlign: "center",
    marginTop: -2,
  },
});
