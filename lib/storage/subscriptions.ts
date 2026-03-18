/**
 * Subscription storage helpers.
 * Thin wrappers over the Zustand store for use outside React components.
 */

import { useSubscriptionStore } from '@/stores/subscription-store';
import type { Subscription } from '@/types';

export function getAllSubscriptions(): Subscription[] {
  return useSubscriptionStore.getState().subscriptions;
}

export function getActiveSubscriptions(): Subscription[] {
  return useSubscriptionStore.getState().getActive();
}

export function saveSubscription(sub: Omit<Subscription, 'id'>): Subscription {
  return useSubscriptionStore.getState().addSubscription(sub);
}

export function updateSubscription(id: string, updates: Partial<Subscription>): void {
  useSubscriptionStore.getState().updateSubscription(id, updates);
}

export function deleteSubscription(id: string): void {
  useSubscriptionStore.getState().deleteSubscription(id);
}

export function getMonthlySubTotal(): number {
  return useSubscriptionStore.getState().getMonthlyTotal();
}
