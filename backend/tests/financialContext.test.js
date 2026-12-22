import assert from 'node:assert/strict';
import test from 'node:test';
import Budget from '../src/models/Budget.js';
import FinancialGoal from '../src/models/FinancialGoal.js';
import FinancialPlan from '../src/models/FinancialPlan.js';
import Transaction from '../src/models/Transaction.js';
import { buildFinancialContext } from '../src/services/financialContextService.js';

const TEST_USER_ID = '507f1f77bcf86cd799439011';

function queryResult(value) {
  return {
    select() {
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    async lean() {
      return value;
    },
  };
}

function stub(target, name, replacement, originals) {
  originals.push({
    target,
    name,
    descriptor: Object.getOwnPropertyDescriptor(target, name),
  });
  target[name] = replacement;
}

function restore(originals) {
  for (const { target, name, descriptor } of originals.reverse()) {
    if (descriptor) {
      Object.defineProperty(target, name, descriptor);
    } else {
      delete target[name];
    }
  }
}

test('financial context aggregates owned records into bounded, accurate summaries', async () => {
  const now = new Date();
  const month = now.getUTCMonth() + 1;
  const year = now.getUTCFullYear();
  const goalTargetDate = new Date(now.getTime() + 180 * 86400000);
  const recent = Array.from({ length: 10 }, (_, index) => ({
    type: index % 2 ? 'income' : 'expense',
    amount: 100 + index,
    category: index % 2 ? 'Salary' : 'Food',
    date: new Date(now.getTime() - index * 3600000),
  }));
  const originals = [];

  stub(
    Transaction,
    'aggregate',
    async (pipeline) => {
      const match = pipeline[0].$match;
      const groupId = pipeline[1].$group._id;
      if (groupId === '$type') {
        return match.date
          ? [
              { _id: 'income', total: 10000 },
              { _id: 'expense', total: 7000 },
            ]
          : [
              { _id: 'income', total: 50000 },
              { _id: 'expense', total: 30000 },
            ];
      }
      if (groupId.type === '$type' && groupId.category === '$category') {
        return [
          { _id: { type: 'income', category: 'Salary' }, total: 10000 },
          { _id: { type: 'expense', category: 'Food' }, total: 4000 },
          { _id: { type: 'expense', category: 'Rent' }, total: 3000 },
        ];
      }
      if (groupId.year?.$year === '$date') {
        return [
          {
            _id: { year, month, type: 'income' },
            total: 10000,
          },
          {
            _id: { year, month, type: 'expense' },
            total: 7000,
          },
        ];
      }
      if (groupId === '$category') {
        return [{ _id: 'Food', total: 4000 }];
      }
      throw new Error('Unexpected transaction aggregation pipeline.');
    },
    originals,
  );
  stub(Transaction, 'find', () => queryResult(recent.slice(0, 8)), originals);
  stub(
    Budget,
    'find',
    () =>
      queryResult([
        {
          category: 'Food',
          amount: 3000,
          month,
          year,
        },
      ]),
    originals,
  );
  stub(
    FinancialGoal,
    'find',
    () =>
      queryResult([
        {
          _id: '507f1f77bcf86cd799439012',
          title: 'Emergency fund',
          targetAmount: 50000,
          currentAmount: 10000,
          targetDate: goalTargetDate,
          status: 'active',
        },
      ]),
    originals,
  );
  stub(
    FinancialPlan,
    'findOne',
    () =>
      queryResult({
        _id: '507f1f77bcf86cd799439013',
        name: 'Balanced plan',
        goals: [],
        assumptions: {},
      }),
    originals,
  );

  try {
    const context = await buildFinancialContext(TEST_USER_ID);
    assert.equal(context.overview.periodIncome, 10000);
    assert.equal(context.overview.periodExpenses, 7000);
    assert.equal(context.overview.monthlySurplus, 3000);
    assert.equal(context.overview.savingsRate, 30);
    assert.equal(context.income.allTimeTotal, 50000);
    assert.equal(context.expenses.allTimeTotal, 30000);
    assert.equal(context.expenses.recentTransactions.length, 4);
    assert.equal(context.budgets[0].actualSpending, 4000);
    assert.equal(context.budgets[0].overspendingStatus, 'overspent');
    assert.equal(context.goals[0].completionPercentage, 20);
    assert.ok(context.goals[0].requiredMonthlyContribution > 0);
    assert.ok(context.overview.monthlySummary.length <= 7);
  } finally {
    restore(originals);
  }
});
