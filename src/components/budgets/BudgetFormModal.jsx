import { useState } from 'react';
import { EXPENSE_CATEGORIES } from '../../data/mockFinancialData';
import Modal from '../ui/Modal';

export default function BudgetFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialBudget = null,
  defaultMonth,
  defaultYear,
}) {
  const isEditing = Boolean(initialBudget);
  const [formState, setFormState] = useState(() => ({
    category: initialBudget?.category || EXPENSE_CATEGORIES[0],
    amount: initialBudget ? String(initialBudget.amount) : '',
    month: String(initialBudget?.month || defaultMonth),
    year: String(initialBudget?.year || defaultYear),
  }));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const numericAmount = Number(formState.amount);
    const numericMonth = Number(formState.month);
    const numericYear = Number(formState.year);
    const nextErrors = {};
    if (!Number.isFinite(numericAmount) || numericAmount < 0.01) {
      nextErrors.amount = 'Budget amount must be at least ₹0.01.';
    }
    if (!formState.category) {
      nextErrors.category = 'Select a category.';
    }
    if (!Number.isInteger(numericMonth) || numericMonth < 1 || numericMonth > 12) {
      nextErrors.month = 'Select a valid month.';
    }
    if (!Number.isInteger(numericYear) || numericYear < 1900 || numericYear > 9999) {
      nextErrors.year = 'Enter a year between 1900 and 9999.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    try {
      await onSubmit({
        category: formState.category.trim(),
        amount: numericAmount,
        month: numericMonth,
        year: numericYear,
      });
      onClose();
    } catch (error) {
      setErrors({
        form:
          error.response?.data?.message ||
          error.message ||
          'Unable to save this budget. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const categories =
    formState.category && !EXPENSE_CATEGORIES.includes(formState.category)
      ? [formState.category, ...EXPENSE_CATEGORIES]
      : EXPENSE_CATEGORIES;
  const monthNames = [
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Category Budget' : 'Create Category Budget'}
      subtitle="Track monthly spending against category targets with automated warnings."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="budget-category"
            className="mb-1.5 block text-xs font-semibold text-[#54152B]"
          >
            Category
          </label>
          <select
            id="budget-category"
            value={formState.category}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                category: event.target.value,
              }))
            }
            className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-xs text-rose-700">{errors.category}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="budget-amount"
            className="mb-1.5 block text-xs font-semibold text-[#54152B]"
          >
            Monthly Budget Amount
          </label>
          <input
            id="budget-amount"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={formState.amount}
            onChange={(event) =>
              setFormState((prev) => ({ ...prev, amount: event.target.value }))
            }
            placeholder="e.g. 10000"
            className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
          />
          {errors.amount && (
            <p className="mt-1 text-xs text-rose-700">{errors.amount}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="budget-month"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Month
            </label>
            <select
              id="budget-month"
              value={formState.month}
              required
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, month: event.target.value }))
              }
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            >
              {monthNames.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>
            {errors.month && (
              <p className="mt-1 text-xs text-rose-700">{errors.month}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="budget-year"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Year
            </label>
            <input
              id="budget-year"
              type="number"
              min="1900"
              max="9999"
              step="1"
              required
              value={formState.year}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, year: event.target.value }))
              }
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
            {errors.year && (
              <p className="mt-1 text-xs text-rose-700">{errors.year}</p>
            )}
          </div>
        </div>

        {errors.form && (
          <p role="alert" className="text-sm text-rose-700">
            {errors.form}
          </p>
        )}

        <div className="flex justify-end gap-2.5 border-t border-[#54152B]/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-[#54152B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#54152B] transition hover:bg-[#FFF8EC]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-[#54152B] px-5 py-2 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
          >
            {isSubmitting
              ? 'Saving...'
              : isEditing
                ? 'Save Budget'
                : 'Create Budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
