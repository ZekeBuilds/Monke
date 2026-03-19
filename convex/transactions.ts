import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByUser = query({
  args: { userId: v.id("profiles") },
  handler: async (ctx, { userId }) => {
    return await ctx.db
      .query("transactions")
      .withIndex("by_user_date", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const create = mutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("transactions", args);
  },
});

export const update = mutation({
  args: {
    id: v.id("transactions"),
    merchant: v.optional(v.string()),
    category: v.optional(v.string()),
    amount: v.optional(v.number()),
    notes: v.optional(v.string()),
    status: v.optional(v.union(v.literal("parsed"), v.literal("pending"))),
  },
  handler: async (ctx, { id, ...fields }) => {
    await ctx.db.patch(id, fields);
  },
});

export const remove = mutation({
  args: { id: v.id("transactions") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});
