import assert from 'node:assert/strict';
import test from 'node:test';
import FinancialPlan from '../src/models/FinancialPlan.js';

test('financial plan model validates positive income and non-negative amounts', async () => {
  const plan = new FinancialPlan({
    userId: '507f1f77bcf86cd799439011',
    name: 'Test Plan',
    monthlyIncome: 100000,
    fixedExpenses: 20000,
    variableExpenses: 10000,
    rent: 25000,
    emi: 0,
    investments: 15000,
    savings: 30000,
    emergencyFund: 100000,
  });

  await assert.doesNotReject(() => plan.validate());

  plan.monthlyIncome = -1;
  await assert.rejects(() => plan.validate());
});

test('financial plan model validates plan goals and baseline shape', async () => {
  const plan = new FinancialPlan({
    userId: '507f1f77bcf86cd799439011',
    name: 'Goal Plan',
    monthlyIncome: 150000,
    goals: [
      {
        title: 'Emergency Fund',
        targetAmount: 500000,
        currentAmount: 100000,
      },
    ],
  });

  await assert.doesNotReject(() => plan.validate());

  plan.goals[0].targetAmount = 0;
  await assert.rejects(() => plan.validate());
});
