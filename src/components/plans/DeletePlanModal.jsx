import { useEffect, useState } from 'react';
import ConfirmDialog from '../ui/ConfirmDialog';

/**
 * Confirmation dialog enforcing permanent deletion warnings,
 * preventing deletion of the sole remaining plan, and requiring the user
 * to pick a replacement active plan when deleting the active plan.
 */
export default function DeletePlanModal({
  isOpen,
  onClose,
  targetPlan,
  allPlans,
  activePlanId,
  onConfirmDelete,
}) {
  const [replacementId, setReplacementId] = useState('');

  const otherPlans = (allPlans || []).filter(
    (plan) => plan.id !== targetPlan?.id,
  );
  const isSolePlan = otherPlans.length === 0;
  const isDeletingActive = targetPlan?.id === activePlanId;

  useEffect(() => {
    if (isOpen) {
      setReplacementId('');
    }
  }, [isOpen, targetPlan?.id]);

  if (!targetPlan) return null;

  const confirmDisabled =
    isSolePlan || (isDeletingActive && !replacementId);

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={() => {
        if (confirmDisabled) return;
        onConfirmDelete(targetPlan.id, replacementId || undefined);
        onClose();
      }}
      title={`Delete Plan — ${targetPlan.name}`}
      message={
        isSolePlan
          ? 'You must keep at least one financial plan in your workspace. Create or duplicate another plan before deleting this one.'
          : `Deleting "${targetPlan.name}" is permanent and cannot be undone. Your actual financial transactions and real account records will never be deleted.`
      }
      confirmLabel="Permanently Delete Plan"
      confirmDisabled={confirmDisabled}
    >
      {!isSolePlan && isDeletingActive && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5">
          <p className="text-xs font-bold text-amber-950">
            Active Plan Replacement Required
          </p>
          <p className="mt-1 text-xs text-amber-900">
            "{targetPlan.name}" is currently your Active Plan. Select another plan to become active before deleting it:
          </p>
          <select
            value={replacementId}
            onChange={(event) => setReplacementId(event.target.value)}
            aria-label="Select replacement active plan"
            className="mt-2.5 w-full rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs font-semibold text-[#241017] focus:outline-none"
          >
            <option value="">-- Choose replacement active plan --</option>
            {otherPlans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </ConfirmDialog>
  );
}
