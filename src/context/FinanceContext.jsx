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
import {
  buildCategoryBreakdown,
  buildMonthlyCashflowSeries,
  summarizeTransactions,
} from '../utils/reportCalculations';

const FinanceContext = createContext(null);
const EMPTY_TRANSACTIONS = [];
const EMPTY_BUDGETS = [];
const EMPTY_GOALS = [];

function normalizeTransaction(transaction) {
  const parsedDate = new Date(transaction.date);
  return {
    ...transaction,
    id: String(transaction._id || transaction.id),
    amount: Number(transaction.amount),
    date: Number.isNaN(parsedDate.getTime())
      ? ''
      : parsedDate.toISOString().slice(0, 10),
    description: transaction.description || '',
    paymentMethod: transaction.paymentMethod || '',
  };
}

function normalizeBudget(budget) {
  const amount = Number(budget.amount);
  const spent = Number(budget.spent);
  const id = budget._id || budget.id;
  return {
    ...budget,
    id: id ? String(id) : '',
    amount,
    spent,
    remaining: Number(budget.remaining),
    percentage: Number(budget.percentage),
    isExceeded: Boolean(budget.isExceeded),
    status: budget.status,
  };
}

function normalizeGoal(goal) {
  const parsedDate = new Date(goal.targetDate);
  return {
    ...goal,
    id: String(goal._id || goal.id),
    targetAmount: Number(goal.targetAmount),
    currentAmount: Number(goal.currentAmount),
    remainingAmount: Number(goal.remainingAmount),
    completionPercentage: Number(goal.completionPercentage),
    targetDate: Number.isNaN(parsedDate.getTime())
      ? ''
      : parsedDate.toISOString().slice(0, 10),
    description: goal.description || '',
  };
}

function getTransactionError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Unable to load transactions. Please try again.'
  );
}

function getBudgetError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Unable to load budgets. Please try again.'
  );
}

function getGoalError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Unable to load financial goals. Please try again.'
  );
}

/**
 * Manages actual financial records (transactions, budgets, financial goals).
 * Kept strictly separate from hypothetical financial plans in PlansContext.
 */
export function FinanceProvider({ children }) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const authenticatedUserId = isAuthenticated ? user?.id : null;
  const activeUserIdRef = useRef(authenticatedUserId);
  activeUserIdRef.current = authenticatedUserId;

  const [transactionState, setTransactionState] = useState({
    userId: null,
    transactions: [],
    isLoading: false,
    error: '',
  });
  const [budgetState, setBudgetState] = useState({
    userId: null,
    budgets: [],
    isLoading: false,
    error: '',
  });
  const [goalState, setGoalState] = useState({
    userId: null,
    goals: [],
    isLoading: false,
    error: '',
  });

  const transactions =
    transactionState.userId === authenticatedUserId
      ? transactionState.transactions
      : EMPTY_TRANSACTIONS;
  const budgets =
    budgetState.userId === authenticatedUserId
      ? budgetState.budgets
      : EMPTY_BUDGETS;
  const goals =
    goalState.userId === authenticatedUserId
      ? goalState.goals
      : EMPTY_GOALS;

  const loadTransactions = useCallback(async (userId) => {
    setTransactionState((current) => ({
      userId,
      transactions:
        current.userId === userId ? current.transactions : [],
      isLoading: true,
      error: '',
    }));

    try {
      const transactionsFromApi = [];
      let page = 1;
      let totalPages = 1;

      while (page <= totalPages) {
        const { data } = await apiClient.get('/transactions', {
          params: { page, limit: 100 },
        });
        if (
          data?.success !== true ||
          !Array.isArray(data.transactions) ||
          !Number.isInteger(data.pagination?.totalPages) ||
          data.pagination.totalPages < 0
        ) {
          throw new Error('The server returned an invalid transactions response.');
        }

        transactionsFromApi.push(...data.transactions.map(normalizeTransaction));
        totalPages = data.pagination.totalPages;
        page += 1;
      }

      if (activeUserIdRef.current === userId) {
        setTransactionState({
          userId,
          transactions: transactionsFromApi,
          isLoading: false,
          error: '',
        });
      }
      return true;
    } catch (error) {
      if (activeUserIdRef.current === userId) {
        setTransactionState((current) => ({
          userId,
          transactions:
            current.userId === userId ? current.transactions : [],
          isLoading: false,
          error: getTransactionError(error),
        }));
      }
      return false;
    }
  }, []);

  const loadBudgets = useCallback(async (userId) => {
    setBudgetState((current) => ({
      userId,
      budgets: current.userId === userId ? current.budgets : [],
      isLoading: true,
      error: '',
    }));

    try {
      const { data } = await apiClient.get('/budgets');
      if (data?.success !== true || !Array.isArray(data.budgets)) {
        throw new Error('The server returned an invalid budgets response.');
      }

      const budgetsFromApi = data.budgets.map(normalizeBudget);
      if (
        budgetsFromApi.some(
          (budget) =>
            !budget.id ||
            !Number.isFinite(budget.amount) ||
            !Number.isFinite(budget.spent) ||
            !Number.isFinite(budget.remaining) ||
            !Number.isFinite(budget.percentage) ||
            !['healthy', 'warning', 'exceeded'].includes(budget.status),
        )
      ) {
        throw new Error('The server returned invalid budget values.');
      }

      if (activeUserIdRef.current === userId) {
        setBudgetState({
          userId,
          budgets: budgetsFromApi,
          isLoading: false,
          error: '',
        });
      }
      return true;
    } catch (error) {
      if (activeUserIdRef.current === userId) {
        setBudgetState((current) => ({
          userId,
          budgets: current.userId === userId ? current.budgets : [],
          isLoading: false,
          error: getBudgetError(error),
        }));
      }
      return false;
    }
  }, []);

  const loadGoals = useCallback(async (userId) => {
    setGoalState((current) => ({
      userId,
      goals: current.userId === userId ? current.goals : [],
      isLoading: true,
      error: '',
    }));

    try {
      const { data } = await apiClient.get('/goals');
      if (data?.success !== true || !Array.isArray(data.goals)) {
        throw new Error('The server returned an invalid goals response.');
      }

      const goalsFromApi = data.goals.map(normalizeGoal);
      if (
        goalsFromApi.some(
          (goal) =>
            !goal.id ||
            !Number.isFinite(goal.targetAmount) ||
            goal.targetAmount <= 0 ||
            !Number.isFinite(goal.currentAmount) ||
            goal.currentAmount < 0 ||
            goal.currentAmount > goal.targetAmount ||
            !Number.isFinite(goal.remainingAmount) ||
            !Number.isFinite(goal.completionPercentage) ||
            !['active', 'completed', 'paused'].includes(goal.status) ||
            !goal.targetDate,
        )
      ) {
        throw new Error('The server returned invalid goal values.');
      }

      if (activeUserIdRef.current === userId) {
        setGoalState({
          userId,
          goals: goalsFromApi,
          isLoading: false,
          error: '',
        });
      }
      return true;
    } catch (error) {
      if (activeUserIdRef.current === userId) {
        setGoalState((current) => ({
          userId,
          goals: current.userId === userId ? current.goals : [],
          isLoading: false,
          error: getGoalError(error),
        }));
      }
      return false;
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading || !authenticatedUserId) {
      return;
    }
    void loadTransactions(authenticatedUserId);
    void loadBudgets(authenticatedUserId);
    void loadGoals(authenticatedUserId);
  }, [
    isAuthLoading,
    authenticatedUserId,
    loadTransactions,
    loadBudgets,
    loadGoals,
  ]);

  const addTransaction = useCallback(
    async (transaction) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before adding a transaction.');
      }

      const { data } = await apiClient.post('/transactions', transaction);
      if (data?.success !== true || !data.transaction) {
        throw new Error('The server returned an invalid transaction response.');
      }
      await Promise.all([
        loadTransactions(authenticatedUserId),
        loadBudgets(authenticatedUserId),
      ]);
      return normalizeTransaction(data.transaction);
    },
    [authenticatedUserId, loadTransactions, loadBudgets],
  );

  const updateTransaction = useCallback(
    async (id, updates) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before updating a transaction.');
      }

      const { data } = await apiClient.put(
        `/transactions/${encodeURIComponent(id)}`,
        updates,
      );
      if (data?.success !== true || !data.transaction) {
        throw new Error('The server returned an invalid transaction response.');
      }
      await Promise.all([
        loadTransactions(authenticatedUserId),
        loadBudgets(authenticatedUserId),
      ]);
      return normalizeTransaction(data.transaction);
    },
    [authenticatedUserId, loadTransactions, loadBudgets],
  );

  const deleteTransaction = useCallback(
    async (id) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before deleting a transaction.');
      }

      const { data } = await apiClient.delete(
        `/transactions/${encodeURIComponent(id)}`,
      );
      if (data?.success !== true) {
        throw new Error('The server could not delete this transaction.');
      }
      await Promise.all([
        loadTransactions(authenticatedUserId),
        loadBudgets(authenticatedUserId),
      ]);
      return data;
    },
    [authenticatedUserId, loadTransactions, loadBudgets],
  );

  const refreshTransactions = useCallback(
    () =>
      authenticatedUserId
        ? loadTransactions(authenticatedUserId)
        : Promise.resolve(false),
    [authenticatedUserId, loadTransactions],
  );

  const addBudget = useCallback(
    async (budget) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before creating a budget.');
      }

      const { data } = await apiClient.post('/budgets', budget);
      if (data?.success !== true || !data.budget) {
        throw new Error('The server returned an invalid budget response.');
      }
      await loadBudgets(authenticatedUserId);
      return normalizeBudget(data.budget);
    },
    [authenticatedUserId, loadBudgets],
  );

  const updateBudget = useCallback(
    async (id, updates) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before updating a budget.');
      }

      const { data } = await apiClient.put(
        `/budgets/${encodeURIComponent(id)}`,
        updates,
      );
      if (data?.success !== true || !data.budget) {
        throw new Error('The server returned an invalid budget response.');
      }
      await loadBudgets(authenticatedUserId);
      return normalizeBudget(data.budget);
    },
    [authenticatedUserId, loadBudgets],
  );

  const deleteBudget = useCallback(
    async (id) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before deleting a budget.');
      }

      const { data } = await apiClient.delete(
        `/budgets/${encodeURIComponent(id)}`,
      );
      if (data?.success !== true) {
        throw new Error('The server could not delete this budget.');
      }
      await loadBudgets(authenticatedUserId);
      return data;
    },
    [authenticatedUserId, loadBudgets],
  );

  const refreshBudgets = useCallback(
    () =>
      authenticatedUserId
        ? loadBudgets(authenticatedUserId)
        : Promise.resolve(false),
    [authenticatedUserId, loadBudgets],
  );

  const addGoal = useCallback(
    async (goal) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before creating a goal.');
      }

      const { data } = await apiClient.post('/goals', goal);
      if (data?.success !== true || !data.goal) {
        throw new Error('The server returned an invalid goal response.');
      }
      await loadGoals(authenticatedUserId);
      return normalizeGoal(data.goal);
    },
    [authenticatedUserId, loadGoals],
  );

  const updateGoal = useCallback(
    async (id, updates) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before updating a goal.');
      }

      const { data } = await apiClient.put(
        `/goals/${encodeURIComponent(id)}`,
        updates,
      );
      if (data?.success !== true || !data.goal) {
        throw new Error('The server returned an invalid goal response.');
      }
      await loadGoals(authenticatedUserId);
      return normalizeGoal(data.goal);
    },
    [authenticatedUserId, loadGoals],
  );

  const deleteGoal = useCallback(
    async (id) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before deleting a goal.');
      }

      const { data } = await apiClient.delete(
        `/goals/${encodeURIComponent(id)}`,
      );
      if (data?.success !== true) {
        throw new Error('The server could not delete this goal.');
      }
      await loadGoals(authenticatedUserId);
      return data;
    },
    [authenticatedUserId, loadGoals],
  );

  const contributeToGoal = useCallback(
    async (id, amount) => {
      if (!authenticatedUserId) {
        throw new Error('Sign in before contributing to a goal.');
      }

      const { data } = await apiClient.post(
        `/goals/${encodeURIComponent(id)}/contribute`,
        { amount },
      );
      if (data?.success !== true || !data.goal) {
        throw new Error('The server returned an invalid contribution response.');
      }
      await loadGoals(authenticatedUserId);
      return normalizeGoal(data.goal);
    },
    [authenticatedUserId, loadGoals],
  );

  const refreshGoals = useCallback(
    () =>
      authenticatedUserId
        ? loadGoals(authenticatedUserId)
        : Promise.resolve(false),
    [authenticatedUserId, loadGoals],
  );

  const metrics = useMemo(() => {
    const sortedTransactions = [...transactions].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
    const { totalIncome, totalExpenses } = summarizeTransactions(sortedTransactions);
    const availableBalance = Math.max(0, totalIncome - totalExpenses);
    const goalsReserveTotal = goals.reduce(
      (sum, goal) => sum + (Number(goal.currentAmount) || 0),
      0,
    );
    const totalSavings = totalIncome - totalExpenses;
    const savingsPercentage =
      totalIncome > 0
        ? Number((((totalIncome - totalExpenses) / totalIncome) * 100).toFixed(1))
        : 0;

    const previousMonthSummary = buildMonthlyCashflowSeries(sortedTransactions);
    const latestMonth = previousMonthSummary[previousMonthSummary.length - 1] || {
      income: 0,
      expenses: 0,
      savings: 0,
      month: 'Dec',
    };
    const priorMonth = previousMonthSummary[previousMonthSummary.length - 2] || latestMonth;
    const activeGoals = goals.filter((goal) => goal.status === 'active');
    const completedGoals = goals.filter((goal) => goal.status === 'completed');
    const pausedGoals = goals.filter((goal) => goal.status === 'paused');
    const goalTargetTotal = goals.reduce(
      (sum, goal) => sum + (Number(goal.targetAmount) || 0),
      0,
    );
    const goalRemainingTotal = goals.reduce(
      (sum, goal) => sum + (Number(goal.remainingAmount) || 0),
      0,
    );

    return {
      sortedTransactions,
      totalIncome,
      totalExpenses,
      availableBalance,
      totalSavings,
      savingsPercentage,
      monthlyCashflowSeries: previousMonthSummary,
      expenseDistribution: buildCategoryBreakdown(sortedTransactions, 'expense'),
      incomeDistribution: buildCategoryBreakdown(sortedTransactions, 'income'),
      budgetProgress: budgets,
      goalSummary: {
        count: goals.length,
        activeCount: activeGoals.length,
        completedCount: completedGoals.length,
        pausedCount: pausedGoals.length,
        totalSaved: goalsReserveTotal,
        targetTotal: goalTargetTotal,
        remainingTotal: goalRemainingTotal,
      },
      latestMonth,
      priorMonth,
    };
  }, [transactions, budgets, goals]);

  const value = useMemo(
    () => ({
      transactions: metrics.sortedTransactions,
      isTransactionsLoading:
        isAuthLoading ||
        (Boolean(authenticatedUserId) &&
          (transactionState.userId !== authenticatedUserId ||
            transactionState.isLoading)),
      transactionsError:
        transactionState.userId === authenticatedUserId
          ? transactionState.error
          : '',
      isBudgetsLoading:
        isAuthLoading ||
        (Boolean(authenticatedUserId) &&
          (budgetState.userId !== authenticatedUserId ||
            budgetState.isLoading)),
      budgetsError:
        budgetState.userId === authenticatedUserId ? budgetState.error : '',
      refreshBudgets,
      budgets,
      isGoalsLoading:
        isAuthLoading ||
        (Boolean(authenticatedUserId) &&
          (goalState.userId !== authenticatedUserId || goalState.isLoading)),
      goalsError:
        goalState.userId === authenticatedUserId ? goalState.error : '',
      refreshGoals,
      goals,
      metrics,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      refreshTransactions,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      contributeToGoal,
    }),
    [
      metrics,
      isAuthLoading,
      authenticatedUserId,
      transactionState,
      budgetState,
      goalState,
      refreshTransactions,
      refreshBudgets,
      refreshGoals,
      budgets,
      goals,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      contributeToGoal,
    ],
  );

  return (
    <FinanceContext.Provider value={value}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
