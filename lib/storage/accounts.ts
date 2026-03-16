/**
 * Account storage helpers.
 * Thin wrappers over the Zustand store for use outside React components.
 */

import { useAccountStore } from '@/stores/account-store';
import type { Account } from '@/types';

export function getDefaultAccount(): Account | undefined {
  return useAccountStore.getState().getDefault();
}

export function getAccountById(id: string): Account | undefined {
  return useAccountStore.getState().getById(id);
}

export function getAllAccounts(): Account[] {
  return useAccountStore.getState().accounts;
}

export function saveAccount(account: Omit<Account, 'id'>): Account {
  return useAccountStore.getState().addAccount(account);
}

export function updateAccountBalance(id: string, delta: number): void {
  useAccountStore.getState().adjustBalance(id, delta);
}
