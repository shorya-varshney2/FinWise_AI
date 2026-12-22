import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import apiClient from '../services/apiClient';

const PlansContext = createContext(null);
const EMPTY_PLANS = [];

function normalizeFinancialGoals(goals) {
  if (!Array.isArray(goals)) return [];
  return goals.map((goal) => ({
    ...goal,
    goalId: goal.goalId ? String(goal.goalId) : undefined,
    targetAmount: Number(goal.targetAmount ?? goal.target ?? 0),
    target: Number(goal.targetAmount ?? goal.target ?? 0),
    currentAmount: Number(goal.currentAmount ?? 0),
  }));
}

function normalizePlan(plan) {
  const goals = normalizeFinancialGoals(
    plan.goals || plan.financialGoals,
  );
  const baselineRaw = plan.baseline || plan.savedBaseline;
  const baseline = baselineRaw
    ? {
        ...baselineRaw,
        financialGoals: normalizeFinancialGoals(
          baselineRaw.financialGoals || baselineRaw.goals,
        ),
        goals: normalizeFinancialGoals(
          baselineRaw.goals || baselineRaw.financialGoals,
        ),
      }
    : null;

  return {
    ...plan,
    id: String(plan._id || plan.id),
    name: plan.name || '',
    description: plan.description || '',
    monthlyIncome: Number(plan.monthlyIncome) || 0,
    fixedExpenses: Number(plan.fixedExpenses) || 0,
    variableExpenses: Number(plan.variableExpenses) || 0,
    rent: Number(plan.rent) || 0,
    emi: Number(plan.emi) || 0,
    investments: Number(plan.investments) || 0,
    savings: Number(plan.savings) || 0,
    emergencyFund: Number(plan.emergencyFund) || 0,
    financialGoals: goals,
    goals,
    isActive: Boolean(plan.isActive),
    baseline,
    savedBaseline: baseline,
  };
}

function getPlanError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Unable to load financial plans. Please try again.'
  );
}

export function PlansProvider({ children }) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const authenticatedUserId = isAuthenticated ? user?.id : null;
  const activeUserIdRef = useRef(authenticatedUserId);
  activeUserIdRef.current = authenticatedUserId;

  const [state, setState] = useState({
    userId: null,
    plans: [],
    isLoading: false,
    error: '',
  });

  const plans =
    state.userId === authenticatedUserId ? state.plans : EMPTY_PLANS;

  const loadPlans = useCallback(async (userId) => {
    setState((current) => ({
      userId,
      plans: current.userId === userId ? current.plans : [],
      isLoading: true,
      error: '',
    }));
    try {
      const { data } = await apiClient.get('/plans');
      if (data?.success !== true || !Array.isArray(data.plans)) {
        throw new Error('The server returned an invalid plans response.');
      }
      const normalized = data.plans.map(normalizePlan);
      if (
        normalized.some(
          (plan) =>
            !plan.id ||
            !plan.name ||
            !['monthlyIncome', 'fixedExpenses', 'variableExpenses', 'rent', 'emi', 'investments', 'savings', 'emergencyFund']
              .every((field) => Number.isFinite(plan[field]) && plan[field] >= 0),
        )
      ) {
        throw new Error('The server returned invalid plan values.');
      }
      if (activeUserIdRef.current === userId) {
        setState({
          userId,
          plans: normalized,
          isLoading: false,
          error: '',
        });
      }
      return true;
    } catch (error) {
      if (activeUserIdRef.current === userId) {
        setState((current) => ({
          userId,
          plans: current.userId === userId ? current.plans : [],
          isLoading: false,
          error: getPlanError(error),
        }));
      }
      return false;
    }
  }, []);

  useEffect(() => {
    if (!isAuthLoading && authenticatedUserId) {
      void loadPlans(authenticatedUserId);
    }
  }, [isAuthLoading, authenticatedUserId, loadPlans]);

  const activePlan = useMemo(
    () =>
      plans.find((plan) => plan.isActive) ||
      plans[0] ||
      null,
    [plans],
  );

  const refreshPlans = useCallback(
    () =>
      authenticatedUserId
        ? loadPlans(authenticatedUserId)
        : Promise.resolve(false),
    [authenticatedUserId, loadPlans],
  );

  const createPlan = useCallback(
    async (planInput) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before creating a plan.');
      }
      const { data } = await apiClient.post('/plans', {
        ...planInput,
        financialGoals: planInput.financialGoals,
      });
      if (data?.success !== true || !data.plan) {
        throw new Error('The server returned an invalid plan response.');
      }
      await loadPlans(authenticatedUserId);
      return normalizePlan(data.plan);
    },
    [authenticatedUserId, loadPlans],
  );

  const updatePlan = useCallback(
    async (id, updates, { updateBaseline = false } = {}) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before updating a plan.');
      }
      const { data } = await apiClient.put(`/plans/${encodeURIComponent(id)}`, {
        ...updates,
        updateBaseline,
      });
      if (data?.success !== true || !data.plan) {
        throw new Error('The server returned an invalid plan response.');
      }
      await loadPlans(authenticatedUserId);
      return normalizePlan(data.plan);
    },
    [authenticatedUserId, loadPlans],
  );

  const savePlanBaseline = useCallback(
    async (id) => {
      const { data } = await apiClient.post(
        `/plans/${encodeURIComponent(id)}/save-baseline`,
      );
      if (data?.success !== true || !data.plan) {
        throw new Error('The server could not save the plan baseline.');
      }
      await loadPlans(authenticatedUserId);
      return normalizePlan(data.plan);
    },
    [authenticatedUserId, loadPlans],
  );

  const resetPlanField = useCallback(
    async (id, field) => {
      const { data } = await apiClient.post(
        `/plans/${encodeURIComponent(id)}/reset-field`,
        { field },
      );
      if (data?.success !== true || !data.plan) {
        throw new Error('The server could not reset this plan field.');
      }
      await loadPlans(authenticatedUserId);
      return normalizePlan(data.plan);
    },
    [authenticatedUserId, loadPlans],
  );

  const resetEntirePlan = useCallback(
    async (id) => {
      const { data } = await apiClient.post(
        `/plans/${encodeURIComponent(id)}/reset`,
      );
      if (data?.success !== true || !data.plan) {
        throw new Error('The server could not reset this plan.');
      }
      await loadPlans(authenticatedUserId);
      return normalizePlan(data.plan);
    },
    [authenticatedUserId, loadPlans],
  );

  const duplicatePlan = useCallback(
    async (sourceId, customName) => {
      const { data } = await apiClient.post(
        `/plans/${encodeURIComponent(sourceId)}/duplicate`,
        { name: customName },
      );
      if (data?.success !== true || !data.plan) {
        throw new Error('The server could not duplicate this plan.');
      }
      await loadPlans(authenticatedUserId);
      return normalizePlan(data.plan);
    },
    [authenticatedUserId, loadPlans],
  );

  const deletePlan = useCallback(
    async (id, replacementActivePlanId) => {
      if (plans.length <= 1) {
        return {
          ok: false,
          reason: 'At least one financial plan must remain.',
        };
      }
      const target = plans.find((plan) => plan.id === id);
      if (target?.isActive && !replacementActivePlanId) {
        return {
          ok: false,
          reason: 'Please select another active plan before deleting the active plan.',
        };
      }
      try {
        const { data } = await apiClient.delete(
          `/plans/${encodeURIComponent(id)}`,
          {
            data: replacementActivePlanId
              ? { replacementActivePlanId }
              : {},
          },
        );
        if (data?.success !== true) {
          throw new Error('The server could not delete this plan.');
        }
        await loadPlans(authenticatedUserId);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          reason: getPlanError(error),
        };
      }
    },
    [authenticatedUserId, plans, loadPlans],
  );

  const setActivePlanId = useCallback(
    async (id) => {
      const { data } = await apiClient.post(
        `/plans/${encodeURIComponent(id)}/set-active`,
      );
      if (data?.success !== true || !data.plan) {
        throw new Error('The server could not set this plan as active.');
      }
      await loadPlans(authenticatedUserId);
      return normalizePlan(data.plan);
    },
    [authenticatedUserId, loadPlans],
  );

  const resetDemoPlans = useCallback(
    () => refreshPlans(),
    [refreshPlans],
  );

  const value = useMemo(
    () => ({
      plans,
      activePlan,
      activePlanId: activePlan?.id || null,
      isPlansLoading:
        isAuthLoading ||
        (Boolean(authenticatedUserId) &&
          (state.userId !== authenticatedUserId || state.isLoading)),
      plansError:
        state.userId === authenticatedUserId ? state.error : '',
      refreshPlans,
      setActivePlanId,
      createPlan,
      updatePlan,
      savePlanBaseline,
      resetPlanField,
      resetEntirePlan,
      duplicatePlan,
      deletePlan,
      resetDemoPlans,
    }),
    [
      plans,
      activePlan,
      isAuthLoading,
      authenticatedUserId,
      state,
      refreshPlans,
      setActivePlanId,
      createPlan,
      updatePlan,
      savePlanBaseline,
      resetPlanField,
      resetEntirePlan,
      duplicatePlan,
      deletePlan,
      resetDemoPlans,
    ],
  );

  return (
    <PlansContext.Provider value={value}>
      {children}
    </PlansContext.Provider>
  );
}

export function usePlans() {
  const ctx = useContext(PlansContext);
  if (!ctx) {
    throw new Error('usePlans must be used inside PlansProvider');
  }
  return ctx;
}
