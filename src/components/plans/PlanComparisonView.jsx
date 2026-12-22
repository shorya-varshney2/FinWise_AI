import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFormatters } from '../../hooks/useFormatters';
import { computePlanMetrics } from '../../utils/planCalculations';
import Badge from '../ui/Badge';
import Card from '../ui/Card';

const PLAN_SERIES_COLORS = ['#54152B', '#7A1F3D', '#D48A3B', '#3B7A57'];

/**
 * Multi-plan comparison matrix and interactive Recharts chart comparing:
 * Monthly Income, Total Expenses, Monthly Savings, Savings Percentage, EMI, and Available Balance.
 */
export default function PlanComparisonView({ plans = [] }) {
  const { formatMoney, formatCompactMoney } = useFormatters();
  const [selectedIds, setSelectedIds] = useState(() =>
    plans.slice(0, 3).map((plan) => plan.id),
  );

  const selectedPlans = useMemo(
    () => plans.filter((plan) => selectedIds.includes(plan.id)),
    [plans, selectedIds],
  );

  function togglePlan(id) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // Keep at least 2 plans selected for comparison
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  }

  const enrichedPlans = useMemo(
    () =>
      selectedPlans.map((plan) => ({
        ...plan,
        metrics: computePlanMetrics(plan),
      })),
    [selectedPlans],
  );

  const chartSeries = useMemo(() => {
    const metricRows = [
      { metric: 'Income', key: 'monthlyIncome' },
      { metric: 'Expenses', key: 'totalExpenses' },
      { metric: 'Savings', key: 'monthlySavings' },
      { metric: 'EMI', key: 'emi' },
      { metric: 'Avail. Bal.', key: 'availableBalance' },
    ];

    return metricRows.map((row) => {
      const point = { metric: row.metric };
      for (const plan of enrichedPlans) {
        point[plan.id] = plan.metrics[row.key];
      }
      return point;
    });
  }, [enrichedPlans]);

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#241017]">
              Select Plans to Compare (2–4 Plans)
            </h2>
            <p className="text-xs text-[#6E5660]">
              Toggle plans below to inspect side-by-side cash flow, EMI burden, and savings capacity.
            </p>
          </div>
          <Badge variant="burgundySoft">
            {enrichedPlans.length} Plans Selected
          </Badge>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {plans.map((plan) => {
            const checked = selectedIds.includes(plan.id);
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => togglePlan(plan.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  checked
                    ? 'border-[#54152B] bg-[#54152B] text-[#FFF8EC]'
                    : 'border-[#54152B]/15 bg-[#FFF8EC]/60 text-[#54152B] hover:bg-[#FFF8EC]'
                }`}
              >
                {plan.name}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Comparison Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {enrichedPlans.map((plan, index) => (
          <Card
            key={plan.id}
            className="border-t-4"
            style={{
              borderTopColor:
                PLAN_SERIES_COLORS[index % PLAN_SERIES_COLORS.length],
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-bold text-[#241017]">
                {plan.name}
              </h3>
              <Badge variant="brand">{plan.metrics.savingsPercentage}%</Badge>
            </div>
            <p className="mt-1 text-xs text-[#6E5660]">{plan.description}</p>

            <dl className="mt-4 space-y-2.5 border-t border-[#54152B]/10 pt-3.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#6E5660]">Monthly Income</dt>
                <dd className="font-bold text-[#241017]">
                  {formatMoney(plan.metrics.monthlyIncome)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E5660]">Total Expenses</dt>
                <dd className="font-bold text-[#7A1F3D]">
                  {formatMoney(plan.metrics.totalExpenses)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E5660]">Monthly Savings</dt>
                <dd className="font-bold text-emerald-700">
                  {formatMoney(plan.metrics.monthlySavings)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E5660]">Savings Percentage</dt>
                <dd className="font-bold text-[#54152B]">
                  {plan.metrics.savingsPercentage}%
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E5660]">EMI</dt>
                <dd className="font-bold text-[#241017]">
                  {formatMoney(plan.metrics.emi)} ({plan.metrics.debtToIncomeRatio}%)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E5660]">Available Balance</dt>
                <dd className="font-bold text-[#241017]">
                  {formatMoney(plan.metrics.availableBalance)}
                </dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      {/* Grouped Comparison Chart */}
      <Card>
        <h3 className="text-base font-bold text-[#241017]">
          Interactive Metric Comparison Chart
        </h3>
        <p className="mt-0.5 text-xs text-[#6E5660]">
          Visual comparison of Monthly Income, Total Expenses, Monthly Savings, EMI, and Available Balance
        </p>

        <div className="mt-4 h-80 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartSeries}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(84, 21, 43, 0.08)"
              />
              <XAxis
                dataKey="metric"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6E5660', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6E5660', fontSize: 12 }}
                tickFormatter={formatCompactMoney}
              />
              <Tooltip
                formatter={(val) => formatMoney(val)}
                contentStyle={{
                  backgroundColor: '#54152B',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#FFF8EC',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {enrichedPlans.map((plan, idx) => (
                <Bar
                  key={plan.id}
                  dataKey={plan.id}
                  name={plan.name}
                  fill={PLAN_SERIES_COLORS[idx % PLAN_SERIES_COLORS.length]}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
