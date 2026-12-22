import {
  CreditCard,
  Percent,
  PiggyBank,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useFormatters } from '../../hooks/useFormatters';
import StatCard from '../ui/StatCard';

/**
 * Renders the 5 core Dashboard KPI cards:
 * Available Balance, Total Income, Total Expenses, Total Savings, and Savings Percentage.
 */
export default function OverviewCards({ metrics }) {
  const { formatMoney } = useFormatters();
  const {
    availableBalance = 0,
    totalIncome = 0,
    totalExpenses = 0,
    totalSavings = 0,
    savingsPercentage = 0,
    sortedTransactions = [],
    goalSummary = null,
  } = metrics || {};

  const incomeCount = sortedTransactions.filter((t) => t.type === 'income').length;
  const expenseCount = sortedTransactions.filter((t) => t.type === 'expense').length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <StatCard
        title="Available Balance"
        amount={availableBalance}
        delta={8.4}
        trend="up"
        isPositiveGood
        subtitle="Net cash surplus"
        icon={Wallet}
        highlight
      />
      <StatCard
        title="Total Income"
        amount={totalIncome}
        delta={5.8}
        trend="up"
        isPositiveGood
        subtitle={`${incomeCount} inflow entries`}
        icon={TrendingUp}
      />
      <StatCard
        title="Total Expenses"
        amount={totalExpenses}
        delta={-2.4}
        trend="down"
        isPositiveGood={false}
        subtitle={`${expenseCount} expense entries`}
        icon={CreditCard}
      />
      <StatCard
        title="Total Savings"
        amount={totalSavings}
        delta={11.2}
        trend="up"
        isPositiveGood
        subtitle={
          goalSummary
            ? `${formatMoney(goalSummary.totalSaved)} in ${goalSummary.count} goals`
            : 'Balance + Goal reserves'
        }
        icon={PiggyBank}
      />
      <StatCard
        title="Savings Percentage"
        formattedValue={`${savingsPercentage.toFixed(1)}%`}
        deltaLabel={savingsPercentage >= 35 ? 'Healthy' : 'Needs Boost'}
        trend={savingsPercentage >= 35 ? 'up' : 'down'}
        isPositiveGood
        subtitle="Target: ≥ 35.0% of income"
        icon={Percent}
      />
    </div>
  );
}
