import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const lookup = query({
  args: { rawInput: v.string() },
  handler: async (ctx, { rawInput }) => {
    return await ctx.db
      .query("merchantCache")
      .withIndex("by_raw_input", (q) =>
        q.eq("rawInput", rawInput.toLowerCase()),
      )
      .unique();
  },
});

export const upsert = mutation({
  args: {
    rawInput: v.string(),
    canonicalName: v.string(),
    category: v.string(),
    priceMin: v.optional(v.number()),
    priceMax: v.optional(v.number()),
  },
  handler: async (ctx, { rawInput, ...rest }) => {
    const normalized = rawInput.toLowerCase();
    const existing = await ctx.db
      .query("merchantCache")
      .withIndex("by_raw_input", (q) => q.eq("rawInput", normalized))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        ...rest,
        hitCount: existing.hitCount + 1,
      });
      return existing._id;
    }

    return await ctx.db.insert("merchantCache", {
      rawInput: normalized,
      ...rest,
      hitCount: 1,
    });
  },
});
