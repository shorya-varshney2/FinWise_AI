import { ArrowRight, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFormatters } from '../../hooks/useFormatters';
import { computePlanMetrics } from '../../utils/planCalculations';
import Badge from '../ui/Badge';
import Card from '../ui/Card';

/**
 * Displays the Monthly Financial Overview comparing latest actuals
 * alongside an isolated preview of the currently active financial plan.
 */
export default function MonthlyOverviewCard({ metrics, activePlan }) {
  const { formatMoney } = useFormatters();
  const latestMonth = metrics?.latestMonth || {
    month: 'Dec',
    income: 0,
    expenses: 0,
    savings: 0,
  };
  const priorMonth = metrics?.priorMonth || latestMonth;
  const planMetrics = activePlan ? computePlanMetrics(activePlan) : null;

  return (
    <Card className="flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#241017] sm:text-lg">
              Monthly Financial Overview
            </h2>
            <p className="mt-0.5 text-xs text-[#6E5660]">
              Recorded cash flow vs. active hypothetical plan target
            </p>
          </div>
          <Badge variant="neutral">{priorMonth.month} & {latestMonth.month}</Badge>
        </div>

        {/* Recorded Monthly Actuals */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/65 p-3.5">
          <div>
            <p className="text-[11px] font-semibold text-[#6E5660]">
              {priorMonth.month} Income
            </p>
            <p className="mt-1 text-sm font-bold text-[#241017]">
              {formatMoney(priorMonth.income)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E5660]">
              {priorMonth.month} Spend
            </p>
            <p className="mt-1 text-sm font-bold text-[#7A1F3D]">
              {formatMoney(priorMonth.expenses)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E5660]">
              {priorMonth.month} Saved
            </p>
            <p className="mt-1 text-sm font-bold text-emerald-700">
              {formatMoney(priorMonth.savings)}
            </p>
          </div>
        </div>

        {/* Isolated Active Plan Snapshot */}
        {activePlan && planMetrics && (
          <div className="mt-4 rounded-xl border border-[#54152B]/15 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#54152B]">
                <Layers className="h-3.5 w-3.5" />
                <span>Active Plan: {activePlan.name}</span>
              </span>
              <Badge variant="burgundySoft">
                {planMetrics.savingsPercentage}% Target Savings
              </Badge>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <p className="text-[#6E5660]">Planned Income</p>
                <p className="mt-0.5 font-bold text-[#241017]">
                  {formatMoney(planMetrics.monthlyIncome)}
                </p>
              </div>
              <div>
                <p className="text-[#6E5660]">Planned Expenses</p>
                <p className="mt-0.5 font-bold text-[#241017]">
                  {formatMoney(planMetrics.totalExpenses)}
                </p>
              </div>
              <div>
                <p className="text-[#6E5660]">Planned Savings</p>
                <p className="mt-0.5 font-bold text-emerald-700">
                  {formatMoney(planMetrics.monthlySavings)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#54152B]/8 pt-3 text-xs">
        <span className="text-[#6E5660]">
          Hypothetical plans never alter actual transaction records.
        </span>
        <Link
          to="/plans"
          className="inline-flex shrink-0 items-center gap-1 font-bold text-[#54152B] hover:text-[#7A1F3D]"
        >
          <span>Manage Plans</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  );
}
