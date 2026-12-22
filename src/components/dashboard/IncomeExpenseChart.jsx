import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFormatters } from '../../hooks/useFormatters';
import Card from '../ui/Card';

function CashflowTooltip({ active, payload, label, formatMoney }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const incomePoint = payload.find((item) => item.dataKey === 'income');
  const expensePoint = payload.find((item) => item.dataKey === 'expenses');
  const income = incomePoint?.value ?? 0;
  const expenses = expensePoint?.value ?? 0;
  const net = income - expenses;

  return (
    <div className="rounded-xl border border-[#54152B]/15 bg-[#54152B] px-3.5 py-2.5 text-xs text-[#FFF8EC] shadow-xl">
      <p className="mb-1.5 font-bold tracking-wide text-[#F5C6AA]">{label}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-[#FFF8EC]/85">
            <span className="h-2 w-2 rounded-full bg-[#FFF8EC]" />
            Income
          </span>
          <span className="font-semibold text-white">
            {formatMoney(income)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-[#FFF8EC]/85">
            <span className="h-2 w-2 rounded-full bg-[#D9826C]" />
            Expenses
          </span>
          <span className="font-semibold text-white">
            {formatMoney(expenses)}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-5 border-t border-white/15 pt-1.5">
          <span className="text-[#F5C6AA]">Net Saved</span>
          <span className="font-bold text-emerald-300">
            {formatMoney(net, { showSign: true })}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive Recharts chart comparing monthly income vs. expenses in configured currency.
 */
export default function IncomeExpenseChart({ data = [] }) {
  const { formatMoney, formatCompactMoney } = useFormatters();
  const [timeframe, setTimeframe] = useState('ALL');
  const [chartType, setChartType] = useState('bar');

  const visibleData = useMemo(() => {
    if (timeframe === '3M') {
      return data.slice(-3);
    }
    return data;
  }, [data, timeframe]);

  return (
    <Card className="flex flex-col justify-between">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#241017] sm:text-lg">
            Income vs. Expenses
          </h2>
          <p className="mt-0.5 text-xs text-[#6E5660]">
            Monthly cash-flow trends from recorded transactions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#54152B]/12 bg-[#FFF8EC] p-0.5 text-xs font-semibold">
            {['bar', 'area'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setChartType(type)}
                className={`rounded-lg px-2.5 py-1 capitalize transition ${
                  chartType === type
                    ? 'bg-[#54152B] text-[#FFF8EC] shadow-2xs'
                    : 'text-[#6E5660] hover:text-[#54152B]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-[#54152B]/12 bg-[#FFF8EC] p-0.5 text-xs font-semibold">
            {['3M', 'ALL'].map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setTimeframe(period)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  timeframe === period
                    ? 'bg-[#7A1F3D] text-[#FFF8EC] shadow-2xs'
                    : 'text-[#6E5660] hover:text-[#54152B]'
                }`}
              >
                {period === 'ALL' ? '6M+' : period}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-5 text-xs font-medium text-[#6E5660]">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#54152B]" />
          Income
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D9826C]" />
          Expenses
        </span>
      </div>

      <div className="mt-4 h-72 w-full min-w-0 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart
              data={visibleData}
              margin={{ top: 10, right: 8, left: -4, bottom: 0 }}
              barGap={6}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(84, 21, 43, 0.08)"
              />
              <XAxis
                dataKey="month"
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
                content={<CashflowTooltip formatMoney={formatMoney} />}
                cursor={{ fill: 'rgba(84, 21, 43, 0.04)' }}
              />
              <Bar
                dataKey="income"
                name="Income"
                fill="#54152B"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="expenses"
                name="Expenses"
                fill="#D9826C"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          ) : (
            <AreaChart
              data={visibleData}
              margin={{ top: 10, right: 8, left: -4, bottom: 0 }}
            >
              <defs>
                <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#54152B" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#54152B" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D9826C" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#D9826C" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(84, 21, 43, 0.08)"
              />
              <XAxis
                dataKey="month"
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
                content={<CashflowTooltip formatMoney={formatMoney} />}
              />
              <Area
                type="monotone"
                dataKey="income"
                name="Income"
                stroke="#54152B"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#incomeGrad)"
              />
              <Area
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke="#D9826C"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#expenseGrad)"
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
