import {
  Calendar,
  Edit3,
  Plus,
  Receipt,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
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
import { useFinance } from '../../context/FinanceContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '../../data/mockFinancialData';
import { useFormatters } from '../../hooks/useFormatters';
import {
  buildCategoryBreakdown,
  buildMonthlyCashflowSeries,
} from '../../utils/reportCalculations';
import { formatCompactCurrency, formatINR } from '../../utils/formatters';
import Badge from '../ui/Badge';
import Card from '../ui/Card';
import ConfirmDialog from '../ui/ConfirmDialog';
import EmptyState from '../ui/EmptyState';
import StatCard from '../ui/StatCard';
import TransactionFormModal from './TransactionFormModal';

/**
 * Shared ledger view powering dedicated Income and Expenses pages
 * with CRUD, category breakdown, date filtering, and Recharts analytics.
 */
export default function CategoryLedgerView({ type }) {
  const isIncome = type === 'income';
  const {
    transactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    isTransactionsLoading,
    transactionsError,
    refreshTransactions,
  } = useFinance();
  const { formatDisplayDate } = useFormatters();
  const formatMoney = formatINR;
  const formatCompactMoney = (amount) => formatCompactCurrency(amount, 'INR');

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState('ALL');
  const [cutoffDate, setCutoffDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const typeEntries = useMemo(
    () => transactions.filter((txn) => txn.type === type),
    [transactions, type],
  );

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return typeEntries.filter((txn) => {
      const matchesCat =
        categoryFilter === 'ALL' || txn.category === categoryFilter;
      const matchesQuery =
        !query ||
        (txn.description || '').toLowerCase().includes(query) ||
        (txn.category || '').toLowerCase().includes(query) ||
        txn.id.toLowerCase().includes(query);
      const matchesDate = !cutoffDate || txn.date >= cutoffDate;
      return matchesCat && matchesQuery && matchesDate;
    });
  }, [typeEntries, categoryFilter, searchQuery, cutoffDate]);

  const totalAmount = useMemo(
    () => typeEntries.reduce((sum, item) => sum + Math.abs(item.amount), 0),
    [typeEntries],
  );
  const filteredTotalAmount = useMemo(
    () =>
      filteredEntries.reduce((sum, item) => sum + Math.abs(item.amount), 0),
    [filteredEntries],
  );

  const monthlySeries = useMemo(
    () => buildMonthlyCashflowSeries(filteredEntries),
    [filteredEntries],
  );

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(filteredEntries, type),
    [filteredEntries, type],
  );

  const latestMonthAmount =
    monthlySeries[monthlySeries.length - 1]?.[isIncome ? 'income' : 'expenses'] || 0;
  const averageEntry =
    filteredEntries.length > 0
      ? filteredTotalAmount / filteredEntries.length
      : 0;
  const topCategory = categoryBreakdown[0];
  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...(isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
          ...typeEntries.map((item) => item.category).filter(Boolean),
        ]),
      ),
    [isIncome, typeEntries],
  );

  async function handleSave(formData) {
    if (editingItem) {
      await updateTransaction(editingItem.id, formData);
    } else {
      await addTransaction(formData);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteTransaction(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          `Unable to delete this ${type} record. Please try again.`,
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (isTransactionsLoading && transactions.length === 0) {
    return (
      <div className="animate-fade-slide-up">
        <Card>
          <p role="status" className="py-8 text-center text-sm text-[#6E5660]">
            Loading {type} records...
          </p>
        </Card>
      </div>
    );
  }

  if (transactionsError && transactions.length === 0) {
    return (
      <div className="animate-fade-slide-up">
        <Card>
          <div role="alert" className="space-y-3 text-center">
            <p className="text-sm text-rose-700">{transactionsError}</p>
            <button
              type="button"
              onClick={() => void refreshTransactions()}
              className="text-xs font-semibold text-[#7A1F3D] hover:underline"
            >
              Retry
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#241017]">
            {isIncome ? 'Income Streams & Inflows' : 'Expense Tracking & Outflows'}
          </h2>
          <p className="text-xs text-[#6E5660]">
            Manage recorded {isIncome ? 'income' : 'expense'} entries, analyze monthly trends, and filter by category.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#54152B] px-4 py-2.5 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
        >
          <Plus className="h-4 w-4" />
          <span>{isIncome ? 'Add Income' : 'Add Expense'}</span>
        </button>
      </div>

      {transactionsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{transactionsError}</span>
          <button
            type="button"
            onClick={() => void refreshTransactions()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {isTransactionsLoading && (
        <p role="status" className="text-xs text-[#6E5660]">
          Refreshing transactions...
        </p>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={isIncome ? 'Total Income' : 'Total Expenses'}
          amount={totalAmount}
          subtitle={`${typeEntries.length} recorded entries`}
          icon={isIncome ? TrendingUp : Receipt}
          highlight
        />
        <StatCard
          title="Latest Month Total"
          amount={latestMonthAmount}
          subtitle={
            monthlySeries[monthlySeries.length - 1]?.month || 'Current period'
          }
          icon={Calendar}
        />
        <StatCard
          title={topCategory ? `Top: ${topCategory.category}` : 'Average Entry'}
          amount={topCategory ? topCategory.amount : averageEntry}
          subtitle={
            topCategory
              ? `${topCategory.percentage}% of filtered ${type}`
              : 'Across matching records'
          }
          icon={isIncome ? TrendingUp : Receipt}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h3 className="text-sm font-bold text-[#241017]">
            Monthly {isIncome ? 'Income' : 'Expense'} Trend
          </h3>
          <p className="mt-0.5 text-xs text-[#6E5660]">
            Month-over-month totals based on current filters
          </p>

          <div className="mt-4 h-64 w-full min-w-0">
            {monthlySeries.length === 0 ? (
              <EmptyState
                title="No chart data"
                description="Adjust filters or add an entry to view monthly trends."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlySeries}
                  margin={{ top: 10, right: 8, left: -4, bottom: 0 }}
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
                    formatter={(val) => [
                      formatMoney(val),
                      isIncome ? 'Income' : 'Expenses',
                    ]}
                    contentStyle={{
                      backgroundColor: '#54152B',
                      border: 'none',
                      borderRadius: '12px',
                      color: '#FFF8EC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey={isIncome ? 'income' : 'expenses'}
                    fill={isIncome ? '#54152B' : '#7A1F3D'}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-bold text-[#241017]">
            Category Breakdown
          </h3>
          <p className="mt-0.5 text-xs text-[#6E5660]">
            Share across {isIncome ? 'income sources' : 'expense categories'}
          </p>

          {categoryBreakdown.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#6E5660]">
              No matching records.
            </p>
          ) : (
            <>
              <div className="mt-3 h-44 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={68}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatMoney(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-2">
                {categoryBreakdown.slice(0, 5).map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-medium text-[#241017]">
                        {item.category}
                      </span>
                    </span>
                    <span className="font-semibold text-[#54152B]">
                      {formatMoney(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Filters & Table */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E5660]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={`Search ${type}...`}
                className="w-48 rounded-xl border border-[#54152B]/15 bg-[#FFF8EC]/60 py-1.5 pr-3 pl-8 text-xs text-[#241017] focus:border-[#7A1F3D] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-[#54152B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#54152B] focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={dateRange}
              onChange={(event) => {
                const nextRange = event.target.value;
                setDateRange(nextRange);
                if (nextRange === 'ALL') {
                  setCutoffDate('');
                  return;
                }
                const cutoff = new Date();
                cutoff.setDate(
                  cutoff.getDate() - (nextRange === 'LAST_30' ? 30 : 90),
                );
                setCutoffDate(cutoff.toISOString().slice(0, 10));
              }}
              aria-label="Filter by date range"
              className="rounded-xl border border-[#54152B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#54152B] focus:outline-none"
            >
              <option value="ALL">All Dates</option>
              <option value="LAST_30">Last 30 days</option>
              <option value="LAST_90">Last 90 days</option>
            </select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          {filteredEntries.length === 0 ? (
            <EmptyState
              icon={isIncome ? TrendingUp : Receipt}
              title={`No ${type} records match your filters`}
              description="Try clearing filters or add a new entry."
            />
          ) : (
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#54152B]/10 text-[11px] font-semibold uppercase tracking-wider text-[#6E5660]">
                  <th className="pb-3 pl-1">Description</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Method</th>
                  <th className="pb-3 text-right">Amount</th>
                  <th className="pr-1 pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#54152B]/8">
                {filteredEntries.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FFF8EC]/60">
                    <td className="py-3.5 pl-1 font-semibold text-[#241017]">
                      {item.description}
                    </td>
                    <td className="py-3.5">
                      <Badge variant="neutral">{item.category}</Badge>
                    </td>
                    <td className="py-3.5 text-xs text-[#6E5660]">
                      {formatDisplayDate(item.date)}
                    </td>
                    <td className="py-3.5 text-xs text-[#6E5660]">
                      {item.paymentMethod || '—'}
                    </td>
                    <td
                      className={`py-3.5 text-right font-bold tabular-nums ${
                        isIncome ? 'text-emerald-700' : 'text-[#54152B]'
                      }`}
                    >
                      {formatMoney(item.amount)}
                    </td>
                    <td className="py-3.5 pr-1 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${item.description}`}
                          className="rounded-lg p-1.5 text-[#54152B] transition hover:bg-[#FFF8EC]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.description}`}
                          className="rounded-lg p-1.5 text-rose-700 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <TransactionFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleSave}
        initialTransaction={editingItem}
        lockedType={type}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        onConfirm={handleDelete}
        title={`Delete ${isIncome ? 'Income' : 'Expense'} Entry`}
        message={`Are you sure you want to permanently remove "${deleteTarget?.description}" (${formatMoney(deleteTarget?.amount || 0)}) from your actual records?`}
        confirmLabel="Delete Entry"
        confirmDisabled={isDeleting}
      >
        {deleteError && (
          <p role="alert" className="text-sm text-rose-700">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
