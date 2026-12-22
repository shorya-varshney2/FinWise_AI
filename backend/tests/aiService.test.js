import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getGeminiStatus,
  buildRecentGeminiHistory,
  isFinanceRelatedQuery,
  FINANCE_QUERY_REJECTION,
} from '../src/services/geminiService.js';
import {
  calculateSavingsGoalPlan,
  parseNaturalSimulationRequest,
} from '../src/services/simulationService.js';
import { parseFinancialDateRange } from '../src/services/financialContextService.js';
import { env } from '../src/config/env.js';
import ChatHistory from '../src/models/ChatHistory.js';
import PendingAction from '../src/models/PendingAction.js';
import { SUPPORTED_ACTION_TYPES } from '../src/services/pendingActionService.js';

test('Gemini status reports booleans without exposing configuration', () => {
  const status = getGeminiStatus();
  assert.equal(typeof status.configured, 'boolean');
  assert.equal(typeof status.connectionSuccessfullyTested, 'boolean');

  const serialized = JSON.stringify(status);
  assert.ok(!serialized.includes(env.geminiApiKey));
});

test('AI scope helper rejects unrelated and accepts finance questions', () => {
  assert.equal(isFinanceRelatedQuery('Tell me a joke'), false);
  assert.equal(isFinanceRelatedQuery('What is the weather today?'), false);
  assert.equal(isFinanceRelatedQuery('How should I budget my monthly savings?'), true);
  assert.equal(isFinanceRelatedQuery('Review my investment portfolio'), true);
  assert.equal(isFinanceRelatedQuery('Mujhe paise bachane hain'), true);
  assert.equal(isFinanceRelatedQuery('मुझे अपनी बचत बढ़ानी है'), true);
  assert.equal(
    isFinanceRelatedQuery('Aur kya kar sakta hoon?', [
      { role: 'user', content: 'Mujhe monthly budget banana hai.' },
    ]),
    true,
  );
  assert.equal(
    isFinanceRelatedQuery(
      'Tell me a joke',
      [{ role: 'user', content: 'Help me with my budget.' }],
    ),
    false,
  );
  assert.equal(typeof FINANCE_QUERY_REJECTION, 'string');
  assert.match(
    FINANCE_QUERY_REJECTION,
    /I can only assist you with finance-related queries/,
  );
});

test('Gemini history is bounded and ignores malformed entries', () => {
  const history = Array.from({ length: 20 }, (_, index) => ({
    role: index % 2 ? 'assistant' : 'user',
    content: `${index}: ${'x'.repeat(1500)}`,
  }));
  const bounded = buildRecentGeminiHistory(history);
  assert.ok(bounded.length <= 12);
  assert.ok(bounded.reduce((total, entry) => total + entry.content.length, 0) <= 9000);
  assert.ok(bounded.every((entry) => entry.content.length <= 1200));
});

test('Savings target math understands the target and monthly follow-up', () => {
  const initialQuestion = 'I want to save ₹50,000 in 6 months.';
  assert.deepEqual(calculateSavingsGoalPlan(initialQuestion), {
    targetAmount: 50000,
    targetMonths: 6,
    requiredMonthlyContribution: 8333.33,
  });
  assert.deepEqual(
    calculateSavingsGoalPlan('What if I save ₹5,000 monthly?', [
      { role: 'user', content: initialQuestion },
    ]),
    {
      targetAmount: 50000,
      targetMonths: 6,
      requiredMonthlyContribution: 8333.33,
      monthlyContribution: 5000,
      projectedAmount: 30000,
      shortfall: 20000,
      monthsToReachTarget: 10,
    },
  );
});

test('Date-range selection validates ordering, calendar dates, and maximum duration', () => {
  const now = new Date('2026-12-21T12:00:00.000Z');
  const valid = parseFinancialDateRange(
    { startDate: '2026-06-01', endDate: '2026-12-21' },
    now,
  );
  assert.equal(valid.error, undefined);
  assert.equal(valid.range.isSelected, true);
  assert.equal(valid.range.end.toISOString(), '2026-12-22T00:00:00.000Z');
  assert.ok(parseFinancialDateRange(
    { startDate: '2026-12-22', endDate: '2026-12-21' },
    now,
  ).error);
  assert.ok(parseFinancialDateRange(
    { startDate: '2026-02-31', endDate: '2026-03-01' },
    now,
  ).error);
  assert.ok(parseFinancialDateRange(
    { startDate: '2025-01-01', endDate: '2026-12-21' },
    now,
  ).error);
});

test('Natural simulations understand common Hindi expense changes', () => {
  assert.deepEqual(
    parseNaturalSimulationRequest('Mere kharch ₹5,000 kam karo'),
    { ambiguous: false, changes: { expenseChange: -5000 } },
  );
});

test('ChatHistory stores user and assistant messages in one conversation', async () => {
  const conversation = new ChatHistory({
    userId: '507f1f77bcf86cd799439011',
    title: 'Test conversation',
    messages: [
      {
        role: 'user',
        content: 'Hello',
        createdAt: new Date(),
      },
      {
        role: 'assistant',
        content: 'Hello! How can I help?',
        createdAt: new Date(),
      },
    ],
  });

  test('pending action whitelist contains only supported mutation types', () => {
    assert.equal(SUPPORTED_ACTION_TYPES.size, 6);
    assert.equal(SUPPORTED_ACTION_TYPES.has('create_transaction'), true);
    assert.equal(SUPPORTED_ACTION_TYPES.has('delete_transaction'), false);
  });

  test('PendingAction requires owner, action type, preview, and expiry', async () => {
    const action = new PendingAction({
      userId: '507f1f77bcf86cd799439011',
      actionType: 'create_transaction',
      arguments: { type: 'expense', amount: 100, category: 'Food' },
      preview: 'Create expense transaction',
      expiresAt: new Date(Date.now() + 600000),
    });

    await assert.doesNotReject(() => action.validate());
    assert.equal(action.status, 'pending');
    assert.equal(action.arguments.amount, 100);
  });

  await assert.doesNotReject(() => conversation.validate());
  assert.equal(conversation.messages.length, 2);
  assert.equal(conversation.messages[0].role, 'user');
  assert.equal(conversation.messages[1].role, 'assistant');
});
