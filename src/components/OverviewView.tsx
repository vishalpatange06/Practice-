import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import {
  BakeryProfile,
  CategoryBudget,
  DEFAULT_CATEGORY_BUDGETS,
  EntryType,
  INDIAN_EXPENSE_PRESETS,
  INDIAN_INCOME_PRESETS,
  LedgerEntry,
  NavTab,
  QuickPresetItem,
  formatCompactINR,
  formatINR,
  formatMonthLabel,
  formatShortDate,
  getTodayISO,
  offsetDateISO,
} from '../types/bakery';

interface OverviewViewProps {
  profile: BakeryProfile;
  entries: LedgerEntry[];
  budgets: CategoryBudget[];
  loading: boolean;
  seeding: boolean;
  onAddEntry: (type: EntryType) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onQuickLog: (type: EntryType, preset: QuickPresetItem) => void;
  onNavigate: (tab: NavTab) => void;
  onSeedSample: () => Promise<void>;
}

type ChartRange = '7d' | '14d' | '30d';

export function OverviewView({
  profile,
  entries,
  budgets,
  loading,
  seeding,
  onAddEntry,
  onEditEntry,
  onQuickLog,
  onNavigate,
  onSeedSample,
}: OverviewViewProps) {
  const [range, setRange] = useState<ChartRange>('7d');
  const [quickTab, setQuickTab] = useState<EntryType>('income');
  const [loggedNote, setLoggedNote] = useState<string | null>(null);
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);

  const handleQuickTap = (preset: QuickPresetItem) => {
    onQuickLog(quickTab, preset);
    setLoggedNote(`Logged ${preset.shortLabel} (${formatINR(preset.amount)}) to today's ${quickTab}.`);
    setTimeout(() => setLoggedNote(null), 2600);
  };

  const metrics = useMemo(() => {
    let todayIncome = 0;
    let todayExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;
    const categoryTotals: Record<string, number> = {};

    for (const entry of entries) {
      if (entry.date === today) {
        if (entry.type === 'income') todayIncome += entry.amount;
        else todayExpense += entry.amount;
      }
      if (entry.date.startsWith(currentMonth)) {
        if (entry.type === 'income') monthIncome += entry.amount;
        else {
          monthExpense += entry.amount;
          categoryTotals[entry.category] = (categoryTotals[entry.category] || 0) + entry.amount;
        }
      }
    }

    const todayNet = todayIncome - todayExpense;
    const monthNet = monthIncome - monthExpense;
    const monthMargin = monthIncome > 0 ? (monthNet / monthIncome) * 100 : 0;
    const goalProgress =
      profile.monthlyRevenueGoal > 0 ? Math.min(100, (monthIncome / profile.monthlyRevenueGoal) * 100) : 0;

    const budgetMap: Record<string, number> = { ...DEFAULT_CATEGORY_BUDGETS };
    for (const b of budgets) {
      budgetMap[b.category] = b.monthlyLimit;
    }

    const topExpenses = Object.entries(categoryTotals)
      .map(([category, spent]) => ({
        category,
        spent,
        share: monthExpense > 0 ? (spent / monthExpense) * 100 : 0,
        limit: budgetMap[category] ?? 0,
      }))
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 5);

    return {
      todayIncome,
      todayExpense,
      todayNet,
      monthIncome,
      monthExpense,
      monthNet,
      monthMargin,
      goalProgress,
      topExpenses,
    };
  }, [entries, budgets, profile.monthlyRevenueGoal, today, currentMonth]);

  const chartData = useMemo(() => {
    const days = range === '7d' ? 7 : range === '14d' ? 14 : 30;
    const bucket: Record<string, { income: number; expense: number }> = {};

    for (let i = days - 1; i >= 0; i--) {
      const iso = offsetDateISO(today, -i);
      bucket[iso] = { income: 0, expense: 0 };
    }

    for (const entry of entries) {
      if (bucket[entry.date]) {
        if (entry.type === 'income') bucket[entry.date].income += entry.amount;
        else bucket[entry.date].expense += entry.amount;
      }
    }

    return Object.entries(bucket).map(([iso, vals]) => ({
      date: iso,
      label: formatShortDate(iso),
      income: Math.round(vals.income),
      expense: Math.round(vals.expense),
    }));
  }, [entries, range, today]);

  const recentEntries = entries.slice(0, 8);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-28 rounded-xl bg-white border border-parchment-200 p-5 animate-pulse" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 rounded-xl bg-white border border-parchment-200 animate-pulse" />
          <div className="lg:col-span-4 h-80 rounded-xl bg-white border border-parchment-200 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Empty Welcome Prompt (when user has no entries yet) */}
      {entries.length === 0 && (
        <div className="rounded-xl border border-parchment-200 bg-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold text-espresso-950 mb-1.5">
              Start your daily bakery book
            </h2>
            <p className="text-sm text-cocoa-600 leading-relaxed">
              Log your first sale or ingredient purchase in ₹, or load a sample 4-day bakery ledger to preview charts, cash closing, and expense budgets right away.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onAddEntry('income')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-burgundy-700 text-white text-sm font-medium hover:bg-burgundy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Log First Entry
            </button>
            {!profile.sampleSeeded && (
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedSample}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-espresso-950 text-sm font-medium hover:bg-parchment-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 text-chestnut-600" />
                {seeding ? 'Loading sample...' : 'Load Sample Week (₹)'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-parchment-200 p-5">
          <div className="text-xs font-medium text-cocoa-600 mb-2">Today&apos;s Income</div>
          <div className="font-mono-num text-2xl font-semibold text-burgundy-800 tracking-tight">
            {formatINR(metrics.todayIncome)}
          </div>
          <div className="mt-2 text-xs text-cocoa-500">
            Month total <span className="font-mono-num text-espresso-900">{formatINR(metrics.monthIncome)}</span>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-parchment-200 p-5">
          <div className="text-xs font-medium text-cocoa-600 mb-2">Today&apos;s Expenses</div>
          <div className="font-mono-num text-2xl font-semibold text-chestnut-700 tracking-tight">
            {formatINR(metrics.todayExpense)}
          </div>
          <div className="mt-2 text-xs text-cocoa-500">
            Daily limit{' '}
            <span className="font-mono-num text-espresso-900">{formatINR(profile.dailyExpenseTarget)}</span>
            {metrics.todayExpense > profile.dailyExpenseTarget && (
              <span className="text-burgundy-700 font-medium"> · Over limit</span>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-parchment-200 p-5">
          <div className="text-xs font-medium text-cocoa-600 mb-2">Net Balance Today</div>
          <div
            className={`font-mono-num text-2xl font-semibold tracking-tight ${
              metrics.todayNet >= 0 ? 'text-profit-700' : 'text-burgundy-800'
            }`}
          >
            {metrics.todayNet >= 0 ? '+' : '−'}
            {formatINR(Math.abs(metrics.todayNet))}
          </div>
          <div className="mt-2 text-xs text-cocoa-500">
            {metrics.todayNet >= 0 ? 'Daily surplus' : 'Daily deficit'}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-parchment-200 p-5">
          <div className="text-xs font-medium text-cocoa-600 mb-2">
            {formatMonthLabel(currentMonth)} Net
          </div>
          <div
            className={`font-mono-num text-2xl font-semibold tracking-tight ${
              metrics.monthNet >= 0 ? 'text-espresso-950' : 'text-burgundy-800'
            }`}
          >
            {metrics.monthNet >= 0 ? '+' : '−'}
            {formatINR(Math.abs(metrics.monthNet))}
          </div>
          <div className="mt-2 text-xs text-cocoa-500">
            Margin{' '}
            <span className="font-mono-num text-espresso-900">
              {metrics.monthMargin.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Analytics Split: Bar Chart + Top Expenses */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl bg-white border border-parchment-200 p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-espresso-950">
                Income vs. Daily Expenses
              </h2>
              <p className="text-xs text-cocoa-500 mt-0.5">
                Daily cash flow comparison in Indian Rupees (₹)
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-parchment-100 border border-parchment-200 self-start">
              {([
                { id: '7d', label: '7 Days' },
                { id: '14d', label: '14 Days' },
                { id: '30d', label: '30 Days' },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRange(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    range === item.id
                      ? 'bg-white text-espresso-950 border border-parchment-200'
                      : 'text-cocoa-600 hover:text-espresso-950'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs text-cocoa-600 mb-4">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-burgundy-700" aria-hidden="true" />
              Income (₹)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-chestnut-600" aria-hidden="true" />
              Expenses (₹)
            </span>
          </div>

          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} barGap={4} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8dcd4" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6b4b3e', fontSize: 11 }}
                  axisLine={{ stroke: '#e8dcd4' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val: number) => formatCompactINR(val)}
                  tick={{ fill: '#6b4b3e', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: '#f5eee9' }}
                  contentStyle={{
                    backgroundColor: '#2b1b17',
                    borderColor: '#543830',
                    borderRadius: '8px',
                    color: '#fbf7f4',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#fbf7f4', fontFamily: 'IBM Plex Mono' }}
                  labelStyle={{ color: '#d6c5ba', marginBottom: '4px' }}
                  formatter={(value: unknown, name: unknown) => [
                    formatINR(Number(value ?? 0)),
                    name === 'income' ? 'Income' : 'Expenses',
                  ]}
                />
                <Bar dataKey="income" fill="#721c2c" radius={[3, 3, 0, 0]} maxBarSize={24} />
                <Bar dataKey="expense" fill="#8c5230" radius={[3, 3, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Top Expense Categories + Monthly Revenue Goal */}
        <div className="lg:col-span-4 rounded-xl bg-white border border-parchment-200 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-espresso-950">
                Top Expense Heads
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-xs font-medium text-burgundy-700 hover:text-burgundy-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {metrics.topExpenses.length === 0 ? (
              <p className="text-sm text-cocoa-500 py-8 leading-relaxed">
                No expenses recorded for {formatMonthLabel(currentMonth)} yet. Add ingredient, packaging, or utility bills to see the breakdown here.
              </p>
            ) : (
              <div className="space-y-4">
                {metrics.topExpenses.map((item) => (
                  <div key={item.category}>
                    <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                      <span className="font-medium text-espresso-900 truncate">{item.category}</span>
                      <span className="font-mono-num text-xs text-espresso-950 shrink-0">
                        {formatINR(item.spent)}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-parchment-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-chestnut-600 transition-transform origin-left"
                        style={{ width: `${Math.max(4, Math.min(100, item.share))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-cocoa-500 mt-1">
                      <span>{item.share.toFixed(0)}% of spend</span>
                      {item.limit > 0 && (
                        <span className="font-mono-num">Budget {formatINR(item.limit)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-parchment-200">
            <div className="flex items-baseline justify-between text-sm mb-1.5">
              <span className="font-medium text-espresso-900">Monthly Income Goal</span>
              <span className="font-mono-num text-xs text-burgundy-800 font-medium">
                {metrics.goalProgress.toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-burgundy-50 overflow-hidden">
              <div
                className="h-full rounded-full bg-burgundy-700"
                style={{ width: `${metrics.goalProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-cocoa-500 mt-2 font-mono-num">
              <span>{formatINR(metrics.monthIncome)} earned</span>
              <span>Goal {formatINR(profile.monthlyRevenueGoal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick-Log Indian Bakery Foods & Supplies */}
      <div className="rounded-xl bg-white border border-parchment-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-espresso-950">
              Quick Log — Indian Bakery Items (₹)
            </h2>
            <p className="text-xs text-cocoa-500 mt-0.5">
              {loggedNote ? (
                <span className="text-profit-700 font-medium">{loggedNote}</span>
              ) : (
                'Tap any item to add a sale or kitchen expense directly to today’s ledger'
              )}
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-parchment-100 border border-parchment-200 self-start">
            <button
              type="button"
              onClick={() => setQuickTab('income')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                quickTab === 'income'
                  ? 'bg-burgundy-700 text-white'
                  : 'text-cocoa-600 hover:text-espresso-950'
              }`}
            >
              Indian Foods (Sales)
            </button>
            <button
              type="button"
              onClick={() => setQuickTab('expense')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                quickTab === 'expense'
                  ? 'bg-chestnut-600 text-white'
                  : 'text-cocoa-600 hover:text-espresso-950'
              }`}
            >
              Kitchen Stock (Cost)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {(quickTab === 'income' ? INDIAN_INCOME_PRESETS : INDIAN_EXPENSE_PRESETS).map((item) => (
            <button
              key={`${quickTab}-${item.shortLabel}`}
              type="button"
              onClick={() => handleQuickTap(item)}
              className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer bg-parchment-50 hover:bg-white ${
                quickTab === 'income'
                  ? 'border-parchment-200 hover:border-burgundy-700'
                  : 'border-parchment-200 hover:border-chestnut-600'
              }`}
            >
              <div className="text-sm font-medium text-espresso-950 truncate">{item.shortLabel}</div>
              <div className="text-[11px] text-cocoa-500 truncate mt-0.5">{item.unitLabel}</div>
              <div
                className={`font-mono-num text-sm font-semibold mt-2 ${
                  quickTab === 'income' ? 'text-burgundy-800' : 'text-chestnut-700'
                }`}
              >
                {quickTab === 'income' ? '+' : '−'}
                {formatINR(item.amount)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Ledger Table */}
      <div className="rounded-xl bg-white border border-parchment-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-parchment-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-espresso-950">
              Recent Ledger Entries
            </h2>
            <p className="text-xs text-cocoa-500 mt-0.5">
              Click any row to edit details or switch payment mode
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="text-burgundy-700 hover:text-burgundy-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Income log
            </button>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-chestnut-700 hover:text-espresso-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Expense log
            </button>
          </div>
        </div>

        {recentEntries.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-cocoa-500">
            Your recent income and expense records will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-parchment-200 bg-parchment-50 text-xs font-medium text-cocoa-600">
                  <th className="py-3 px-6 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4">Item / Description</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">Mode</th>
                  <th className="py-3 px-6 text-right whitespace-nowrap">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment-100">
                {recentEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    onClick={() => onEditEntry(entry)}
                    className="hover:bg-parchment-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-6 font-mono-num text-xs text-cocoa-600 whitespace-nowrap">
                      {formatShortDate(entry.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-espresso-950">{entry.title}</div>
                      {entry.vendorOrSource && (
                        <div className="text-xs text-cocoa-500">{entry.vendorOrSource}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-cocoa-600 whitespace-nowrap">
                      {entry.category}
                      <span className="text-parchment-300 mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className={entry.type === 'income' ? 'text-burgundy-700' : 'text-chestnut-700'}>
                        {entry.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-cocoa-600 whitespace-nowrap">
                      {entry.paymentMode}
                    </td>
                    <td
                      className={`py-3 px-6 text-right font-mono-num font-medium whitespace-nowrap ${
                        entry.type === 'income' ? 'text-burgundy-800' : 'text-chestnut-700'
                      }`}
                    >
                      {entry.type === 'income' ? '+' : '−'}
                      {formatINR(entry.amount)}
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
