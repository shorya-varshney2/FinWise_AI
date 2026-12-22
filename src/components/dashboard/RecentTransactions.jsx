import { ArrowDownLeft, ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFormatters } from '../../hooks/useFormatters';
import { formatINR } from '../../utils/formatters';
import Badge from '../ui/Badge';
import Card from '../ui/Card';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'income', label: 'Income' },
  { id: 'expense', label: 'Expenses' },
];

/**
 * Filterable recent transactions table displaying INR-formatted amounts and DD/MM/YYYY dates.
 */
export default function RecentTransactions({ transactions = [] }) {
  const { formatDisplayDate } = useFormatters();
  const formatMoney = formatINR;
  const [activeFilter, setActiveFilter] = useState('all');
  const [query, setQuery] = useState('');

  const filteredTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return transactions
      .filter((txn) => {
        const matchesType =
          activeFilter === 'all' || txn.type === activeFilter;
        const matchesSearch =
          !normalizedQuery ||
          (txn.description || '').toLowerCase().includes(normalizedQuery) ||
          (txn.category || '').toLowerCase().includes(normalizedQuery) ||
          (txn.paymentMethod || '').toLowerCase().includes(normalizedQuery);
        return matchesType && matchesSearch;
      })
      .slice(0, 8);
  }, [transactions, activeFilter, query]);

  return (
    <Card>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#241017] sm:text-lg">
            Recent Transactions
          </h2>
          <p className="mt-0.5 text-xs text-[#6E5660]">
            Latest recorded bank, UPI, and card transactions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E5660]" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter transactions..."
              aria-label="Filter recent transactions"
              className="w-44 rounded-xl border border-[#54152B]/12 bg-[#FFF8EC]/60 py-1.5 pr-3 pl-8 text-xs text-[#241017] placeholder:text-[#6E5660]/70 focus:border-[#7A1F3D] focus:bg-white focus:outline-none sm:w-48"
            />
          </div>

          <div className="inline-flex rounded-xl border border-[#54152B]/12 bg-[#FFF8EC] p-0.5 text-xs font-semibold">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  activeFilter === tab.id
                    ? 'bg-[#54152B] text-[#FFF8EC]'
                    : 'text-[#6E5660] hover:text-[#54152B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            to="/transactions"
            className="hidden text-xs font-semibold text-[#7A1F3D] hover:underline sm:inline"
          >
            Manage all
          </Link>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        {filteredTransactions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#54152B]/15 bg-[#FFF8EC]/50 py-10 text-center">
            <p className="text-sm font-semibold text-[#54152B]">
              No matching transactions
            </p>
            <p className="mt-1 text-xs text-[#6E5660]">
              Try clearing your search filter or switching transaction tabs.
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#54152B]/10 text-[11px] font-semibold uppercase tracking-wider text-[#6E5660]">
                <th className="pb-3 pl-1">Transaction</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Method</th>
                <th className="pr-1 pb-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#54152B]/8">
              {filteredTransactions.map((txn) => {
                const isIncome = txn.type === 'income';
                const signedAmount = isIncome
                  ? Math.abs(txn.amount)
                  : -Math.abs(txn.amount);
                return (
                  <tr
                    key={txn.id}
                    className="group transition-colors hover:bg-[#FFF8EC]/70"
                  >
                    <td className="py-3.5 pl-1">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isIncome
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#FFF8EC] text-[#54152B] ring-1 ring-[#54152B]/10'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </span>
                        <div>
                          <p className="font-semibold text-[#241017]">
                            {txn.description}
                          </p>
                          <p className="text-[11px] text-[#6E5660]">{txn.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5">
                      <Badge variant="neutral">{txn.category}</Badge>
                    </td>
                    <td className="py-3.5 text-xs font-medium text-[#6E5660]">
                      {formatDisplayDate(txn.date)}
                    </td>
                    <td className="py-3.5 text-xs text-[#6E5660]">
                      {txn.paymentMethod}
                    </td>
                    <td
                      className={`py-3.5 pr-1 text-right font-bold tabular-nums ${
                        isIncome ? 'text-emerald-700' : 'text-[#241017]'
                      }`}
                    >
                      {formatMoney(signedAmount, { showSign: true })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}
