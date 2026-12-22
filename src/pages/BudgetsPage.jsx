import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  PieChart,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import BudgetFormModal from '../components/budgets/BudgetFormModal';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import StatCard from '../components/ui/StatCard';
import { useFinance } from '../context/FinanceContext';
import { formatINR } from '../utils/formatters';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Budget Management page with Monthly Budget overview, category-wise budgets,
 * real-time spending progress, warnings, and full CRUD.
 */
export default function BudgetsPage() {
  const {
    budgets,
    addBudget,
    updateBudget,
    deleteBudget,
    isBudgetsLoading,
    budgetsError,
    refreshBudgets,
  } = useFinance();
  const formatMoney = formatINR;

  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date().getMonth() + 1,
  );
  const [selectedYear, setSelectedYear] = useState(
    () => new Date().getFullYear(),
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const allBudgets = budgets;
  const budgetList = useMemo(
    () =>
      allBudgets.filter(
        (budget) =>
          budget.month === selectedMonth && budget.year === selectedYear,
      ),
    [allBudgets, selectedMonth, selectedYear],
  );
  const availableYears = useMemo(
    () =>
      [...new Set([...allBudgets.map((budget) => budget.year), selectedYear])]
        .filter(Number.isInteger)
        .sort((left, right) => right - left),
    [allBudgets, selectedYear],
  );

  const totals = useMemo(() => {
    const totalLimit = budgetList.reduce((sum, budget) => sum + budget.amount, 0);
    const totalSpent = budgetList.reduce((sum, budget) => sum + budget.spent, 0);
    const remaining = budgetList.reduce(
      (sum, budget) => sum + budget.remaining,
      0,
    );
    const warningsCount = budgetList.filter(
      (budget) => budget.percentage >= 75,
    ).length;
    const utilization =
      totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
    return {
      totalLimit,
      totalSpent,
      remaining,
      warningsCount,
      utilization,
    };
  }, [budgetList]);

  async function handleSave(formData) {
    if (editingBudget) {
      await updateBudget(editingBudget.id, formData);
    } else {
      await addBudget(formData);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteBudget(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          'Unable to delete this budget. Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#241017]">
            Monthly & Category Budgets
          </h2>
          <p className="text-xs text-[#6E5660]">
            Track actual category expenses for {MONTH_NAMES[selectedMonth - 1]} {selectedYear}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingBudget(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#54152B] px-4 py-2.5 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Budget</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#54152B]">
          Month
          <select
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(Number(event.target.value))}
            aria-label="Filter budgets by month"
            className="rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-xs text-[#241017] focus:outline-none"
          >
            {MONTH_NAMES.map((month, index) => (
              <option key={month} value={index + 1}>
                {month}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#54152B]">
          Year
          <select
            value={selectedYear}
            onChange={(event) => setSelectedYear(Number(event.target.value))}
            aria-label="Filter budgets by year"
            className="rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-xs text-[#241017] focus:outline-none"
          >
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Monthly Budget"
          amount={totals.totalLimit}
          subtitle={`${budgetList.length} active categories`}
          icon={PieChart}
          highlight
        />
        <StatCard
          title="Month Spending Tracked"
          amount={totals.totalSpent}
          deltaLabel={`${totals.utilization}% used`}
          trend={totals.utilization > 85 ? 'up' : 'down'}
          isPositiveGood={false}
          subtitle="Across budgeted categories"
          icon={PieChart}
        />
        <StatCard
          title="Remaining Allowance"
          amount={Math.max(0, totals.remaining)}
          deltaLabel={
            totals.warningsCount > 0
              ? `${totals.warningsCount} Alerts`
              : 'All On Track'
          }
          trend={totals.warningsCount > 0 ? 'down' : 'up'}
          isPositiveGood
          subtitle={
            totals.remaining < 0
              ? `Exceeded by ${formatMoney(Math.abs(totals.remaining))}`
              : 'Safe spending cushion'
          }
          icon={AlertTriangle}
        />
      </div>

      {budgetsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{budgetsError}</span>
          <button
            type="button"
            onClick={() => void refreshBudgets()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {isBudgetsLoading && allBudgets.length > 0 && (
        <p role="status" className="text-xs text-[#6E5660]">
          Refreshing budgets...
        </p>
      )}

      {/* Warning Banner if any category >= 75% */}
      {totals.warningsCount > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">
              {totals.warningsCount} category budget
              {totals.warningsCount > 1 ? 's require' : ' requires'} attention
            </p>
            <p className="mt-0.5 text-amber-900/80">
              Categories exceeding 75% utilization are highlighted below so you can adjust discretionary spending early.
            </p>
          </div>
        </div>
      )}

      {/* Category Budget Cards */}
      {isBudgetsLoading && allBudgets.length === 0 ? (
        <Card>
          <p role="status" className="py-8 text-center text-sm text-[#6E5660]">
            Loading budgets...
          </p>
        </Card>
      ) : budgetList.length === 0 ? (
        <EmptyState
          icon={PieChart}
          title={
            budgetsError && allBudgets.length === 0
              ? 'Budgets unavailable'
              : 'No budgets for this month'
          }
          description={
            budgetsError && allBudgets.length === 0
              ? 'Retry loading your budgets or try again later.'
              : `Create a budget for ${MONTH_NAMES[selectedMonth - 1]} ${selectedYear} to monitor actual spending.`
          }
          action={
            budgetsError && allBudgets.length === 0 ? (
              <button
                type="button"
                onClick={() => void refreshBudgets()}
                className="text-xs font-semibold text-[#7A1F3D] hover:underline"
              >
                Retry
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {budgetList.map((budget) => {
            const isExceeded = budget.status === 'exceeded';
            const isWarning = budget.status === 'warning';
            const barColor = isExceeded
              ? '#B91C1C'
              : isWarning
                ? '#D48A3B'
                : '#54152B';
            const remaining = budget.remaining;

            return (
              <Card
                key={budget.id}
                className={
                  isExceeded
                    ? 'border-rose-300 ring-1 ring-rose-100'
                    : isWarning
                      ? 'border-amber-300'
                      : ''
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#241017]">
                        {budget.category}
                      </h3>
                      <Badge
                        variant={
                          isExceeded
                            ? 'danger'
                            : isWarning
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {isExceeded ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        <span>
                          {isExceeded
                            ? 'Over Budget'
                            : isWarning
                              ? 'Near Limit'
                              : 'On Track'}
                        </span>
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#6E5660]">
                      {MONTH_NAMES[budget.month - 1]} {budget.year}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBudget(budget);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${budget.category} budget`}
                      className="rounded-lg p-1.5 text-[#54152B] transition hover:bg-[#FFF8EC]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(budget)}
                      aria-label={`Delete ${budget.category} budget`}
                      className="rounded-lg p-1.5 text-rose-700 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <p className="text-lg font-bold text-[#241017]">
                    {formatMoney(budget.spent)}
                  </p>
                  <p className="text-xs font-medium text-[#6E5660]">
                    of {formatMoney(budget.amount)} ({budget.percentage}%)
                  </p>
                </div>

                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#FFF8EC]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, budget.percentage)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-[#6E5660]">Remaining</span>
                  <span
                    className={`font-semibold ${
                      remaining < 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {remaining >= 0
                      ? `${formatMoney(remaining)} left`
                      : `Over by ${formatMoney(Math.abs(remaining))}`}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <BudgetFormModal
          isOpen
          onClose={() => {
            setModalOpen(false);
            setEditingBudget(null);
          }}
          onSubmit={handleSave}
          initialBudget={editingBudget}
          defaultMonth={selectedMonth}
          defaultYear={selectedYear}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        onConfirm={handleDelete}
        title="Delete Budget"
        message={`Remove the "${deleteTarget?.category}" budget for ${deleteTarget ? `${MONTH_NAMES[deleteTarget.month - 1]} ${deleteTarget.year}` : ''}? Your actual transactions will not be deleted.`}
        confirmLabel="Delete Budget"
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
