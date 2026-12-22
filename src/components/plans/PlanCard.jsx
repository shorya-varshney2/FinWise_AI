import {
  CheckCircle2,
  Copy,
  Edit3,
  MoreVertical,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useFormatters } from '../../hooks/useFormatters';
import {
  computePlanMetrics,
  getModifiedPlanFields,
} from '../../utils/planCalculations';
import Badge from '../ui/Badge';

/**
 * Interactive card representing a single independent financial plan
 * with a plan settings menu (Set Active, Edit, Duplicate, Reset, Delete).
 */
export default function PlanCard({
  plan,
  isSelected,
  isActive,
  onSelect,
  onSetActive,
  onEdit,
  onDuplicate,
  onRequestReset,
  onRequestDelete,
}) {
  const { formatMoney } = useFormatters();
  const [menuOpen, setMenuOpen] = useState(false);

  const metrics = computePlanMetrics(plan);
  const modifiedCount = getModifiedPlanFields(plan).length;

  return (
    <div
      onClick={() => onSelect(plan.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(plan.id);
        }
      }}
      className={`relative cursor-pointer rounded-2xl border p-4 text-left transition-all duration-150 ${
        isSelected
          ? 'border-[#54152B] bg-white shadow-[0_10px_28px_-10px_rgba(84,21,43,0.2)] ring-2 ring-[#54152B]/15'
          : 'border-[#54152B]/12 bg-white/85 hover:border-[#7A1F3D]/40 hover:bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {isActive && (
              <Badge variant="brand">
                <CheckCircle2 className="h-3 w-3" />
                <span>Active Plan</span>
              </Badge>
            )}
            {modifiedCount > 0 && (
              <Badge variant="warning">{modifiedCount} Unsaved Edits</Badge>
            )}
          </div>
          <h3 className="mt-1.5 truncate text-sm font-bold text-[#241017]">
            {plan.name}
          </h3>
        </div>

        {/* Plan Settings Menu */}
        <div
          className="relative"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            aria-label={`Plan settings for ${plan.name}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="rounded-lg p-1.5 text-[#6E5660] transition hover:bg-[#FFF8EC] hover:text-[#54152B]"
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {menuOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-20"
              />
              <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-[#54152B]/15 bg-white p-1.5 shadow-xl">
                {!isActive && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSetActive(plan.id);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#54152B] hover:bg-[#FFF8EC]"
                  >
                    <Star className="h-3.5 w-3.5" />
                    <span>Set as Active Plan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#241017] hover:bg-[#FFF8EC]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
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
                    setMenuOpen(false);
                    onRequestReset(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Entire Plan</span>
                </button>
                <div className="my-1 border-t border-[#54152B]/10" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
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

      <p className="mt-1 line-clamp-2 text-xs text-[#6E5660]">
        {plan.description}
      </p>

      <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[#54152B]/10 pt-3 text-xs">
        <div>
          <span className="block text-[10px] text-[#6E5660]">Income</span>
          <span className="font-bold text-[#241017]">
            {formatMoney(metrics.monthlyIncome)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] text-[#6E5660]">Savings</span>
          <span className="font-bold text-emerald-700">
            {formatMoney(metrics.monthlySavings)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] text-[#6E5660]">Rate</span>
          <span className="font-bold text-[#54152B]">
            {metrics.savingsPercentage}%
          </span>
        </div>
      </div>
    </div>
  );
}
