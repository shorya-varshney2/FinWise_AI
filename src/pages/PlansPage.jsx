import { GitCompare, Layers, Plus } from 'lucide-react';
import { useState } from 'react';
import { useFormatters } from '../hooks/useFormatters';
import DeletePlanModal from '../components/plans/DeletePlanModal';
import DuplicatePlanModal from '../components/plans/DuplicatePlanModal';
import PlanCard from '../components/plans/PlanCard';
import PlanComparisonView from '../components/plans/PlanComparisonView';
import PlanDetailsPanel from '../components/plans/PlanDetailsPanel';
import PlanFormModal from '../components/plans/PlanFormModal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { usePlans } from '../context/PlansContext';
import { PLAN_FIELD_LABELS } from '../utils/planCalculations';

/**
 * My Plans module supporting independent scenario modeling:
 * Create, Edit, Delete, Duplicate, Switch, Set Active, Compare, View Details,
 * and Reset (individual field or entire plan to saved baseline).
 */
export default function PlansPage() {
  const { formatMoney } = useFormatters();
  const {
    plans,
    activePlanId,
    isPlansLoading,
    plansError,
    refreshPlans,
    setActivePlanId,
    createPlan,
    updatePlan,
    savePlanBaseline,
    resetPlanField,
    resetEntirePlan,
    duplicatePlan,
    deletePlan,
  } = usePlans();

  const [viewMode, setViewMode] = useState('workspace'); // 'workspace' | 'compare'
  const [selectedPlanId, setSelectedPlanId] = useState(
    () => activePlanId || plans[0]?.id,
  );

  const [planFormOpen, setPlanFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [duplicateTarget, setDuplicateTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetFieldTarget, setResetFieldTarget] = useState(null);
  const [actionError, setActionError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  const selectedPlan =
    plans.find((plan) => plan.id === selectedPlanId) || plans[0] || null;

  async function handleSaveForm(formData, options) {
    setActionError('');
    if (editingPlan) {
      await updatePlan(editingPlan.id, formData, options);
      setSelectedPlanId(editingPlan.id);
      setSuccessNotice('Plan changes saved.');
    } else {
      const created = await createPlan(formData);
      setSelectedPlanId(created.id);
      setSuccessNotice('Financial plan created.');
    }
    setEditingPlan(null);
  }

  async function handleDuplicatePlan(sourceId, newName) {
    setActionError('');
    try {
      const duplicated = await duplicatePlan(sourceId, newName);
      if (duplicated) {
        setSelectedPlanId(duplicated.id);
        setSuccessNotice('Plan duplicated.');
      }
    } catch (error) {
      setActionError(error.response?.data?.message || error.message);
    }
  }

  async function handleDeletePlan(id, replacementActiveId) {
    setActionError('');
    const result = await deletePlan(id, replacementActiveId);
    if (result.ok) {
      setSuccessNotice('Plan deleted.');
      if (selectedPlanId === id) {
        const nextPlan =
          plans.find((p) => p.id === replacementActiveId) ||
          plans.find((p) => p.id !== id);
        setSelectedPlanId(nextPlan?.id || null);
      }
    } else if (result.reason) {
      setActionError(result.reason);
    }
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#241017]">
            My Financial Plans
          </h2>
          <p className="text-xs text-[#6E5660]">
            Model independent life scenarios, compare trade-offs, and reset to saved baselines without affecting real transactions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#54152B]/15 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('workspace')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                viewMode === 'workspace'
                  ? 'bg-[#54152B] text-[#FFF8EC]'
                  : 'text-[#6E5660] hover:text-[#54152B]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Plans Workspace</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compare')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                viewMode === 'compare'
                  ? 'bg-[#54152B] text-[#FFF8EC]'
                  : 'text-[#6E5660] hover:text-[#54152B]'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" />
              <span>Compare Plans</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingPlan(null);
              setPlanFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#54152B] px-4 py-2.5 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
          >
            <Plus className="h-4 w-4" />
            <span>Create Plan</span>
          </button>
        </div>
      </div>

      {(plansError || actionError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{actionError || plansError}</span>
          {plansError && (
            <button
              type="button"
              onClick={() => void refreshPlans()}
              className="font-semibold underline"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {successNotice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
        >
          {successNotice}
        </div>
      )}

      {isPlansLoading && (
        <p role="status" className="py-8 text-center text-sm text-[#6E5660]">
          Loading financial plans...
        </p>
      )}
      {!isPlansLoading && plans.length === 0 && (
        <div className="rounded-2xl border border-[#54152B]/10 bg-white py-10 text-center">
          <Layers className="mx-auto h-8 w-8 text-[#7A1F3D]" />
          <p className="mt-3 text-sm font-bold text-[#241017]">
            No financial plans yet
          </p>
          <p className="mt-1 text-xs text-[#6E5660]">
            Create a plan to model hypothetical financial scenarios.
          </p>
        </div>
      )}
      {!isPlansLoading && plans.length > 0 &&
        (viewMode === 'compare' ? (
          <PlanComparisonView plans={plans} />
        ) : (
          <>
            {/* Plan Switcher Cards Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isSelected={selectedPlan?.id === plan.id}
                isActive={activePlanId === plan.id}
                onSelect={setSelectedPlanId}
                onSetActive={(id) => {
                  setActivePlanId(id);
                  setSelectedPlanId(id);
                }}
                onEdit={(target) => {
                  setEditingPlan(target);
                  setPlanFormOpen(true);
                }}
                onDuplicate={(target) => setDuplicateTarget(target)}
                onRequestReset={(target) => setResetTarget(target)}
                onRequestDelete={(target) => setDeleteTarget(target)}
              />
            ))}
          </div>

          {/* Selected Plan Detail & Editor */}
          <PlanDetailsPanel
            plan={selectedPlan}
            isActive={selectedPlan?.id === activePlanId}
            onSetActive={setActivePlanId}
            onEditModal={(target) => {
              setEditingPlan(target);
              setPlanFormOpen(true);
            }}
            onDuplicate={(target) => setDuplicateTarget(target)}
            onUpdateField={updatePlan}
            onSaveBaseline={savePlanBaseline}
            onRequestResetField={(plan, field) =>
              setResetFieldTarget({ plan, field })
            }
            onRequestResetAll={(target) => setResetTarget(target)}
            onRequestDelete={(target) => setDeleteTarget(target)}
          />
          </>
        ))}

      {/* Modals */}
      <PlanFormModal
        isOpen={planFormOpen}
        onClose={() => {
          setPlanFormOpen(false);
          setEditingPlan(null);
        }}
        onSubmit={handleSaveForm}
        initialPlan={editingPlan}
      />

      <DuplicatePlanModal
        isOpen={Boolean(duplicateTarget)}
        onClose={() => setDuplicateTarget(null)}
        sourcePlan={duplicateTarget}
        onDuplicate={handleDuplicatePlan}
      />

      <DeletePlanModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        targetPlan={deleteTarget}
        allPlans={plans}
        activePlanId={activePlanId}
        onConfirmDelete={handleDeletePlan}
      />

      <ConfirmDialog
        isOpen={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        onConfirm={() => {
          if (resetTarget) resetEntirePlan(resetTarget.id);
          setResetTarget(null);
        }}
        variant="warning"
        title={`Reset Entire Plan — ${resetTarget?.name}`}
        message={`This will restore "${resetTarget?.name}" back to its last explicitly saved baseline snapshot. Other plans and your actual financial transactions will remain untouched.`}
        confirmLabel="Restore Saved Baseline"
      />

      <ConfirmDialog
        isOpen={Boolean(resetFieldTarget)}
        onClose={() => setResetFieldTarget(null)}
        onConfirm={() => {
          if (resetFieldTarget) {
            resetPlanField(resetFieldTarget.plan.id, resetFieldTarget.field);
          }
          setResetFieldTarget(null);
        }}
        variant="warning"
        title={`Reset ${PLAN_FIELD_LABELS[resetFieldTarget?.field] || 'Field'} — ${resetFieldTarget?.plan.name}`}
        message={`Restore this field to its saved baseline value (${formatMoney(resetFieldTarget?.plan.baseline?.[resetFieldTarget.field] ?? 0)})? Only this plan field will change; other plans and actual transactions remain untouched.`}
        confirmLabel="Restore Field"
      />
    </div>
  );
}
