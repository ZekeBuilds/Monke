/**
 * Voice → text via Groq Whisper (server-side via Convex).
 * Handles Tagalog, English, and Taglish (auto-detected).
 */

import { checkAndRecord } from './rate-limiter';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

async function uriToBase64(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      resolve(dataUrl.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudio(uri: string): Promise<string> {
  const allowed = await checkAndRecord('voice');
  if (!allowed) throw new Error('Daily voice limit reached. Try again tomorrow.');

  const base64 = await uriToBase64(uri);
  return convex.action(api.actions.transcribeAudio.transcribeAudio, { base64 });
}
