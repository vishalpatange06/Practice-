import {
  BakeryProfile,
  CategoryBudget,
  DailyClosing,
  EntryType,
  FIELD_LIMITS,
  LedgerEntry,
  PaymentMode,
  getTodayISO,
  offsetDateISO,
  slugifyCategory,
} from '../types/bakery';

const STORAGE_KEYS = {
  profile: 'velvet_crumb_profile_v2',
  entries: 'velvet_crumb_entries_v2',
  budgets: 'velvet_crumb_budgets_v2',
  closings: 'velvet_crumb_closings_v2',
} as const;

export const LOCAL_OWNER_ID = 'local-owner';

export interface EntryInput {
  type: EntryType;
  title: string;
  category: string;
  amount: number;
  paymentMode: PaymentMode;
  date: string;
  vendorOrSource: string;
  notes: string;
}

function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function clampNumber(value: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.round(num * 100) / 100));
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function buildIndianSampleEntries(): LedgerEntry[] {
  const today = getTodayISO();
  return [
    {
      id: 'seed_in01',
      ownerId: LOCAL_OWNER_ID,
      type: 'income',
      title: 'Ladi Pav, Maska Bun & Milk Bread',
      category: 'Pav, Buns & Breads',
      amount: 6450,
      paymentMode: 'Cash',
      date: today,
      vendorOrSource: 'Morning Walk-in Counter',
      notes: 'Fresh morning trays — 90 dozen pav & 45 maska buns',
    },
    {
      id: 'seed_in02',
      ownerId: LOCAL_OWNER_ID,
      type: 'income',
      title: 'Veg Puff, Paneer Puff & Samosa Rush',
      category: 'Puffs & Savouries',
      amount: 5800,
      paymentMode: 'UPI',
      date: today,
      vendorOrSource: 'Evening Tea-Time Counter',
      notes: 'Crispy masala puffs with green & imli chutney',
    },
    {
      id: 'seed_in03',
      ownerId: LOCAL_OWNER_ID,
      type: 'income',
      title: 'Rasmalai Fusion Cake (1.5kg) & Jamun Jar',
      category: 'Mithai & Fusion Cakes',
      amount: 2650,
      paymentMode: 'UPI',
      date: today,
      vendorOrSource: 'Priya Kulkarni',
      notes: 'Family celebration pre-order pickup',
    },
    {
      id: 'seed_in04',
      ownerId: LOCAL_OWNER_ID,
      type: 'expense',
      title: 'Amul Butter (10kg), Paneer & Fresh Khoya',
      category: 'Ghee, Butter & Paneer',
      amount: 4850,
      paymentMode: 'UPI',
      date: today,
      vendorOrSource: 'Shree Sai Dairy Depot',
      notes: 'Morning chilled stock for puffs and mithai cakes',
    },
    {
      id: 'seed_in05',
      ownerId: LOCAL_OWNER_ID,
      type: 'expense',
      title: 'Potato, Onion, Green Chilli & Coriander',
      category: 'Milk, Eggs & Veg',
      amount: 920,
      paymentMode: 'Cash',
      date: today,
      vendorOrSource: 'Dadar Vegetable Mandi',
      notes: 'Fresh masala filling produce',
    },
    {
      id: 'seed_in06',
      ownerId: LOCAL_OWNER_ID,
      type: 'income',
      title: 'Jeera Khari, Suji Rusk & Desi Ghee Nankhatai',
      category: 'Khari, Rusk & Cookies',
      amount: 9400,
      paymentMode: 'Card',
      date: offsetDateISO(today, -1),
      vendorOrSource: 'Shelf & Takeaway Boxes',
      notes: 'Strong weekend demand for tea-time biscuits',
    },
    {
      id: 'seed_in07',
      ownerId: LOCAL_OWNER_ID,
      type: 'income',
      title: 'Irani Bun Maska & Kullad Masala Chai',
      category: 'Chai & Coffee',
      amount: 4900,
      paymentMode: 'UPI',
      date: offsetDateISO(today, -1),
      vendorOrSource: 'Cafe Counter',
      notes: '120 cups ginger-elaichi chai + bun maska combos',
    },
    {
      id: 'seed_in08',
      ownerId: LOCAL_OWNER_ID,
      type: 'expense',
      title: 'Maida, Chakki Atta & Fine Rava (50kg)',
      category: 'Maida, Atta & Rava',
      amount: 2750,
      paymentMode: 'Bank Transfer',
      date: offsetDateISO(today, -1),
      vendorOrSource: 'Patel Agro Mills',
      notes: 'Weekly flour and suji replenishment',
    },
    {
      id: 'seed_in09',
      ownerId: LOCAL_OWNER_ID,
      type: 'income',
      title: 'Khaman Dhokla, Veg Pattice & Corporate Box',
      category: 'Festival & Bulk Orders',
      amount: 11200,
      paymentMode: 'Bank Transfer',
      date: offsetDateISO(today, -2),
      vendorOrSource: 'Deshmukh Textiles Office',
      notes: '80 snack boxes with chutney & gulab jamun',
    },
    {
      id: 'seed_in10',
      ownerId: LOCAL_OWNER_ID,
      type: 'expense',
      title: 'Commercial LPG Cylinders (2 Units)',
      category: 'LPG Gas & Electricity',
      amount: 3680,
      paymentMode: 'Cash',
      date: offsetDateISO(today, -2),
      vendorOrSource: 'Bharat Gas Agency',
      notes: 'Main deck oven refill',
    },
    {
      id: 'seed_in11',
      ownerId: LOCAL_OWNER_ID,
      type: 'income',
      title: 'Swiggy / Zomato — Puffs, Khari & Cakes',
      category: 'Online Delivery',
      amount: 8750,
      paymentMode: 'UPI',
      date: offsetDateISO(today, -3),
      vendorOrSource: 'Delivery Apps',
      notes: 'Net payout after platform commission',
    },
    {
      id: 'seed_in12',
      ownerId: LOCAL_OWNER_ID,
      type: 'expense',
      title: 'Pure Desi Ghee (5L Tin) & Green Elaichi',
      category: 'Sugar, Jaggery & Spices',
      amount: 3950,
      paymentMode: 'UPI',
      date: offsetDateISO(today, -3),
      vendorOrSource: 'APMC Spice Market',
      notes: 'Used for nankhatai, kesar syrup & rasmalai cream',
    },
  ];
}

export function getDefaultProfile(seeded = false): BakeryProfile {
  return {
    ownerId: LOCAL_OWNER_ID,
    bakeryName: 'Velvet Crumb Bakery',
    ownerName: 'Head Baker',
    location: 'Pune, India',
    currency: 'INR',
    dailyExpenseTarget: 8500,
    monthlyRevenueGoal: 450000,
    openingCashBalance: 5000,
    sampleSeeded: seeded,
  };
}

export function loadInitialState(): {
  profile: BakeryProfile;
  entries: LedgerEntry[];
  budgets: CategoryBudget[];
  closings: DailyClosing[];
} {
  const existingProfile = readJSON<Partial<BakeryProfile> | null>(STORAGE_KEYS.profile, null);
  if (!existingProfile) {
    // First-time visit: load authentic Indian bakery items in INR immediately
    const profile = getDefaultProfile(true);
    const entries = buildIndianSampleEntries().sort((a, b) =>
      a.date < b.date ? 1 : a.date > b.date ? -1 : 0
    );
    writeJSON(STORAGE_KEYS.profile, profile);
    writeJSON(STORAGE_KEYS.entries, entries);
    return { profile, entries, budgets: [], closings: [] };
  }

  return {
    profile: { ...getDefaultProfile(false), ...existingProfile, currency: 'INR', ownerId: LOCAL_OWNER_ID },
    entries: loadEntries(),
    budgets: loadBudgets(),
    closings: loadClosings(),
  };
}

export function loadProfile(): BakeryProfile {
  const stored = readJSON<Partial<BakeryProfile> | null>(STORAGE_KEYS.profile, null);
  const defaults = getDefaultProfile(false);
  if (!stored) {
    writeJSON(STORAGE_KEYS.profile, defaults);
    return defaults;
  }
  return {
    ...defaults,
    ...stored,
    currency: 'INR',
    ownerId: LOCAL_OWNER_ID,
  };
}

export function saveProfile(
  current: BakeryProfile,
  updates: Pick<
    BakeryProfile,
    'bakeryName' | 'ownerName' | 'location' | 'dailyExpenseTarget' | 'monthlyRevenueGoal' | 'openingCashBalance'
  >
): BakeryProfile {
  const next: BakeryProfile = {
    ...current,
    bakeryName: sanitizeString(updates.bakeryName, FIELD_LIMITS.bakeryNameMax) || 'Velvet Crumb Bakery',
    ownerName: sanitizeString(updates.ownerName, FIELD_LIMITS.ownerNameMax) || 'Head Baker',
    location: sanitizeString(updates.location, FIELD_LIMITS.locationMax),
    dailyExpenseTarget: clampNumber(updates.dailyExpenseTarget, 0, FIELD_LIMITS.amountMax),
    monthlyRevenueGoal: clampNumber(updates.monthlyRevenueGoal, 0, FIELD_LIMITS.monthlyRevenueGoalMax),
    openingCashBalance: clampNumber(updates.openingCashBalance, 0, FIELD_LIMITS.amountMax),
  };
  writeJSON(STORAGE_KEYS.profile, next);
  return next;
}

export function loadEntries(): LedgerEntry[] {
  const list = readJSON<LedgerEntry[]>(STORAGE_KEYS.entries, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function addEntry(current: LedgerEntry[], input: EntryInput): LedgerEntry[] {
  const entry: LedgerEntry = {
    id: `ent_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ownerId: LOCAL_OWNER_ID,
    type: input.type,
    title: sanitizeString(input.title, FIELD_LIMITS.titleMax) || 'Bakery Entry',
    category: sanitizeString(input.category, FIELD_LIMITS.categoryMax) || 'General',
    amount: clampNumber(input.amount, 0.01, FIELD_LIMITS.amountMax),
    paymentMode: input.paymentMode,
    date: FIELD_LIMITS.datePattern.test(input.date) ? input.date : getTodayISO(),
    vendorOrSource: sanitizeString(input.vendorOrSource, FIELD_LIMITS.vendorOrSourceMax),
    notes: sanitizeString(input.notes, FIELD_LIMITS.notesMax),
  };
  const next = [entry, ...current].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  writeJSON(STORAGE_KEYS.entries, next);
  return next;
}

export function editEntry(current: LedgerEntry[], entryId: string, input: EntryInput): LedgerEntry[] {
  const next = current
    .map((entry) => {
      if (entry.id !== entryId) return entry;
      return {
        ...entry,
        type: input.type,
        title: sanitizeString(input.title, FIELD_LIMITS.titleMax) || 'Bakery Entry',
        category: sanitizeString(input.category, FIELD_LIMITS.categoryMax) || 'General',
        amount: clampNumber(input.amount, 0.01, FIELD_LIMITS.amountMax),
        paymentMode: input.paymentMode,
        date: FIELD_LIMITS.datePattern.test(input.date) ? input.date : getTodayISO(),
        vendorOrSource: sanitizeString(input.vendorOrSource, FIELD_LIMITS.vendorOrSourceMax),
        notes: sanitizeString(input.notes, FIELD_LIMITS.notesMax),
      };
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  writeJSON(STORAGE_KEYS.entries, next);
  return next;
}

export function removeEntry(current: LedgerEntry[], entryId: string): LedgerEntry[] {
  const next = current.filter((entry) => entry.id !== entryId);
  writeJSON(STORAGE_KEYS.entries, next);
  return next;
}

export function loadBudgets(): CategoryBudget[] {
  const list = readJSON<CategoryBudget[]>(STORAGE_KEYS.budgets, []);
  return Array.isArray(list) ? list : [];
}

export function saveBudget(
  current: CategoryBudget[],
  category: string,
  monthlyLimit: number
): CategoryBudget[] {
  const id = slugifyCategory(category);
  const cleanLimit = clampNumber(monthlyLimit, 0, FIELD_LIMITS.amountMax);
  const rest = current.filter((b) => b.id !== id);
  const next: CategoryBudget[] = [
    ...rest,
    {
      id,
      ownerId: LOCAL_OWNER_ID,
      category: sanitizeString(category, FIELD_LIMITS.categoryMax),
      monthlyLimit: cleanLimit,
    },
  ];
  writeJSON(STORAGE_KEYS.budgets, next);
  return next;
}

export function loadClosings(): DailyClosing[] {
  const list = readJSON<DailyClosing[]>(STORAGE_KEYS.closings, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function saveClosing(
  current: DailyClosing[],
  input: {
    date: string;
    openingCash: number;
    cashSales: number;
    cashExpenses: number;
    countedCash: number;
    notes: string;
  }
): DailyClosing[] {
  const openingCash = clampNumber(input.openingCash, 0, FIELD_LIMITS.amountMax);
  const cashSales = clampNumber(input.cashSales, 0, FIELD_LIMITS.amountMax);
  const cashExpenses = clampNumber(input.cashExpenses, 0, FIELD_LIMITS.amountMax);
  const expectedCash = Math.round((openingCash + cashSales - cashExpenses) * 100) / 100;
  const countedCash = clampNumber(input.countedCash, 0, 20000000);
  const variance = Math.round((countedCash - expectedCash) * 100) / 100;

  const record: DailyClosing = {
    id: `cls_${input.date.replace(/-/g, '')}`,
    ownerId: LOCAL_OWNER_ID,
    date: input.date,
    openingCash,
    cashSales,
    cashExpenses,
    expectedCash,
    countedCash,
    variance,
    notes: sanitizeString(input.notes, FIELD_LIMITS.closingNotesMax),
  };

  const rest = current.filter((c) => c.date !== input.date);
  const next = [record, ...rest].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  writeJSON(STORAGE_KEYS.closings, next);
  return next;
}

export function seedSampleData(
  currentProfile: BakeryProfile,
  currentEntries: LedgerEntry[]
): { profile: BakeryProfile; entries: LedgerEntry[] } {
  const sampleEntries = buildIndianSampleEntries();
  const existingIds = new Set(currentEntries.map((e) => e.id));
  const merged = [...currentEntries, ...sampleEntries.filter((e) => !existingIds.has(e.id))].sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0
  );
  const nextProfile: BakeryProfile = { ...currentProfile, sampleSeeded: true };

  writeJSON(STORAGE_KEYS.entries, merged);
  writeJSON(STORAGE_KEYS.profile, nextProfile);

  return { profile: nextProfile, entries: merged };
}

export function clearAllLocalData(): {
  profile: BakeryProfile;
  entries: LedgerEntry[];
  budgets: CategoryBudget[];
  closings: DailyClosing[];
} {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.profile);
    window.localStorage.removeItem(STORAGE_KEYS.entries);
    window.localStorage.removeItem(STORAGE_KEYS.budgets);
    window.localStorage.removeItem(STORAGE_KEYS.closings);
  } catch {
    // Ignore storage removal errors
  }
  const profile = getDefaultProfile(false);
  writeJSON(STORAGE_KEYS.profile, profile);
  return { profile, entries: [], budgets: [], closings: [] };
}
