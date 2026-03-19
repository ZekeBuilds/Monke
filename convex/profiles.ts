import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    return await ctx.db
      .query("profiles")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();
  },
});

export const create = mutation({
  args: {
    clerkId: v.string(),
    displayName: v.string(),
    paydayDay: v.number(),
    paydayType: v.union(
      v.literal("monthly"),
      v.literal("semi-monthly"),
      v.literal("custom"),
    ),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("profiles", {
      ...args,
      currency: "PHP",
      plan: "free",
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("profiles"),
    displayName: v.optional(v.string()),
    paydayDay: v.optional(v.number()),
    paydayType: v.optional(
      v.union(
        v.literal("monthly"),
        v.literal("semi-monthly"),
        v.literal("custom"),
      ),
    ),
    plan: v.optional(v.union(v.literal("free"), v.literal("pro"))),
  },
  handler: async (ctx, { id, ...fields }) => {
    await ctx.db.patch(id, fields);
  },
});
