/**
 * Model-agnostic AI wrapper.
 *
 * Dev:  Gemini Flash (free, direct REST)
 * Prod: Will route through Convex Action so keys stay server-side.
 *
 * Swap providers here without touching any other code.
 */

import { parseWithGemini, type GeminiParseResult } from './providers/gemini';

export type AIParseResult = GeminiParseResult;

export async function aiParseExpense(input: string): Promise<AIParseResult[]> {
  // In prod, this will be: return convexAction('parseEntry', { input });
  return parseWithGemini(input);
}
