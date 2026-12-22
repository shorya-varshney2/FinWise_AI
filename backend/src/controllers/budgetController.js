import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';

function validateBudgetInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object.' };
  }
  if (Object.hasOwn(body, 'spent')) {
    return { error: 'Spent is calculated from transactions and cannot be supplied.' };
  }

  const fields = ['category', 'amount', 'month', 'year'];
  const suppliedFields = fields.filter((field) => Object.hasOwn(body, field));
  if (partial && suppliedFields.length === 0) {
    return { error: 'Provide at least one budget field to update.' };
  }
  if (
    !partial &&
    (!Object.hasOwn(body, 'category') ||
      !Object.hasOwn(body, 'amount') ||
      !Object.hasOwn(body, 'month') ||
      !Object.hasOwn(body, 'year'))
  ) {
    return { error: 'Category, amount, month, and year are required.' };
  }

  const values = {};
  if (Object.hasOwn(body, 'category') || !partial) {
    if (
      typeof body.category !== 'string' ||
      !body.category.trim() ||
      body.category.trim().length > 100
    ) {
      return {
        error: 'Category is required and must be at most 100 characters.',
      };
    }
    values.category = body.category.trim();
  }

  if (Object.hasOwn(body, 'amount') || !partial) {
    if (
      typeof body.amount !== 'number' ||
      !Number.isFinite(body.amount) ||
      body.amount <= 0
    ) {
      return { error: 'Amount must be a positive number.' };
    }
    values.amount = body.amount;
  }

  if (Object.hasOwn(body, 'month') || !partial) {
    if (!Number.isInteger(body.month) || body.month < 1 || body.month > 12) {
      return { error: 'Month must be an integer between 1 and 12.' };
    }
    values.month = body.month;
  }

  if (Object.hasOwn(body, 'year') || !partial) {
    if (!Number.isInteger(body.year) || body.year < 1900 || body.year > 9999) {
      return { error: 'Year must be an integer between 1900 and 9999.' };
    }
    values.year = body.year;
  }

  return { values };
}

function parseOptionalFilter(value, field) {
  if (value === undefined) {
    return { value: undefined };
  }
  if (
    typeof value !== 'string' ||
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value))
  ) {
    return { error: `${field} filter must be a valid integer.` };
  }

  const number = Number(value);
  if (field === 'month' && (number < 1 || number > 12)) {
    return { error: 'Month filter must be between 1 and 12.' };
  }
  if (field === 'year' && (number < 1900 || number > 9999)) {
    return { error: 'Year filter must be between 1900 and 9999.' };
  }
  return { value: number };
}

function isValidBudgetId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function spendingKey(category, year, month) {
  return JSON.stringify([category, year, month]);
}

async function addSpendingMetrics(budgets, userId) {
  if (budgets.length === 0) {
    return [];
  }

  const firstMonth = Math.min(
    ...budgets.map((budget) => budget.year * 12 + budget.month - 1),
  );
  const lastMonth = Math.max(
    ...budgets.map((budget) => budget.year * 12 + budget.month - 1),
  );
  const firstYear = Math.floor(firstMonth / 12);
  const firstMonthOfYear = (firstMonth % 12) + 1;
  const lastYear = Math.floor(lastMonth / 12);
  const lastMonthOfYear = (lastMonth % 12) + 1;
  const rangeStart = new Date(Date.UTC(firstYear, firstMonthOfYear - 1, 1));
  const rangeEnd = new Date(Date.UTC(lastYear, lastMonthOfYear, 1));
  const categories = [...new Set(budgets.map((budget) => budget.category))];

  const spendingRows = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: 'expense',
        category: { $in: categories },
        date: { $gte: rangeStart, $lt: rangeEnd },
      },
    },
    {
      $group: {
        _id: {
          category: '$category',
          year: { $year: '$date' },
          month: { $month: '$date' },
        },
        spent: { $sum: '$amount' },
      },
    },
  ]);
  const spendingByBudget = new Map(
    spendingRows.map((row) => [
      spendingKey(row._id.category, row._id.year, row._id.month),
      row.spent,
    ]),
  );

  return budgets.map((budget) => {
    const value = typeof budget.toObject === 'function' ? budget.toObject() : budget;
    const spent =
      spendingByBudget.get(
        spendingKey(value.category, value.year, value.month),
      ) || 0;
    const amount = Number(value.amount);
    const percentage = Number(((spent / amount) * 100).toFixed(1));
    const isExceeded = spent > amount;

    return {
      ...value,
      id: String(value._id || value.id),
      spent,
      remaining: amount - spent,
      percentage,
      isExceeded,
      status: isExceeded
        ? 'exceeded'
        : percentage >= 75
          ? 'warning'
          : 'healthy',
    };
  });
}

function handleDatabaseError(error, response, next) {
  if (error?.code === 11000) {
    response.status(409).json({
      success: false,
      message: 'A budget already exists for this category and month.',
    });
    return;
  }
  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    response.status(400).json({
      success: false,
      message: 'Budget data is invalid.',
    });
    return;
  }
  next(error);
}

export async function createBudget(request, response, next) {
  const { values, error } = validateBudgetInput(request.body);
  if (error) {
    response.status(400).json({ success: false, message: error });
    return;
  }

  try {
    const budget = await Budget.create({
      ...values,
      userId: request.user.id,
    });
    const [budgetWithSpending] = await addSpendingMetrics(
      [budget],
      request.user.id,
    );
    response.status(201).json({
      success: true,
      budget: budgetWithSpending,
    });
  } catch (databaseError) {
    handleDatabaseError(databaseError, response, next);
  }
}

export async function getBudgets(request, response, next) {
  const monthResult = parseOptionalFilter(request.query.month, 'month');
  const yearResult = parseOptionalFilter(request.query.year, 'year');
  if (monthResult.error || yearResult.error) {
    response.status(400).json({
      success: false,
      message: monthResult.error || yearResult.error,
    });
    return;
  }

  const filters = { userId: request.user.id };
  if (monthResult.value !== undefined) filters.month = monthResult.value;
  if (yearResult.value !== undefined) filters.year = yearResult.value;

  try {
    const budgets = await Budget.find(filters)
      .sort({ year: -1, month: -1, category: 1 })
      .lean();
    const budgetsWithSpending = await addSpendingMetrics(
      budgets,
      request.user.id,
    );
    response.status(200).json({
      success: true,
      budgets: budgetsWithSpending,
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function getBudget(request, response, next) {
  if (!isValidBudgetId(request.params.id)) {
    response.status(400).json({
      success: false,
      message: 'Budget ID is invalid.',
    });
    return;
  }

  try {
    const budget = await Budget.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!budget) {
      response.status(404).json({
        success: false,
        message: 'Budget not found.',
      });
      return;
    }

    const [budgetWithSpending] = await addSpendingMetrics(
      [budget],
      request.user.id,
    );
    response.status(200).json({
      success: true,
      budget: budgetWithSpending,
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function updateBudget(request, response, next) {
  if (!isValidBudgetId(request.params.id)) {
    response.status(400).json({
      success: false,
      message: 'Budget ID is invalid.',
    });
    return;
  }
  const { values, error } = validateBudgetInput(request.body, true);
  if (error) {
    response.status(400).json({ success: false, message: error });
    return;
  }

  try {
    const budget = await Budget.findOneAndUpdate(
      { _id: request.params.id, userId: request.user.id },
      { $set: values },
      { new: true, runValidators: true },
    );
    if (!budget) {
      response.status(404).json({
        success: false,
        message: 'Budget not found.',
      });
      return;
    }

    const [budgetWithSpending] = await addSpendingMetrics(
      [budget],
      request.user.id,
    );
    response.status(200).json({
      success: true,
      budget: budgetWithSpending,
    });
  } catch (databaseError) {
    handleDatabaseError(databaseError, response, next);
  }
}

export async function deleteBudget(request, response, next) {
  if (!isValidBudgetId(request.params.id)) {
    response.status(400).json({
      success: false,
      message: 'Budget ID is invalid.',
    });
    return;
  }

  try {
    const budget = await Budget.findOneAndDelete({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!budget) {
      response.status(404).json({
        success: false,
        message: 'Budget not found.',
      });
      return;
    }

    response.status(200).json({
      success: true,
      message: 'Budget deleted successfully.',
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}
