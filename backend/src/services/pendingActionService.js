import mongoose from 'mongoose';
import PendingAction from '../models/PendingAction.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import FinancialGoal from '../models/FinancialGoal.js';
import FinancialPlan from '../models/FinancialPlan.js';

export const SUPPORTED_ACTION_TYPES = new Set([
  'create_transaction',
  'create_budget',
  'update_budget',
  'create_financial_goal',
  'contribute_to_goal',
  'update_active_plan',
]);

const PENDING_TTL_MS = 10 * 60 * 1000;
const MAX_AMOUNT = 100000000;

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function positiveAmount(value) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= MAX_AMOUNT;
}

function nonNegativeAmount(value) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_AMOUNT;
}

function validDateString(value) {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime());
  }
  return typeof value === 'string' &&
    value.trim() &&
    Number.isFinite(Date.parse(value));
}

function validObjectId(value) {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

function previewAction(actionType, args, ownership = {}) {
  if (actionType === 'create_transaction') {
    return {
      title: `Create ${args.type} transaction`,
      description: `${args.category}: ₹${args.amount}`,
      recordName: args.category,
      amount: args.amount,
      currentValue: null,
      proposedValue: args.amount,
    };
  }
  if (actionType === 'create_budget') {
    return {
      title: 'Create monthly budget',
      description: `${args.category}: ₹${args.amount} for ${args.month}/${args.year}`,
      recordName: args.category,
      amount: args.amount,
      currentValue: null,
      proposedValue: args.amount,
    };
  }
  if (actionType === 'update_budget') {
    return {
      title: 'Update budget allocation',
      description: `${ownership.category || 'Budget'}: ₹${ownership.currentAmount} → ₹${args.amount}`,
      recordName: ownership.category,
      amount: args.amount,
      currentValue: ownership.currentAmount,
      proposedValue: args.amount,
      budgetId: args.budgetId,
    };
  }
  if (actionType === 'create_financial_goal') {
    return {
      title: 'Create financial goal',
      description: `${args.title}: target ₹${args.targetAmount}`,
      recordName: args.title,
      amount: args.targetAmount,
      currentValue: args.currentAmount || 0,
      proposedValue: args.targetAmount,
    };
  }
  if (actionType === 'contribute_to_goal') {
    return {
      title: 'Add goal contribution',
      description: `${ownership.title || 'Goal'}: add ₹${args.amount}`,
      recordName: ownership.title,
      amount: args.amount,
      currentValue: ownership.currentAmount,
      proposedValue: (ownership.currentAmount || 0) + args.amount,
      goalId: args.goalId,
    };
  }
  return {
    title: 'Update active financial plan',
    description: `${ownership.planName || 'Active plan'}: ${Object.keys(args.updates).join(', ')}`,
    recordName: ownership.planName,
    amount: null,
    currentValue: ownership.currentValues,
    proposedValue: args.updates,
  };
}

export async function validateAndPrepareAction(userId, body, options = {}) {
  const prepare = options.prepare !== false;
  if (!isObject(body)) {
    return { error: 'Action request must be an object.', status: 400 };
  }
  const actionType = body.actionType;
  const args = body.arguments;
  if (!SUPPORTED_ACTION_TYPES.has(actionType) || !isObject(args)) {
    return { error: 'Invalid or unsupported action type.', status: 400 };
  }

  let ownership = {};
  let normalizedArguments = {};

  if (actionType === 'create_transaction') {
    if (!['income', 'expense'].includes(args.type)) {
      return { error: 'Transaction type must be income or expense.', status: 400 };
    }
    if (!positiveAmount(args.amount)) {
      return { error: 'Transaction amount must be positive.', status: 400 };
    }
    if (
      typeof args.category !== 'string' ||
      !args.category.trim() ||
      args.category.trim().length > 100
    ) {
      return { error: 'Transaction category is invalid.', status: 400 };
    }
    if (
      args.description !== undefined &&
      (typeof args.description !== 'string' ||
        args.description.length > 1000)
    ) {
      return { error: 'Transaction description is invalid.', status: 400 };
    }
    if (
      args.paymentMethod !== undefined &&
      (typeof args.paymentMethod !== 'string' ||
        args.paymentMethod.length > 100)
    ) {
      return { error: 'Payment method is invalid.', status: 400 };
    }
    if (args.date !== undefined && !validDateString(args.date)) {
      return { error: 'Transaction date is invalid.', status: 400 };
    }
    normalizedArguments = {
      type: args.type,
      amount: args.amount,
      category: args.category.trim(),
      description:
        typeof args.description === 'string'
          ? args.description.trim()
          : '',
      paymentMethod:
        typeof args.paymentMethod === 'string'
          ? args.paymentMethod.trim()
          : '',
      date: args.date ? new Date(args.date) : new Date(),
    };
  }

  if (actionType === 'create_budget') {
    if (
      typeof args.category !== 'string' ||
      !args.category.trim() ||
      args.category.trim().length > 100
    ) {
      return { error: 'Budget category is invalid.', status: 400 };
    }
    if (!positiveAmount(args.amount)) {
      return { error: 'Budget amount must be positive.', status: 400 };
    }
    if (
      !Number.isInteger(args.month) ||
      args.month < 1 ||
      args.month > 12 ||
      !Number.isInteger(args.year) ||
      args.year < 1900 ||
      args.year > 9999
    ) {
      return { error: 'Budget month or year is invalid.', status: 400 };
    }
    normalizedArguments = {
      category: args.category.trim(),
      amount: args.amount,
      month: args.month,
      year: args.year,
    };
  }

  if (actionType === 'update_budget') {
    if (!validObjectId(args.budgetId)) {
      return { error: 'Budget ID is invalid.', status: 400 };
    }
    if (!positiveAmount(args.amount)) {
      return { error: 'Budget amount must be positive.', status: 400 };
    }
    const budget = await Budget.findOne({
      _id: args.budgetId,
      userId,
    }).lean();
    if (!budget) {
      return { error: 'Budget not found.', status: 404 };
    }
    ownership = {
      category: budget.category,
      currentAmount: Number(budget.amount),
    };
    normalizedArguments = {
      budgetId: args.budgetId,
      amount: args.amount,
    };
  }

  if (actionType === 'create_financial_goal') {
    if (
      typeof args.title !== 'string' ||
      !args.title.trim() ||
      args.title.trim().length > 120
    ) {
      return { error: 'Goal title is invalid.', status: 400 };
    }
    if (!positiveAmount(args.targetAmount)) {
      return { error: 'Goal target amount must be positive.', status: 400 };
    }
    if (
      args.currentAmount !== undefined &&
      !nonNegativeAmount(args.currentAmount)
    ) {
      return { error: 'Goal current amount is invalid.', status: 400 };
    }
    const currentAmount = args.currentAmount || 0;
    if (currentAmount > args.targetAmount) {
      return {
        error: 'Goal current amount cannot exceed target amount.',
        status: 400,
      };
    }
    if (!validDateString(args.targetDate)) {
      return { error: 'Goal target date is invalid.', status: 400 };
    }
    normalizedArguments = {
      title: args.title.trim(),
      description:
        typeof args.description === 'string'
          ? args.description.trim().slice(0, 1000)
          : '',
      targetAmount: args.targetAmount,
      currentAmount,
      targetDate: new Date(args.targetDate),
      status: currentAmount >= args.targetAmount ? 'completed' : 'active',
    };
  }

  if (actionType === 'contribute_to_goal') {
    if (!validObjectId(args.goalId)) {
      return { error: 'Goal ID is invalid.', status: 400 };
    }
    if (!positiveAmount(args.amount)) {
      return { error: 'Contribution amount must be positive.', status: 400 };
    }
    const goal = await FinancialGoal.findOne({
      _id: args.goalId,
      userId,
    }).lean();
    if (!goal) {
      return { error: 'Financial goal not found.', status: 404 };
    }
    if (goal.status !== 'active') {
      return { error: 'Only active goals accept contributions.', status: 409 };
    }
    const currentAmount = Number(goal.currentAmount) || 0;
    const remaining = Math.max(0, Number(goal.targetAmount) - currentAmount);
    if (args.amount > remaining) {
      return {
        error: 'Contribution exceeds the remaining target amount.',
        status: 400,
      };
    }
    ownership = {
      title: goal.title,
      currentAmount,
    };
    normalizedArguments = {
      goalId: args.goalId,
      amount: args.amount,
    };
  }

  if (actionType === 'update_active_plan') {
    const allowedFields = new Set([
      'monthlyIncome',
      'fixedExpenses',
      'variableExpenses',
      'rent',
      'emi',
      'investments',
      'savings',
      'emergencyFund',
      'description',
    ]);
    if (!isObject(args.updates) || Object.keys(args.updates).length === 0) {
      return { error: 'Plan updates must be provided.', status: 400 };
    }
    const unsupported = Object.keys(args.updates).filter(
      (field) => !allowedFields.has(field),
    );
    if (unsupported.length > 0) {
      return { error: 'Unsupported active plan field.', status: 400 };
    }
    const plan = await FinancialPlan.findOne({
      userId,
      isActive: true,
    }).lean();
    if (!plan) {
      return { error: 'No active plan is selected.', status: 409 };
    }
    const updates = {};
    const currentValues = {};
    for (const [field, value] of Object.entries(args.updates)) {
      if (field === 'description') {
        if (typeof value !== 'string' || value.length > 1000) {
          return { error: 'Plan description is invalid.', status: 400 };
        }
        updates[field] = value.trim();
        currentValues[field] = plan[field] || '';
      } else {
        if (!nonNegativeAmount(value)) {
          return { error: `Plan ${field} must be non-negative.`, status: 400 };
        }
        if (field === 'monthlyIncome' && value <= 0) {
          return {
            error: 'Plan monthly income must be greater than zero.',
            status: 400,
          };
        }
        updates[field] = value;
        currentValues[field] = Number(plan[field]) || 0;
      }
    }
    ownership = {
      planName: plan.name,
      currentValues,
    };
    normalizedArguments = { updates };
  }

  if (
    prepare &&
    typeof body.idempotencyKey === 'string' &&
    body.idempotencyKey.trim()
  ) {
    const idempotencyKey = body.idempotencyKey.trim().slice(0, 200);
    const existing = await PendingAction.findOne({
      userId,
      idempotencyKey,
    });
    if (existing) {
      if (
        existing.status === 'pending' &&
        existing.expiresAt <= new Date()
      ) {
        existing.status = 'expired';
        await existing.save();
        return { error: 'This action has expired.', status: 410 };
      }
      if (existing.status === 'pending') {
        return {
          action: existing,
          reused: true,
        };
      }
      return {
        error: 'This idempotency key was already used.',
        status: 409,
      };
    }
  }

  const previewData = previewAction(
    actionType,
    normalizedArguments,
    ownership,
  );
  if (!prepare) {
    return {
      normalizedArguments,
      previewData,
    };
  }
  let action;
  try {
    action = await PendingAction.create({
      userId,
      actionType,
      arguments: normalizedArguments,
      preview: previewData.description,
      previewData,
      status: 'pending',
      expiresAt: new Date(Date.now() + PENDING_TTL_MS),
      idempotencyKey:
        typeof body.idempotencyKey === 'string' &&
        body.idempotencyKey.trim()
          ? body.idempotencyKey.trim().slice(0, 200)
          : undefined,
    });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateKey =
        typeof body.idempotencyKey === 'string'
          ? body.idempotencyKey.trim()
          : '';
      if (!duplicateKey) {
        return {
          error: 'This action could not be prepared uniquely.',
          status: 409,
        };
      }
      const existing = await PendingAction.findOne({
        userId,
        idempotencyKey: duplicateKey,
      });
      if (existing?.status === 'pending') {
        return { action: existing, reused: true };
      }
      return { error: 'This idempotency key was already used.', status: 409 };
    }
    throw error;
  }

  return { action };
}

async function executePendingAction(action) {
  const args = action.arguments;
  if (action.actionType === 'create_transaction') {
    return Transaction.create({
      ...args,
      userId: action.userId,
    });
  }
  if (action.actionType === 'create_budget') {
    try {
      return await Budget.create({
        ...args,
        userId: action.userId,
      });
    } catch (error) {
      if (error?.code === 11000) {
        throw Object.assign(
          new Error('A budget already exists for this category and month.'),
          { status: 409 },
        );
      }
      throw error;
    }
  }
  if (action.actionType === 'update_budget') {
    const budget = await Budget.findOneAndUpdate(
      { _id: args.budgetId, userId: action.userId },
      { $set: { amount: args.amount } },
      { new: true, runValidators: true },
    );
    if (!budget) throw new Error('Budget no longer exists.');
    return budget;
  }
  if (action.actionType === 'create_financial_goal') {
    return FinancialGoal.create({
      ...args,
      userId: action.userId,
    });
  }
  if (action.actionType === 'contribute_to_goal') {
    const goal = await FinancialGoal.findOneAndUpdate(
      {
        _id: args.goalId,
        userId: action.userId,
        status: 'active',
        $expr: {
          $lte: [
            { $add: [{ $ifNull: ['$currentAmount', 0] }, args.amount] },
            '$targetAmount',
          ],
        },
      },
      { $inc: { currentAmount: args.amount } },
      { new: true, runValidators: true },
    );
    if (!goal) throw new Error('Goal is no longer active or has insufficient remaining amount.');
    if (goal.currentAmount >= goal.targetAmount) {
      goal.status = 'completed';
      await goal.save();
    }
    return goal;
  }
  if (action.actionType === 'update_active_plan') {
    const plan = await FinancialPlan.findOneAndUpdate(
      { _id: { $exists: true }, userId: action.userId, isActive: true },
      { $set: args.updates },
      { new: true, runValidators: true },
    );
    if (!plan) throw new Error('No active plan is selected.');
    return plan;
  }
  throw new Error('Unsupported action type.');
}

export async function confirmPendingAction(userId, actionId) {
  if (!validObjectId(actionId)) {
    return { error: 'Action ID is invalid.', status: 400 };
  }

  const action = await PendingAction.findOne({
    _id: actionId,
    userId,
  });
  if (!action) {
    return { error: 'Pending action not found.', status: 404 };
  }
  if (action.status === 'completed') {
    return { error: 'This action was already executed.', status: 409 };
  }
  if (action.status === 'cancelled') {
    return { error: 'This action was cancelled.', status: 409 };
  }
  if (action.status === 'expired') {
    return { error: 'This action has expired.', status: 410 };
  }
  if (action.status === 'executing') {
    return { error: 'This action is already being executed.', status: 409 };
  }
  if (action.expiresAt <= new Date()) {
    action.status = 'expired';
    await action.save();
    return { error: 'This action has expired.', status: 410 };
  }

  const locked = await PendingAction.findOneAndUpdate(
    {
      _id: actionId,
      userId,
      status: 'pending',
      expiresAt: { $gt: new Date() },
    },
    { $set: { status: 'executing' } },
    { new: true },
  );
  if (!locked) {
    return { error: 'This action is no longer pending.', status: 409 };
  }

  try {
    const validation = await validateAndPrepareAction(userId, {
      actionType: locked.actionType,
      arguments: locked.arguments,
    }, { prepare: false });
    if (validation.error) {
      locked.status = 'pending';
      await locked.save();
      return { error: validation.error, status: validation.status };
    }

    const result = await executePendingAction(locked);
    locked.status = 'completed';
    locked.result =
      typeof result.toObject === 'function'
        ? result.toObject()
        : result;
    await locked.save();
    return { action: locked, result: locked.result };
  } catch (error) {
    locked.status = 'pending';
    await locked.save();
    throw error;
  }
}

export async function cancelPendingAction(userId, actionId) {
  if (!validObjectId(actionId)) {
    return { error: 'Action ID is invalid.', status: 400 };
  }
  const action = await PendingAction.findOne({
    _id: actionId,
    userId,
  });
  if (!action) {
    return { error: 'Pending action not found.', status: 404 };
  }
  if (action.status === 'completed') {
    return { error: 'This action was already executed.', status: 409 };
  }
  if (action.status === 'cancelled') {
    return { error: 'This action was already cancelled.', status: 409 };
  }
  if (action.status === 'executing') {
    return { error: 'This action is currently executing.', status: 409 };
  }
  action.status = 'cancelled';
  await action.save();
  return { action };
}
