import { useState } from 'react';
import { useFormatters } from '../../hooks/useFormatters';
import Modal from '../ui/Modal';

export default function GoalContributionModal({
  isOpen,
  onClose,
  goal,
  onContribute,
}) {
  const { formatMoney } = useFormatters();
  const [amount, setAmount] = useState(() =>
    String(Math.min(10000, Number(goal?.remainingAmount) || 0)),
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!goal) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    if (numeric > goal.remainingAmount) {
      setError(
        `Contribution cannot exceed the remaining ${formatMoney(goal.remainingAmount)}.`,
      );
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await onContribute(goal.id, numeric);
      onClose();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to add this contribution. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Goal Contribution"
      subtitle={`${goal.title} — ${formatMoney(goal.currentAmount)} saved; ${formatMoney(goal.remainingAmount)} remaining`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="goal-add-amount"
            className="mb-1.5 block text-xs font-semibold text-[#54152B]"
          >
            Contribution Amount
          </label>
          <input
            id="goal-add-amount"
            type="number"
            min="0.01"
            max={goal.remainingAmount}
            step="any"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
          />
          {error && (
            <p role="alert" className="mt-1 text-xs text-rose-700">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {[5000, 10000, 25000, 50000].map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={preset > goal.remainingAmount || isSubmitting}
              onClick={() => setAmount(String(preset))}
              className="rounded-lg border border-[#54152B]/15 bg-[#FFF8EC] px-3 py-1 text-xs font-semibold text-[#54152B] transition hover:bg-[#54152B] hover:text-[#FFF8EC] disabled:cursor-not-allowed disabled:opacity-40"
            >
              +{formatMoney(preset)}
            </button>
          ))}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-[#54152B]/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-[#54152B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#54152B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-[#54152B] px-5 py-2 text-xs font-bold text-[#FFF8EC] hover:bg-[#7A1F3D] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : 'Add Savings'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
