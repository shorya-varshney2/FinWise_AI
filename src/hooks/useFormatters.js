import { useCallback } from 'react';
import { useSettings } from '../context/SettingsContext';
import {
  CURRENCY_CONFIGS,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
} from '../utils/formatters';

/**
 * Provides currency, compact axis, and date formatters bound to active user Settings.
 */
export function useFormatters() {
  const { preferences } = useSettings();
  const currency = preferences.currency || 'INR';
  const locale = preferences.locale || CURRENCY_CONFIGS[currency]?.locale || 'en-IN';
  const dateFormat = preferences.dateFormat || 'DD/MM/YYYY';
  const currencySymbol = CURRENCY_CONFIGS[currency]?.symbol || '₹';

  const formatMoney = useCallback(
    (amount, options = {}) =>
      formatCurrency(amount, {
        currency,
        locale,
        ...options,
      }),
    [currency, locale],
  );

  const formatCompactMoney = useCallback(
    (amount) => formatCompactCurrency(amount, currency),
    [currency],
  );

  const formatDisplayDate = useCallback(
    (isoDate) => formatDate(isoDate, dateFormat),
    [dateFormat],
  );

  return {
    currency,
    locale,
    dateFormat,
    currencySymbol,
    formatMoney,
    formatCompactMoney,
    formatDisplayDate,
  };
}
