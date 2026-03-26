import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../convex/_generated/api';

export type AIParseResult = {
  merchant: string;
  category: string;
  amount: number;
  type: 'expense' | 'income';
};

const convex = new ConvexHttpClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

export async function aiParseExpense(input: string): Promise<AIParseResult[]> {
  return convex.action(api.actions.parseEntry.parseEntry, { input });
}
