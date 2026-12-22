import { computePlanMetrics } from '../utils/planCalculations.js';

/**
 * Planned Gemini function-calling schema definitions for Phase 3 backend integration.
 * In Phase 1, responses are generated locally from mock & browser-persisted context.
 */
export const AI_TOOL_DECLARATIONS = [
  'get_monthly_spending_summary',
  'evaluate_plan_affordability',
  'simulate_income_delta',
  'compare_financial_plans',
  'suggest_savings_optimizations',
];

export const AI_SUGGESTED_PROMPTS = [
  'How much did I spend this month?',
  'Can I afford a car?',
  'What if my salary increases by ₹10,000?',
  'Compare my current plan with my car purchase plan.',
  'How can I save ₹5,000 monthly?',
  'Give me my financial summary.',
];

function parseRupeeDelta(prompt, fallback = 10000) {
  const match = prompt.replace(/,/g, '').match(/(\d{3,8})/);
  return match ? Number(match[1]) : fallback;
}

/**
 * Generates a structured mock AI response grounded in the selected financial plan
 * and actual financial summary. No network/Gemini API calls are made in Phase 1.
 */
export function generateMockAiResponse({
  prompt,
  selectedPlan,
  allPlans = [],
  financeMetrics,
  formatMoney,
}) {
  const normalized = prompt.trim().toLowerCase();
  const plan = selectedPlan || allPlans[0];
  const planMetrics = computePlanMetrics(plan);
  const currentMonth = financeMetrics?.latestMonth || {
    income: 145000,
    expenses: 32000,
    savings: 113000,
    month: 'Dec',
  };
  const previousMonth = financeMetrics?.priorMonth || currentMonth;

  // 1. Compare plans
  if (normalized.includes('compare')) {
    const basePlan =
      allPlans.find((p) => p.id === 'plan-current-lifestyle') || plan;
    const carPlan =
      allPlans.find((p) => p.id === 'plan-car-purchase') ||
      allPlans.find((p) => p.id !== basePlan?.id) ||
      plan;

    const targetA = plan && plan.id !== carPlan?.id ? plan : basePlan;
    const targetB = targetA?.id === carPlan?.id ? basePlan : carPlan;

    const mA = computePlanMetrics(targetA);
    const mB = computePlanMetrics(targetB);
    const savingsDiff = mB.monthlySavings - mA.monthlySavings;

    return {
      toolUsed: 'compare_financial_plans (Mock)',
      content: `Here is a side-by-side comparison between **${targetA.name}** and **${targetB.name}**. ${
        savingsDiff < 0
          ? `Switching to ${targetB.name} reduces monthly savings by ${formatMoney(Math.abs(savingsDiff))} and pushes your EMI ratio to ${mB.debtToIncomeRatio}%.`
          : `Moving to ${targetB.name} improves monthly savings by ${formatMoney(savingsDiff)}.`
      }`,
      card: {
        type: 'comparison',
        planA: { name: targetA.name, metrics: mA },
        planB: { name: targetB.name, metrics: mB },
      },
    };
  }

  // 2. Salary / income increase simulation
  if (
    normalized.includes('salary') ||
    normalized.includes('income increase') ||
    normalized.includes('raise')
  ) {
    const delta = parseRupeeDelta(prompt, 10000);
    const projectedIncome = planMetrics.monthlyIncome + delta;
    const projectedSavings = planMetrics.monthlySavings + delta;
    const projectedRate =
      projectedIncome > 0
        ? Number(((projectedSavings / projectedIncome) * 100).toFixed(1))
        : 0;

    return {
      toolUsed: 'simulate_income_delta (Mock)',
      content: `Under **${plan.name}**, a monthly salary increase of ${formatMoney(delta)} raises your monthly savings rate from **${planMetrics.savingsPercentage}%** to **${projectedRate}%** assuming fixed & variable expenses stay unchanged.`,
      card: {
        type: 'scenario',
        title: `Salary Increase Simulation (+${formatMoney(delta)}/mo)`,
        verdict: 'Positive Cash Flow Boost',
        verdictTone: 'success',
        rows: [
          {
            label: 'Monthly Income',
            before: formatMoney(planMetrics.monthlyIncome),
            after: formatMoney(projectedIncome),
          },
          {
            label: 'Monthly Savings',
            before: formatMoney(planMetrics.monthlySavings),
            after: formatMoney(projectedSavings),
          },
          {
            label: 'Savings Rate',
            before: `${planMetrics.savingsPercentage}%`,
            after: `${projectedRate}%`,
          },
        ],
        recommendation: `Allocate 70% (${formatMoney(Math.round(delta * 0.7))}) to equity SIPs and 30% (${formatMoney(Math.round(delta * 0.3))}) to lifestyle flexibility.`,
      },
    };
  }

  // 3. Car affordability check
  if (normalized.includes('car') || normalized.includes('afford')) {
    const carEmi = 22500;
    const fuelAndInsurance = 6500;
    const addedMonthlyLoad = carEmi + fuelAndInsurance;
    const postCarSavings = planMetrics.monthlySavings - addedMonthlyLoad;
    const postCarEmi = planMetrics.emi + carEmi;
    const emiRatio =
      planMetrics.monthlyIncome > 0
        ? Number(((postCarEmi / planMetrics.monthlyIncome) * 100).toFixed(1))
        : 0;
    const isComfortable = postCarSavings >= 15000 && emiRatio <= 30;

    return {
      toolUsed: 'evaluate_plan_affordability (Mock)',
      content: `Based on **${plan.name}** (Income ${formatMoney(planMetrics.monthlyIncome)}/mo), adding a typical compact SUV EMI (${formatMoney(carEmi)}) + running costs (${formatMoney(fuelAndInsurance)}) brings total EMI load to **${emiRatio}%** of income.`,
      card: {
        type: 'scenario',
        title: 'Car Affordability Stress Test',
        verdict: isComfortable ? 'Affordable with Discipline' : 'Tight Cash Flow',
        verdictTone: isComfortable ? 'success' : 'warning',
        rows: [
          {
            label: 'Total EMI Burden',
            before: `${formatMoney(planMetrics.emi)} (${planMetrics.debtToIncomeRatio}%)`,
            after: `${formatMoney(postCarEmi)} (${emiRatio}%)`,
          },
          {
            label: 'Remaining Monthly Savings',
            before: formatMoney(planMetrics.monthlySavings),
            after: formatMoney(Math.max(0, postCarSavings)),
          },
          {
            label: 'Emergency Cushion',
            before: formatMoney(planMetrics.emergencyFund),
            after: formatMoney(Math.max(0, planMetrics.emergencyFund - 350000)),
          },
        ],
        recommendation:
          'Keep total EMIs under 25% of take-home pay and preserve at least ₹3,00,000 in your Emergency Fund after down payment.',
      },
    };
  }

  // 4. Monthly spend from actual transactions
  if (
    normalized.includes('spend') ||
    normalized.includes('spent') ||
    normalized.includes('expense')
  ) {
    const activeSpend =
      previousMonth.expenses > currentMonth.expenses
        ? previousMonth
        : currentMonth;
    const topCategory = financeMetrics?.expenseDistribution?.[0];
    const overspentBudgets = (financeMetrics?.budgetProgress || []).filter(
      (b) => b.percentage >= 80,
    );

    return {
      toolUsed: 'get_monthly_spending_summary (Mock)',
      content: `Across your **actual transactions** (kept separate from hypothetical plans), your latest full spending month (${previousMonth.month}) recorded **${formatMoney(previousMonth.expenses)}** in expenses, while current month-to-date stands at **${formatMoney(currentMonth.expenses)}**. ${
        topCategory
          ? `Your largest category overall is **${topCategory.category}** (${topCategory.percentage}% of recorded spend).`
          : ''
      }`,
      card: {
        type: 'summary',
        title: `Actual Spend Snapshot (${activeSpend.month})`,
        badge: `${overspentBudgets.length} Budget Alerts`,
        metrics: [
          { label: 'Recorded Income', value: formatMoney(activeSpend.income) },
          { label: 'Recorded Expenses', value: formatMoney(activeSpend.expenses) },
          { label: 'Net Month Surplus', value: formatMoney(activeSpend.savings) },
          {
            label: 'Overall Savings Rate',
            value: `${financeMetrics?.savingsPercentage ?? 0}%`,
          },
        ],
      },
    };
  }

  // 5. Save ₹5,000 monthly
  if (normalized.includes('save') || normalized.includes('cut')) {
    const targetSave = parseRupeeDelta(prompt, 5000);
    const variableCut = Math.round(targetSave * 0.6);
    const fixedCut = targetSave - variableCut;

    return {
      toolUsed: 'suggest_savings_optimizations (Mock)',
      content: `To unlock an extra **${formatMoney(targetSave)}/month** inside **${plan.name}**, trimming discretionary spend by 15% and auditing recurring subscriptions easily hits your target without touching rent or core investments.`,
      card: {
        type: 'scenario',
        title: `Savings Blueprint (+${formatMoney(targetSave)}/mo)`,
        verdict: 'Achievable in 30 Days',
        verdictTone: 'success',
        rows: [
          {
            label: 'Variable Expenses',
            before: formatMoney(planMetrics.variableExpenses),
            after: formatMoney(Math.max(0, planMetrics.variableExpenses - variableCut)),
          },
          {
            label: 'Fixed / Subscriptions',
            before: formatMoney(planMetrics.fixedExpenses),
            after: formatMoney(Math.max(0, planMetrics.fixedExpenses - fixedCut)),
          },
          {
            label: 'New Monthly Savings',
            before: formatMoney(planMetrics.monthlySavings),
            after: formatMoney(planMetrics.monthlySavings + targetSave),
          },
        ],
        recommendation:
          'Automate an SIP or recurring deposit transfer on the 2nd of every month right after salary credit.',
      },
    };
  }

  // 6. Default / Financial summary for selected plan
  return {
    toolUsed: 'get_plan_financial_summary (Mock)',
    content: `Here is your financial summary grounded in the selected plan **${plan.name}**, alongside your actual recorded ledger balance of **${formatMoney(financeMetrics?.availableBalance || 0)}**.`,
    card: {
      type: 'summary',
      title: `${plan.name} — Monthly Breakdown`,
      badge: `${planMetrics.savingsPercentage}% Savings Rate`,
      metrics: [
        { label: 'Monthly Income', value: formatMoney(planMetrics.monthlyIncome) },
        { label: 'Total Expenses', value: formatMoney(planMetrics.totalExpenses) },
        { label: 'Monthly Savings', value: formatMoney(planMetrics.monthlySavings) },
        { label: 'Available Balance', value: formatMoney(planMetrics.availableBalance) },
        { label: 'Investments (SIP)', value: formatMoney(planMetrics.investments) },
        { label: 'Emergency Fund', value: formatMoney(planMetrics.emergencyFund) },
      ],
    },
  };
}
