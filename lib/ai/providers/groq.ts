/**
 * Groq provider — superseded by Convex Actions (server-side key).
 * Kept for reference only. Not called by any app code.
 */

export interface GroqParseResult {
  merchant: string;
  category: string;
  amount:   number;
  type:     'expense' | 'income';
}
