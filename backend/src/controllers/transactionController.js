import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';

const transactionTypes = new Set(['income', 'expense']);
const maximumPageSize = 100;

function validateTransactionInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object.' };
  }

  const fields = ['type', 'amount', 'category', 'description', 'date', 'paymentMethod'];
  const suppliedFields = fields.filter((field) =>
    Object.hasOwn(body, field),
  );

  if (partial && suppliedFields.length === 0) {
    return { error: 'Provide at least one transaction field to update.' };
  }

  if (!partial && (!body.type || body.amount === undefined || !body.category)) {
    return { error: 'Type, amount, and category are required.' };
  }

  const values = {};

  if (Object.hasOwn(body, 'type') || !partial) {
    if (!transactionTypes.has(body.type)) {
      return { error: 'Type must be either income or expense.' };
    }
    values.type = body.type;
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

  if (Object.hasOwn(body, 'category') || !partial) {
    if (
      typeof body.category !== 'string' ||
      !body.category.trim() ||
      body.category.trim().length > 100
    ) {
      return { error: 'Category is required and must be at most 100 characters.' };
    }
    values.category = body.category.trim();
  }

  for (const field of ['description', 'paymentMethod']) {
    if (Object.hasOwn(body, field)) {
      if (typeof body[field] !== 'string') {
        return { error: `${field} must be a string.` };
      }
      const maximumLength = field === 'description' ? 1000 : 100;
      if (body[field].trim().length > maximumLength) {
        return {
          error: `${field} must be at most ${maximumLength} characters.`,
        };
      }
      values[field] = body[field].trim();
    }
  }

  if (Object.hasOwn(body, 'date')) {
    if (
      typeof body.date !== 'string' ||
      !body.date.trim() ||
      !Number.isFinite(Date.parse(body.date))
    ) {
      return { error: 'Date must be a valid date string.' };
    }
    values.date = new Date(body.date);
  }

  return { values };
}

function parsePositiveInteger(value, defaultValue, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) {
    return { value: defaultValue };
  }
  if (
    typeof value !== 'string' ||
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < 1 ||
    Number(value) > maximum
  ) {
    return { error: `Value must be an integer between 1 and ${maximum}.` };
  }
  return { value: Number(value) };
}

function parseDateFilter(value, boundary) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    !Number.isFinite(Date.parse(value))
  ) {
    return null;
  }

  const date = new Date(value);
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (dateOnly) {
    const [year, month, day] = value.split('-').map(Number);
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() + 1 !== month ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    if (boundary === 'end') {
      date.setUTCDate(date.getUTCDate() + 1);
      return { operator: '$lt', date };
    }
  }

  return {
    operator: boundary === 'start' ? '$gte' : '$lte',
    date,
  };
}

function handleDatabaseError(error, response, next) {
  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    response.status(400).json({
      success: false,
      message: 'Transaction data is invalid.',
    });
    return;
  }
  next(error);
}

export async function createTransaction(request, response, next) {
  const { values, error } = validateTransactionInput(request.body);
  if (error) {
    response.status(400).json({ success: false, message: error });
    return;
  }

  try {
    const transaction = await Transaction.create({
      ...values,
      userId: request.user.id,
    });
    response.status(201).json({
      success: true,
      transaction,
    });
  } catch (databaseError) {
    handleDatabaseError(databaseError, response, next);
  }
}

export async function getTransactions(request, response, next) {
  const { page: pageResult, limit: limitResult } = {
    page: parsePositiveInteger(request.query.page, 1),
    limit: parsePositiveInteger(request.query.limit, 20, maximumPageSize),
  };

  if (pageResult.error || limitResult.error) {
    response.status(400).json({
      success: false,
      message: pageResult.error || limitResult.error,
    });
    return;
  }

  const filters = { userId: request.user.id };
  if (request.query.type !== undefined) {
    if (
      typeof request.query.type !== 'string' ||
      !transactionTypes.has(request.query.type)
    ) {
      response.status(400).json({
        success: false,
        message: 'Type filter must be either income or expense.',
      });
      return;
    }
    filters.type = request.query.type;
  }

  if (request.query.category !== undefined) {
    if (
      typeof request.query.category !== 'string' ||
      !request.query.category.trim() ||
      request.query.category.trim().length > 100
    ) {
      response.status(400).json({
        success: false,
        message: 'Category filter must be a non-empty string of at most 100 characters.',
      });
      return;
    }
    filters.category = request.query.category.trim();
  }

  const dateRange = {};
  for (const [field, boundary] of [
    ['startDate', 'start'],
    ['endDate', 'end'],
  ]) {
    if (request.query[field] !== undefined) {
      const parsed = parseDateFilter(request.query[field], boundary);
      if (!parsed) {
        response.status(400).json({
          success: false,
          message: `${field} must be a valid date.`,
        });
        return;
      }
      dateRange[parsed.operator] = parsed.date;
    }
  }

  if (
    dateRange.$gte &&
    ((dateRange.$lt && dateRange.$gte >= dateRange.$lt) ||
      (dateRange.$lte && dateRange.$gte > dateRange.$lte))
  ) {
    response.status(400).json({
      success: false,
      message: 'startDate must be on or before endDate.',
    });
    return;
  }
  if (Object.keys(dateRange).length > 0) {
    filters.date = dateRange;
  }

  try {
    const skip = (pageResult.value - 1) * limitResult.value;
    const [transactions, total] = await Promise.all([
      Transaction.find(filters)
        .sort({ date: -1, _id: -1 })
        .skip(skip)
        .limit(limitResult.value)
        .lean(),
      Transaction.countDocuments(filters),
    ]);

    response.status(200).json({
      success: true,
      transactions,
      pagination: {
        page: pageResult.value,
        limit: limitResult.value,
        total,
        totalPages: Math.ceil(total / limitResult.value),
      },
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

function isValidTransactionId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function getTransaction(request, response, next) {
  const { id } = request.params;
  if (!isValidTransactionId(id)) {
    response.status(400).json({
      success: false,
      message: 'Transaction ID is invalid.',
    });
    return;
  }

  try {
    const transaction = await Transaction.findOne({
      _id: id,
      userId: request.user.id,
    });
    if (!transaction) {
      response.status(404).json({
        success: false,
        message: 'Transaction not found.',
      });
      return;
    }

    response.status(200).json({
      success: true,
      transaction,
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function updateTransaction(request, response, next) {
  const { id } = request.params;
  if (!isValidTransactionId(id)) {
    response.status(400).json({
      success: false,
      message: 'Transaction ID is invalid.',
    });
    return;
  }

  const { values, error } = validateTransactionInput(request.body, true);
  if (error) {
    response.status(400).json({ success: false, message: error });
    return;
  }

  try {
    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, userId: request.user.id },
      { $set: values },
      { new: true, runValidators: true },
    );
    if (!transaction) {
      response.status(404).json({
        success: false,
        message: 'Transaction not found.',
      });
      return;
    }

    response.status(200).json({
      success: true,
      transaction,
    });
  } catch (databaseError) {
    handleDatabaseError(databaseError, response, next);
  }
}

export async function deleteTransaction(request, response, next) {
  const { id } = request.params;
  if (!isValidTransactionId(id)) {
    response.status(400).json({
      success: false,
      message: 'Transaction ID is invalid.',
    });
    return;
  }

  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: id,
      userId: request.user.id,
    });
    if (!transaction) {
      response.status(404).json({
        success: false,
        message: 'Transaction not found.',
      });
      return;
    }

    response.status(200).json({
      success: true,
      message: 'Transaction deleted successfully.',
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}
