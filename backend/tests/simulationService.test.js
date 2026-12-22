import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateSimulation,
  parseNaturalSimulationRequest,
  validateSimulationChanges,
} from '../src/services/simulationService.js';

const context = {
  period: {
    currentMonth: 'Dec 2026',
  },
  income: {
    currentMonthTotal: 100000,
  },
  expenses: {
    currentMonthTotal: 60000,
  },
};

test('income increase changes savings and annual projection deterministically', () => {
  const result = calculateSimulation(context, { incomeChange: 20000 });

  assert.equal(result.results.currentMonthlyIncome, 100000);
  assert.equal(result.results.hypotheticalMonthlyIncome, 120000);
  assert.equal(result.results.currentMonthlyExpenses, 60000);
  assert.equal(result.results.hypotheticalMonthlyExpenses, 60000);
  assert.equal(result.results.currentMonthlySavings, 40000);
  assert.equal(result.results.hypotheticalMonthlySavings, 60000);
  assert.equal(result.results.monthlyDifference, 20000);
  assert.equal(result.results.annualProjectedDifference, 240000);
  assert.equal(result.results.savingsRateBefore, 40);
  assert.equal(result.results.savingsRateAfter, 50);
});

test('expense reduction, new EMI, and negative cash flow are handled', () => {
  const reduction = calculateSimulation(context, {
    expenseChange: -10000,
  });
  assert.equal(reduction.results.hypotheticalMonthlyExpenses, 50000);
  assert.equal(reduction.results.hypotheticalMonthlySavings, 50000);

  const emi = calculateSimulation(context, {
    emiChange: 50000,
  });
  assert.equal(emi.results.hypotheticalMonthlyExpenses, 110000);
  assert.equal(emi.results.hypotheticalMonthlySavings, -10000);
  assert.equal(emi.results.isNegativeCashFlow, true);
});

test('income decrease and additional savings allocations are calculated', () => {
  const result = calculateSimulation(context, {
    incomeChange: -150000,
    monthlySavingsChange: 5000,
  });
  assert.equal(result.results.hypotheticalMonthlyIncome, 0);
  assert.equal(result.results.hypotheticalMonthlySavings, -60000);
  assert.equal(
    result.results.hypotheticalCashFlowAfterAllocations,
    -65000,
  );
  assert.equal(result.results.isNegativeCashFlow, true);
});

test('invalid, unsupported, and oversized simulation inputs are rejected', () => {
  assert.deepEqual(
    validateSimulationChanges({ incomeChange: 10000 }),
    { changes: { incomeChange: 10000 } },
  );
  assert.match(
    validateSimulationChanges({ unsupported: 100 }).error,
    /Unsupported simulation field/,
  );
  assert.match(
    validateSimulationChanges({ incomeChange: 100000001 }).error,
    /allowed simulation range/,
  );
  assert.match(
    validateSimulationChanges({}).error,
    /at least one/,
  );
});

test('natural simulation requests parse explicit changes or request clarification', () => {
  assert.deepEqual(
    parseNaturalSimulationRequest('Increase my salary by ₹20,000'),
    { ambiguous: false, changes: { incomeChange: 20000 } },
  );
  assert.deepEqual(
    parseNaturalSimulationRequest('Reduce expenses by ₹5,000'),
    { ambiguous: false, changes: { expenseChange: -5000 } },
  );
  assert.deepEqual(
    parseNaturalSimulationRequest('Add a new EMI'),
    { ambiguous: true, changes: null },
  );
});
