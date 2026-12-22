import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import FinancialGoal from '../models/FinancialGoal.js';
import FinancialPlan from '../models/FinancialPlan.js';

const AVERAGE_DAYS_PER_MONTH = 365.2425 / 12;

function monthLabel(date) {
  return date.toLocaleString('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function assumptionsObject(value) {
  if (value instanceof Map) return Object.fromEntries(value);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.fromEntries(
      Object.entries(value).filter(([, amount]) => typeof amount === 'number'),
    );
  }
  return {};
}

function sumForType(rows, type) {
  return Number(rows.find((row) => row._id === type)?.total || 0);
}

function categoryRows(rows, type) {
  return rows
    .filter((row) => row._id.type === type)
    .map((row) => ({ category: row._id.category, amount: Number(row.total || 0) }))
    .sort((a, b) => b.amount - a.amount);
}

function requiredMonthlyContribution(remainingAmount, targetDate, asOfDate) {
  const remainingDays = (new Date(targetDate) - asOfDate) / 86400000;
  if (remainingDays <= 0 || remainingAmount <= 0) return 0;
  const months = Math.max(1, Math.ceil(remainingDays / AVERAGE_DAYS_PER_MONTH));
  return Number((remainingAmount / months).toFixed(2));
}

function defaultDateRange(now) {
  return {
    start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)),
    end: now,
    isSelected: false,
  };
}

export async function buildFinancialContext(userId, selectedDateRange) {
  const now = new Date();
  const range = selectedDateRange || defaultDateRange(now);
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const transactionMatch = {
    userId: userObjectId,
    date: { $gte: range.start, $lt: range.end },
  };
  const focusDate = new Date(range.end.getTime() - 1);
  const focusMonthStart = new Date(
    Date.UTC(focusDate.getUTCFullYear(), focusDate.getUTCMonth(), 1),
  );
  const focusMonthEnd = new Date(
    Date.UTC(focusDate.getUTCFullYear(), focusDate.getUTCMonth() + 1, 1),
  );
  const focusMonthMatch = {
    userId: userObjectId,
    date: {
      $gte: new Date(Math.max(focusMonthStart.getTime(), range.start.getTime())),
      $lt: new Date(Math.min(focusMonthEnd.getTime(), range.end.getTime())),
    },
  };
  const [periodTotals, periodCategories, monthlyRows, monthCategoryRows, allTimeTotals, recentTransactions, budgets, goals, activePlan] =
    await Promise.all([
      Transaction.aggregate([
        { $match: transactionMatch },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: transactionMatch },
        {
          $group: {
            _id: { type: '$type', category: '$category' },
            total: { $sum: '$amount' },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: transactionMatch },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
              type: '$type',
            },
            total: { $sum: '$amount' },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { ...focusMonthMatch, type: 'expense' } },
        {
          $group: {
            _id: '$category',
            total: { $sum: '$amount' },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjectId } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.find(transactionMatch)
        .select('type amount category date')
        .sort({ date: -1 })
        .limit(8)
        .lean(),
      Budget.find({
        userId: userObjectId,
        month: focusDate.getUTCMonth() + 1,
        year: focusDate.getUTCFullYear(),
      })
        .sort({ category: 1 })
        .lean(),
      FinancialGoal.find({ userId: userObjectId })
        .sort({ targetDate: 1 })
        .limit(30)
        .lean(),
      FinancialPlan.findOne({
        userId: userObjectId,
        isActive: true,
      }).lean(),
    ]);

  const periodIncome = sumForType(periodTotals, 'income');
  const periodExpenses = sumForType(periodTotals, 'expense');
  const currentMonthCategories = new Map(
    monthCategoryRows.map((row) => [row._id, Number(row.total || 0)]),
  );
  const budgetContext = budgets.map((budget) => {
    const actualSpending = currentMonthCategories.get(budget.category) || 0;
    const allocated = Number(budget.amount) || 0;
    const utilizationPercentage =
      allocated > 0
        ? Number(((actualSpending / allocated) * 100).toFixed(1))
        : 0;
    return {
      category: budget.category,
      allocatedAmount: allocated,
      actualSpending,
      remainingAmount: allocated - actualSpending,
      utilizationPercentage,
      overspendingStatus:
        actualSpending > allocated
          ? 'overspent'
          : utilizationPercentage >= 75
            ? 'warning'
            : 'healthy',
    };
  });

  const goalContext = goals.map((goal) => {
    const targetAmount = Number(goal.targetAmount) || 0;
    const currentAmount = Number(goal.currentAmount) || 0;
    const remainingAmount = Math.max(0, targetAmount - currentAmount);
    return {
      id: String(goal._id),
      title: goal.title,
      targetAmount,
      currentAmount,
      remainingAmount,
      completionPercentage:
        targetAmount > 0
          ? Number(Math.min(100, (currentAmount / targetAmount) * 100).toFixed(1))
          : 0,
      targetDate: goal.targetDate,
      requiredMonthlyContribution: requiredMonthlyContribution(
        remainingAmount,
        goal.targetDate,
        now,
      ),
      status: currentAmount >= targetAmount ? 'completed' : goal.status,
    };
  });

  const activePlanContext = activePlan
    ? {
        id: String(activePlan._id),
        name: activePlan.name,
        description: activePlan.description || '',
        monthlyIncome: Number(activePlan.monthlyIncome) || 0,
        fixedExpenses: Number(activePlan.fixedExpenses) || 0,
        variableExpenses: Number(activePlan.variableExpenses) || 0,
        rent: Number(activePlan.rent) || 0,
        emi: Number(activePlan.emi) || 0,
        investments: Number(activePlan.investments) || 0,
        savings: Number(activePlan.savings) || 0,
        emergencyFund: Number(activePlan.emergencyFund) || 0,
        goals: (activePlan.goals || []).slice(0, 10).map((goal) => ({
          title: goal.title,
          targetAmount: Number(goal.targetAmount) || 0,
          currentAmount: Number(goal.currentAmount) || 0,
          targetDate: goal.targetDate,
        })),
        assumptions: assumptionsObject(activePlan.assumptions),
      }
    : null;

  const rangeStartMonth = new Date(
    Date.UTC(range.start.getUTCFullYear(), range.start.getUTCMonth(), 1),
  );
  const rangeEndMonth = new Date(
    Date.UTC(focusDate.getUTCFullYear(), focusDate.getUTCMonth(), 1),
  );
  const monthlyTotals = new Map();
  for (const row of monthlyRows) {
    const key = `${row._id.year}-${row._id.month}`;
    const current = monthlyTotals.get(key) || { income: 0, expenses: 0 };
    current[row._id.type === 'income' ? 'income' : 'expenses'] += Number(row.total || 0);
    monthlyTotals.set(key, current);
  }
  const monthlySummary = [];
  for (let month = new Date(rangeStartMonth); month <= rangeEndMonth; month.setUTCMonth(month.getUTCMonth() + 1)) {
    const totals = monthlyTotals.get(`${month.getUTCFullYear()}-${month.getUTCMonth() + 1}`) || {
      income: 0,
      expenses: 0,
    };
    monthlySummary.push({
      month: monthLabel(month),
      income: totals.income,
      expenses: totals.expenses,
      netCashFlow: totals.income - totals.expenses,
    });
  }

  const incomeByCategory = categoryRows(periodCategories, 'income');
  const expensesByCategory = categoryRows(periodCategories, 'expense');
  const allIncome = sumForType(allTimeTotals, 'income');
  const allExpenses = sumForType(allTimeTotals, 'expense');
  const savingsRate =
    periodIncome > 0
      ? Number((((periodIncome - periodExpenses) / periodIncome) * 100).toFixed(1))
      : null;

  return {
    period: {
      startDate: range.start.toISOString(),
      endDate: range.end.toISOString(),
      isUserSelected: Boolean(range.isSelected),
      label: range.isSelected
        ? `${range.start.toISOString().slice(0, 10)} to ${new Date(range.end.getTime() - 86400000).toISOString().slice(0, 10)}`
        : `${monthLabel(range.start)} through ${now.toISOString().slice(0, 10)}`,
      budgetMonth: monthLabel(focusMonthStart),
      representedDate: now.toISOString(),
    },
    income: {
      periodTotal: periodIncome,
      currentMonthTotal: periodIncome,
      allTimeTotal: allIncome,
      byCategory: incomeByCategory.slice(0, 8),
    },
    expenses: {
      periodTotal: periodExpenses,
      currentMonthTotal: periodExpenses,
      allTimeTotal: allExpenses,
      byCategory: expensesByCategory.slice(0, 8),
      highestSpendingCategories: expensesByCategory.slice(0, 5),
      recentTransactions: recentTransactions
        .filter((transaction) => transaction.type === 'expense')
        .slice(0, 5)
        .map((transaction) => ({
          amount: Number(transaction.amount) || 0,
          category: transaction.category,
          date: transaction.date,
        })),
    },
    overview: {
      totalIncome: allIncome,
      totalExpenses: allExpenses,
      netCashFlow: allIncome - allExpenses,
      periodIncome,
      periodExpenses,
      monthlySurplus: periodIncome - periodExpenses,
      savingsRate,
      currentMonthCashFlowSavings: periodIncome - periodExpenses,
      monthlySummary,
      dataAvailable: periodTotals.length > 0,
      recentTransactions: recentTransactions.map((transaction) => ({
        type: transaction.type,
        amount: Number(transaction.amount) || 0,
        category: transaction.category,
        date: transaction.date,
      })),
    },
    budgets: budgetContext,
    goals: goalContext,
    activePlan: activePlanContext,
  };
}

export function parseFinancialDateRange(input, now = new Date()) {
  if (
    !input ||
    typeof input !== 'object' ||
    typeof input.startDate !== 'string' ||
    typeof input.endDate !== 'string'
  ) {
    return { error: 'Select both a start date and an end date.' };
  }
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/;
  if (!isDateOnly.test(input.startDate) || !isDateOnly.test(input.endDate)) {
    return { error: 'Date range must use YYYY-MM-DD dates.' };
  }
  const start = new Date(`${input.startDate}T00:00:00.000Z`);
  const endDate = new Date(`${input.endDate}T00:00:00.000Z`);
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(endDate.getTime()) ||
    start.toISOString().slice(0, 10) !== input.startDate ||
    endDate.toISOString().slice(0, 10) !== input.endDate
  ) {
    return { error: 'Date range contains an invalid date.' };
  }
  const end = new Date(endDate.getTime() + 86400000);
  const todayEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  if (start >= end || end > todayEnd) {
    return { error: 'Date range must be valid and cannot include future dates.' };
  }
  if (end.getTime() - start.getTime() > 366 * 86400000) {
    return { error: 'Date range cannot exceed 366 days.' };
  }
  return { range: { start, end, isSelected: true } };
}
