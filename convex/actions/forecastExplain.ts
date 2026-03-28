"use node";
import { action } from "../_generated/server";
import { v } from "convex/values";

export const forecastExplain = action({
  args: {
    period:   v.string(),
    spent:    v.float64(),
    limit:    v.float64(),
    overBy:   v.float64(),
    daysLeft: v.number(),
    topCategories: v.array(v.object({ category: v.string(), amount: v.float64() })),
  },
  handler: async (_ctx, args) => {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY not configured');

    const cats = args.topCategories.map(c => `${c.category} ₱${Math.round(c.amount)}`).join(', ');
    const userMsg = `${args.period} budget ₱${Math.round(args.limit)}. Spent ₱${Math.round(args.spent)}, projected ₱${Math.round(args.overBy)} over. ${args.daysLeft} days left. Top: ${cats}.`;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        temperature: 0.6,
        max_tokens: 120,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `Budget assistant for Filipinos. Reply ONLY with JSON: {"why":"one sentence why spending is on track to exceed budget","tip":"one short actionable suggestion"}.

Rules for the tip:
- Food & Dining, Groceries, Transport, Bills, Health are ESSENTIALS — never suggest cutting these.
- Only suggest reducing discretionary categories: Shopping, Coffee, Entertainment, Subscriptions, or similar non-essentials.
- If all top categories are essentials, suggest raising the budget instead of cutting spending.
- Be specific to what's actually in their top categories — don't give generic advice.
- One sentence, casual, direct. No fluff.`,
          },
          { role: 'user', content: userMsg },
        ],
      }),
    });

    if (!res.ok) throw new Error(`Groq error ${res.status}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content ?? '{}';
    return JSON.parse(text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());
  },
});
