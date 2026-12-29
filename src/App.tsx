/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  IndianRupee,
  LayoutDashboard,
  Menu,
  Plus,
  ReceiptIndianRupee,
  Settings,
  Wallet,
  Wheat,
  X,
} from 'lucide-react';
import { BudgetsClosingView } from './components/BudgetsClosingView';
import { EntryModal } from './components/EntryModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LedgerView } from './components/LedgerView';
import { OverviewView } from './components/OverviewView';
import { SettingsView } from './components/SettingsView';
import {
  EntryInput,
  addEntry,
  clearAllLocalData,
  editEntry,
  loadInitialState,
  removeEntry,
  saveBudget,
  saveClosing,
  saveProfile,
  seedSampleData,
} from './lib/localStore';
import {
  BakeryProfile,
  CategoryBudget,
  DailyClosing,
  EntryType,
  LedgerEntry,
  NavTab,
  QuickPresetItem,
  formatFullDate,
  getTodayISO,
} from './types/bakery';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'income', label: 'Income & Sales', icon: IndianRupee },
  { id: 'expenses', label: 'Daily Expenses', icon: ReceiptIndianRupee },
  { id: 'budgets', label: 'Budgets & Closing', icon: Wallet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Overview',
  income: 'Income & Sales',
  expenses: 'Daily Expenses',
  budgets: 'Budgets & Closing',
  settings: 'Settings',
};

function BakeryApp() {
  const [initial] = useState(() => loadInitialState());
  const [profile, setProfile] = useState<BakeryProfile>(initial.profile);
  const [entries, setEntries] = useState<LedgerEntry[]>(initial.entries);
  const [budgets, setBudgets] = useState<CategoryBudget[]>(initial.budgets);
  const [closings, setClosings] = useState<DailyClosing[]>(initial.closings);
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Entry modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<EntryType>('income');
  const [editingEntry, setEditingEntry] = useState<LedgerEntry | null>(null);

  const handleOpenAdd = (type: EntryType) => {
    setEditingEntry(null);
    setModalType(type);
    setModalOpen(true);
  };

  const handleOpenEdit = (entry: LedgerEntry) => {
    setEditingEntry(entry);
    setModalType(entry.type);
    setModalOpen(true);
  };

  const handleSaveEntry = async (input: EntryInput, editingId: string | null) => {
    setEntries((prev) => (editingId ? editEntry(prev, editingId, input) : addEntry(prev, input)));
  };

  const handleQuickLog = (type: EntryType, preset: QuickPresetItem) => {
    setEntries((prev) =>
      addEntry(prev, {
        type,
        title: preset.title,
        category: preset.category,
        amount: preset.amount,
        paymentMode: preset.paymentMode,
        date: getTodayISO(),
        vendorOrSource: preset.vendorOrSource,
        notes: preset.notes,
      })
    );
  };

  const handleDeleteEntry = async (entryId: string) => {
    setEntries((prev) => removeEntry(prev, entryId));
  };

  const handleSaveBudget = async (category: string, monthlyLimit: number) => {
    setBudgets((prev) => saveBudget(prev, category, monthlyLimit));
  };

  const handleSaveClosing = async (input: {
    date: string;
    openingCash: number;
    cashSales: number;
    cashExpenses: number;
    countedCash: number;
    notes: string;
  }) => {
    setClosings((prev) => saveClosing(prev, input));
  };

  const handleUpdateProfile = async (
    updates: Pick<
      BakeryProfile,
      'bakeryName' | 'ownerName' | 'location' | 'dailyExpenseTarget' | 'monthlyRevenueGoal' | 'openingCashBalance'
    >
  ) => {
    setProfile((prev) => saveProfile(prev, updates));
  };

  const handleSeedSample = async () => {
    if (profile.sampleSeeded) return;
    setSeeding(true);
    try {
      const seeded = seedSampleData(profile, entries);
      setProfile(seeded.profile);
      setEntries(seeded.entries);
    } finally {
      setSeeding(false);
    }
  };

  const handleResetAllData = () => {
    const reset = clearAllLocalData();
    setProfile(reset.profile);
    setEntries(reset.entries);
    setBudgets(reset.budgets);
    setClosings(reset.closings);
  };

  const todayLabel = formatFullDate(getTodayISO());

  return (
    <div className="min-h-screen bg-parchment-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-espresso-900 text-parchment-50 flex-col justify-between border-r border-espresso-800 sticky top-0 h-screen">
        <div>
          <div className="h-16 px-6 flex items-center gap-3 border-b border-espresso-800">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy-700 text-parchment-50 shrink-0">
              <Wheat className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap truncate">
              {profile.bakeryName}
            </span>
          </div>

          <nav className="p-4 space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-burgundy-700 text-white'
                      : 'text-parchment-200 hover:bg-espresso-800 hover:text-parchment-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-espresso-800 text-xs text-parchment-300 space-y-1">
          <div className="font-medium text-parchment-50 truncate">{profile.ownerName}</div>
          <div className="truncate">{profile.location} · INR (₹)</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-espresso-950/60"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-64 bg-espresso-900 text-parchment-50 h-full flex flex-col justify-between p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between px-2 pb-4 mb-4 border-b border-espresso-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy-700 text-parchment-50 shrink-0">
                    <Wheat className="w-4 h-4" />
                  </span>
                  <span className="font-display text-base font-semibold truncate">
                    {profile.bakeryName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation"
                  className="p-1.5 text-parchment-200 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-burgundy-700 text-white'
                          : 'text-parchment-200 hover:bg-espresso-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="px-2 pt-4 border-t border-espresso-800 text-xs text-parchment-300">
              {profile.ownerName} · INR (₹)
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-parchment-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-espresso-900 hover:bg-parchment-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-baseline gap-3">
              <h1 className="font-display text-xl font-semibold text-espresso-950 truncate">
                {TAB_TITLES[activeTab]}
              </h1>
              <span className="hidden sm:inline text-xs text-cocoa-500 whitespace-nowrap shrink-0">
                {todayLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenAdd(activeTab === 'expenses' ? 'expense' : 'income')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-burgundy-700 text-white text-sm font-medium hover:bg-burgundy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Entry</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              profile={profile}
              entries={entries}
              budgets={budgets}
              loading={false}
              seeding={seeding}
              onAddEntry={handleOpenAdd}
              onEditEntry={handleOpenEdit}
              onQuickLog={handleQuickLog}
              onNavigate={setActiveTab}
              onSeedSample={handleSeedSample}
            />
          )}

          {(activeTab === 'income' || activeTab === 'expenses') && (
            <LedgerView
              mode={activeTab === 'income' ? 'income' : 'expense'}
              entries={entries}
              loading={false}
              onAddEntry={handleOpenAdd}
              onEditEntry={handleOpenEdit}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsClosingView
              profile={profile}
              entries={entries}
              budgets={budgets}
              closings={closings}
              onSaveBudget={handleSaveBudget}
              onSaveClosing={handleSaveClosing}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              profile={profile}
              entries={entries}
              seeding={seeding}
              onUpdateProfile={handleUpdateProfile}
              onSeedSample={handleSeedSample}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>
      </div>

      <EntryModal
        isOpen={modalOpen}
        initialType={modalType}
        editingEntry={editingEntry}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEntry}
        onDelete={handleDeleteEntry}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BakeryApp />
    </ErrorBoundary>
  );
}
