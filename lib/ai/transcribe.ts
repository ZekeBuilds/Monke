/**
 * Voice → text via Groq Whisper.
 * Handles Tagalog, English, and Taglish (auto-detected).
 */

import { checkAndRecord } from './rate-limiter';

const API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
const MODEL   = 'whisper-large-v3-turbo';
const URL     = 'https://api.groq.com/openai/v1/audio/transcriptions';

export async function transcribeAudio(uri: string): Promise<string> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_GROQ_API_KEY is not set');

  const allowed = await checkAndRecord('voice');
  if (!allowed) throw new Error('Daily voice limit reached. Try again tomorrow.');

  const formData = new FormData();
  // React Native fetch accepts file:// URIs directly in FormData
  formData.append('file', {
    uri,
    type: 'audio/m4a',
    name: 'recording.m4a',
  } as any);
  formData.append('model', MODEL);
  formData.append('response_format', 'text');
  // No language — Whisper auto-detects Tagalog/English/Taglish

  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${API_KEY}` },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Whisper ${res.status}: ${err}`);
  }

  return (await res.text()).trim();
}
