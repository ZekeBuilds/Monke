import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  profiles: defineTable({
    clerkId: v.string(),
    displayName: v.string(),
    currency: v.optional(v.string()),
    paydayDay: v.number(),
    paydayType: v.union(
      v.literal("monthly"),
      v.literal("semi-monthly"),
      v.literal("custom"),
    ),
    plan: v.union(v.literal("free"), v.literal("pro")),
  }).index("by_clerk_id", ["clerkId"]),

  accounts: defineTable({
    userId: v.id("profiles"),
    name: v.string(),
    balance: v.number(),
    color: v.string(),
    isDefault: v.boolean(),
  }).index("by_user", ["userId"]),

  transactions: defineTable({
    userId: v.id("profiles"),
    rawText: v.string(),
    merchant: v.string(),
    category: v.string(),
    amount: v.number(),
    type: v.union(v.literal("expense"), v.literal("income")),
    accountId: v.id("accounts"),
    date: v.number(),
    status: v.union(v.literal("parsed"), v.literal("pending")),
    parseTier: v.number(),
    notes: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_user_date", ["userId", "date"]),

  budgets: defineTable({
    userId: v.id("profiles"),
    category: v.string(),
    limitAmount: v.number(),
    periodStart: v.number(),
    periodEnd: v.number(),
  }).index("by_user", ["userId"]),

  subscriptions: defineTable({
    userId: v.id("profiles"),
    name: v.string(),
    amount: v.number(),
    frequency: v.union(
      v.literal("monthly"),
      v.literal("weekly"),
      v.literal("yearly"),
    ),
    nextDue: v.number(),
    status: v.union(v.literal("active"), v.literal("paused")),
    autoDetected: v.boolean(),
  }).index("by_user", ["userId"]),

  merchantCache: defineTable({
    rawInput: v.string(),
    canonicalName: v.string(),
    category: v.string(),
    priceMin: v.optional(v.number()),
    priceMax: v.optional(v.number()),
    hitCount: v.number(),
  }).index("by_raw_input", ["rawInput"]),
});
