import { useState } from 'react';
import Modal from '../ui/Modal';

export default function GoalFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialGoal = null,
}) {
  const isEditing = Boolean(initialGoal);
  const [formState, setFormState] = useState(() => ({
    title: initialGoal?.title || '',
    description: initialGoal?.description || '',
    targetAmount: initialGoal ? String(initialGoal.targetAmount) : '',
    currentAmount: initialGoal ? String(initialGoal.currentAmount) : '0',
    targetDate: initialGoal?.targetDate || '2027-12-31',
    status: initialGoal?.status || 'active',
  }));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const targetAmount = Number(formState.targetAmount);
    const currentAmount = Number(formState.currentAmount);
    const nextErrors = {};
    if (!formState.title.trim()) {
      nextErrors.title = 'Goal name is required.';
    }
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      nextErrors.targetAmount = 'Target amount must be greater than 0.';
    }
    if (!Number.isFinite(currentAmount) || currentAmount < 0) {
      nextErrors.currentAmount = 'Current amount cannot be negative.';
    } else if (currentAmount > targetAmount) {
      nextErrors.currentAmount = 'Current amount cannot exceed the target.';
    }
    if (!formState.targetDate) {
      nextErrors.targetDate = 'Target date is required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    try {
      await onSubmit({
        title: formState.title.trim(),
        description: formState.description.trim(),
        targetAmount,
        currentAmount,
        targetDate: formState.targetDate,
        status: formState.status,
      });
      onClose();
    } catch (error) {
      setErrors({
        form:
          error.response?.data?.message ||
          error.message ||
          'Unable to save this goal. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Financial Goal' : 'Create Financial Goal'}
      subtitle="Define a savings target and track its progress independently from transactions."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="goal-title"
            className="mb-1.5 block text-xs font-semibold text-[#54152B]"
          >
            Goal Name
          </label>
          <input
            id="goal-title"
            type="text"
            maxLength={120}
            required
            value={formState.title}
            onChange={(event) =>
              setFormState((prev) => ({ ...prev, title: event.target.value }))
            }
            placeholder="e.g. 6-Month Emergency Reserve"
            className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
          />
          {errors.title && (
            <p className="mt-1 text-xs text-rose-700">{errors.title}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="goal-description"
            className="mb-1.5 block text-xs font-semibold text-[#54152B]"
          >
            Description
          </label>
          <textarea
            id="goal-description"
            value={formState.description}
            maxLength={1000}
            rows={2}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                description: event.target.value,
              }))
            }
            placeholder="Optional details about this goal"
            className="w-full resize-y rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="goal-target"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Target Amount
            </label>
            <input
              id="goal-target"
              type="number"
              min="0.01"
              step="any"
              required
              value={formState.targetAmount}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  targetAmount: event.target.value,
                }))
              }
              placeholder="e.g. 600000"
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
            {errors.targetAmount && (
              <p className="mt-1 text-xs text-rose-700">
                {errors.targetAmount}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="goal-current"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Current Saved Amount
            </label>
            <input
              id="goal-current"
              type="number"
              min="0"
              step="any"
              required
              value={formState.currentAmount}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  currentAmount: event.target.value,
                }))
              }
              placeholder="0"
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
            {errors.currentAmount && (
              <p className="mt-1 text-xs text-rose-700">
                {errors.currentAmount}
              </p>
            )}
            <p className="mt-1 text-[11px] text-[#6E5660]">
              This goal balance does not create a transaction or change your bank balance.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="goal-date"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Target Date
            </label>
            <input
              id="goal-date"
              type="date"
              required
              value={formState.targetDate}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  targetDate: event.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            />
            {errors.targetDate && (
              <p className="mt-1 text-xs text-rose-700">{errors.targetDate}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="goal-status"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Status
            </label>
            <select
              id="goal-status"
              value={formState.status}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, status: event.target.value }))
              }
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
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
            className="rounded-xl bg-[#54152B] px-5 py-2 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? 'Saving...'
              : isEditing
                ? 'Save Goal'
                : 'Create Goal'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
