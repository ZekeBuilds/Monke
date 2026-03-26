"use node";
import { action } from "../_generated/server";
import { v } from "convex/values";
import { PARSE_EXPENSE_SYSTEM } from "./prompts/parseExpense";

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.1-8b-instant';

export const parseEntry = action({
  args: { input: v.string() },
  handler: async (_ctx, { input }) => {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY not configured in Convex');

    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.1,
        max_tokens: 256,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: PARSE_EXPENSE_SYSTEM },
          { role: 'user', content: input },
        ],
      }),
    });

    if (!res.ok) throw new Error(`Groq error ${res.status}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content ?? '[]';
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned);
    const arr = Array.isArray(parsed) ? parsed : (parsed.expenses ?? []);

    return arr.filter((e: any) =>
      typeof e.merchant === 'string' &&
      typeof e.category === 'string' &&
      typeof e.amount === 'number' &&
      e.amount > 0 &&
      (e.type === 'expense' || e.type === 'income')
    );
  },
});
