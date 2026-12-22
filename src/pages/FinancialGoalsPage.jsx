import {
  Calendar,
  Edit3,
  PiggyBank,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import GoalContributionModal from '../components/goals/GoalContributionModal';
import GoalFormModal from '../components/goals/GoalFormModal';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StatCard from '../components/ui/StatCard';
import { useFinance } from '../context/FinanceContext';
import { useFormatters } from '../hooks/useFormatters';

function getMonthsRemaining(targetDateStr) {
  const target = new Date(targetDateStr);
  if (Number.isNaN(target.getTime())) return 1;
  const now = new Date();
  const diffMonths =
    (target.getFullYear() - now.getFullYear()) * 12 +
    (target.getMonth() - now.getMonth());
  return Math.max(1, diffMonths);
}

function getStatusVariant(status) {
  if (status === 'completed') return 'success';
  if (status === 'paused') return 'warning';
  return 'burgundySoft';
}

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Unable to save this goal. Please try again.'
  );
}

/**
 * Financial goals are persisted independently from income and expense records.
 */
export default function FinancialGoalsPage() {
  const {
    goals,
    isGoalsLoading,
    goalsError,
    refreshGoals,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeToGoal,
  } = useFinance();
  const { formatMoney, formatDisplayDate } = useFormatters();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [contributionGoal, setContributionGoal] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const summary = useMemo(() => {
    const totalTarget = goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
    const totalSaved = goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
    const overallPct =
      totalTarget > 0
        ? Math.min(100, Math.round((totalSaved / totalTarget) * 100))
        : 0;
    return {
      totalTarget,
      totalSaved,
      overallPct,
      activeCount: goals.filter((goal) => goal.status === 'active').length,
    };
  }, [goals]);

  const visibleGoals = useMemo(
    () =>
      statusFilter === 'all'
        ? goals
        : goals.filter((goal) => goal.status === statusFilter),
    [goals, statusFilter],
  );

  async function handleSave(formData) {
    if (editingGoal) {
      await updateGoal(editingGoal.id, formData);
    } else {
      await addGoal(formData);
    }
    setEditingGoal(null);
  }

  async function handleContribute(goalId, amount) {
    await contributeToGoal(goalId, amount);
    setContributionGoal(null);
  }

  async function handleDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteGoal(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#241017]">
            Financial Goals & Milestones
          </h2>
          <p className="text-xs text-[#6E5660]">
            Track goal balances, target dates, and contribution progress.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div>
            <label
              htmlFor="goal-status-filter"
              className="mb-1 block text-xs font-semibold text-[#54152B]"
            >
              Filter by status
            </label>
            <select
              id="goal-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2.5 text-xs font-semibold text-[#241017] focus:border-[#7A1F3D] focus:outline-none sm:min-w-40"
            >
              <option value="all">All goals</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingGoal(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#54152B] px-4 py-2.5 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
          >
            <Plus className="h-4 w-4" />
            <span>Create Goal</span>
          </button>
        </div>
      </div>

      {goalsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{goalsError}</span>
          <button
            type="button"
            onClick={() => void refreshGoals()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Saved Towards Goals"
          amount={summary.totalSaved}
          deltaLabel={`${summary.overallPct}% Funded`}
          trend="up"
          isPositiveGood
          subtitle={`${summary.activeCount} active milestones`}
          icon={PiggyBank}
          highlight
        />
        <StatCard
          title="Combined Target Corpus"
          amount={summary.totalTarget}
          subtitle="Across all financial goals"
          icon={Target}
        />
        <StatCard
          title="Remaining to Fund"
          amount={Math.max(0, summary.totalTarget - summary.totalSaved)}
          subtitle="Cumulative goal shortfall"
          icon={TrendingUp}
        />
      </div>

      {isGoalsLoading ? (
        <p role="status" className="py-8 text-center text-sm text-[#6E5660]">
          Loading financial goals...
        </p>
      ) : visibleGoals.length === 0 ? (
        <Card className="py-8 text-center">
          <Target className="mx-auto h-8 w-8 text-[#7A1F3D]" />
          <p className="mt-3 text-sm font-bold text-[#241017]">
            {goals.length === 0
              ? 'No financial goals yet'
              : `No ${statusFilter} goals`}
          </p>
          <p className="mt-1 text-xs text-[#6E5660]">
            {goals.length === 0
              ? 'Create a goal to start tracking savings milestones.'
              : 'Choose another status filter to view your goals.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visibleGoals.map((goal) => {
            const percentage = goal.completionPercentage;
            const remaining = goal.remainingAmount;
            const monthsLeft = getMonthsRemaining(goal.targetDate);
            const monthlyNeeded = Math.ceil(remaining / monthsLeft);

            return (
              <Card key={goal.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#241017]">
                        {goal.title}
                      </h3>
                      <Badge variant={getStatusVariant(goal.status)}>
                        {goal.status}
                      </Badge>
                    </div>
                    {goal.description && (
                      <p className="mt-1 text-xs text-[#6E5660]">
                        {goal.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[#6E5660]">
                      Target Date:{' '}
                      <strong className="text-[#54152B]">
                        {goal.targetDate
                          ? formatDisplayDate(goal.targetDate)
                          : 'Not set'}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoal(goal);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${goal.title}`}
                      className="rounded-lg p-1.5 text-[#54152B] transition hover:bg-[#FFF8EC]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('');
                        setDeleteTarget(goal);
                      }}
                      aria-label={`Delete ${goal.title}`}
                      className="rounded-lg p-1.5 text-rose-700 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <div>
                    <span className="text-xl font-bold text-[#54152B]">
                      {formatMoney(goal.currentAmount)}
                    </span>
                    <span className="ml-1.5 text-xs text-[#6E5660]">
                      saved of {formatMoney(goal.targetAmount)}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-[#241017]">
                    {percentage}%
                  </span>
                </div>

                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#FFF8EC]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#54152B] to-[#7A1F3D] transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-[#6E5660]">Remaining</span>
                  <span className="font-semibold text-[#54152B]">
                    {formatMoney(remaining)}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#54152B]/10 pt-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-[#6E5660]">
                    <Calendar className="h-3.5 w-3.5 text-[#7A1F3D]" />
                    <span>
                      {remaining === 0
                        ? 'Goal achieved!'
                        : `Need ~${formatMoney(monthlyNeeded)}/mo (${monthsLeft}m left)`}
                    </span>
                  </div>

                  {goal.status === 'active' && remaining > 0 && (
                    <button
                      type="button"
                      onClick={() => setContributionGoal(goal)}
                      className="rounded-xl bg-[#FFF8EC] px-3 py-1.5 text-xs font-bold text-[#54152B] ring-1 ring-[#54152B]/15 transition hover:bg-[#54152B] hover:text-[#FFF8EC]"
                    >
                      + Add Contribution
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <GoalFormModal
          isOpen
          onClose={() => {
            setModalOpen(false);
            setEditingGoal(null);
          }}
          onSubmit={handleSave}
          initialGoal={editingGoal}
        />
      )}

      {contributionGoal && (
        <GoalContributionModal
          isOpen
          onClose={() => setContributionGoal(null)}
          goal={contributionGoal}
          onContribute={handleContribute}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        onConfirm={handleDelete}
        title="Delete Financial Goal"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete Goal'}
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
