import type { ParseTier } from './transaction';

export type InputMode = 'text' | 'voice' | 'receipt';

export interface ParsedEntry {
  merchant: string;
  category: string;
  amount: number;
  quantity: number;
  type: 'expense' | 'income';
  date: number;        // unix timestamp
  accountId?: string;
  color: string;
  parseTier: ParseTier;
  confidence: number;  // 0–1
}

export interface AIParseRequest {
  rawText: string;
  accountId?: string;
  userId?: string;
}

export interface AIParseResponse {
  success: boolean;
  entry?: ParsedEntry;
  error?: string;
}
