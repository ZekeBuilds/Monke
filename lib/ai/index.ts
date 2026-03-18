/**
 * Model-agnostic AI wrapper.
 *
 * Dev:  Groq (free tier ~14,400 RPD, gemma2-9b-it)
 * Prod: Will route through Convex Action so keys stay server-side.
 *
 * Swap providers here without touching any other code.
 */

import { parseWithGroq, type GroqParseResult } from './providers/groq';

export type AIParseResult = GroqParseResult;

export async function aiParseExpense(input: string): Promise<AIParseResult[]> {
  // In prod, this will be: return convexAction('parseEntry', { input });
  return parseWithGroq(input);
}
