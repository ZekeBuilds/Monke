import { useUserStore } from '@/stores/user-store';
import type { Currency } from '@/types';

const CURRENCY_CONFIG: Record<Currency, { symbol: string; locale: string }> = {
  PHP: { symbol: '₱', locale: 'en-PH' },
  USD: { symbol: '$',  locale: 'en-US' },
  SGD: { symbol: 'S$', locale: 'en-SG' },
  JPY: { symbol: '¥',  locale: 'ja-JP' },
  EUR: { symbol: '€',  locale: 'de-DE' },
};

export function getCurrencySymbol(currency: Currency): string {
  return CURRENCY_CONFIG[currency]?.symbol ?? '₱';
}

export function useFmt(): (n: number) => string {
  const currency = useUserStore(s => s.currency);
  const { symbol, locale } = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.PHP;
  return (n: number) => symbol + n.toLocaleString(locale, { minimumFractionDigits: 0 });
}

export function useCurrencySymbol(): string {
  const currency = useUserStore(s => s.currency);
  return getCurrencySymbol(currency);
}
