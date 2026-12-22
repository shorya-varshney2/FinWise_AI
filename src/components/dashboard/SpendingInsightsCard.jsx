import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFormatters } from '../../hooks/useFormatters';
import { computePlanMetrics } from '../../utils/planCalculations';
import Badge from '../ui/Badge';
import Card from '../ui/Card';

const CURRENT_BUDGET_MONTH = new Date().getMonth() + 1;
const CURRENT_BUDGET_YEAR = new Date().getFullYear();

/**
 * Secondary dashboard panel featuring live spending insights and budget status.
 */
export default function SpendingInsightsCard({ metrics, activePlan }) {
  const { formatMoney } = useFormatters();
  const budgetProgress = (metrics?.budgetProgress || [])
    .filter(
      (budget) =>
        budget.month === CURRENT_BUDGET_MONTH &&
        budget.year === CURRENT_BUDGET_YEAR,
    )
    .slice(0, 4);
  const topExpense = metrics?.expenseDistribution?.[0];
  const planMetrics = activePlan ? computePlanMetrics(activePlan) : null;

  const insights = [
    {
      id: 'insight-savings',
      title: 'Savings Trajectory',
      tag: 'Actuals',
      detail: `Your recorded savings rate stands at ${metrics?.savingsPercentage ?? 0}%. Keep automated SIP transfers scheduled right after salary credit.`,
    },
    {
      id: 'insight-top-cat',
      title: topExpense
        ? `Top Category: ${topExpense.category}`
        : 'Category Monitoring',
      tag: 'Expenses',
      detail: topExpense
        ? `${topExpense.category} accounts for ${topExpense.percentage}% (${formatMoney(topExpense.amount)}) of your recorded spending.`
        : 'Add expenses to track category concentration.',
    },
    ...(activePlan && planMetrics
      ? [
          {
            id: 'insight-plan',
            title: `Plan Health: ${activePlan.name}`,
            tag: 'Plan Context',
            detail: `Monthly EMI is ${planMetrics.debtToIncomeRatio}% of planned income with ${formatMoney(planMetrics.monthlySavings)} projected monthly savings.`,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <Card className="border-[#54152B]/15 bg-gradient-to-br from-[#FFF8EC] via-white to-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#54152B] text-[#FFF8EC]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#241017]">
                AI Financial Insights
              </h2>
              <p className="text-[11px] text-[#6E5660]">
                Mock intelligence preview (Phase 3 Gemini ready)
              </p>
            </div>
          </div>
          <Badge variant="burgundySoft">Mock AI</Badge>
        </div>

        <div className="mt-4 space-y-2.5">
          {insights.map((insight) => (
            <div
              key={insight.id}
              className="rounded-xl border border-[#54152B]/10 bg-white p-3 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#54152B]">
                  {insight.title}
                </p>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A1F3D]">
                  {insight.tag}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#6E5660]">
                {insight.detail}
              </p>
            </div>
          ))}
        </div>

        <Link
          to="/ai-assistant"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#54152B] transition hover:text-[#7A1F3D]"
        >
          <span>Ask AI Financial Assistant</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#241017]">
              Top Monthly Budgets
            </h2>
            <p className="text-[11px] text-[#6E5660]">
              Spending progress vs. monthly caps
            </p>
          </div>
          <Link
            to="/budgets"
            className="text-xs font-semibold text-[#7A1F3D] hover:underline"
          >
            Manage
          </Link>
        </div>

        <div className="mt-4 space-y-3.5">
          {budgetProgress.map((item) => {
            const barColor =
              item.status === 'exceeded'
                ? '#B91C1C'
                : item.status === 'warning'
                  ? '#D48A3B'
                  : '#54152B';
            return (
              <div key={item.id}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#241017]">
                    {item.category}
                  </span>
                  <span className="text-[#6E5660]">
                    <strong className="text-[#241017]">
                      {formatMoney(item.spent)}
                    </strong>{' '}
                    / {formatMoney(item.amount)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#FFF8EC]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, item.percentage)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
          {budgetProgress.length === 0 && (
            <p className="text-xs text-[#6E5660]">
              No budgets for the current month yet.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
