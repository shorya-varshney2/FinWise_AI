import {
  BookmarkCheck,
  CheckCircle2,
  Copy,
  Edit3,
  MoreHorizontal,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFormatters } from '../../hooks/useFormatters';
import {
  computePlanMetrics,
  getModifiedPlanFields,
  isPlanFieldModified,
  PLAN_FIELD_LABELS,
} from '../../utils/planCalculations';
import Badge from '../ui/Badge';
import Card from '../ui/Card';

const EDITABLE_NUMERIC_KEYS = [
  'monthlyIncome',
  'rent',
  'fixedExpenses',
  'variableExpenses',
  'emi',
  'investments',
  'savings',
  'emergencyFund',
];

/**
 * Detailed breakdown & live assumption editor for the selected financial plan,
 * supporting per-field reset, full plan baseline reset, baseline saving, and settings menu.
 */
export default function PlanDetailsPanel({
  plan,
  isActive,
  onSetActive,
  onEditModal,
  onDuplicate,
  onUpdateField,
  onSaveBaseline,
  onRequestResetField,
  onRequestResetAll,
  onRequestDelete,
}) {
  const { formatMoney, formatCompactMoney, formatDisplayDate } =
    useFormatters();
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [baselineNotice, setBaselineNotice] = useState('');

  if (!plan) return null;

  const metrics = computePlanMetrics(plan);
  const modifiedFields = getModifiedPlanFields(plan);

  const chartData = [
    { name: 'Income', amount: metrics.monthlyIncome },
    { name: 'Rent', amount: metrics.rent },
    { name: 'Fixed', amount: metrics.fixedExpenses },
    { name: 'Variable', amount: metrics.variableExpenses },
    { name: 'EMI', amount: metrics.emi },
    { name: 'Invest', amount: metrics.investments },
    { name: 'Savings', amount: metrics.monthlySavings },
  ];

  function handleSaveBaselineClick() {
    onSaveBaseline(plan.id);
    setBaselineNotice('Baseline snapshot updated.');
    window.setTimeout(() => setBaselineNotice(''), 2500);
  }

  return (
    <Card className="space-y-6">
      {/* Plan Header & Actions */}
      <div className="flex flex-col gap-4 border-b border-[#54152B]/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-[#241017]">{plan.name}</h2>
            {isActive && (
              <Badge variant="brand">
                <CheckCircle2 className="h-3 w-3" />
                <span>Active Plan</span>
              </Badge>
            )}
            {modifiedFields.length > 0 ? (
              <Badge variant="warning">
                {modifiedFields.length} modified vs. baseline
              </Badge>
            ) : (
              <Badge variant="success">Matches Saved Baseline</Badge>
            )}
          </div>
          <p className="mt-1.5 text-sm text-[#6E5660]">{plan.description}</p>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#6E5660]">
            <span>
              Created:{' '}
              <strong className="text-[#54152B]">
                {formatDisplayDate(plan.createdAt)}
              </strong>
            </span>
            <span>
              Last Updated:{' '}
              <strong className="text-[#54152B]">
                {formatDisplayDate(plan.updatedAt)}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isActive && (
            <button
              type="button"
              onClick={() => onSetActive(plan.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#54152B] px-3.5 py-2 text-xs font-bold text-[#FFF8EC] transition hover:bg-[#7A1F3D]"
            >
              <Star className="h-3.5 w-3.5" />
              <span>Set Active</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onEditModal(plan)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#54152B] transition hover:bg-[#FFF8EC]"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Modal</span>
          </button>

          <button
            type="button"
            onClick={handleSaveBaselineClick}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/25 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            <BookmarkCheck className="h-3.5 w-3.5" />
            <span>Save Baseline</span>
          </button>

          <button
            type="button"
            disabled={modifiedFields.length === 0}
            onClick={() => onRequestResetAll(plan)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Entire Plan</span>
          </button>

          {/* Plan Settings Dropdown (Duplicate & Delete Plan) */}
          <div className="relative">
            <button
              type="button"
              aria-label="Plan settings menu"
              onClick={() => setSettingsMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#54152B]/15 bg-white text-[#54152B] hover:bg-[#FFF8EC]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {settingsMenuOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setSettingsMenuOpen(false)}
                  className="fixed inset-0 z-20"
                />
                <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-[#54152B]/15 bg-white p-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsMenuOpen(false);
                      onDuplicate(plan);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#241017] hover:bg-[#FFF8EC]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Duplicate Plan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsMenuOpen(false);
                      onRequestDelete(plan);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Plan</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {baselineNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
          {baselineNotice}
        </div>
      )}

      {/* Derived Plan KPI Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl bg-[#54152B] p-3.5 text-[#FFF8EC]">
          <p className="text-[11px] text-[#FFF8EC]/75">Monthly Income</p>
          <p className="mt-1 text-base font-bold text-white">
            {formatMoney(metrics.monthlyIncome)}
          </p>
        </div>
        <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/60 p-3.5">
          <p className="text-[11px] text-[#6E5660]">Total Expenses</p>
          <p className="mt-1 text-base font-bold text-[#241017]">
            {formatMoney(metrics.totalExpenses)}
          </p>
        </div>
        <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/60 p-3.5">
          <p className="text-[11px] text-[#6E5660]">Monthly Savings</p>
          <p className="mt-1 text-base font-bold text-emerald-700">
            {formatMoney(metrics.monthlySavings)}
          </p>
        </div>
        <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/60 p-3.5">
          <p className="text-[11px] text-[#6E5660]">Savings %</p>
          <p className="mt-1 text-base font-bold text-[#54152B]">
            {metrics.savingsPercentage}%
          </p>
        </div>
        <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/60 p-3.5">
          <p className="text-[11px] text-[#6E5660]">Available Balance</p>
          <p className="mt-1 text-base font-bold text-[#241017]">
            {formatMoney(metrics.availableBalance)}
          </p>
        </div>
      </div>

      {/* Inline Editable Plan Fields with Reset Individual Field */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#241017]">
              Plan Assumptions & Field-Level Reset
            </h3>
            <p className="text-xs text-[#6E5660]">
              Adjust any value to simulate changes. Modified fields can be reset individually or saved as your new baseline.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EDITABLE_NUMERIC_KEYS.map((key) => {
            const isModified = isPlanFieldModified(plan, key);
            const baselineValue = plan.baseline?.[key];
            return (
              <div
                key={key}
                className={`rounded-xl border p-3 transition ${
                  isModified
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-[#54152B]/12 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`inline-plan-${key}`}
                    className="text-[11px] font-semibold text-[#54152B]"
                  >
                    {PLAN_FIELD_LABELS[key]}
                  </label>

                  {isModified && (
                    <button
                      type="button"
                      onClick={() => onRequestResetField(plan, key)}
                      title={`Reset ${PLAN_FIELD_LABELS[key]} to saved baseline (${formatMoney(baselineValue)})`}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      <span>Reset Field</span>
                    </button>
                  )}
                </div>

                <input
                  id={`inline-plan-${key}`}
                  type="number"
                  min="0"
                  step="any"
                  value={plan[key]}
                  onChange={(event) =>
                    onUpdateField(plan.id, {
                      [key]: Math.max(0, Number(event.target.value) || 0),
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#54152B]/15 bg-white px-2.5 py-1.5 text-sm font-bold text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
                />

                <p className="mt-1 text-[10px] text-[#6E5660]">
                  Baseline: {formatMoney(baselineValue)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Allocation Chart & Plan Goals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/45 p-4 lg:col-span-2">
          <h3 className="text-sm font-bold text-[#241017]">
            Monthly Allocation Breakdown
          </h3>
          <div className="mt-3 h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(84, 21, 43, 0.08)"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6E5660', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6E5660', fontSize: 11 }}
                  tickFormatter={formatCompactMoney}
                />
                <Tooltip
                  formatter={(value) => formatMoney(value)}
                  contentStyle={{
                    backgroundColor: '#54152B',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#FFF8EC',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="amount"
                  fill="#7A1F3D"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/45 p-4">
          <h3 className="text-sm font-bold text-[#241017]">
            Plan Financial Goals
          </h3>
          <p className="mt-0.5 text-xs text-[#6E5660]">
            Milestones linked inside this hypothetical scenario
          </p>
          <div className="mt-3 space-y-2.5">
            {(plan.financialGoals || []).length === 0 ? (
              <p className="text-xs text-[#6E5660]">
                No plan-specific goals defined yet.
              </p>
            ) : (
              plan.financialGoals.map((goal, idx) => (
                <div
                  key={`${goal.title}-${idx}`}
                  className="rounded-xl border border-[#54152B]/10 bg-white p-3"
                >
                  <p className="text-xs font-bold text-[#241017]">
                    {goal.title}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#54152B]">
                    Target: {formatMoney(goal.target)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
