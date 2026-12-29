import React, { useState } from 'react';
import { Check, Download, Sparkles, Trash2, Wheat } from 'lucide-react';
import { BakeryProfile, LedgerEntry } from '../types/bakery';

const OWNER_AVATAR = '/src/assets/images/bakery_owner_avatar_1798525548216.jpg';

interface SettingsViewProps {
  profile: BakeryProfile;
  entries: LedgerEntry[];
  seeding: boolean;
  onUpdateProfile: (
    updates: Pick<
      BakeryProfile,
      'bakeryName' | 'ownerName' | 'location' | 'dailyExpenseTarget' | 'monthlyRevenueGoal' | 'openingCashBalance'
    >
  ) => Promise<void>;
  onSeedSample: () => Promise<void>;
  onResetAllData: () => void;
}

export function SettingsView({
  profile,
  entries,
  seeding,
  onUpdateProfile,
  onSeedSample,
  onResetAllData,
}: SettingsViewProps) {
  const [bakeryName, setBakeryName] = useState(profile.bakeryName);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [location, setLocation] = useState(profile.location);
  const [dailyExpenseTarget, setDailyExpenseTarget] = useState(String(profile.dailyExpenseTarget));
  const [monthlyRevenueGoal, setMonthlyRevenueGoal] = useState(String(profile.monthlyRevenueGoal));
  const [openingCashBalance, setOpeningCashBalance] = useState(String(profile.openingCashBalance));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await onUpdateProfile({
        bakeryName,
        ownerName,
        location,
        dailyExpenseTarget: Number(dailyExpenseTarget) || 0,
        monthlyRevenueGoal: Number(monthlyRevenueGoal) || 0,
        openingCashBalance: Number(openingCashBalance) || 0,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCSV = () => {
    const header = ['Date', 'Type', 'Title', 'Category', 'Vendor/Customer', 'Payment Mode', 'Amount (INR)', 'Notes'];
    const escapeCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = entries.map((entry) => [
      entry.date,
      entry.type,
      entry.title,
      entry.category,
      entry.vendorOrSource,
      entry.paymentMode,
      entry.amount,
      entry.notes,
    ]);
    const csv = [header, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${profile.bakeryName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_ledger_inr.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmReset = () => {
    onResetAllData();
    setConfirmReset(false);
    setBakeryName('Velvet Crumb Bakery');
    setOwnerName('Head Baker');
    setLocation('Pune, India');
    setDailyExpenseTarget('8500');
    setMonthlyRevenueGoal('450000');
    setOpeningCashBalance('5000');
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-8 rounded-xl bg-white border border-parchment-200 p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-4 pb-6 border-b border-parchment-200">
          {!avatarError ? (
            <img
              src={OWNER_AVATAR}
              alt="Bakery owner portrait"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-16 h-16 rounded-full object-cover border border-parchment-200 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-burgundy-50 text-burgundy-700 flex items-center justify-center shrink-0">
              <Wheat className="w-7 h-7" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-espresso-950 truncate">
              {profile.bakeryName}
            </h2>
            <p className="text-xs text-cocoa-500 truncate mt-0.5">
              Saved on this device · Currency: Indian Rupees (₹ INR)
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="set-bakery-name" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Bakery Name
            </label>
            <input
              id="set-bakery-name"
              type="text"
              required
              maxLength={80}
              value={bakeryName}
              onChange={(e) => setBakeryName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="set-owner-name" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Owner / Manager Name
            </label>
            <input
              id="set-owner-name"
              type="text"
              required
              maxLength={80}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-location" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Location
            </label>
            <input
              id="set-location"
              type="text"
              maxLength={100}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="set-daily-limit" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Daily Expense Limit (₹)
            </label>
            <input
              id="set-daily-limit"
              type="number"
              min="0"
              value={dailyExpenseTarget}
              onChange={(e) => setDailyExpenseTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 font-mono-num text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="set-monthly-goal" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Monthly Income Goal (₹)
            </label>
            <input
              id="set-monthly-goal"
              type="number"
              min="0"
              value={monthlyRevenueGoal}
              onChange={(e) => setMonthlyRevenueGoal(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 font-mono-num text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-opening-cash" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Default Opening Cash Drawer Float (₹)
            </label>
            <input
              id="set-opening-cash"
              type="number"
              min="0"
              value={openingCashBalance}
              onChange={(e) => setOpeningCashBalance(e.target.value)}
              className="w-full max-w-xs px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 font-mono-num text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-parchment-200 flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-burgundy-700 text-white text-sm font-medium hover:bg-burgundy-800 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm text-profit-700 font-medium">
              <Check className="w-4 h-4" />
              Profile updated
            </span>
          )}
        </div>
      </form>

      <div className="lg:col-span-4 space-y-6">
        <div className="rounded-xl bg-white border border-parchment-200 p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-espresso-950">Data &amp; Export</h3>
          <p className="text-xs text-cocoa-600 leading-relaxed">
            Download your full income and expense ledger as a spreadsheet-ready CSV file in INR (₹).
          </p>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={handleExportCSV}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm font-medium text-espresso-950 hover:bg-parchment-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export CSV ({entries.length} rows)
          </button>

          {!profile.sampleSeeded && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSample}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-chestnut-600/30 bg-chestnut-100 text-sm font-medium text-espresso-950 hover:bg-chestnut-100/70 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 text-chestnut-700" />
              {seeding ? 'Loading sample...' : 'Load Sample Week (₹)'}
            </button>
          )}
        </div>

        <div className="rounded-xl bg-white border border-parchment-200 p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-espresso-950">Local Storage</h3>
          <p className="text-xs text-cocoa-600 leading-relaxed">
            No login is required. All bakery sales, expenses, budgets, and cash closings are saved directly in this browser.
          </p>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-parchment-300 text-sm font-medium text-burgundy-800 hover:bg-burgundy-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Reset Ledger Data
            </button>
          ) : (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs text-burgundy-900 font-medium">
                Clear all entries, budgets, and closings from this device?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 rounded-lg border border-parchment-300 text-xs font-medium text-espresso-900 hover:bg-parchment-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="flex-1 py-2 rounded-lg bg-burgundy-700 text-white text-xs font-medium hover:bg-burgundy-800 cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
