/**
 * Receipt image → expense text via Groq vision.
 * Returns a comma-separated string ready for the parse pipeline,
 * e.g. "chickenjoy 99, fries 55, coke 40"
 */

import { checkAndRecord } from './rate-limiter';

const API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
const MODEL   = 'meta-llama/llama-4-scout-17b-16e-instruct';
const URL     = 'https://api.groq.com/openai/v1/chat/completions';

const PROMPT = `Extract all purchased items and their prices from this receipt image.
Return ONLY a plain comma-separated list of "item amount" pairs.
Rules:
- If the store name is visible, prefix items with it: "Jollibee chickenjoy 99, fries 55"
- Amounts as numbers only (no currency symbols)
- If not a receipt or unreadable, return empty string
- No explanation, just the list`;

export async function scanReceipt(base64: string): Promise<string> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_GROQ_API_KEY is not set');
  if (!base64) throw new Error('No image data');

  const allowed = await checkAndRecord('scan');
  if (!allowed) throw new Error('Daily scan limit reached. Try again tomorrow.');

  const res = await fetch(URL, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 256,
      temperature: 0.1,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text',      text: PROMPT },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Vision ${res.status}: ${err}`);
  }

  const json = await res.json();
  return (json?.choices?.[0]?.message?.content ?? '').trim();
}
