/**
 * Groq provider — used during development (free tier).
 * OpenAI-compatible API, ~14,400 RPD free limit.
 *
 * Models (all free on Groq):
 *   llama-3.1-8b-instant    — current, ultra-fast, great for structured parsing
 *   llama-3.3-70b-versatile — smarter, for ambiguous inputs
 */

import { PARSE_EXPENSE_SYSTEM } from '@/lib/ai/prompts/parse-expense';

const API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
const MODEL   = 'llama-3.1-8b-instant';
const URL     = 'https://api.groq.com/openai/v1/chat/completions';

export interface GroqParseResult {
  merchant: string;
  category: string;
  amount:   number;
  type:     'expense' | 'income';
}

export async function parseWithGroq(input: string): Promise<GroqParseResult[]> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_GROQ_API_KEY is not set');

  const body = {
    model: MODEL,
    temperature: 0.1,
    max_tokens: 256,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: PARSE_EXPENSE_SYSTEM },
      { role: 'user',   content: input },
    ],
  };

  const res = await fetch(URL, {
    method:  'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error ${res.status}: ${err}`);
  }

  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content ?? '';

  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed  = JSON.parse(cleaned);

  const arr = Array.isArray(parsed) ? parsed : parsed.expenses;

  if (!Array.isArray(arr)) throw new Error('Groq returned non-array');

  return arr.filter(
    (e: any) =>
      typeof e.merchant === 'string' &&
      typeof e.category === 'string' &&
      typeof e.amount   === 'number' &&
      e.amount > 0 &&
      (e.type === 'expense' || e.type === 'income'),
  );
}
