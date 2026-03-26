"use node";
import { action } from "../_generated/server";
import { v } from "convex/values";

const PROMPT = `Extract all purchased items and their prices from this receipt image.
Return ONLY a plain comma-separated list of "item amount" pairs.
Rules:
- If the store name is visible, prefix items with it: "Jollibee chickenjoy 99, fries 55"
- Amounts as numbers only (no currency symbols)
- If not a receipt or unreadable, return empty string
- No explanation, just the list`;

export const scanReceipt = action({
  args: { base64: v.string() },
  handler: async (_ctx, { base64 }) => {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY not configured in Convex');

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'meta-llama/llama-4-scout-17b-16e-instruct',
        max_tokens: 256,
        temperature: 0.1,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: PROMPT },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) throw new Error(`Vision ${res.status}`);
    const json = await res.json();
    return (json?.choices?.[0]?.message?.content ?? '').trim();
  },
});
