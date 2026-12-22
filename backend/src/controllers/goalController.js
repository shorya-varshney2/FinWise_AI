import mongoose from 'mongoose';
import FinancialGoal from '../models/FinancialGoal.js';

const goalStatuses = new Set(['active', 'completed', 'paused']);

function parseTargetDate(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.getUTCFullYear() !== Number(dateOnly[1]) ||
      date.getUTCMonth() + 1 !== Number(dateOnly[2]) ||
      date.getUTCDate() !== Number(dateOnly[3])
    ) {
      return null;
    }
    return date;
  }

  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function validateGoalInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object.' };
  }

  const fields = [
    'title',
    'description',
    'targetAmount',
    'currentAmount',
    'targetDate',
    'status',
  ];
  const suppliedFields = fields.filter((field) => Object.hasOwn(body, field));
  if (partial && suppliedFields.length === 0) {
    return { error: 'Provide at least one goal field to update.' };
  }
  if (
    !partial &&
    (!Object.hasOwn(body, 'title') ||
      !Object.hasOwn(body, 'targetAmount') ||
      !Object.hasOwn(body, 'targetDate'))
  ) {
    return { error: 'Title, target amount, and target date are required.' };
  }

  const values = {};
  if (Object.hasOwn(body, 'title') || !partial) {
    if (
      typeof body.title !== 'string' ||
      !body.title.trim() ||
      body.title.trim().length > 120
    ) {
      return { error: 'Title is required and must be at most 120 characters.' };
    }
    values.title = body.title.trim();
  }

  if (Object.hasOwn(body, 'description')) {
    if (
      typeof body.description !== 'string' ||
      body.description.trim().length > 1000
    ) {
      return { error: 'Description must be a string of at most 1000 characters.' };
    }
    values.description = body.description.trim();
  }

  if (Object.hasOwn(body, 'targetAmount') || !partial) {
    if (
      typeof body.targetAmount !== 'number' ||
      !Number.isFinite(body.targetAmount) ||
      body.targetAmount <= 0
    ) {
      return { error: 'Target amount must be a positive number.' };
    }
    values.targetAmount = body.targetAmount;
  }

  if (Object.hasOwn(body, 'currentAmount')) {
    if (
      typeof body.currentAmount !== 'number' ||
      !Number.isFinite(body.currentAmount) ||
      body.currentAmount < 0
    ) {
      return { error: 'Current amount must be a non-negative number.' };
    }
    values.currentAmount = body.currentAmount;
  }

  if (Object.hasOwn(body, 'targetDate') || !partial) {
    const targetDate = parseTargetDate(body.targetDate);
    if (!targetDate) {
      return { error: 'Target date must be a valid YYYY-MM-DD or ISO date.' };
    }
    values.targetDate = targetDate;
  }

  if (Object.hasOwn(body, 'status')) {
    if (!goalStatuses.has(body.status)) {
      return { error: 'Status must be active, completed, or paused.' };
    }
    values.status = body.status;
  }

  return { values };
}

function isValidGoalId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function serializeGoal(goal) {
  const value = typeof goal.toObject === 'function' ? goal.toObject() : goal;
  const targetAmount = Number(value.targetAmount);
  const currentAmount = Number(value.currentAmount || 0);
  const completionPercentage =
    targetAmount > 0
      ? Math.min(
          100,
          Number(((currentAmount / targetAmount) * 100).toFixed(1)),
        )
      : 0;

  return {
    ...value,
    id: String(value._id || value.id),
    targetAmount,
    currentAmount,
    remainingAmount: Math.max(0, targetAmount - currentAmount),
    completionPercentage,
    status:
      currentAmount >= targetAmount ? 'completed' : value.status,
  };
}

function handleDatabaseError(error, response, next) {
  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    response.status(400).json({
      success: false,
      message: 'Goal data is invalid.',
    });
    return;
  }
  next(error);
}

export async function createGoal(request, response, next) {
  const { values, error } = validateGoalInput(request.body);
  if (error) {
    response.status(400).json({ success: false, message: error });
    return;
  }

  const currentAmount = values.currentAmount ?? 0;
  if (currentAmount > values.targetAmount) {
    response.status(400).json({
      success: false,
      message: 'Current amount cannot exceed the target amount.',
    });
    return;
  }

  try {
    const goal = await FinancialGoal.create({
      ...values,
      currentAmount,
      status:
        currentAmount >= values.targetAmount
          ? 'completed'
          : values.status || 'active',
      userId: request.user.id,
    });
    response.status(201).json({
      success: true,
      goal: serializeGoal(goal),
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function getGoals(request, response, next) {
  try {
    const goals = await FinancialGoal.find({ userId: request.user.id })
      .sort({ targetDate: 1, createdAt: -1 })
      .lean();
    response.status(200).json({
      success: true,
      goals: goals.map(serializeGoal),
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function getGoal(request, response, next) {
  if (!isValidGoalId(request.params.id)) {
    response.status(400).json({
      success: false,
      message: 'Goal ID is invalid.',
    });
    return;
  }

  try {
    const goal = await FinancialGoal.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!goal) {
      response.status(404).json({
        success: false,
        message: 'Goal not found.',
      });
      return;
    }
    response.status(200).json({
      success: true,
      goal: serializeGoal(goal),
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function updateGoal(request, response, next) {
  if (!isValidGoalId(request.params.id)) {
    response.status(400).json({
      success: false,
      message: 'Goal ID is invalid.',
    });
    return;
  }

  const { values, error } = validateGoalInput(request.body, true);
  if (error) {
    response.status(400).json({ success: false, message: error });
    return;
  }

  try {
    const existing = await FinancialGoal.findOne({
      _id: request.params.id,
      userId: request.user.id,
    }).select('targetAmount currentAmount status');
    if (!existing) {
      response.status(404).json({
        success: false,
        message: 'Goal not found.',
      });
      return;
    }

    const targetAmount = values.targetAmount ?? existing.targetAmount;
    const currentAmount = values.currentAmount ?? existing.currentAmount;
    if (currentAmount > targetAmount) {
      response.status(400).json({
        success: false,
        message: 'Current amount cannot exceed the target amount.',
      });
      return;
    }

    const status =
      currentAmount >= targetAmount
        ? 'completed'
        : (values.status ??
          (existing.status === 'completed' ? 'active' : existing.status));
    const goal = await FinancialGoal.findOneAndUpdate(
      {
        _id: request.params.id,
        userId: request.user.id,
        targetAmount: existing.targetAmount,
        currentAmount: existing.currentAmount,
      },
      {
        $set: {
          ...values,
          targetAmount,
          currentAmount,
          status,
        },
      },
      { new: true, runValidators: true },
    );
    if (!goal) {
      response.status(409).json({
        success: false,
        message: 'Goal changed while you were editing. Refresh and try again.',
      });
      return;
    }

    response.status(200).json({
      success: true,
      goal: serializeGoal(goal),
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function deleteGoal(request, response, next) {
  if (!isValidGoalId(request.params.id)) {
    response.status(400).json({
      success: false,
      message: 'Goal ID is invalid.',
    });
    return;
  }

  try {
    const goal = await FinancialGoal.findOneAndDelete({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!goal) {
      response.status(404).json({
        success: false,
        message: 'Goal not found.',
      });
      return;
    }
    response.status(200).json({
      success: true,
      message: 'Goal deleted successfully.',
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function contributeToGoal(request, response, next) {
  if (!isValidGoalId(request.params.id)) {
    response.status(400).json({
      success: false,
      message: 'Goal ID is invalid.',
    });
    return;
  }
  if (
    !request.body ||
    typeof request.body.amount !== 'number' ||
    !Number.isFinite(request.body.amount) ||
    request.body.amount <= 0
  ) {
    response.status(400).json({
      success: false,
      message: 'Contribution amount must be a positive number.',
    });
    return;
  }

  try {
    const filter = {
      _id: request.params.id,
      userId: request.user.id,
    };
    const existing = await FinancialGoal.findOne(filter).select(
      'targetAmount currentAmount status',
    );
    if (!existing) {
      response.status(404).json({
        success: false,
        message: 'Goal not found.',
      });
      return;
    }
    if (existing.status !== 'active') {
      response.status(409).json({
        success: false,
        message: 'Only active goals can receive contributions.',
      });
      return;
    }

    const amount = request.body.amount;
    const goal = await FinancialGoal.findOneAndUpdate(
      {
        ...filter,
        status: 'active',
        $expr: {
          $lte: [
            { $add: [{ $ifNull: ['$currentAmount', 0] }, amount] },
            '$targetAmount',
          ],
        },
      },
      { $inc: { currentAmount: amount } },
      { new: true, runValidators: true },
    );
    if (!goal) {
      response.status(409).json({
        success: false,
        message: 'Contribution exceeds the remaining amount or the goal changed.',
      });
      return;
    }

    if (goal.currentAmount >= goal.targetAmount) {
      const completionUpdate = await FinancialGoal.updateOne(
        {
          ...filter,
          status: 'active',
          currentAmount: goal.currentAmount,
          targetAmount: goal.targetAmount,
        },
        { $set: { status: 'completed' } },
      );
      if (completionUpdate.matchedCount > 0) {
        goal.status = 'completed';
      } else {
        const latestGoal = await FinancialGoal.findOne(filter);
        if (!latestGoal) {
          response.status(404).json({
            success: false,
            message: 'Goal not found.',
          });
          return;
        }
        response.status(200).json({
          success: true,
          goal: serializeGoal(latestGoal),
        });
        return;
      }
    }

    response.status(200).json({
      success: true,
      goal: serializeGoal(goal),
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}
