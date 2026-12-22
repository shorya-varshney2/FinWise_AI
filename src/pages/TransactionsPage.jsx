import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import TransactionFormModal from '../components/transactions/TransactionFormModal';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import { useFinance } from '../context/FinanceContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '../data/mockFinancialData';
import { useFormatters } from '../hooks/useFormatters';
import { formatINR } from '../utils/formatters';

/**
 * Full Transactions Ledger supporting Add, Edit, Delete, Search, Type, Category, and Date filtering.
 */
export default function TransactionsPage() {
  const {
    transactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    isTransactionsLoading,
    transactionsError,
    refreshTransactions,
  } = useFinance();
  const { formatDisplayDate } = useFormatters();
  const formatMoney = formatINR;

  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [query, setQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTxn, setEditingTxn] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const allCategories = useMemo(
    () =>
      Array.from(
        new Set([
          ...INCOME_CATEGORIES,
          ...EXPENSE_CATEGORIES,
          ...transactions.map((txn) => txn.category).filter(Boolean),
        ]),
      ),
    [transactions],
  );

  const filteredTransactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((txn) => {
      if (typeFilter !== 'all' && txn.type !== typeFilter) return false;
      if (categoryFilter !== 'ALL' && txn.category !== categoryFilter) {
        return false;
      }
      if (fromDate && txn.date < fromDate) return false;
      if (toDate && txn.date > toDate) return false;
      if (
        q &&
        !(txn.description || '').toLowerCase().includes(q) &&
        !(txn.category || '').toLowerCase().includes(q) &&
        !txn.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, fromDate, toDate, query]);

  const summary = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, txn) => {
        const amt = Math.abs(txn.amount);
        if (txn.type === 'income') acc.income += amt;
        else acc.expenses += amt;
        return acc;
      },
      { income: 0, expenses: 0 },
    );
  }, [filteredTransactions]);

  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const visiblePage = Math.min(currentPage, pageCount);
  const firstVisibleIndex = (visiblePage - 1) * pageSize;
  const pageTransactions = filteredTransactions.slice(
    firstVisibleIndex,
    firstVisibleIndex + pageSize,
  );

  async function handleSave(formData) {
    if (editingTxn) {
      await updateTransaction(editingTxn.id, formData);
    } else {
      await addTransaction(formData);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteTransaction(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          'Unable to delete this transaction. Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      {/* Header Action Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#241017]">
            Transactions Ledger
          </h2>
          <p className="text-xs text-[#6E5660]">
            Add, edit, delete, and filter all recorded income and expense entries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTxn(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#54152B] px-4 py-2.5 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card padding="p-4">
          <p className="text-xs font-semibold text-[#6E5660]">
            Filtered Income
          </p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {formatMoney(summary.income)}
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs font-semibold text-[#6E5660]">
            Filtered Expenses
          </p>
          <p className="mt-1 text-xl font-bold text-[#54152B]">
            {formatMoney(summary.expenses)}
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs font-semibold text-[#6E5660]">
            Net Cash Flow ({filteredTransactions.length} entries)
          </p>
          <p className="mt-1 text-xl font-bold text-[#241017]">
            {formatMoney(summary.income - summary.expenses, { showSign: true })}
          </p>
        </Card>
      </div>

      {/* Filters & Table */}
      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6E5660]" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search description, category, or ID..."
              className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFF8EC]/60 py-2 pr-3 pl-9 text-xs text-[#241017] focus:border-[#7A1F3D] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by type"
            className="rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#54152B] focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="income">Income Only</option>
            <option value="expense">Expenses Only</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by category"
            className="rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#54152B] focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(event) => {
                setFromDate(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="From date"
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-2.5 py-2 text-xs text-[#241017] focus:outline-none"
            />
            <input
              type="date"
              value={toDate}
              onChange={(event) => {
                setToDate(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="To date"
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-2.5 py-2 text-xs text-[#241017] focus:outline-none"
            />
          </div>
        </div>

        {(typeFilter !== 'all' ||
          categoryFilter !== 'ALL' ||
          fromDate ||
          toDate ||
          query) && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setCategoryFilter('ALL');
                setFromDate('');
                setToDate('');
                setQuery('');
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-[#7A1F3D] hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}

        {transactionsError && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <span>{transactionsError}</span>
            <button
              type="button"
              onClick={() => void refreshTransactions()}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="mt-5 overflow-x-auto">
          {isTransactionsLoading && transactions.length === 0 ? (
            <p role="status" className="py-8 text-center text-sm text-[#6E5660]">
              Loading transactions...
            </p>
          ) : filteredTransactions.length === 0 ? (
            <EmptyState
              icon={ArrowLeftRight}
              title={
                transactionsError && transactions.length === 0
                  ? 'Transactions unavailable'
                  : 'No transactions found'
              }
              description={
                transactionsError && transactions.length === 0
                  ? 'Retry loading your transactions or try again later.'
                  : 'Adjust your search or date filters, or add a new transaction.'
              }
              action={
                transactionsError && transactions.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => void refreshTransactions()}
                    className="text-xs font-semibold text-[#7A1F3D] hover:underline"
                  >
                    Retry
                  </button>
                ) : null
              }
            />
          ) : (
            <table className="w-full min-w-[660px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#54152B]/10 text-[11px] font-semibold uppercase tracking-wider text-[#6E5660]">
                  <th className="pb-3 pl-1">Transaction</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Method</th>
                  <th className="pb-3 text-right">Amount</th>
                  <th className="pr-1 pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#54152B]/8">
                {pageTransactions.map((txn) => {
                  const isIncome = txn.type === 'income';
                  const signed = isIncome
                    ? Math.abs(txn.amount)
                    : -Math.abs(txn.amount);
                  return (
                    <tr key={txn.id} className="hover:bg-[#FFF8EC]/60">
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
                            <p className="text-[11px] text-[#6E5660]">
                              {txn.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5">
                        <Badge variant="neutral">{txn.category}</Badge>
                      </td>
                      <td className="py-3.5 text-xs text-[#6E5660]">
                        {formatDisplayDate(txn.date)}
                      </td>
                      <td className="py-3.5 text-xs text-[#6E5660]">
                        {txn.paymentMethod || '—'}
                      </td>
                      <td
                        className={`py-3.5 text-right font-bold tabular-nums ${
                          isIncome ? 'text-emerald-700' : 'text-[#241017]'
                        }`}
                      >
                        {formatMoney(signed, { showSign: true })}
                      </td>
                      <td className="py-3.5 pr-1 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTxn(txn);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit ${txn.description}`}
                            className="rounded-lg p-1.5 text-[#54152B] transition hover:bg-[#FFF8EC]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(txn)}
                            aria-label={`Delete ${txn.description}`}
                            className="rounded-lg p-1.5 text-rose-700 transition hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!isTransactionsLoading && filteredTransactions.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E5660]">
            <span>
              Showing {firstVisibleIndex + 1}–
              {Math.min(firstVisibleIndex + pageSize, filteredTransactions.length)} of{' '}
              {filteredTransactions.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={visiblePage <= 1}
                onClick={() => setCurrentPage(visiblePage - 1)}
                className="rounded-lg border border-[#54152B]/15 px-3 py-1.5 font-semibold text-[#54152B] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span>
                Page {visiblePage} of {pageCount}
              </span>
              <button
                type="button"
                disabled={visiblePage >= pageCount}
                onClick={() => setCurrentPage(visiblePage + 1)}
                className="rounded-lg border border-[#54152B]/15 px-3 py-1.5 font-semibold text-[#54152B] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>

      <TransactionFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTxn(null);
        }}
        onSubmit={handleSave}
        initialTransaction={editingTxn}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        onConfirm={handleDelete}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleteTarget?.description}" (${formatMoney(deleteTarget?.amount || 0)})? This action removes the record permanently.`}
        confirmLabel="Delete Transaction"
        confirmDisabled={isDeleting}
      >
        {deleteError && (
          <p role="alert" className="text-sm text-rose-700">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
