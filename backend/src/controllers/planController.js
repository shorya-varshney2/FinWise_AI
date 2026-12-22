import mongoose from 'mongoose';
import FinancialPlan from '../models/FinancialPlan.js';

const numericFields = [
  'monthlyIncome',
  'fixedExpenses',
  'variableExpenses',
  'rent',
  'emi',
  'investments',
  'savings',
  'emergencyFund',
];

const resettableFields = new Set([
  'name',
  'description',
  ...numericFields,
  'goals',
  'financialGoals',
  'assumptions',
]);

function isValidPlanId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function normalizeGoals(goals) {
  if (!Array.isArray(goals)) return [];
  return goals
    .filter((goal) => goal && typeof goal === 'object')
    .map((goal) => {
      const title =
        typeof goal.title === 'string' ? goal.title.trim() : '';
      const targetAmount =
        typeof goal.targetAmount === 'number'
          ? goal.targetAmount
          : typeof goal.target === 'number'
            ? goal.target
            : NaN;
      const currentAmount =
        typeof goal.currentAmount === 'number' ? goal.currentAmount : 0;

      return {
        goalId: mongoose.Types.ObjectId.isValid(goal.goalId)
          ? goal.goalId
          : undefined,
        title,
        targetAmount,
        currentAmount,
        targetDate:
          typeof goal.targetDate === 'string' && goal.targetDate
            ? new Date(goal.targetDate)
            : undefined,
      };
    })
    .filter((goal) => goal.title && Number.isFinite(goal.targetAmount));
}

function normalizeAssumptions(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const entries = {};
  for (const [key, rawValue] of Object.entries(value)) {
    if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
      entries[key] = rawValue;
    }
  }
  return entries;
}

function assumptionsObject(value) {
  if (value instanceof Map) {
    return Object.fromEntries(value);
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.fromEntries(
      Object.entries(value).filter(([, item]) => typeof item === 'number'),
    );
  }
  return {};
}

function snapshotFromPlan(plan) {
  const value =
    typeof plan.toObject === 'function' ? plan.toObject() : { ...plan };
  return {
    name: value.name,
    description: value.description || '',
    monthlyIncome: Number(value.monthlyIncome) || 0,
    fixedExpenses: Number(value.fixedExpenses) || 0,
    variableExpenses: Number(value.variableExpenses) || 0,
    rent: Number(value.rent) || 0,
    emi: Number(value.emi) || 0,
    investments: Number(value.investments) || 0,
    savings: Number(value.savings) || 0,
    emergencyFund: Number(value.emergencyFund) || 0,
    goals: (value.goals || []).map((goal) => ({
      goalId: goal.goalId,
      title: goal.title,
      targetAmount: Number(goal.targetAmount) || 0,
      currentAmount: Number(goal.currentAmount) || 0,
      targetDate: goal.targetDate,
    })),
    assumptions: assumptionsObject(value.assumptions),
  };
}

function serializePlan(plan) {
  const value =
    typeof plan.toObject === 'function' ? plan.toObject() : { ...plan };
  const savedBaseline =
    value.savedBaseline && value.savedBaseline.name
      ? snapshotFromSavedBaseline(value.savedBaseline)
      : null;
  const goals = (value.goals || []).map((goal) => ({
    goalId: goal.goalId ? String(goal.goalId) : undefined,
    title: goal.title,
    targetAmount: Number(goal.targetAmount) || 0,
    target: Number(goal.targetAmount) || 0,
    currentAmount: Number(goal.currentAmount) || 0,
    targetDate: goal.targetDate,
  }));

  return {
    ...value,
    id: String(value._id || value.id),
    financialGoals: goals,
    goals,
    isActive: Boolean(value.isActive),
    baseline: savedBaseline,
    savedBaseline,
  };
}

function snapshotFromSavedBaseline(baseline) {
  const goals = (baseline.goals || []).map((goal) => ({
    goalId: goal.goalId ? String(goal.goalId) : undefined,
    title: goal.title,
    targetAmount: Number(goal.targetAmount) || 0,
    target: Number(goal.targetAmount) || 0,
    currentAmount: Number(goal.currentAmount) || 0,
    targetDate: goal.targetDate,
  }));
  return {
    name: baseline.name,
    description: baseline.description || '',
    monthlyIncome: Number(baseline.monthlyIncome) || 0,
    fixedExpenses: Number(baseline.fixedExpenses) || 0,
    variableExpenses: Number(baseline.variableExpenses) || 0,
    rent: Number(baseline.rent) || 0,
    emi: Number(baseline.emi) || 0,
    investments: Number(baseline.investments) || 0,
    savings: Number(baseline.savings) || 0,
    emergencyFund: Number(baseline.emergencyFund) || 0,
    goals,
    financialGoals: goals,
    assumptions: assumptionsObject(baseline.assumptions),
  };
}

function validatePlanInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object.' };
  }

  const supplied = ['name', 'description', ...numericFields, 'goals', 'financialGoals', 'assumptions', 'isActive', 'setAsActive', 'saveBaseline', 'updateBaseline'].filter(
    (field) => Object.hasOwn(body, field),
  );
  if (partial && supplied.length === 0) {
    return { error: 'Provide at least one plan field to update.' };
  }

  if (!partial && (!Object.hasOwn(body, 'name') || !String(body.name || '').trim())) {
    return { error: 'Plan name is required.' };
  }
  if (
    !partial &&
    (
      !Object.hasOwn(body, 'monthlyIncome') ||
      typeof body.monthlyIncome !== 'number' ||
      !Number.isFinite(body.monthlyIncome) ||
      body.monthlyIncome <= 0
    )
  ) {
    return { error: 'Monthly income must be a positive number.' };
  }

  const values = {};
  if (Object.hasOwn(body, 'name')) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 120) {
      return { error: 'Plan name is required and must be at most 120 characters.' };
    }
    values.name = body.name.trim();
  }

  if (Object.hasOwn(body, 'description')) {
    if (typeof body.description !== 'string' || body.description.length > 1000) {
      return { error: 'Description must be a string of at most 1000 characters.' };
    }
    values.description = body.description.trim();
  }

  for (const field of numericFields) {
    if (Object.hasOwn(body, field)) {
      if (
        typeof body[field] !== 'number' ||
        !Number.isFinite(body[field]) ||
        body[field] < 0
      ) {
        return { error: `${field} must be a non-negative number.` };
      }
      values[field] = body[field];
    }
  }

  if (Object.hasOwn(body, 'monthlyIncome') && body.monthlyIncome <= 0) {
    return { error: 'Monthly income must be greater than zero.' };
  }

  if (Object.hasOwn(body, 'goals') || Object.hasOwn(body, 'financialGoals')) {
    const rawGoals = Object.hasOwn(body, 'goals')
      ? body.goals
      : body.financialGoals;
    if (!Array.isArray(rawGoals)) {
      return { error: 'Financial goals must be an array.' };
    }
    const goals = normalizeGoals(rawGoals);
    if (
      goals.length !== rawGoals.length ||
      goals.some(
        (goal) =>
          goal.targetAmount <= 0 ||
          goal.currentAmount < 0 ||
          goal.currentAmount > goal.targetAmount,
      )
    ) {
      return {
        error: 'Plan goals require a title, positive target, and valid current amount.',
      };
    }
    values.goals = goals;
  }

  if (Object.hasOwn(body, 'assumptions')) {
    values.assumptions = normalizeAssumptions(body.assumptions);
  }

  const updateBaseline =
    body.updateBaseline === true || body.saveBaseline === true;

  return { values, updateBaseline };
}

function handleDatabaseError(error, response, next) {
  if (error?.code === 11000) {
    response.status(409).json({
      success: false,
      message: 'Only one plan can be active for this account.',
    });
    return;
  }
  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    response.status(400).json({
      success: false,
      message: 'Plan data is invalid.',
    });
    return;
  }
  next(error);
}

export async function createPlan(request, response, next) {
  const { values, error } = validatePlanInput(request.body);
  if (error) {
    response.status(400).json({ success: false, message: error });
    return;
  }

  try {
    const setActive = request.body.setAsActive === true || request.body.isActive === true;
    const plan = await FinancialPlan.create({
      ...values,
      description: values.description || '',
      monthlyIncome: values.monthlyIncome ?? 0,
      fixedExpenses: values.fixedExpenses ?? 0,
      variableExpenses: values.variableExpenses ?? 0,
      rent: values.rent ?? 0,
      emi: values.emi ?? 0,
      investments: values.investments ?? 0,
      savings: values.savings ?? 0,
      emergencyFund: values.emergencyFund ?? 0,
      goals: values.goals || [],
      assumptions: values.assumptions || {},
      isActive: false,
      userId: request.user.id,
    });

    plan.savedBaseline = snapshotFromPlan(plan);
    await plan.save();

    if (setActive) {
      await FinancialPlan.updateMany(
        { userId: request.user.id, _id: { $ne: plan._id } },
        { $set: { isActive: false } },
      );
      plan.isActive = true;
      await plan.save();
    }

    response.status(201).json({
      success: true,
      plan: serializePlan(plan),
    });
  } catch (databaseError) {
    handleDatabaseError(databaseError, response, next);
  }
}

export async function getPlans(request, response, next) {
  try {
    const plans = await FinancialPlan.find({ userId: request.user.id })
      .sort({ isActive: -1, createdAt: -1 })
      .lean();
    response.status(200).json({
      success: true,
      plans: plans.map(serializePlan),
    });
  } catch (error) {
    handleDatabaseError(error, response, next);
  }
}

export async function getPlan(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  try {
    const plan = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!plan) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }
    return response.status(200).json({ success: true, plan: serializePlan(plan) });
  } catch (error) {
    return handleDatabaseError(error, response, next);
  }
}

export async function updatePlan(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  const { values, updateBaseline, error } = validatePlanInput(request.body, true);
  if (error) {
    return response.status(400).json({ success: false, message: error });
  }
  try {
    const plan = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!plan) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }

    Object.assign(plan, values);
    if (updateBaseline) {
      plan.savedBaseline = snapshotFromPlan(plan);
    } else if (!plan.savedBaseline) {
      plan.savedBaseline = snapshotFromPlan(plan);
    }
    await plan.save();

    if (request.body.setAsActive === true || request.body.isActive === true) {
      await FinancialPlan.updateMany(
        { userId: request.user.id, _id: { $ne: plan._id } },
        { $set: { isActive: false } },
      );
      plan.isActive = true;
      await plan.save();
    }

    return response.status(200).json({
      success: true,
      plan: serializePlan(plan),
    });
  } catch (databaseError) {
    return handleDatabaseError(databaseError, response, next);
  }
}

export async function deletePlan(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  try {
    const plan = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!plan) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }

    const count = await FinancialPlan.countDocuments({ userId: request.user.id });
    if (count <= 1) {
      return response.status(409).json({
        success: false,
        message: 'At least one financial plan must remain.',
      });
    }

    if (plan.isActive) {
      const replacementId = request.body?.replacementActivePlanId;
      if (
        !replacementId ||
        !isValidPlanId(replacementId) ||
        replacementId === request.params.id
      ) {
        return response.status(409).json({
          success: false,
          message: 'Please select another active plan before deleting the active plan.',
        });
      }
      const replacement = await FinancialPlan.findOne({
        _id: replacementId,
        userId: request.user.id,
      });
      if (!replacement) {
        return response.status(404).json({
          success: false,
          message: 'Replacement plan not found.',
        });
      }
      await FinancialPlan.updateMany(
        { userId: request.user.id },
        { $set: { isActive: false } },
      );
      replacement.isActive = true;
      await replacement.save();
    }

    await FinancialPlan.deleteOne({ _id: plan._id, userId: request.user.id });
    return response.status(200).json({
      success: true,
      message: 'Plan deleted successfully.',
    });
  } catch (error) {
    return handleDatabaseError(error, response, next);
  }
}

export async function duplicatePlan(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  try {
    const source = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!source) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }

    const requestedName =
      typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const duplicate = await FinancialPlan.create({
      userId: request.user.id,
      name: requestedName || `${source.name} (Copy)`,
      description: source.description || '',
      monthlyIncome: source.monthlyIncome,
      fixedExpenses: source.fixedExpenses,
      variableExpenses: source.variableExpenses,
      rent: source.rent,
      emi: source.emi,
      investments: source.investments,
      savings: source.savings,
      emergencyFund: source.emergencyFund,
      goals: (source.goals || []).map((goal) => ({
        goalId: goal.goalId,
        title: goal.title,
        targetAmount: goal.targetAmount,
        currentAmount: goal.currentAmount,
        targetDate: goal.targetDate,
      })),
      assumptions: assumptionsObject(source.assumptions),
      isActive: false,
    });
    duplicate.savedBaseline = snapshotFromPlan(duplicate);
    await duplicate.save();

    return response.status(201).json({
      success: true,
      plan: serializePlan(duplicate),
    });
  } catch (error) {
    return handleDatabaseError(error, response, next);
  }
}

export async function setActivePlan(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  try {
    const plan = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!plan) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }

    await FinancialPlan.updateMany(
      { userId: request.user.id, _id: { $ne: plan._id } },
      { $set: { isActive: false } },
    );
    plan.isActive = true;
    await plan.save();

    return response.status(200).json({
      success: true,
      plan: serializePlan(plan),
    });
  } catch (error) {
    return handleDatabaseError(error, response, next);
  }
}

export async function savePlanBaseline(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  try {
    const plan = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!plan) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }
    plan.savedBaseline = snapshotFromPlan(plan);
    await plan.save();
    return response.status(200).json({
      success: true,
      plan: serializePlan(plan),
    });
  } catch (error) {
    return handleDatabaseError(error, response, next);
  }
}

export async function resetPlan(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  try {
    const plan = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!plan) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }

    if (!plan.savedBaseline) {
      plan.savedBaseline = snapshotFromPlan(plan);
      await plan.save();
      return response.status(200).json({
        success: true,
        plan: serializePlan(plan),
      });
    }

    const baseline = plan.savedBaseline;
    plan.name = baseline.name || plan.name;
    plan.description = baseline.description || '';
    for (const field of numericFields) {
      plan[field] = Number(baseline[field]) || 0;
    }
    plan.goals = (baseline.goals || []).map((goal) => ({
      goalId: goal.goalId,
      title: goal.title,
      targetAmount: Number(goal.targetAmount) || 0,
      currentAmount: Number(goal.currentAmount) || 0,
      targetDate: goal.targetDate,
    }));
    plan.assumptions = assumptionsObject(baseline.assumptions);
    await plan.save();

    return response.status(200).json({
      success: true,
      plan: serializePlan(plan),
    });
  } catch (error) {
    return handleDatabaseError(error, response, next);
  }
}

export async function resetPlanField(request, response, next) {
  if (!isValidPlanId(request.params.id)) {
    return response.status(400).json({ success: false, message: 'Plan ID is invalid.' });
  }
  const field =
    typeof request.body?.field === 'string'
      ? request.body.field
      : '';
  if (!resettableFields.has(field)) {
    return response.status(400).json({
      success: false,
      message: 'Reset field is invalid.',
    });
  }

  try {
    const plan = await FinancialPlan.findOne({
      _id: request.params.id,
      userId: request.user.id,
    });
    if (!plan) {
      return response.status(404).json({ success: false, message: 'Plan not found.' });
    }
    if (!plan.savedBaseline) {
      plan.savedBaseline = snapshotFromPlan(plan);
    }

    const baseline = plan.savedBaseline;
    if (field === 'financialGoals' || field === 'goals') {
      plan.goals = (baseline.goals || []).map((goal) => ({
        goalId: goal.goalId,
        title: goal.title,
        targetAmount: Number(goal.targetAmount) || 0,
        currentAmount: Number(goal.currentAmount) || 0,
        targetDate: goal.targetDate,
      }));
    } else if (field === 'assumptions') {
      plan.assumptions = assumptionsObject(baseline.assumptions);
    } else if (numericFields.includes(field)) {
      plan[field] = Number(baseline[field]) || 0;
    } else {
      plan[field] = baseline[field] || '';
    }
    await plan.save();

    return response.status(200).json({
      success: true,
      plan: serializePlan(plan),
    });
  } catch (error) {
    return handleDatabaseError(error, response, next);
  }
}
