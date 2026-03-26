/**
 * Receipt image → expense text via Groq vision (server-side via Convex).
 * Returns a comma-separated string ready for the parse pipeline,
 * e.g. "chickenjoy 99, fries 55, coke 40"
 */

import { checkAndRecord } from './rate-limiter';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

export async function scanReceipt(base64: string): Promise<string> {
  if (!base64) throw new Error('No image data');

  const allowed = await checkAndRecord('scan');
  if (!allowed) throw new Error('Daily scan limit reached. Try again tomorrow.');

  return convex.action(api.actions.scanReceipt.scanReceipt, { base64 });
}
