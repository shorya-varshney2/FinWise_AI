/**
 * Pure calculation utilities for hypothetical financial plans.
 * Strictly isolated from actual transaction records.
 */

export const PLAN_NUMERIC_FIELDS = [
  'monthlyIncome',
  'fixedExpenses',
  'variableExpenses',
  'rent',
  'emi',
  'investments',
  'savings',
  'emergencyFund',
];

export const PLAN_FIELD_LABELS = {
  name: 'Plan Name',
  description: 'Description',
  monthlyIncome: 'Monthly Income',
  fixedExpenses: 'Fixed Expenses',
  variableExpenses: 'Variable Expenses',
  rent: 'Rent',
  emi: 'EMI',
  investments: 'Investments',
  savings: 'Monthly Savings',
  emergencyFund: 'Emergency Fund',
  financialGoals: 'Financial Goals',
};

/**
 * Computes derived monthly cash-flow metrics for a financial plan.
 *
 * @param {object} plan - Financial plan object.
 * @returns {object} Derived financial metrics for the plan.
 */
export function computePlanMetrics(plan) {
  const monthlyIncome = Number(plan?.monthlyIncome) || 0;
  const fixedExpenses = Number(plan?.fixedExpenses) || 0;
  const variableExpenses = Number(plan?.variableExpenses) || 0;
  const rent = Number(plan?.rent) || 0;
  const emi = Number(plan?.emi) || 0;
  const investments = Number(plan?.investments) || 0;
  const plannedSavings = Number(plan?.savings) || 0;
  const emergencyFund = Number(plan?.emergencyFund) || 0;

  const totalOutflowExpenses = fixedExpenses + variableExpenses + rent + emi;
  const totalCommitted = totalOutflowExpenses + investments + plannedSavings;
  const unallocatedSurplus = monthlyIncome - totalCommitted;
  const effectiveMonthlySavings = Math.max(0, monthlyIncome - totalOutflowExpenses);
  const availableBalance = monthlyIncome - totalOutflowExpenses - investments;
  const savingsPercentage =
    monthlyIncome > 0
      ? Number(((effectiveMonthlySavings / monthlyIncome) * 100).toFixed(1))
      : 0;
  const debtToIncomeRatio =
    monthlyIncome > 0 ? Number(((emi / monthlyIncome) * 100).toFixed(1)) : 0;

  return {
    monthlyIncome,
    fixedExpenses,
    variableExpenses,
    rent,
    emi,
    investments,
    plannedSavings,
    emergencyFund,
    totalExpenses: totalOutflowExpenses,
    monthlySavings: effectiveMonthlySavings,
    availableBalance,
    unallocatedSurplus,
    savingsPercentage,
    debtToIncomeRatio,
  };
}

/**
 * Creates a clean baseline snapshot object from a plan's editable fields.
 *
 * @param {object} plan - Plan object.
 * @returns {object} Deep-cloned baseline snapshot.
 */
export function extractPlanSnapshot(plan) {
  return {
    name: plan.name,
    description: plan.description,
    monthlyIncome: Number(plan.monthlyIncome) || 0,
    fixedExpenses: Number(plan.fixedExpenses) || 0,
    variableExpenses: Number(plan.variableExpenses) || 0,
    rent: Number(plan.rent) || 0,
    emi: Number(plan.emi) || 0,
    investments: Number(plan.investments) || 0,
    savings: Number(plan.savings) || 0,
    emergencyFund: Number(plan.emergencyFund) || 0,
    financialGoals: Array.isArray(plan.financialGoals)
      ? plan.financialGoals.map((goal) => ({ ...goal }))
      : [],
  };
}

/**
 * Checks whether a single field differs from the plan's saved baseline.
 *
 * @param {object} plan - Plan containing baseline.
 * @param {string} field - Field key.
 * @returns {boolean} True when modified relative to baseline.
 */
export function isPlanFieldModified(plan, field) {
  if (!plan?.baseline) return false;
  if (field === 'financialGoals') {
    return JSON.stringify(plan.financialGoals || []) !== JSON.stringify(plan.baseline.financialGoals || []);
  }
  return plan[field] !== plan.baseline[field];
}

/**
 * Counts all modified editable fields relative to the plan's saved baseline.
 *
 * @param {object} plan - Plan containing baseline.
 * @returns {string[]} List of modified field keys.
 */
export function getModifiedPlanFields(plan) {
  if (!plan?.baseline) return [];
  return Object.keys(PLAN_FIELD_LABELS).filter((field) =>
    isPlanFieldModified(plan, field),
  );
}
