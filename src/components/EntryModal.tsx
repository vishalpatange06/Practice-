import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  EntryType,
  FIELD_LIMITS,
  INCOME_CATEGORIES,
  INDIAN_EXPENSE_PRESETS,
  INDIAN_INCOME_PRESETS,
  LedgerEntry,
  PAYMENT_MODES,
  PaymentMode,
  QuickPresetItem,
  formatINR,
  getTodayISO,
} from '../types/bakery';
import { EntryInput } from '../lib/localStore';

interface EntryModalProps {
  isOpen: boolean;
  initialType: EntryType;
  editingEntry: LedgerEntry | null;
  onClose: () => void;
  onSave: (input: EntryInput, editingId: string | null) => Promise<void>;
  onDelete?: (entryId: string) => Promise<void>;
}

const QUICK_AMOUNTS = [250, 500, 1000, 2500, 5000];

export function EntryModal({
  isOpen,
  initialType,
  editingEntry,
  onClose,
  onSave,
  onDelete,
}: EntryModalProps) {
  const [type, setType] = useState<EntryType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(INCOME_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [date, setDate] = useState(getTodayISO());
  const [vendorOrSource, setVendorOrSource] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmDelete(false);
    if (editingEntry) {
      setType(editingEntry.type);
      setTitle(editingEntry.title);
      setCategory(editingEntry.category);
      setAmount(String(editingEntry.amount));
      setPaymentMode(editingEntry.paymentMode);
      setDate(editingEntry.date);
      setVendorOrSource(editingEntry.vendorOrSource);
      setNotes(editingEntry.notes);
    } else {
      setType(initialType);
      setTitle('');
      setCategory(initialType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
      setAmount('');
      setPaymentMode(initialType === 'income' ? 'Cash' : 'UPI');
      setDate(getTodayISO());
      setVendorOrSource('');
      setNotes('');
    }
  }, [isOpen, initialType, editingEntry]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const presets = type === 'income' ? INDIAN_INCOME_PRESETS : INDIAN_EXPENSE_PRESETS;

  const handleTypeSwitch = (nextType: EntryType) => {
    setType(nextType);
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.includes(category)) {
      setCategory(nextList[0]);
    }
  };

  const applyPreset = (preset: QuickPresetItem) => {
    setTitle(preset.title);
    setCategory(preset.category);
    setAmount(String(preset.amount));
    setPaymentMode(preset.paymentMode);
    setVendorOrSource(preset.vendorOrSource);
    setNotes(preset.notes);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount);
    if (!title.trim()) {
      setError('Please enter a short description.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > FIELD_LIMITS.amountMax) {
      setError('Please enter a valid rupee amount greater than ₹0.');
      return;
    }
    if (!FIELD_LIMITS.datePattern.test(date)) {
      setError('Please choose a valid date.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          type,
          title: title.trim(),
          category,
          amount: parsedAmount,
          paymentMode,
          date,
          vendorOrSource: vendorOrSource.trim(),
          notes: notes.trim(),
        },
        editingEntry ? editingEntry.id : null
      );
      onClose();
    } catch {
      setError('Could not save entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingEntry || !onDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete(editingEntry.id);
      onClose();
    } catch {
      setError('Could not delete this entry.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-espresso-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-white h-full overflow-y-auto border-l border-parchment-200 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-parchment-200 sticky top-0 bg-white z-10">
          <h2 id="entry-modal-title" className="font-display text-xl font-semibold text-espresso-950">
            {editingEntry ? 'Edit Ledger Entry' : 'Record Ledger Entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 rounded-lg text-cocoa-600 hover:bg-parchment-100 hover:text-espresso-950 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex-1 flex flex-col gap-5">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-parchment-100 rounded-lg border border-parchment-200">
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'income'
                  ? 'bg-burgundy-700 text-white'
                  : 'text-cocoa-600 hover:text-espresso-950'
              }`}
            >
              Income (Sale)
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'expense'
                  ? 'bg-chestnut-600 text-white'
                  : 'text-cocoa-600 hover:text-espresso-950'
              }`}
            >
              Expense (Cost)
            </button>
          </div>

          {/* Indian Bakery Quick Fill Presets */}
          {!editingEntry && (
            <div>
              <span className="block text-xs font-medium text-cocoa-600 mb-2">
                {type === 'income' ? 'Quick fill Indian bakery items' : 'Quick fill Indian kitchen supplies'}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {presets.slice(0, 8).map((preset) => (
                  <button
                    key={preset.shortLabel}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-parchment-200 bg-parchment-50 text-left hover:border-burgundy-700 hover:bg-white transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-medium text-espresso-900 truncate">
                      {preset.shortLabel}
                    </span>
                    <span className="text-xs font-mono-num text-burgundy-800 shrink-0">
                      {formatINR(preset.amount)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm text-burgundy-900">
              {error}
            </div>
          )}

          {/* Amount in Rupees */}
          <div>
            <label htmlFor="entry-amount" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Amount (INR ₹)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cocoa-600 font-mono-num text-base font-medium">
                ₹
              </span>
              <input
                id="entry-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max={FIELD_LIMITS.amountMax}
                required
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-espresso-950 font-mono-num text-lg font-medium focus:bg-white focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="px-2.5 py-1 text-xs font-mono-num rounded-md border border-parchment-200 bg-parchment-50 text-cocoa-600 hover:border-burgundy-700 hover:text-burgundy-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {formatINR(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="entry-title" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Item or Sale Summary
            </label>
            <input
              id="entry-title"
              type="text"
              required
              maxLength={FIELD_LIMITS.titleMax}
              placeholder={
                type === 'income'
                  ? 'e.g. Ladi pav, veg puffs & masala chai'
                  : 'e.g. Maida 50kg, Amul butter & khoya'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15"
            />
          </div>

          {/* Category + Date */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="entry-category" className="block text-sm font-medium text-espresso-900 mb-1.5">
                Category
              </label>
              <select
                id="entry-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                {!categories.includes(category) && (
                  <option value={category}>{category}</option>
                )}
              </select>
            </div>
            <div>
              <label htmlFor="entry-date" className="block text-sm font-medium text-espresso-900 mb-1.5">
                Date
              </label>
              <input
                id="entry-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm font-mono-num text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15"
              />
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <span className="block text-sm font-medium text-espresso-900 mb-1.5">Payment Mode</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PAYMENT_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paymentMode === mode
                      ? type === 'income'
                        ? 'bg-burgundy-50 border-burgundy-700 text-burgundy-900'
                        : 'bg-chestnut-100 border-chestnut-600 text-espresso-950'
                      : 'bg-white border-parchment-200 text-cocoa-600 hover:border-parchment-300'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Vendor / Customer */}
          <div>
            <label htmlFor="entry-vendor" className="block text-sm font-medium text-espresso-900 mb-1.5">
              {type === 'income' ? 'Customer or Channel (optional)' : 'Supplier or Mandi (optional)'}
            </label>
            <input
              id="entry-vendor"
              type="text"
              maxLength={FIELD_LIMITS.vendorOrSourceMax}
              placeholder={type === 'income' ? 'e.g. Walk-in, Swiggy, Office Order' : 'e.g. Shree Sai Dairy, Patel Mills'}
              value={vendorOrSource}
              onChange={(e) => setVendorOrSource(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15"
            />
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="entry-notes" className="block text-sm font-medium text-espresso-900 mb-1.5">
              Notes or Bill Reference (optional)
            </label>
            <textarea
              id="entry-notes"
              rows={3}
              maxLength={FIELD_LIMITS.notesMax}
              placeholder="Tray quantity, weight, invoice number, or remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-parchment-300 bg-parchment-50 text-sm text-espresso-950 focus:bg-white focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15 resize-none"
            />
          </div>

          <div className="mt-auto pt-4 border-t border-parchment-200 flex flex-col gap-3">
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-parchment-300 text-sm font-medium text-espresso-900 hover:bg-parchment-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  type === 'income'
                    ? 'bg-burgundy-700 hover:bg-burgundy-800'
                    : 'bg-chestnut-600 hover:bg-chestnut-700'
                }`}
              >
                {saving
                  ? 'Saving...'
                  : editingEntry
                    ? 'Save Changes'
                    : type === 'income'
                      ? 'Save Income'
                      : 'Save Expense'}
              </button>
            </div>

            {editingEntry && onDelete && (
              <div className="pt-2 border-t border-parchment-100 flex items-center justify-between">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-burgundy-700 hover:text-burgundy-900 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete entry
                  </button>
                ) : (
                  <div className="flex items-center justify-between w-full gap-2">
                    <span className="text-xs text-cocoa-600">Remove this entry permanently?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="text-xs font-medium text-cocoa-600 hover:text-espresso-950 cursor-pointer"
                      >
                        Keep
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="px-3 py-1 rounded-md bg-burgundy-700 text-white text-xs font-medium hover:bg-burgundy-800 cursor-pointer disabled:opacity-60"
                      >
                        {deleting ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
