/**
 * Utang parser — detects debt-related natural language input.
 *
 * Patterns supported:
 *   owed_to_me:
 *     "utang sa si Jake 500 Jollibee"
 *     "utang ni Jake 500"
 *     "Jake owes me 500"
 *     "Jake utang 500"
 *
 *   i_owe:
 *     "utang ko kay Ate 300 palengke"
 *     "utang ko 300 sa si Juan"
 *     "I owe Jake 500"
 *     "ako utang kay Kuya 1000"
 */

import type { DebtDirection } from '@/stores/debt-store';

export interface ParsedUtang {
  direction: DebtDirection;
  person:    string;
  amount:    number;
  reason:    string;
}

// ─── Amount helpers ───────────────────────────────────────────────────────────

const AMOUNT_RE = /₱?([\d,]+(?:\.\d{1,2})?k?)/i;

function parseAmount(raw: string): number {
  const clean = raw.replace(/[₱,]/g, '').toLowerCase();
  if (clean.endsWith('k')) return parseFloat(clean) * 1000;
  return parseFloat(clean);
}

function extractAmount(text: string): number | null {
  const match = text.match(/₱?([\d,]+(?:\.\d{1,2})?k?)/i);
  if (!match) return null;
  const val = parseAmount(match[1]);
  return isNaN(val) || val <= 0 ? null : val;
}

// ─── Name extraction helpers ──────────────────────────────────────────────────
// After stripping known keywords and amounts, what's left is the name + reason.

const CONNECTORS = /\b(sa|si|ni|kay|ng|ang|na|ko|mo|sila|siya|po|naman)\b/gi;
const KNOWN_WORDS = /\b(utang|owes|me|owe|ako|ikaw|siya|i|my|to|from|for|the|a|an)\b/gi;

function extractNameAndReason(text: string, directionWords: string[]): { person: string; reason: string } {
  // Remove direction words, amounts, connectors, known filler
  let cleaned = text;
  for (const w of directionWords) {
    cleaned = cleaned.replace(new RegExp(`\\b${w}\\b`, 'gi'), ' ');
  }
  cleaned = cleaned
    .replace(AMOUNT_RE, ' ')
    .replace(CONNECTORS, ' ')
    .replace(KNOWN_WORDS, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Split remaining words — first word is assumed to be the person name
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const person = parts[0] ? capitalize(parts[0]) : '';
  const reason = parts.slice(1).map(capitalize).join(' ');

  return { person, reason };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function parseUtang(rawInput: string): ParsedUtang | null {
  const text = rawInput.toLowerCase().trim();

  // Must contain an amount
  const amount = extractAmount(text);
  if (!amount) return null;

  // ── "I owe" patterns ─────────────────────────────────────────────────────
  // "utang ko kay ...", "utang ko ... sa si ...", "ako utang ...", "I owe ..."
  const iOwePatterns = [
    /\butang ko\b/i,
    /\bako.*\butang\b/i,
    /\bi owe\b/i,
  ];

  if (iOwePatterns.some((p) => p.test(text))) {
    const dirWords = ['utang', 'ko', 'ako', 'i', 'owe'];
    const { person, reason } = extractNameAndReason(text, dirWords);
    if (!person) return null;
    return { direction: 'i_owe', person, amount, reason };
  }

  // ── "Owed to me" patterns ─────────────────────────────────────────────────
  // "utang sa si ...", "utang ni ...", "... owes me ...", "... utang ..."
  const owedToMePatterns = [
    /\butang\b/i,           // generic utang → default to owed_to_me
    /\bowes me\b/i,
    /\bowes\b/i,
  ];

  if (owedToMePatterns.some((p) => p.test(text))) {
    const dirWords = ['utang', 'owes', 'me'];
    const { person, reason } = extractNameAndReason(text, dirWords);
    if (!person) return null;
    return { direction: 'owed_to_me', person, amount, reason };
  }

  return null;
}

// ─── Check if input looks like utang at all ───────────────────────────────────

export function looksLikeUtang(rawInput: string): boolean {
  const text = rawInput.toLowerCase();
  return (
    /\butang\b/.test(text) ||
    /\bowes?\b/.test(text) ||
    /\bi owe\b/.test(text)
  );
}
