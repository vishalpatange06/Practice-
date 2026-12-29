export type EntryType = 'income' | 'expense';

export type PaymentMode = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';

export type NavTab = 'overview' | 'income' | 'expenses' | 'budgets' | 'settings';

export interface BakeryProfile {
  ownerId: string;
  bakeryName: string;
  ownerName: string;
  location: string;
  currency: 'INR';
  dailyExpenseTarget: number;
  monthlyRevenueGoal: number;
  openingCashBalance: number;
  sampleSeeded: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LedgerEntry {
  id: string;
  ownerId: string;
  type: EntryType;
  title: string;
  category: string;
  amount: number;
  paymentMode: PaymentMode;
  date: string; // YYYY-MM-DD
  vendorOrSource: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryBudget {
  id: string;
  ownerId: string;
  category: string;
  monthlyLimit: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyClosing {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  openingCash: number;
  cashSales: number;
  cashExpenses: number;
  expectedCash: number;
  countedCash: number;
  variance: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuickPresetItem {
  title: string;
  shortLabel: string;
  category: string;
  amount: number;
  unitLabel: string;
  paymentMode: PaymentMode;
  vendorOrSource: string;
  notes: string;
}

export const PAYMENT_MODES: PaymentMode[] = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

export const INCOME_CATEGORIES: string[] = [
  'Pav, Buns & Breads',
  'Puffs & Savouries',
  'Khari, Rusk & Cookies',
  'Mithai & Fusion Cakes',
  'Chai & Coffee',
  'Counter Sales',
  'Festival & Bulk Orders',
  'Online Delivery',
];

export const EXPENSE_CATEGORIES: string[] = [
  'Maida, Atta & Rava',
  'Ghee, Butter & Paneer',
  'Sugar, Jaggery & Spices',
  'Milk, Eggs & Veg',
  'Boxes & Packaging',
  'Staff Wages',
  'LPG Gas & Electricity',
  'Rent & Maintenance',
  'Delivery & Fuel',
  'Equipment & Misc',
];

export const DEFAULT_CATEGORY_BUDGETS: Record<string, number> = {
  'Maida, Atta & Rava': 26000,
  'Ghee, Butter & Paneer': 38000,
  'Sugar, Jaggery & Spices': 22000,
  'Milk, Eggs & Veg': 18000,
  'Boxes & Packaging': 12000,
  'Staff Wages': 65000,
  'LPG Gas & Electricity': 20000,
  'Rent & Maintenance': 40000,
  'Delivery & Fuel': 8000,
  'Equipment & Misc': 10000,
};

export const INDIAN_INCOME_PRESETS: QuickPresetItem[] = [
  {
    title: 'Ladi Pav & Maska Bun Batch',
    shortLabel: 'Ladi Pav',
    category: 'Pav, Buns & Breads',
    amount: 720,
    unitLabel: '12 dozen',
    paymentMode: 'Cash',
    vendorOrSource: 'Morning Counter',
    notes: 'Freshly baked soft ladi pav trays',
  },
  {
    title: 'Veg Puff & Masala Patties',
    shortLabel: 'Veg Puff',
    category: 'Puffs & Savouries',
    amount: 600,
    unitLabel: '24 pcs',
    paymentMode: 'Cash',
    vendorOrSource: 'Walk-in Customers',
    notes: 'Flaky spiced potato & peas puffs',
  },
  {
    title: 'Paneer Tikka Puff Batch',
    shortLabel: 'Paneer Puff',
    category: 'Puffs & Savouries',
    amount: 900,
    unitLabel: '20 pcs',
    paymentMode: 'UPI',
    vendorOrSource: 'Evening Tea Rush',
    notes: 'Fresh tandoori paneer filling',
  },
  {
    title: 'Irani Bun Maska & Masala Chai',
    shortLabel: 'Bun Maska',
    category: 'Chai & Coffee',
    amount: 1150,
    unitLabel: '18 combos',
    paymentMode: 'UPI',
    vendorOrSource: 'Cafe Counter',
    notes: 'Sweet bun with Amul butter & ginger chai',
  },
  {
    title: 'Jeera Khari & Suji Rusk',
    shortLabel: 'Jeera Khari',
    category: 'Khari, Rusk & Cookies',
    amount: 960,
    unitLabel: '8 packs',
    paymentMode: 'Cash',
    vendorOrSource: 'Takeaway Shelf',
    notes: 'Crispy cumin puff biscuits & elaichi rusk',
  },
  {
    title: 'Ghee Nankhatai & Atta Biscuits',
    shortLabel: 'Nankhatai',
    category: 'Khari, Rusk & Cookies',
    amount: 1200,
    unitLabel: '6 boxes',
    paymentMode: 'Card',
    vendorOrSource: 'Gift Counter',
    notes: 'Desi ghee cardamom shortbread boxes',
  },
  {
    title: 'Rasmalai Fusion Cake (1kg)',
    shortLabel: 'Rasmalai Cake',
    category: 'Mithai & Fusion Cakes',
    amount: 1450,
    unitLabel: '1 kg cake',
    paymentMode: 'UPI',
    vendorOrSource: 'Pre-order Pickup',
    notes: 'Saffron pistachio cream with rasmalai',
  },
  {
    title: 'Samosa & Khaman Dhokla Tray',
    shortLabel: 'Samosa Tray',
    category: 'Puffs & Savouries',
    amount: 1350,
    unitLabel: 'Party tray',
    paymentMode: 'Cash',
    vendorOrSource: 'Office Order',
    notes: 'Served with tamarind & mint chutney',
  },
  {
    title: 'Gulab Jamun Cheesecake (1kg)',
    shortLabel: 'Gulab Jamun Cake',
    category: 'Mithai & Fusion Cakes',
    amount: 1750,
    unitLabel: '1 kg cake',
    paymentMode: 'Card',
    vendorOrSource: 'Birthday Order',
    notes: 'Rose-cardamom mousse topped with jamun',
  },
  {
    title: 'Kullad Masala Chai & Filter Coffee',
    shortLabel: 'Masala Chai',
    category: 'Chai & Coffee',
    amount: 850,
    unitLabel: '34 cups',
    paymentMode: 'UPI',
    vendorOrSource: 'Counter Orders',
    notes: 'Afternoon chai-time sales',
  },
];

export const INDIAN_EXPENSE_PRESETS: QuickPresetItem[] = [
  {
    title: 'Maida & Whole Wheat Atta (50kg)',
    shortLabel: 'Maida 50kg',
    category: 'Maida, Atta & Rava',
    amount: 2450,
    unitLabel: '1 sack',
    paymentMode: 'Bank Transfer',
    vendorOrSource: 'Patel Agro Mills',
    notes: 'Fine bakery maida & chakki atta',
  },
  {
    title: 'Amul Butter (10kg) & Fresh Cream',
    shortLabel: 'Amul Butter',
    category: 'Ghee, Butter & Paneer',
    amount: 5200,
    unitLabel: 'Chilled stock',
    paymentMode: 'UPI',
    vendorOrSource: 'Shree Sai Dairy',
    notes: 'Weekly butter cartons for puffs & buns',
  },
  {
    title: 'Fresh Paneer & Khoya (Mawa)',
    shortLabel: 'Paneer & Khoya',
    category: 'Ghee, Butter & Paneer',
    amount: 1850,
    unitLabel: '4 kg',
    paymentMode: 'Cash',
    vendorOrSource: 'Gokul Dairy Depot',
    notes: 'For paneer puffs and fusion cakes',
  },
  {
    title: 'Pure Desi Ghee (5L Tin)',
    shortLabel: 'Desi Ghee',
    category: 'Ghee, Butter & Paneer',
    amount: 3150,
    unitLabel: '5 L tin',
    paymentMode: 'UPI',
    vendorOrSource: 'Gowardhan Wholesale',
    notes: 'For nankhatai and atta biscuits',
  },
  {
    title: 'Commercial LPG Cylinder (19kg)',
    shortLabel: 'LPG Cylinder',
    category: 'LPG Gas & Electricity',
    amount: 1840,
    unitLabel: '1 cylinder',
    paymentMode: 'Cash',
    vendorOrSource: 'Bharat Gas Agency',
    notes: 'Deck oven commercial gas refill',
  },
  {
    title: 'Sugar, Jaggery & Green Elaichi',
    shortLabel: 'Sugar & Elaichi',
    category: 'Sugar, Jaggery & Spices',
    amount: 1450,
    unitLabel: 'Dry stock',
    paymentMode: 'UPI',
    vendorOrSource: 'APMC Spice Market',
    notes: 'Caster sugar, gud, jeera & cardamom',
  },
  {
    title: 'Potato, Onion & Green Chilli',
    shortLabel: 'Veg Fillings',
    category: 'Milk, Eggs & Veg',
    amount: 680,
    unitLabel: 'Daily sabzi',
    paymentMode: 'Cash',
    vendorOrSource: 'Local Mandi',
    notes: 'Masala puff & samosa filling produce',
  },
  {
    title: 'Cake, Khari & Mithai Boxes',
    shortLabel: 'Mithai Boxes',
    category: 'Boxes & Packaging',
    amount: 1650,
    unitLabel: '150 boxes',
    paymentMode: 'Cash',
    vendorOrSource: 'Metro Pack House',
    notes: 'Burgundy printed cake & biscuit boxes',
  },
];

// Validation constraints synced verbatim with firebase-blueprint.json
export const FIELD_LIMITS = {
  bakeryNameMax: 80,
  ownerNameMax: 80,
  locationMax: 100,
  titleMax: 100,
  categoryMax: 48,
  vendorOrSourceMax: 80,
  notesMax: 300,
  closingNotesMax: 240,
  amountMax: 10000000,
  monthlyRevenueGoalMax: 100000000,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export function slugifyCategory(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return showDecimals ? inrDecimalFormatter.format(safe) : inrFormatter.format(Math.round(safe));
}

export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDateISO(baseISO: string, daysDelta: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + daysDelta);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatShortDate(iso: string): string {
  if (!FIELD_LIMITS.datePattern.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatFullDate(iso: string): string {
  if (!FIELD_LIMITS.datePattern.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
