export const MAX_SIMULATION_AMOUNT = 100000000;

const changeFields = new Set([
  'incomeChange',
  'expenseChange',
  'fixedExpenseChange',
  'variableExpenseChange',
  'rentChange',
  'emiChange',
  'monthlySavingsChange',
  'investmentContributionChange',
]);

function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function savingsRate(income, savings) {
  if (income <= 0) return savings >= 0 ? 0 : -100;
  return roundCurrency((savings / income) * 100);
}


export function validateSimulationChanges(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Hypothetical changes must be an object.' };
  }

  const unsupported = Object.keys(input).filter(
    (key) => !changeFields.has(key),
  );
  if (unsupported.length > 0) {
    return {
      error: `Unsupported simulation field: ${unsupported[0]}.`,
    };
  }

  const changes = {};
  for (const [field, rawValue] of Object.entries(input)) {
    if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
      return { error: `${field} must be a finite number.` };
    }
    if (rawValue < -MAX_SIMULATION_AMOUNT || rawValue > MAX_SIMULATION_AMOUNT) {
      return {
        error: `${field} must be within the allowed simulation range.`,
      };
    }
    changes[field] = roundCurrency(rawValue);
  }

  if (Object.keys(changes).length === 0) {
    return { error: 'Provide at least one hypothetical change.' };
  }
  return { changes };
}

export function calculateSimulation(financialContext, changes) {
  const currentIncome = Math.max(
    0,
    roundCurrency(
      Number(financialContext?.income?.currentMonthTotal) || 0,
    ),
  );
  const currentExpenses = Math.max(
    0,
    roundCurrency(
      Number(financialContext?.expenses?.currentMonthTotal) || 0,
    ),
  );

  const hypotheticalIncome = Math.max(
    0,
    roundCurrency(currentIncome + (changes.incomeChange || 0)),
  );
  const expenseIncrease = changes.expenseChange || 0;
  const detailedExpenseIncrease =
    (changes.fixedExpenseChange || 0) +
    (changes.variableExpenseChange || 0) +
    (changes.rentChange || 0) +
    (changes.emiChange || 0);
  const hypotheticalExpenses = Math.max(
    0,
    roundCurrency(
      currentExpenses + expenseIncrease + detailedExpenseIncrease,
    ),
  );

  const currentSavings = roundCurrency(currentIncome - currentExpenses);
  const hypotheticalSavings = roundCurrency(
    hypotheticalIncome - hypotheticalExpenses,
  );
  const monthlyDifference = roundCurrency(
    hypotheticalSavings - currentSavings,
  );

  const assumptions = {
    monthlyIncomeChange: changes.incomeChange || 0,
    monthlyExpenseChange: changes.expenseChange || 0,
    fixedExpenseChange: changes.fixedExpenseChange || 0,
    variableExpenseChange: changes.variableExpenseChange || 0,
    rentChange: changes.rentChange || 0,
    emiChange: changes.emiChange || 0,
    monthlySavingsChange: changes.monthlySavingsChange || 0,
    investmentContributionChange:
      changes.investmentContributionChange || 0,
  };

  const monthlySavingsAdjustment =
    assumptions.monthlySavingsChange +
    assumptions.investmentContributionChange;
  const hypotheticalCashFlowAfterAllocations = roundCurrency(
    hypotheticalSavings - monthlySavingsAdjustment,
  );

  const beforeSavingsRate = savingsRate(currentIncome, currentSavings);
  const afterSavingsRate = savingsRate(
    hypotheticalIncome,
    hypotheticalSavings,
  );

  const impactSummary =
    monthlyDifference > 0
      ? `Projected monthly cash flow improves by ₹${monthlyDifference.toFixed(2)}.`
      : monthlyDifference < 0
        ? `Projected monthly cash flow decreases by ₹${Math.abs(monthlyDifference).toFixed(2)}.`
        : 'Projected monthly cash flow is unchanged.';

  return {
    type: 'hypothetical',
    period: financialContext?.period || null,
    assumptions,
    results: {
      currentMonthlyIncome: currentIncome,
      hypotheticalMonthlyIncome: hypotheticalIncome,
      currentMonthlyExpenses: currentExpenses,
      hypotheticalMonthlyExpenses: hypotheticalExpenses,
      currentMonthlySavings: currentSavings,
      hypotheticalMonthlySavings: hypotheticalSavings,
      hypotheticalCashFlowAfterAllocations,
      monthlyDifference,
      annualProjectedDifference: roundCurrency(monthlyDifference * 12),
      savingsRateBefore: beforeSavingsRate,
      savingsRateAfter: afterSavingsRate,
      impactSummary,
      isNegativeCashFlow: hypotheticalCashFlowAfterAllocations < 0,
    },
  };
}

function parseAmount(text) {
  const normalized = String(text).toLowerCase().replace(/,/g, '');
  const match = normalized.match(
    /(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(lakh|lac|crore|cr|k)?(?=\s|$|[.,!?])/,
  );
  if (!match) return null;
  let amount = Number(match[1]);
  if (match[2] === 'k') amount *= 1000;
  if (match[2] === 'lakh' || match[2] === 'lac') amount *= 100000;
  if (match[2] === 'crore' || match[2] === 'cr') amount *= 10000000;
  return roundCurrency(amount);
}

function parseSavingsTarget(message) {
  const match =
    /(?:save|saving|bachat|bachane|बचत|बचाने)[^\d₹]{0,24}(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(lakh|lac|crore|cr|k)?[^\n]{0,35}?(?:in|within|over|for|mein|me|में)\s*(\d+(?:\.\d+)?)\s*(months?|mos?|mahine|mahina|महीने|महीना)/i.exec(
      message,
    );
  if (!match) return null;
  const targetAmount = parseAmount(`${match[1]}${match[2] || ''}`);
  const months = Number(match[3]);
  if (!targetAmount || targetAmount > MAX_SIMULATION_AMOUNT || months <= 0 || months > 600) {
    return null;
  }
  return { targetAmount, months };
}

export function calculateSavingsGoalPlan(message, history = []) {
  if (typeof message !== 'string') return null;
  const explicitGoal = parseSavingsTarget(message);
  const goal = explicitGoal || [...history]
    .reverse()
    .filter((entry) => entry?.role === 'user' && typeof entry.content === 'string')
    .map((entry) => parseSavingsTarget(entry.content))
    .find(Boolean);
  if (!goal) return null;

  const monthlyMatch =
    /(?:save|saving|bachat|bachao|बचत|बचाऊँ|बचाने)[^\d₹]{0,24}(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(lakh|lac|crore|cr|k)?[^\n]{0,20}?(?:monthly|per month|each month|every month|mahine|mahina|महीने|महीना)/i.exec(
      message,
    );
  const monthlyContribution = monthlyMatch
    ? parseAmount(`${monthlyMatch[1]}${monthlyMatch[2] || ''}`)
    : null;
  const result = {
    targetAmount: goal.targetAmount,
    targetMonths: goal.months,
    requiredMonthlyContribution: roundCurrency(goal.targetAmount / goal.months),
  };
  if (monthlyContribution && monthlyContribution <= MAX_SIMULATION_AMOUNT) {
    const projectedAmount = roundCurrency(monthlyContribution * goal.months);
    result.monthlyContribution = monthlyContribution;
    result.projectedAmount = projectedAmount;
    result.shortfall = roundCurrency(Math.max(0, goal.targetAmount - projectedAmount));
    result.monthsToReachTarget =
      monthlyContribution > 0
        ? Math.ceil(goal.targetAmount / monthlyContribution)
        : null;
  }
  return result;
}

export function parseNaturalSimulationRequest(message) {
  if (typeof message !== 'string') return null;
  const text = message.trim();
  if (!text) return null;

  const keywords =
    /\bwhat.?if\b|\bsimulat|\bhypoth|increase\b|decrease\b|reduce\b|new emi\b|\brent\b|\bexpense|\bsalary\b|\bincome\b|\bsavings\b|\binvest|\bkharch\b|\bkam\b|\bbadha\b|बढ़|घट|खर्च|वेतन|आय|बचत|निवेश|किराया|ईएमआई/;
  if (!keywords.test(text.toLowerCase())) return null;

  const amount = parseAmount(text);
  const lower = text.toLowerCase();
  const decrease =
    /\b(decrease|reduce|cut|drop|lower|kam|ghatao)\b|कम|घट/.test(lower);
  const increase =
    /\b(increase|raise|add|higher|new|badhao)\b|बढ़/.test(lower);

  if (amount === null) {
    return {
      ambiguous: true,
      changes: null,
    };
  }

  const signed = decrease && !increase ? -amount : amount;
  const changes = {};

  if (/\b(fixed expenses?|fixed expense)\b|निश्चित खर्च/.test(lower)) {
    changes.fixedExpenseChange = signed;
  } else if (/\b(variable expenses?|variable expense)\b|जरूरी खर्च/.test(lower)) {
    changes.variableExpenseChange = signed;
  } else if (/\brent\b|किराया/.test(lower)) {
    changes.rentChange = signed;
  } else if (/\bnew emi\b|\bemi\b|ईएमआई/.test(lower)) {
    changes.emiChange = Math.abs(amount);
  } else if (/\b(investment|investments|sip)\b|निवेश/.test(lower)) {
    changes.investmentContributionChange = signed;
  } else if (/\b(monthly savings|savings)\b|मासिक बचत|बचत/.test(lower)) {
    changes.monthlySavingsChange = signed;
  } else if (/\b(expense|expenses|spending|spend|kharch)\b|खर्च/.test(lower)) {
    changes.expenseChange = signed;
  } else if (/\b(income|salary|pay)\b|आय|वेतन/.test(lower)) {
    changes.incomeChange = signed;
  }

  if (Object.keys(changes).length === 0) {
    return { ambiguous: true, changes: null };
  }

  return { ambiguous: false, changes };
}
