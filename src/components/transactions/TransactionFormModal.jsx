import { useEffect, useMemo, useState } from 'react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../../data/mockFinancialData';
import Modal from '../ui/Modal';

/**
 * Validated Add/Edit Transaction modal shared across Transactions, Income, and Expenses pages.
 */
export default function TransactionFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialTransaction = null,
  lockedType = null,
}) {
  const isEditing = Boolean(initialTransaction);

  const [formState, setFormState] = useState({
    type: lockedType || 'expense',
    category: EXPENSE_CATEGORIES[0],
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    description: '',
    paymentMethod: PAYMENT_METHODS[0],
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTransaction) {
      setFormState({
        type: initialTransaction.type,
        category: initialTransaction.category,
        amount: String(Math.abs(initialTransaction.amount)),
        date: initialTransaction.date,
        description: initialTransaction.description,
        paymentMethod: initialTransaction.paymentMethod || PAYMENT_METHODS[0],
      });
    } else {
      const defaultType = lockedType || 'expense';
      const defaultCats =
        defaultType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      setFormState({
        type: defaultType,
        category: defaultCats[0],
        amount: '',
        date: new Date().toISOString().slice(0, 10),
        description: '',
        paymentMethod: PAYMENT_METHODS[0],
      });
    }
    setErrors({});
    setIsSubmitting(false);
  }, [isOpen, initialTransaction, lockedType]);

  const categories = useMemo(() => {
    const defaults =
      formState.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    return formState.category && !defaults.includes(formState.category)
      ? [formState.category, ...defaults]
      : defaults;
  }, [formState.category, formState.type]);

  function handleTypeChange(nextType) {
    const nextCats =
      nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setFormState((prev) => ({
      ...prev,
      type: nextType,
      category: nextCats.includes(prev.category) ? prev.category : nextCats[0],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors = {};
    if (!formState.description.trim()) {
      nextErrors.description = 'Description is required.';
    }
    const numericAmount = Number(formState.amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0.01) {
      nextErrors.amount = 'Enter a valid amount of at least ₹0.01.';
    }
    if (!formState.date) {
      nextErrors.date = 'Date is required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    try {
      await onSubmit({
        ...formState,
        description: formState.description.trim(),
        amount: numericAmount,
      });
      onClose();
    } catch (error) {
      setErrors({
        form:
          error.response?.data?.message ||
          error.message ||
          'Unable to save this transaction. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Transaction' : 'Add Transaction'}
      subtitle="Actual financial records remain isolated from hypothetical plans."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!lockedType && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#54152B]">
              Transaction Type
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#54152B]/15 bg-[#FFF8EC] p-1">
              {[
                { id: 'income', label: 'Income' },
                { id: 'expense', label: 'Expense' },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleTypeChange(option.id)}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    formState.type === option.id
                      ? 'bg-[#54152B] text-[#FFF8EC] shadow-xs'
                      : 'text-[#6E5660] hover:text-[#54152B]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="txn-amount"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Amount
            </label>
            <input
              id="txn-amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={formState.amount}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, amount: event.target.value }))
              }
              placeholder="e.g. 12500"
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-rose-700">{errors.amount}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="txn-date"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Date
            </label>
            <input
              id="txn-date"
              type="date"
              required
              value={formState.date}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, date: event.target.value }))
              }
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
            {errors.date && (
              <p className="mt-1 text-xs text-rose-700">{errors.date}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="txn-category"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Category
            </label>
            <select
              id="txn-category"
              value={formState.category}
              required
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, category: event.target.value }))
              }
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="txn-method"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Payment Method
            </label>
            <select
              id="txn-method"
              value={formState.paymentMethod}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  paymentMethod: event.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="txn-description"
            className="mb-1.5 block text-xs font-semibold text-[#54152B]"
          >
            Description
          </label>
          <input
            id="txn-description"
            type="text"
            value={formState.description}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                description: event.target.value,
              }))
            }
            placeholder="e.g. BigBasket Monthly Groceries"
            className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-700">{errors.description}</p>
          )}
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
                ? 'Save Changes'
                : 'Add Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
