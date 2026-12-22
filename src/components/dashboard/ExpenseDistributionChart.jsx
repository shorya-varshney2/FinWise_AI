import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useFormatters } from '../../hooks/useFormatters';
import Card from '../ui/Card';

function DistributionTooltip({ active, payload, formatMoney }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#54152B] px-3 py-2 text-xs text-[#FFF8EC] shadow-lg">
      <p className="font-bold text-[#F5C6AA]">{item.category}</p>
      <p className="mt-0.5 font-semibold text-white">
        {formatMoney(item.amount)} ({item.percentage}%)
      </p>
    </div>
  );
}

/**
 * Donut chart visualizing actual expense distribution by category.
 */
export default function ExpenseDistributionChart({ data = [] }) {
  const { formatMoney } = useFormatters();
  const topCategories = data.slice(0, 6);

  return (
    <Card className="flex flex-col justify-between">
      <div>
        <h2 className="text-base font-bold text-[#241017] sm:text-lg">
          Expense Distribution
        </h2>
        <p className="mt-0.5 text-xs text-[#6E5660]">
          Category breakdown across recorded outflows
        </p>
      </div>

      {topCategories.length === 0 ? (
        <p className="py-12 text-center text-xs text-[#6E5660]">
          No expense records available yet.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={topCategories}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {topCategories.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={<DistributionTooltip formatMoney={formatMoney} />}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5">
            {topCategories.map((item) => (
              <div
                key={item.category}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-[#241017]">
                    {item.category}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-[#54152B] tabular-nums">
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
