import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  EntryType,
  INCOME_CATEGORIES,
  LedgerEntry,
  PAYMENT_MODES,
  formatINR,
  formatShortDate,
  getTodayISO,
  offsetDateISO,
} from '../types/bakery';

interface LedgerViewProps {
  mode: EntryType;
  entries: LedgerEntry[];
  loading: boolean;
  onAddEntry: (type: EntryType) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

type DateFilter = 'all' | 'today' | '7d' | 'month';

export function LedgerView({
  mode,
  entries,
  loading,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
}: LedgerViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState<DateFilter>('month');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);
  const weekAgo = offsetDateISO(today, -6);

  const categories = mode === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const isIncome = mode === 'income';

  const modeEntries = useMemo(() => entries.filter((e) => e.type === mode), [entries, mode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modeEntries.filter((entry) => {
      if (dateFilter === 'today' && entry.date !== today) return false;
      if (dateFilter === '7d' && entry.date < weekAgo) return false;
      if (dateFilter === 'month' && !entry.date.startsWith(currentMonth)) return false;
      if (categoryFilter !== 'All' && entry.category !== categoryFilter) return false;
      if (paymentFilter !== 'All' && entry.paymentMode !== paymentFilter) return false;
      if (q) {
        const hay = `${entry.title} ${entry.vendorOrSource} ${entry.category} ${entry.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [modeEntries, dateFilter, categoryFilter, paymentFilter, search, today, weekAgo, currentMonth]);

  const summary = useMemo(() => {
    let total = 0;
    const byPayment: Record<string, number> = { Cash: 0, UPI: 0, Card: 0, 'Bank Transfer': 0 };
    const byCategory: Record<string, number> = {};

    for (const e of filtered) {
      total += e.amount;
      byPayment[e.paymentMode] = (byPayment[e.paymentMode] || 0) + e.amount;
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    }

    const avg = filtered.length > 0 ? total / filtered.length : 0;
    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return { total, byPayment, avg, topCategories };
  }, [filtered]);

  const handleQuickDelete = async (entryId: string) => {
    setDeletingId(entryId);
    try {
      await onDeleteEntry(entryId);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-xl bg-white border border-parchment-200 animate-pulse" />
        <div className="h-80 rounded-xl bg-white border border-parchment-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="sm:col-span-2 lg:col-span-1 rounded-xl bg-white border border-parchment-200 p-5">
          <div className="text-xs font-medium text-cocoa-600 mb-1.5">
            {isIncome ? 'Filtered Income' : 'Filtered Expenses'}
          </div>
          <div
            className={`font-mono-num text-2xl font-semibold ${
              isIncome ? 'text-burgundy-800' : 'text-chestnut-700'
            }`}
          >
            {formatINR(summary.total)}
          </div>
          <div className="text-xs text-cocoa-500 mt-1 font-mono-num">
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'} · Avg {formatINR(summary.avg)}
          </div>
        </div>

        {PAYMENT_MODES.map((pm) => (
          <div key={pm} className="rounded-xl bg-white border border-parchment-200 p-5">
            <div className="text-xs font-medium text-cocoa-600 mb-1.5">{pm}</div>
            <div className="font-mono-num text-xl font-semibold text-espresso-950">
              {formatINR(summary.byPayment[pm] || 0)}
            </div>
            <div className="text-xs text-cocoa-500 mt-1 font-mono-num">
              {summary.total > 0 ? (((summary.byPayment[pm] || 0) / summary.total) * 100).toFixed(0) : 0}% share
            </div>
          </div>
        ))}
      </div>

      {/* Top Categories Strip (when populated) */}
      {summary.topCategories.length > 0 && (
        <div className="rounded-xl bg-white border border-parchment-200 p-5">
          <div className="text-xs font-medium text-cocoa-600 mb-3">
            {isIncome ? 'Leading revenue channels' : 'Leading expense categories'} (current filter)
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {summary.topCategories.map(([cat, amt]) => {
              const pct = summary.total > 0 ? (amt / summary.total) * 100 : 0;
              return (
                <div key={cat}>
                  <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                    <span className="font-medium text-espresso-900 truncate">{cat}</span>
                    <span className="font-mono-num text-espresso-950 shrink-0">{formatINR(amt)}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-parchment-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isIncome ? 'bg-burgundy-700' : 'bg-chestnut-600'}`}
                      style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Toolbar + Table */}
      <div className="rounded-xl bg-white border border-parchment-200 overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-parchment-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-cocoa-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder={isIncome ? 'Search sales, customer...' : 'Search bills, supplier...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            >
              <option value="All">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by payment mode"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            >
              <option value="All">All modes</option>
              {PAYMENT_MODES.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-parchment-100 border border-parchment-200">
              {([
                { id: 'today', label: 'Today' },
                { id: '7d', label: '7 Days' },
                { id: 'month', label: 'This Month' },
                { id: 'all', label: 'All' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDateFilter(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    dateFilter === opt.id
                      ? 'bg-white text-espresso-950 border border-parchment-200'
                      : 'text-cocoa-600 hover:text-espresso-950'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onAddEntry(mode)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isIncome ? 'bg-burgundy-700 hover:bg-burgundy-800' : 'bg-chestnut-600 hover:bg-chestnut-700'
              }`}
            >
              <Plus className="w-4 h-4" />
              {isIncome ? 'Add Income' : 'Add Expense'}
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-espresso-900 mb-1">
              No {isIncome ? 'income entries' : 'expenses'} match this filter
            </p>
            <p className="text-xs text-cocoa-500 mb-5">
              Switch the date range or record a new {isIncome ? 'sale' : 'expense'} in rupees.
            </p>
            <button
              type="button"
              onClick={() => onAddEntry(mode)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isIncome ? 'bg-burgundy-700 hover:bg-burgundy-800' : 'bg-chestnut-600 hover:bg-chestnut-700'
              }`}
            >
              <Plus className="w-4 h-4" />
              {isIncome ? 'Record First Sale' : 'Record First Expense'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-parchment-200 bg-parchment-50 text-xs font-medium text-cocoa-600">
                  <th className="py-3 px-6 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    {isIncome ? 'Customer / Channel' : 'Supplier'}
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Mode</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amount (₹)</th>
                  <th className="py-3 px-6 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment-100">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-parchment-50 transition-colors">
                    <td className="py-3 px-6 font-mono-num text-xs text-cocoa-600 whitespace-nowrap">
                      {formatShortDate(entry.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-espresso-950">{entry.title}</div>
                      {entry.notes && (
                        <div className="text-xs text-cocoa-500 max-w-xs truncate">{entry.notes}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-cocoa-600 whitespace-nowrap">{entry.category}</td>
                    <td className="py-3 px-4 text-xs text-cocoa-600 whitespace-nowrap">
                      {entry.vendorOrSource || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-cocoa-600 whitespace-nowrap">
                      {entry.paymentMode}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-num font-medium whitespace-nowrap ${
                        isIncome ? 'text-burgundy-800' : 'text-chestnut-700'
                      }`}
                    >
                      {isIncome ? '+' : '−'}
                      {formatINR(entry.amount)}
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditEntry(entry)}
                          aria-label={`Edit ${entry.title}`}
                          className="p-1.5 rounded-md text-cocoa-600 hover:text-espresso-950 hover:bg-parchment-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === entry.id}
                          onClick={() => handleQuickDelete(entry.id)}
                          aria-label={`Delete ${entry.title}`}
                          className="p-1.5 rounded-md text-cocoa-500 hover:text-burgundy-700 hover:bg-burgundy-50 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
