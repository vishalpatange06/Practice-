import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  BakeryProfile,
  CategoryBudget,
  DEFAULT_CATEGORY_BUDGETS,
  DailyClosing,
  EXPENSE_CATEGORIES,
  LedgerEntry,
  formatINR,
  formatMonthLabel,
  formatShortDate,
  getTodayISO,
} from '../types/bakery';

interface BudgetsClosingViewProps {
  profile: BakeryProfile;
  entries: LedgerEntry[];
  budgets: CategoryBudget[];
  closings: DailyClosing[];
  onSaveBudget: (category: string, monthlyLimit: number) => Promise<void>;
  onSaveClosing: (input: {
    date: string;
    openingCash: number;
    cashSales: number;
    cashExpenses: number;
    countedCash: number;
    notes: string;
  }) => Promise<void>;
}

type SubTab = 'budgets' | 'closing';

export function BudgetsClosingView({
  profile,
  entries,
  budgets,
  closings,
  onSaveBudget,
  onSaveClosing,
}: BudgetsClosingViewProps) {
  const [subTab, setSubTab] = useState<SubTab>('budgets');
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);

  // Budgets state
  const [draftLimits, setDraftLimits] = useState<Record<string, string>>({});
  const [savingCat, setSavingCat] = useState<string | null>(null);
  const [savedCat, setSavedCat] = useState<string | null>(null);

  // Closing state
  const [closingDate, setClosingDate] = useState(today);
  const existingClosing = useMemo(
    () => closings.find((c) => c.date === closingDate) || null,
    [closings, closingDate]
  );

  const [openingCash, setOpeningCash] = useState<string>(String(profile.openingCashBalance || 0));
  const [countedCash, setCountedCash] = useState<string>('');
  const [closingNotes, setClosingNotes] = useState<string>('');
  const [savingClosing, setSavingClosing] = useState(false);
  const [closingSavedBanner, setClosingSavedBanner] = useState(false);
  const [closingError, setClosingError] = useState<string | null>(null);

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of entries) {
      if (e.type === 'expense' && e.date.startsWith(currentMonth)) {
        map[e.category] = (map[e.category] || 0) + e.amount;
      }
    }
    return map;
  }, [entries, currentMonth]);

  const budgetRows = useMemo(() => {
    const savedMap: Record<string, number> = {};
    for (const b of budgets) savedMap[b.category] = b.monthlyLimit;
    return EXPENSE_CATEGORIES.map((category) => {
      const limit = savedMap[category] ?? DEFAULT_CATEGORY_BUDGETS[category] ?? 0;
      const spent = spentByCategory[category] ?? 0;
      const remaining = limit - spent;
      const ratio = limit > 0 ? (spent / limit) * 100 : 0;
      const status =
        limit > 0 && spent > limit
          ? 'Over limit'
          : limit > 0 && ratio >= 80
            ? 'Near limit'
            : 'Within limit';
      return { category, limit, spent, remaining, ratio, status };
    });
  }, [budgets, spentByCategory]);

  const totalBudget = budgetRows.reduce((s, r) => s + r.limit, 0);
  const totalSpent = budgetRows.reduce((s, r) => s + r.spent, 0);

  const handleSaveCategory = async (category: string, currentLimit: number) => {
    const raw = draftLimits[category];
    const parsed = raw !== undefined ? Number(raw) : currentLimit;
    if (!Number.isFinite(parsed) || parsed < 0) return;

    setSavingCat(category);
    try {
      await onSaveBudget(category, parsed);
      setSavedCat(category);
      setTimeout(() => setSavedCat((prev) => (prev === category ? null : prev)), 2000);
    } finally {
      setSavingCat(null);
    }
  };

  // Auto-computed daily cash drawer figures
  const drawerStats = useMemo(() => {
    let cashSales = 0;
    let cashExpenses = 0;
    for (const e of entries) {
      if (e.date === closingDate && e.paymentMode === 'Cash') {
        if (e.type === 'income') cashSales += e.amount;
        else cashExpenses += e.amount;
      }
    }
    const open = Number(openingCash) || 0;
    const expected = open + cashSales - cashExpenses;
    const hasCounted = countedCash.trim() !== '';
    const counted = hasCounted ? Number(countedCash) || 0 : expected;
    const variance = hasCounted ? counted - expected : 0;
    return { cashSales, cashExpenses, open, expected, counted, variance, hasCounted };
  }, [entries, closingDate, openingCash, countedCash]);

  const handleDateChange = (nextDate: string) => {
    setClosingDate(nextDate);
    setClosingSavedBanner(false);
    setClosingError(null);
    const match = closings.find((c) => c.date === nextDate);
    if (match) {
      setOpeningCash(String(match.openingCash));
      setCountedCash(String(match.countedCash));
      setClosingNotes(match.notes);
    } else {
      setOpeningCash(String(profile.openingCashBalance || 0));
      setCountedCash('');
      setClosingNotes('');
    }
  };

  const handleSaveClosingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClosingError(null);
    setClosingSavedBanner(false);
    const parsedOpen = Number(openingCash);
    const parsedCounted = Number(countedCash);
    if (!Number.isFinite(parsedOpen) || parsedOpen < 0) {
      setClosingError('Enter a valid opening cash balance.');
      return;
    }
    if (countedCash.trim() === '' || !Number.isFinite(parsedCounted) || parsedCounted < 0) {
      setClosingError('Enter the physical cash counted in the drawer.');
      return;
    }

    setSavingClosing(true);
    try {
      await onSaveClosing({
        date: closingDate,
        openingCash: parsedOpen,
        cashSales: drawerStats.cashSales,
        cashExpenses: drawerStats.cashExpenses,
        countedCash: parsedCounted,
        notes: closingNotes.trim(),
      });
      setClosingSavedBanner(true);
    } catch {
      setClosingError('Could not save cash closing. Please try again.');
    } finally {
      setSavingClosing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-parchment-100 border border-parchment-200">
        <button
          type="button"
          onClick={() => setSubTab('budgets')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'budgets'
              ? 'bg-white text-espresso-950 border border-parchment-200'
              : 'text-cocoa-600 hover:text-espresso-950'
          }`}
        >
          Monthly Expense Budgets
        </button>
        <button
          type="button"
          onClick={() => setSubTab('closing')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'closing'
              ? 'bg-white text-espresso-950 border border-parchment-200'
              : 'text-cocoa-600 hover:text-espresso-950'
          }`}
        >
          Daily Cash Closing
        </button>
      </div>

      {subTab === 'budgets' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-white border border-parchment-200 p-5">
              <div className="text-xs font-medium text-cocoa-600 mb-1.5">
                {formatMonthLabel(currentMonth)} Budget
              </div>
              <div className="font-mono-num text-2xl font-semibold text-espresso-950">
                {formatINR(totalBudget)}
              </div>
              <div className="text-xs text-cocoa-500 mt-1">Across {EXPENSE_CATEGORIES.length} bakery heads</div>
            </div>
            <div className="rounded-xl bg-white border border-parchment-200 p-5">
              <div className="text-xs font-medium text-cocoa-600 mb-1.5">Spent This Month</div>
              <div className="font-mono-num text-2xl font-semibold text-chestnut-700">
                {formatINR(totalSpent)}
              </div>
              <div className="text-xs text-cocoa-500 mt-1 font-mono-num">
                {totalBudget > 0 ? ((totalSpent / totalBudget) * 100).toFixed(1) : 0}% utilized
              </div>
            </div>
            <div className="rounded-xl bg-white border border-parchment-200 p-5">
              <div className="text-xs font-medium text-cocoa-600 mb-1.5">Remaining Headroom</div>
              <div
                className={`font-mono-num text-2xl font-semibold ${
                  totalBudget - totalSpent >= 0 ? 'text-profit-700' : 'text-burgundy-800'
                }`}
              >
                {totalBudget - totalSpent >= 0 ? '' : '−'}
                {formatINR(Math.abs(totalBudget - totalSpent))}
              </div>
              <div className="text-xs text-cocoa-500 mt-1">
                {totalBudget - totalSpent >= 0 ? 'Under monthly cap' : 'Over monthly cap'}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-parchment-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-parchment-200">
              <h2 className="font-display text-lg font-semibold text-espresso-950">
                Category Spending Limits (₹)
              </h2>
              <p className="text-xs text-cocoa-500 mt-0.5">
                Adjust monthly limits for ingredients, packaging, wages, and utilities.
              </p>
            </div>
            <div className="divide-y divide-parchment-100">
              {budgetRows.map((row) => {
                const inputVal = draftLimits[row.category] ?? String(row.limit);
                return (
                  <div
                    key={row.category}
                    className="px-6 py-4 flex flex-col lg:flex-row lg:items-center gap-4"
                  >
                    <div className="lg:w-56 shrink-0">
                      <div className="font-medium text-sm text-espresso-950">{row.category}</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          row.status === 'Over limit'
                            ? 'text-burgundy-700 font-medium'
                            : row.status === 'Near limit'
                              ? 'text-chestnut-700 font-medium'
                              : 'text-cocoa-500'
                        }`}
                      >
                        {row.status}
                        <span className="text-parchment-300 mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono-num">
                          {row.remaining >= 0
                            ? `${formatINR(row.remaining)} left`
                            : `${formatINR(Math.abs(row.remaining))} over`}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-[160px]">
                      <div className="flex items-center justify-between text-xs font-mono-num text-cocoa-600 mb-1.5">
                        <span>{formatINR(row.spent)} spent</span>
                        <span>{row.ratio.toFixed(0)}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-parchment-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.status === 'Over limit' ? 'bg-burgundy-700' : 'bg-chestnut-600'
                          }`}
                          style={{ width: `${Math.min(100, row.ratio)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="relative w-32">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-cocoa-500 font-mono-num">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          aria-label={`Monthly limit for ${row.category}`}
                          value={inputVal}
                          onChange={(e) =>
                            setDraftLimits((prev) => ({ ...prev, [row.category]: e.target.value }))
                          }
                          className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-parchment-300 bg-parchment-50 text-xs font-mono-num text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingCat === row.category}
                        onClick={() => handleSaveCategory(row.category, row.limit)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-parchment-300 bg-white text-xs font-medium text-espresso-900 hover:bg-parchment-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {savedCat === row.category ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-profit-700" />
                            Saved
                          </>
                        ) : savingCat === row.category ? (
                          'Saving...'
                        ) : (
                          'Save'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Closing Form */}
          <form
            onSubmit={handleSaveClosingSubmit}
            className="lg:col-span-6 rounded-xl bg-white border border-parchment-200 p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-espresso-950">
                  Cash Register Closing
                </h2>
                <p className="text-xs text-cocoa-500 mt-0.5">
                  Reconcile physical cash in drawer against today&apos;s Cash entries.
                </p>
              </div>
              <input
                type="date"
                aria-label="Closing date"
                value={closingDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-parchment-300 bg-parchment-50 text-xs font-mono-num text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
              />
            </div>

            {closingError && (
              <div role="alert" className="rounded-lg border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-xs text-burgundy-900">
                {closingError}
              </div>
            )}

            {closingSavedBanner && (
              <div className="rounded-lg border border-profit-700/20 bg-profit-50 px-4 py-3 text-xs text-profit-700 font-medium">
                Cash closing saved for {formatShortDate(closingDate)}.
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="closing-open" className="block text-xs font-medium text-cocoa-600 mb-1.5">
                  Opening Cash Float (₹)
                </label>
                <input
                  id="closing-open"
                  type="number"
                  min="0"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-parchment-300 bg-parchment-50 font-mono-num text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="closing-counted" className="block text-xs font-medium text-cocoa-600 mb-1.5">
                  Actual Counted Cash (₹)
                </label>
                <input
                  id="closing-counted"
                  type="number"
                  min="0"
                  placeholder={String(Math.max(0, Math.round(drawerStats.expected)))}
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-parchment-300 bg-parchment-50 font-mono-num text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-b border-parchment-200 py-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-cocoa-600">Opening cash float</span>
                <span className="font-mono-num text-espresso-950">{formatINR(drawerStats.open)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-cocoa-600">Cash sales logged ({formatShortDate(closingDate)})</span>
                <span className="font-mono-num text-burgundy-800">+{formatINR(drawerStats.cashSales)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-cocoa-600">Cash expenses paid</span>
                <span className="font-mono-num text-chestnut-700">−{formatINR(drawerStats.cashExpenses)}</span>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-parchment-100 font-medium">
                <span className="text-espresso-950">Expected cash in drawer</span>
                <span className="font-mono-num text-espresso-950">{formatINR(drawerStats.expected)}</span>
              </div>
              {drawerStats.hasCounted && (
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-cocoa-600">
                    Variance ({drawerStats.variance === 0 ? 'Exact match' : drawerStats.variance > 0 ? 'Surplus' : 'Shortage'})
                  </span>
                  <span
                    className={`font-mono-num font-medium ${
                      drawerStats.variance === 0
                        ? 'text-profit-700'
                        : drawerStats.variance > 0
                          ? 'text-burgundy-800'
                          : 'text-burgundy-700'
                    }`}
                  >
                    {drawerStats.variance > 0 ? '+' : drawerStats.variance < 0 ? '−' : ''}
                    {formatINR(Math.abs(drawerStats.variance))}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="closing-notes" className="block text-xs font-medium text-cocoa-600 mb-1.5">
                Remarks (optional)
              </label>
              <textarea
                id="closing-notes"
                rows={2}
                maxLength={240}
                placeholder="Notes on loose change, bank deposit, or cash mismatch..."
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingClosing}
              className="w-full py-2.5 rounded-lg bg-burgundy-700 text-white text-sm font-medium hover:bg-burgundy-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingClosing
                ? 'Saving closing...'
                : existingClosing
                  ? 'Update Closing Record'
                  : 'Save Daily Closing'}
            </button>
          </form>

          {/* Closing History */}
          <div className="lg:col-span-6 rounded-xl bg-white border border-parchment-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-parchment-200">
              <h2 className="font-display text-lg font-semibold text-espresso-950">Closing History</h2>
              <p className="text-xs text-cocoa-500 mt-0.5">Recent end-of-day cash drawer reconciliations</p>
            </div>
            {closings.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-cocoa-500">
                No cash closings recorded yet. Save today&apos;s drawer count on the left to start tracking daily accuracy.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-parchment-200 bg-parchment-50 text-xs font-medium text-cocoa-600">
                      <th className="py-3 px-6 whitespace-nowrap">Date</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Expected</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Counted</th>
                      <th className="py-3 px-6 text-right whitespace-nowrap">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-parchment-100">
                    {closings.map((cls) => (
                      <tr
                        key={cls.id}
                        onClick={() => handleDateChange(cls.date)}
                        className="hover:bg-parchment-50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-6 font-mono-num text-xs text-espresso-950 whitespace-nowrap">
                          {formatShortDate(cls.date)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-xs text-cocoa-600 whitespace-nowrap">
                          {formatINR(cls.expectedCash)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-xs text-espresso-950 font-medium whitespace-nowrap">
                          {formatINR(cls.countedCash)}
                        </td>
                        <td
                          className={`py-3 px-6 text-right font-mono-num text-xs font-medium whitespace-nowrap ${
                            cls.variance === 0 ? 'text-profit-700' : 'text-burgundy-800'
                          }`}
                        >
                          {cls.variance === 0
                            ? 'Matched'
                            : `${cls.variance > 0 ? '+' : '−'}${formatINR(Math.abs(cls.variance))}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
