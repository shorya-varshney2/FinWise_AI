import ExpenseDistributionChart from '../components/dashboard/ExpenseDistributionChart';
import IncomeExpenseChart from '../components/dashboard/IncomeExpenseChart';
import MonthlyOverviewCard from '../components/dashboard/MonthlyOverviewCard';
import OverviewCards from '../components/dashboard/OverviewCards';
import RecentTransactions from '../components/dashboard/RecentTransactions';
import SpendingInsightsCard from '../components/dashboard/SpendingInsightsCard';
import { useFinance } from '../context/FinanceContext';
import { usePlans } from '../context/PlansContext';

/**
 * Primary FinWise AI dashboard combining actual cash-flow KPIs, charts,
 * expense distribution, monthly overview, AI insights, and recent transactions.
 */
export default function DashboardPage() {
  const { transactions, metrics } = useFinance();
  const { activePlan } = usePlans();

  return (
    <div className="animate-fade-slide-up space-y-6">
      <OverviewCards metrics={metrics} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <IncomeExpenseChart data={metrics.monthlyCashflowSeries} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ExpenseDistributionChart data={metrics.expenseDistribution} />
            <MonthlyOverviewCard metrics={metrics} activePlan={activePlan} />
          </div>
        </div>

        <div className="xl:col-span-1">
          <SpendingInsightsCard metrics={metrics} activePlan={activePlan} />
        </div>
      </div>

      <RecentTransactions transactions={transactions} />
    </div>
  );
}
