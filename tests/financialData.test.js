import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_NAVIGATION_ITEMS,
  INITIAL_PLANS,
  INITIAL_TRANSACTIONS,
} from '../src/data/mockFinancialData.js';
import { generateMockAiResponse } from '../src/services/aiMockService.js';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatINR,
  formatPercentageDelta,
} from '../src/utils/formatters.js';
import {
  computePlanMetrics,
  extractPlanSnapshot,
  getModifiedPlanFields,
  isPlanFieldModified,
} from '../src/utils/planCalculations.js';
import {
  buildCategoryBreakdown,
  buildMonthlyCashflowSeries,
  summarizeTransactions,
} from '../src/utils/reportCalculations.js';

test('formatCurrency uses INR and Indian numbering conventions by default', () => {
  assert.equal(formatCurrency(1000), '₹1,000');
  assert.equal(formatCurrency(10000), '₹10,000');
  assert.equal(formatCurrency(100000), '₹1,00,000');
  assert.equal(formatCurrency(10000000), '₹1,00,00,000');
  assert.equal(formatCurrency(-32000), '-₹32,000');
  assert.equal(formatCurrency(35000, { showSign: true }), '+₹35,000');
  assert.equal(formatCompactCurrency(150000), '₹1.5L');
  assert.equal(formatCompactCurrency(10000000), '₹1Cr');
});

test('formatINR keeps transaction amounts in Indian rupees regardless of preferences', () => {
  assert.equal(formatINR(100000, { currency: 'USD', locale: 'en-US' }), '₹1,00,000');
});

test('formatDate uses DD/MM/YYYY by default and supports overrides', () => {
  assert.equal(formatDate('2026-12-01'), '01/12/2026');
  assert.equal(formatDate('2026-11-28', 'DD/MM/YYYY'), '28/11/2026');
  assert.equal(formatDate('2026-11-28', 'MM/DD/YYYY'), '11/28/2026');
  assert.equal(formatDate('2026-11-28', 'YYYY-MM-DD'), '2026-11-28');
  assert.equal(formatPercentageDelta(8.4), '+8.4%');
});

test('navigation and seeded Indian plans meet Phase 1 scope', () => {
  assert.equal(ALL_NAVIGATION_ITEMS.length, 11);
  assert.equal(INITIAL_PLANS.length, 5);
  assert.ok(INITIAL_TRANSACTIONS.length >= 20);
  for (const plan of INITIAL_PLANS) {
    assert.ok(plan.baseline, `Missing baseline on plan ${plan.id}`);
    assert.equal(getModifiedPlanFields(plan).length, 0);
  }
});

test('plan calculations and baseline reset tracking work independently', () => {
  const basePlan = INITIAL_PLANS[0];
  const metrics = computePlanMetrics(basePlan);
  assert.equal(metrics.monthlyIncome, 155000);
  assert.equal(metrics.totalExpenses, 84500);
  assert.equal(metrics.monthlySavings, 70500);

  const modifiedPlan = {
    ...basePlan,
    emi: 45000,
    baseline: extractPlanSnapshot(basePlan),
  };
  assert.equal(isPlanFieldModified(modifiedPlan, 'emi'), true);
  assert.equal(isPlanFieldModified(modifiedPlan, 'rent'), false);
  assert.deepEqual(getModifiedPlanFields(modifiedPlan), ['emi']);
});

test('report calculations and mock AI assistant responses work with INR data', () => {
  const summary = summarizeTransactions(INITIAL_TRANSACTIONS);
  assert.ok(summary.totalIncome > 0);
  assert.ok(summary.totalExpenses > 0);

  const monthly = buildMonthlyCashflowSeries(INITIAL_TRANSACTIONS);
  assert.ok(monthly.length >= 6);

  const breakdown = buildCategoryBreakdown(INITIAL_TRANSACTIONS, 'expense');
  assert.ok(breakdown.length > 0);

  const formatMoney = (val, opts) => formatCurrency(val, opts);
  const aiCompare = generateMockAiResponse({
    prompt: 'Compare my current plan with my car purchase plan.',
    selectedPlan: INITIAL_PLANS[0],
    allPlans: INITIAL_PLANS,
    financeMetrics: { latestMonth: monthly[monthly.length - 1], priorMonth: monthly[monthly.length - 2], expenseDistribution: breakdown, savingsPercentage: 50 },
    formatMoney,
  });
  assert.equal(aiCompare.card.type, 'comparison');

  const aiRaise = generateMockAiResponse({
    prompt: 'What if my salary increases by ₹10,000?',
    selectedPlan: INITIAL_PLANS[0],
    allPlans: INITIAL_PLANS,
    financeMetrics: { latestMonth: monthly[monthly.length - 1], priorMonth: monthly[monthly.length - 2], expenseDistribution: breakdown, savingsPercentage: 50 },
    formatMoney,
  });
  assert.equal(aiRaise.card.type, 'scenario');
});
