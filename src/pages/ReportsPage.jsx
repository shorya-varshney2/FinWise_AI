import {
  Download,
  FileSpreadsheet,
  Printer,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { useSettings } from '../context/SettingsContext';
import { useFormatters } from '../hooks/useFormatters';
import {
  buildCategoryBreakdown,
  buildWeeklyReportSeries,
} from '../utils/reportCalculations';

const REPORT_TABS = [
  { id: 'weekly', label: 'Weekly Reports' },
  { id: 'monthly', label: 'Monthly Reports' },
  { id: 'income', label: 'Income Reports' },
  { id: 'expense', label: 'Expense Reports' },
  { id: 'savings', label: 'Savings Reports' },
  { id: 'categories', label: 'Category-wise Analytics' },
];

/**
 * Reports module providing Weekly, Monthly, Income, Expense, Savings,
 * and Category-wise Analytics views with print/PDF and CSV export UI.
 */
export default function ReportsPage() {
  const { user } = useAuth();
  const { transactions, metrics } = useFinance();
  const { userProfile } = useSettings();
  const { formatMoney, formatCompactMoney, formatDisplayDate, currency } =
    useFormatters();
  const [activeTab, setActiveTab] = useState('monthly');

  const weeklySeries = useMemo(
    () => buildWeeklyReportSeries(transactions),
    [transactions],
  );
  const monthlySeries = metrics.monthlyCashflowSeries || [];
  const expenseCategories = useMemo(
    () => buildCategoryBreakdown(transactions, 'expense'),
    [transactions],
  );
  const incomeCategories = useMemo(
    () => buildCategoryBreakdown(transactions, 'income'),
    [transactions],
  );

  function handleExportCsv() {
    const header = ['ID', 'Date', 'Type', 'Category', 'Description', 'Amount'];
    const rows = transactions.map((txn) => [
      txn.id,
      formatDisplayDate(txn.date),
      txn.type,
      txn.category,
      `"${txn.description.replace(/"/g, '""')}"`,
      txn.amount,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finwise-report-${activeTab}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h2 className="text-lg font-bold text-[#241017]">
            Financial Reports & Analytics
          </h2>
          <p className="text-xs text-[#6E5660]">
            Structured weekly, monthly, income, expense, savings, and category statements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-[#54152B]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#54152B] transition hover:bg-[#FFF8EC]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#54152B] px-4 py-2 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
          >
            <Printer className="h-4 w-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              activeTab === tab.id
                ? 'border-[#54152B] bg-[#54152B] text-[#FFF8EC]'
                : 'border-[#54152B]/12 bg-white text-[#54152B] hover:bg-[#FFF8EC]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Executive Statement Banner */}
      <Card className="border-[#54152B]/15 bg-gradient-to-r from-[#54152B] to-[#7A1F3D] text-[#FFF8EC]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#F5C6AA]">
              FinWise AI Executive Report ·{' '}
              {REPORT_TABS.find((t) => t.id === activeTab)?.label}
            </p>
            <h3 className="mt-1 text-xl font-bold text-white">
              {user.name} — {userProfile.city}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Badge className="border-white/20 bg-white/15 text-[#FFF8EC]">
              <Download className="h-3 w-3" />
              <span>Currency: {currency}</span>
            </Badge>
            <Badge className="border-white/20 bg-white/15 text-[#FFF8EC]">
              Generated: {formatDisplayDate('2026-12-01')}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard
          title="Total Income"
          amount={metrics.totalIncome}
          subtitle="Recorded inflows"
          icon={TrendingUp}
        />
        <StatCard
          title="Total Expenses"
          amount={metrics.totalExpenses}
          subtitle="Recorded outflows"
          icon={TrendingUp}
        />
        <StatCard
          title="Net Available Surplus"
          amount={metrics.availableBalance}
          subtitle="Income minus expenses"
          icon={TrendingUp}
        />
        <StatCard
          title="Savings Rate"
          formattedValue={`${metrics.savingsPercentage}%`}
          subtitle="Cumulative net ratio"
          icon={TrendingUp}
        />
      </div>

      {/* Report Body */}
      {activeTab === 'weekly' && (
        <Card>
          <h3 className="text-base font-bold text-[#241017]">
            Weekly Cash-Flow Breakdown
          </h3>
          <p className="mt-0.5 text-xs text-[#6E5660]">
            Week-by-week income vs. expenses across recent billing cycles
          </p>
          <div className="mt-4 h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySeries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis
                  tickFormatter={formatCompactMoney}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip formatter={(val) => formatMoney(val)} />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#54152B"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#D9826C"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {(activeTab === 'monthly' ||
        activeTab === 'income' ||
        activeTab === 'expense' ||
        activeTab === 'savings') && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <h3 className="text-base font-bold text-[#241017]">
              {REPORT_TABS.find((t) => t.id === activeTab)?.label} — Trend
            </h3>
            <div className="mt-4 h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis
                    tickFormatter={formatCompactMoney}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip formatter={(val) => formatMoney(val)} />
                  {(activeTab === 'monthly' || activeTab === 'income') && (
                    <Area
                      type="monotone"
                      dataKey="income"
                      name="Income"
                      stroke="#54152B"
                      fill="#54152B"
                      fillOpacity={0.18}
                      strokeWidth={2.5}
                    />
                  )}
                  {(activeTab === 'monthly' || activeTab === 'expense') && (
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#D9826C"
                      fill="#D9826C"
                      fillOpacity={0.22}
                      strokeWidth={2.5}
                    />
                  )}
                  {(activeTab === 'monthly' || activeTab === 'savings') && (
                    <Area
                      type="monotone"
                      dataKey="savings"
                      name="Net Savings"
                      stroke="#3B7A57"
                      fill="#3B7A57"
                      fillOpacity={0.18}
                      strokeWidth={2.5}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <h3 className="text-base font-bold text-[#241017]">
              Monthly Statement Table
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#54152B]/10 text-[10px] font-bold uppercase text-[#6E5660]">
                    <th className="pb-2">Month</th>
                    <th className="pb-2 text-right">Income</th>
                    <th className="pb-2 text-right">Expense</th>
                    <th className="pb-2 text-right">Saved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#54152B]/8">
                  {monthlySeries.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2 font-semibold text-[#241017]">
                        {row.month}
                      </td>
                      <td className="py-2 text-right text-emerald-700">
                        {formatMoney(row.income)}
                      </td>
                      <td className="py-2 text-right text-[#7A1F3D]">
                        {formatMoney(row.expenses)}
                      </td>
                      <td className="py-2 text-right font-bold text-[#54152B]">
                        {formatMoney(row.savings)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <h3 className="text-base font-bold text-[#241017]">
              Expense Category Analytics
            </h3>
            <div className="mt-4 h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseCategories}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                  >
                    {expenseCategories.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatMoney(val)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {expenseCategories.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2 font-medium text-[#241017]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.category}
                  </span>
                  <span className="font-bold text-[#54152B]">
                    {formatMoney(item.amount)} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="text-base font-bold text-[#241017]">
              Income Source Analytics
            </h3>
            <div className="mt-4 h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={incomeCategories}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                  >
                    {incomeCategories.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatMoney(val)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {incomeCategories.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2 font-medium text-[#241017]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.category}
                  </span>
                  <span className="font-bold text-emerald-700">
                    {formatMoney(item.amount)} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
