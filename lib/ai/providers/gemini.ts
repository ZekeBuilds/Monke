/**
 * Gemini Flash provider — used during development (free tier).
 * Calls the Gemini REST API directly via fetch (no SDK needed).
 *
 * Prod will route through Convex Actions so the API key stays server-side.
 */

import { PARSE_EXPENSE_SYSTEM } from '@/lib/ai/prompts/parse-expense';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
// gemini-2.5-flash-lite: 1,000 RPD free tier — best quota for frequent parsing calls
// (gemini-2.0-flash and 2.0-flash-lite were deprecated March 3, 2026)
const MODEL   = 'gemini-2.5-flash-lite';
const URL     = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

export interface GeminiParseResult {
  merchant: string;
  category: string;
  amount:   number;
  type:     'expense' | 'income';
}

export async function parseWithGemini(input: string): Promise<GeminiParseResult[]> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_GEMINI_API_KEY is not set');

  const body = {
    system_instruction: {
      parts: [{ text: PARSE_EXPENSE_SYSTEM }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: input }],
      },
    ],
    generationConfig: {
      temperature:     0.1,   // low temp for structured extraction
      maxOutputTokens: 1024,
      responseMimeType: 'application/json',
    },
  };

  const res = await fetch(URL, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${err}`);
  }

  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  // Strip any accidental markdown fences just in case
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) throw new Error('Gemini returned non-array');

  return parsed.filter(
    (e: any) =>
      typeof e.merchant === 'string' &&
      typeof e.category === 'string' &&
      typeof e.amount   === 'number' &&
      e.amount > 0 &&
      (e.type === 'expense' || e.type === 'income'),
  );
}
