import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';

const EMPTY_PLAN_STATE = {
  name: '',
  description: '',
  monthlyIncome: '150000',
  fixedExpenses: '20000',
  variableExpenses: '15000',
  rent: '30000',
  emi: '0',
  investments: '30000',
  savings: '25000',
  emergencyFund: '300000',
  setAsActive: false,
  saveAsBaseline: false,
  financialGoals: [{ title: 'Emergency Buffer', target: 500000 }],
};

/**
 * Validated Create / Edit Financial Plan modal.
 */
export default function PlanFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialPlan = null,
}) {
  const isEditing = Boolean(initialPlan);
  const [formState, setFormState] = useState(EMPTY_PLAN_STATE);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialPlan) {
      setFormState({
        name: initialPlan.name,
        description: initialPlan.description || '',
        monthlyIncome: String(initialPlan.monthlyIncome),
        fixedExpenses: String(initialPlan.fixedExpenses),
        variableExpenses: String(initialPlan.variableExpenses),
        rent: String(initialPlan.rent),
        emi: String(initialPlan.emi),
        investments: String(initialPlan.investments),
        savings: String(initialPlan.savings),
        emergencyFund: String(initialPlan.emergencyFund),
        setAsActive: false,
        saveAsBaseline: false,
        financialGoals: Array.isArray(initialPlan.financialGoals)
          ? initialPlan.financialGoals.map((g) => ({ ...g }))
          : [],
      });
    } else {
      setFormState(EMPTY_PLAN_STATE);
    }
    setErrors({});
  }, [isOpen, initialPlan]);

  function handleNumericChange(key, value) {
    setFormState((prev) => ({ ...prev, [key]: value }));
  }

  function addGoalRow() {
    setFormState((prev) => ({
      ...prev,
      financialGoals: [
        ...prev.financialGoals,
        { title: '', target: 100000 },
      ],
    }));
  }

  function updateGoalRow(index, key, value) {
    setFormState((prev) => ({
      ...prev,
      financialGoals: prev.financialGoals.map((goal, idx) =>
        idx === index
          ? { ...goal, [key]: key === 'target' ? Number(value) || 0 : value }
          : goal,
      ),
    }));
  }

  function removeGoalRow(index) {
    setFormState((prev) => ({
      ...prev,
      financialGoals: prev.financialGoals.filter((_, idx) => idx !== index),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors = {};
    if (!formState.name.trim()) {
      nextErrors.name = 'Plan name is required.';
    }

    const numericKeys = [
      'monthlyIncome',
      'fixedExpenses',
      'variableExpenses',
      'rent',
      'emi',
      'investments',
      'savings',
      'emergencyFund',
    ];
    for (const key of numericKeys) {
      const val = Number(formState[key]);
      if (!Number.isFinite(val) || val < 0) {
        nextErrors[key] = 'Must be 0 or greater.';
      }
    }
    if (Number(formState.monthlyIncome) <= 0) {
      nextErrors.monthlyIncome = 'Monthly income must be greater than 0.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const cleanedGoals = formState.financialGoals
      .filter((g) => g.title.trim())
      .map((g) => ({ title: g.title.trim(), target: Number(g.target) || 0 }));

    setIsSubmitting(true);
    setErrors({});
    try {
      await onSubmit(
        {
        name: formState.name.trim(),
        description: formState.description.trim(),
        monthlyIncome: Number(formState.monthlyIncome),
        fixedExpenses: Number(formState.fixedExpenses),
        variableExpenses: Number(formState.variableExpenses),
        rent: Number(formState.rent),
        emi: Number(formState.emi),
        investments: Number(formState.investments),
        savings: Number(formState.savings),
        emergencyFund: Number(formState.emergencyFund),
        financialGoals: cleanedGoals,
        setAsActive: formState.setAsActive,
        },
        { updateBaseline: formState.saveAsBaseline },
      );
      onClose();
    } catch (error) {
      setErrors({
        form:
          error.response?.data?.message ||
          error.message ||
          'Unable to save this plan. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const numericInputs = [
    { key: 'monthlyIncome', label: 'Monthly Income' },
    { key: 'rent', label: 'Rent' },
    { key: 'fixedExpenses', label: 'Fixed Expenses' },
    { key: 'variableExpenses', label: 'Variable Expenses' },
    { key: 'emi', label: 'EMI' },
    { key: 'investments', label: 'Investments (SIP)' },
    { key: 'savings', label: 'Planned Savings' },
    { key: 'emergencyFund', label: 'Emergency Fund Corpus' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Plan — ${initialPlan.name}` : 'Create Financial Plan'}
      subtitle="Hypothetical plan assumptions are isolated from your actual recorded transactions."
      size="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="plan-name"
              className="mb-1 block text-xs font-semibold text-[#54152B]"
            >
              Plan Name
            </label>
            <input
              id="plan-name"
              type="text"
              value={formState.name}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, name: event.target.value }))
              }
              placeholder="e.g. Retirement Early Track"
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-700">{errors.name}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="plan-desc"
              className="mb-1 block text-xs font-semibold text-[#54152B]"
            >
              Description
            </label>
            <textarea
              id="plan-desc"
              rows={2}
              value={formState.description}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  description: event.target.value,
                }))
              }
              placeholder="Describe the goal or life scenario this plan models..."
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
          </div>

          {numericInputs.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={`plan-${field.key}`}
                className="mb-1 block text-xs font-semibold text-[#54152B]"
              >
                {field.label}
              </label>
              <input
                id={`plan-${field.key}`}
                type="number"
                min="0"
                step="any"
                value={formState[field.key]}
                onChange={(event) =>
                  handleNumericChange(field.key, event.target.value)
                }
                className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
              />
              {errors[field.key] && (
                <p className="mt-1 text-xs text-rose-700">
                  {errors[field.key]}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Plan Financial Goals */}
        <div className="rounded-xl border border-[#54152B]/12 bg-[#FFF8EC]/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#54152B]">
              Plan Financial Goals
            </span>
            <button
              type="button"
              onClick={addGoalRow}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#54152B] ring-1 ring-[#54152B]/15 hover:bg-[#54152B] hover:text-[#FFF8EC]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Goal</span>
            </button>
          </div>

          <div className="mt-2.5 space-y-2">
            {formState.financialGoals.map((goal, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={goal.title}
                  onChange={(event) =>
                    updateGoalRow(idx, 'title', event.target.value)
                  }
                  placeholder="Goal title"
                  className="flex-1 rounded-lg border border-[#54152B]/15 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={goal.target}
                  onChange={(event) =>
                    updateGoalRow(idx, 'target', event.target.value)
                  }
                  placeholder="Target amount"
                  className="w-32 rounded-lg border border-[#54152B]/15 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeGoalRow(idx)}
                  aria-label="Remove goal"
                  className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Creation / Baseline Options */}
        {!isEditing ? (
          <label className="flex items-center gap-2 text-xs font-medium text-[#241017]">
            <input
              type="checkbox"
              checked={formState.setAsActive}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  setAsActive: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded accent-[#54152B]"
            />
            <span>Set this new plan as my Active Plan immediately</span>
          </label>
        ) : (
          <label className="flex items-center gap-2 text-xs font-medium text-[#241017]">
            <input
              type="checkbox"
              checked={formState.saveAsBaseline}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  saveAsBaseline: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded accent-[#54152B]"
            />
            <span>
              Also update the saved baseline snapshot (leave unchecked to test edits you can reset later)
            </span>
          </label>
        )}

        {errors.form && (
          <p role="alert" className="text-sm text-rose-700">
            {errors.form}
          </p>
        )}

        <div className="flex justify-end gap-2.5 border-t border-[#54152B]/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#54152B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#54152B] hover:bg-[#FFF8EC]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-[#54152B] px-5 py-2 text-xs font-bold text-[#FFF8EC] shadow-sm hover:bg-[#7A1F3D]"
          >
            {isSubmitting
              ? 'Saving...'
              : isEditing
                ? 'Apply Plan Changes'
                : 'Create Plan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
