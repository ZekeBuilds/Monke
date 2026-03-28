/**
 * Notification trigger logic.
 *
 * Call `scheduleAllNotifications()` after any significant data change
 * (new transaction, budget update, subscription change). It cancels all
 * pending notifications and reschedules from the current state — simple
 * and always correct.
 *
 * Triggers:
 *  - Budget warning     — category reaches 80% of limit
 *  - Subscription due   — day before next_due
 *  - Weekly recap       — every Sunday at 9am
 *  - Log nudge          — no entry logged in 24h during evening hours
 *  - Payday reminder    — day after payday
 */

import * as Notifications from 'expo-notifications';
import { useTransactionStore } from '@/stores/transaction-store';
import { useBudgetStore } from '@/stores/budget-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useUserStore } from '@/stores/user-store';
import { getCurrencySymbol } from '@/lib/utils/currency';
import { hasNotificationPermission } from './permissions';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function msUntil(date: Date): number {
  return Math.max(0, date.getTime() - Date.now());
}

function nextTimeAt(hour: number, minute = 0): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d;
}

function nextSundayAt(hour: number): Date {
  const d = new Date();
  const daysUntilSunday = (7 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + daysUntilSunday);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function schedule(
  id: string,
  title: string,
  body: string,
  triggerDate: Date,
  channelId = 'default',
) {
  const seconds = Math.round(msUntil(triggerDate) / 1000);
  if (seconds < 60) return; // too soon — skip

  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, sound: false, android: { channelId } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, repeats: false },
  });
}

async function cancelById(id: string) {
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => null);
}

// ─── Individual triggers ──────────────────────────────────────────────────────

/**
 * Budget warning — fired when a category reaches ≥80% of its limit.
 * One notification per over-threshold category.
 */
async function scheduleBudgetWarnings() {
  const budgets      = useBudgetStore.getState().budgets;
  const transactions = useTransactionStore.getState().transactions;
  const sym = getCurrencySymbol(useUserStore.getState().currency);

  const now   = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();

  for (const budget of budgets) {
    const spent = transactions
      .filter((tx) => tx.type === 'expense' && tx.category === budget.category && tx.date >= start && tx.date <= end)
      .reduce((s, tx) => s + tx.amount, 0);

    const pct = budget.limit > 0 ? spent / budget.limit : 0;
    const id  = `budget-warning-${budget.id}`;

    if (pct >= 0.8 && pct < 1) {
      // Schedule for now+30s so it fires quickly after the triggering transaction
      const triggerDate = new Date(Date.now() + 30_000);
      await schedule(
        id,
        `${budget.category} budget at ${Math.round(pct * 100)}%`,
        `You've spent ${sym}${Math.round(spent).toLocaleString()} of your ${sym}${budget.limit.toLocaleString()} limit.`,
        triggerDate,
        'budget',
      );
    } else {
      await cancelById(id);
    }
  }
}

/**
 * Subscription due — fires at 9am the day before each active subscription's next due date.
 */
async function scheduleSubscriptionReminders() {
  const subs = useSubscriptionStore.getState().getActive();
  const sym = getCurrencySymbol(useUserStore.getState().currency);

  for (const sub of subs) {
    const id      = `sub-due-${sub.id}`;
    const dueDate = new Date(sub.nextDue);

    // Day before at 9am
    const reminderDate = new Date(dueDate);
    reminderDate.setDate(reminderDate.getDate() - 1);
    reminderDate.setHours(9, 0, 0, 0);

    if (reminderDate.getTime() > Date.now()) {
      await schedule(
        id,
        `${sub.name} renews tomorrow`,
        `${sym}${sub.amount.toLocaleString()} will be charged from your account.`,
        reminderDate,
        'subscriptions',
      );
    } else {
      await cancelById(id);
    }
  }
}

/**
 * Weekly recap — every Sunday at 9am.
 */
async function scheduleWeeklyRecap() {
  const enabled = useUserStore.getState().weeklyRecapEnabled;
  const id      = 'weekly-recap';

  if (!enabled) { await cancelById(id); return; }

  await schedule(
    id,
    'Your weekly recap is ready 📊',
    'See where your money went this week.',
    nextSundayAt(9),
    'recap',
  );
}

/**
 * Log nudge — if no transaction logged in the last 24h, remind at 7pm.
 */
async function scheduleLogNudge() {
  const transactions = useTransactionStore.getState().transactions;
  const id           = 'log-nudge';
  const oneDayAgo    = Date.now() - 86_400_000;

  const hasRecentEntry = transactions.some((tx) => tx.date >= oneDayAgo);
  if (hasRecentEntry) { await cancelById(id); return; }

  // Fire at 7pm today (or tomorrow if already past 7pm)
  await schedule(
    id,
    "Don't forget to log today's expenses",
    'Tap to quickly record what you spent.',
    nextTimeAt(19, 0),
  );
}

/**
 * Payday reminder — day after payday at 8am.
 */
async function schedulePaydayReminder() {
  const { paydayDay, paydayType } = useUserStore.getState();
  const id = 'payday-reminder';

  const now = new Date();
  let paydayDate = new Date(now.getFullYear(), now.getMonth(), paydayDay);

  // If payday already passed this month, use next month's
  if (paydayDate.getTime() < Date.now()) {
    paydayDate = new Date(now.getFullYear(), now.getMonth() + 1, paydayDay);
  }

  // Day after payday at 8am
  const reminderDate = new Date(paydayDate);
  reminderDate.setDate(reminderDate.getDate() + 1);
  reminderDate.setHours(8, 0, 0, 0);

  if (reminderDate.getTime() > Date.now()) {
    await schedule(
      id,
      'Payday! Time to plan your budget 💸',
      'You just got paid. Set your spending plan for this period.',
      reminderDate,
    );
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Cancel all Spent notifications and reschedule from current store state.
 * Call this after: logging a transaction, updating budgets/subscriptions,
 * changing notification preferences.
 */
export async function scheduleAllNotifications(): Promise<void> {
  const granted = await hasNotificationPermission();
  if (!granted) return;

  const notificationsEnabled = useUserStore.getState().notificationsEnabled;
  if (!notificationsEnabled) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return;
  }

  await Promise.all([
    scheduleBudgetWarnings(),
    scheduleSubscriptionReminders(),
    scheduleWeeklyRecap(),
    scheduleLogNudge(),
    schedulePaydayReminder(),
  ]);
}

/**
 * Cancel all Spent notifications (e.g. when user disables notifications).
 */
export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
