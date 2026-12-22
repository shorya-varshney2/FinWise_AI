/**
 * Pure analytics helpers computing weekly, monthly, income, expense, savings,
 * and category-wise summaries from actual transaction records.
 */

export function summarizeTransactions(transactions = []) {
  return transactions.reduce(
    (acc, txn) => {
      const amount = Math.abs(Number(txn.amount) || 0);
      if (txn.type === 'income') {
        acc.totalIncome += amount;
      } else {
        acc.totalExpenses += amount;
      }
      return acc;
    },
    { totalIncome: 0, totalExpenses: 0 },
  );
}

export function buildMonthlyCashflowSeries(transactions = []) {
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const buckets = new Map();

  for (const txn of transactions) {
    const date = new Date(txn.date);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        month: `${monthNames[date.getMonth()]} '${String(date.getFullYear()).slice(-2)}`,
        shortMonth: monthNames[date.getMonth()],
        income: 0,
        expenses: 0,
        savings: 0,
      });
    }
    const entry = buckets.get(key);
    const amount = Math.abs(Number(txn.amount) || 0);
    if (txn.type === 'income') {
      entry.income += amount;
    } else {
      entry.expenses += amount;
    }
    entry.savings = Math.max(0, entry.income - entry.expenses);
  }

  return Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export function buildWeeklyReportSeries(transactions = []) {
  const sorted = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
  const weeks = new Map();

  for (const txn of sorted) {
    const parsed = new Date(txn.date);
    if (Number.isNaN(parsed.getTime())) continue;
    const weekOfMonth = Math.ceil(parsed.getDate() / 7);
    const monthLabel = parsed.toLocaleString('en-IN', { month: 'short' });
    const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-W${weekOfMonth}`;
    if (!weeks.has(key)) {
      weeks.set(key, {
        key,
        label: `${monthLabel} W${weekOfMonth}`,
        income: 0,
        expenses: 0,
        net: 0,
      });
    }
    const bucket = weeks.get(key);
    const amount = Math.abs(Number(txn.amount) || 0);
    if (txn.type === 'income') {
      bucket.income += amount;
    } else {
      bucket.expenses += amount;
    }
    bucket.net = bucket.income - bucket.expenses;
  }

  return Array.from(weeks.values()).slice(-8);
}

const CATEGORY_COLORS = [
  '#54152B',
  '#7A1F3D',
  '#B5536E',
  '#D48A3B',
  '#3B7A57',
  '#5C6BC0',
  '#8D6E63',
];

export function buildCategoryBreakdown(transactions = [], type = 'expense') {
  const totals = new Map();
  let grandTotal = 0;

  for (const txn of transactions) {
    if (txn.type !== type) continue;
    const amount = Math.abs(Number(txn.amount) || 0);
    grandTotal += amount;
    totals.set(txn.category, (totals.get(txn.category) || 0) + amount);
  }

  return Array.from(totals.entries())
    .map(([category, amount], index) => ({
      category,
      amount,
      percentage: grandTotal > 0 ? Number(((amount / grandTotal) * 100).toFixed(1)) : 0,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }))
    .sort((a, b) => b.amount - a.amount);
}
