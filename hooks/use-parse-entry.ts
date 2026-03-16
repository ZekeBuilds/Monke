import { useState, useCallback } from 'react';
import { parseEntry, type ParseOptions } from '@/lib/ai/parse-entry';
import type { ParsedEntry } from '@/types';

export interface ParseEntryResult {
  entries:   ParsedEntry[];
  isParsing: boolean;
  error:     string | null;
  parse:     (rawText: string, options?: ParseOptions) => Promise<ParsedEntry[]>;
  reset:     () => void;
}

export function useParseEntry(): ParseEntryResult {
  const [entries,   setEntries]   = useState<ParsedEntry[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const parse = useCallback(async (rawText: string, options?: ParseOptions) => {
    setIsParsing(true);
    setError(null);
    try {
      const results = await parseEntry(rawText, options);
      setEntries(results);
      return results;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Parse failed';
      setError(msg);
      return [];
    } finally {
      setIsParsing(false);
    }
  }, []);

  const reset = useCallback(() => {
    setEntries([]);
    setError(null);
    setIsParsing(false);
  }, []);

  return { entries, isParsing, error, parse, reset };
}
