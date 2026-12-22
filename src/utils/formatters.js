export const CURRENCY_CONFIGS = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'en-IE', label: 'Euro (€)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'British Pound (£)' },
};

export const DATE_FORMAT_OPTIONS = [
  { id: 'DD/MM/YYYY', label: 'DD/MM/YYYY (Indian Standard)' },
  { id: 'MM/DD/YYYY', label: 'MM/DD/YYYY (US Standard)' },
  { id: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO)' },
];

/**
 * Formats a numeric value using Indian numbering conventions by default (en-IN / INR),
 * while remaining configurable across supported currencies.
 *
 * @param {number} amount - Monetary value to format.
 * @param {object} [options] - Optional formatting overrides.
 * @param {string} [options.currency='INR'] - ISO currency code.
 * @param {string} [options.locale] - Optional locale override.
 * @param {boolean} [options.showSign=false] - Prefix positive numbers with '+'.
 * @param {number} [options.maximumFractionDigits=0] - Decimal precision (0 for clean INR display, 2 when decimals matter).
 * @returns {string} Formatted currency string.
 */
export function formatCurrency(
  amount,
  {
    currency = 'INR',
    locale,
    showSign = false,
    maximumFractionDigits = 0,
  } = {},
) {
  const numericAmount = Number(amount);
  const config = CURRENCY_CONFIGS[currency] || CURRENCY_CONFIGS.INR;
  const activeLocale = locale || config.locale;

  if (!Number.isFinite(numericAmount)) {
    return formatCurrency(0, { currency, locale: activeLocale, maximumFractionDigits });
  }

  const hasFraction = Math.abs(numericAmount % 1) > 0.001;
  const fractionDigits = hasFraction ? Math.max(2, maximumFractionDigits) : maximumFractionDigits;

  const absFormatted = new Intl.NumberFormat(activeLocale, {
    style: 'currency',
    currency: config.code,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Math.abs(numericAmount));

  if (numericAmount < 0) {
    return `-${absFormatted}`;
  }
  if (showSign && numericAmount > 0) {
    return `+${absFormatted}`;
  }
  return absFormatted;
}

export function formatINR(amount, options = {}) {
  return formatCurrency(amount, {
    ...options,
    currency: 'INR',
    locale: 'en-IN',
  });
}

/**
 * Formats compact chart axis values using Indian Lakhs/Crores for INR or K/M for other currencies.
 *
 * @param {number} amount - Numeric amount.
 * @param {string} [currency='INR'] - ISO currency code.
 * @returns {string} Compact axis tick label.
 */
export function formatCompactCurrency(amount, currency = 'INR') {
  const numericAmount = Number(amount);
  const config = CURRENCY_CONFIGS[currency] || CURRENCY_CONFIGS.INR;
  if (!Number.isFinite(numericAmount)) {
    return `${config.symbol}0`;
  }

  const abs = Math.abs(numericAmount);
  const sign = numericAmount < 0 ? '-' : '';

  if (config.code === 'INR') {
    if (abs >= 10000000) {
      return `${sign}${config.symbol}${(abs / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
    }
    if (abs >= 100000) {
      return `${sign}${config.symbol}${(abs / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    }
    if (abs >= 1000) {
      return `${sign}${config.symbol}${Math.round(abs / 1000)}k`;
    }
    return `${sign}${config.symbol}${Math.round(abs)}`;
  }

  if (abs >= 1000000) {
    return `${sign}${config.symbol}${(abs / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1000) {
    return `${sign}${config.symbol}${Math.round(abs / 1000)}k`;
  }
  return `${sign}${config.symbol}${Math.round(abs)}`;
}

/**
 * Formats an ISO date string into DD/MM/YYYY by default, or another configured format.
 *
 * @param {string} isoDate - ISO date string (YYYY-MM-DD or timestamp).
 * @param {string} [dateFormat='DD/MM/YYYY'] - Target date pattern.
 * @returns {string} Formatted date string.
 */
export function formatDate(isoDate, dateFormat = 'DD/MM/YYYY') {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return String(isoDate);
  }

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = String(parsed.getFullYear());

  if (dateFormat === 'MM/DD/YYYY') {
    return `${month}/${day}/${year}`;
  }
  if (dateFormat === 'YYYY-MM-DD') {
    return `${year}-${month}-${day}`;
  }
  return `${day}/${month}/${year}`;
}

/**
 * Formats a percentage delta with an explicit sign.
 *
 * @param {number} value - Percentage delta.
 * @returns {string} Formatted percentage string.
 */
export function formatPercentageDelta(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return '0.0%';
  }
  const prefix = numericValue > 0 ? '+' : '';
  return `${prefix}${numericValue.toFixed(1)}%`;
}
