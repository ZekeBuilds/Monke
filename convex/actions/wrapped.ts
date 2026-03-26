"use node";
import { action } from "../_generated/server";
import { v } from "convex/values";
import { WRAPPED_SYSTEM } from "./prompts/wrapped";

export const wrapped = action({
  args: {
    year: v.number(),
    total: v.number(),
    txCount: v.number(),
    avgMonth: v.number(),
    breakdown: v.array(v.object({ category: v.string(), amount: v.number(), pct: v.number() })),
    topMerchant: v.union(
      v.object({ name: v.string(), amount: v.number(), visits: v.number() }),
      v.null(),
    ),
    mostExpensive: v.union(
      v.object({ merchant: v.string(), amount: v.number(), month: v.string() }),
      v.null(),
    ),
  },
  handler: async (_ctx, args) => {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY not configured in Convex');

    const lines = [
      `Year: ${args.year}`,
      `Total spent: ₱${args.total}`,
      `Transactions: ${args.txCount}`,
      `Avg/month: ₱${args.avgMonth}`,
      'Category breakdown:',
      ...args.breakdown.map(b => `  ${b.category}: ₱${b.amount} (${b.pct}%)`),
    ];
    if (args.topMerchant) {
      lines.push(`Top merchant: ${args.topMerchant.name} — ₱${args.topMerchant.amount} across ${args.topMerchant.visits} visits`);
    }
    if (args.mostExpensive) {
      lines.push(`Most expensive single purchase: ₱${args.mostExpensive.amount} at ${args.mostExpensive.merchant} in ${args.mostExpensive.month}`);
    }
    const userMessage = lines.join('\n');

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        temperature: 0.8,
        max_tokens: 350,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: WRAPPED_SYSTEM },
          { role: 'user', content: userMessage },
        ],
      }),
    });

    if (!res.ok) throw new Error(`Groq error ${res.status}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content ?? '{}';
    return JSON.parse(text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());
  },
});
