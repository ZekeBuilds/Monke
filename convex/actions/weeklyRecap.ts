"use node";
import { action } from "../_generated/server";
import { v } from "convex/values";
import { INSIGHTS_SYSTEM } from "./prompts/insights";

export const weeklyRecap = action({
  args: {
    period: v.string(),
    total: v.number(),
    vsLast: v.number(),
    avgDay: v.number(),
    transactions: v.number(),
    breakdown: v.array(v.object({
      category: v.string(),
      amount: v.number(),
      pct: v.number(),
    })),
  },
  handler: async (_ctx, args) => {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY not configured in Convex');

    const lines = args.breakdown.map(b => `${b.category}: ₱${b.amount} (${b.pct}%)`).join(', ');
    const userMessage = `Period: ${args.period}. Total: ₱${args.total}. vs last week: ${args.vsLast > 0 ? '+' : ''}${args.vsLast}%. Daily avg: ₱${args.avgDay}. Transactions: ${args.transactions}. Breakdown: ${lines}`;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        temperature: 0.7,
        max_tokens: 512,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: INSIGHTS_SYSTEM },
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
