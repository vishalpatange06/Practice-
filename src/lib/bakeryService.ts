import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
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
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function clampNumber(value: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.round(num * 100) / 100));
}

export async function getOrCreateBakeryProfile(
  uid: string,
  displayName: string | null
): Promise<BakeryProfile> {
  const profilePath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as BakeryProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  const initialProfile: BakeryProfile = {
    ownerId: uid,
    bakeryName: 'Velvet Crumb Bakery',
    ownerName: sanitizeString(displayName || 'Head Baker', FIELD_LIMITS.ownerNameMax) || 'Head Baker',
    location: 'Mumbai, India',
    currency: 'INR',
    dailyExpenseTarget: 8500,
    monthlyRevenueGoal: 450000,
    openingCashBalance: 5000,
    sampleSeeded: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, initialProfile);
    return initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, profilePath);
  }
}

export async function updateBakeryProfile(
  uid: string,
  updates: Pick<
    BakeryProfile,
    'bakeryName' | 'ownerName' | 'location' | 'dailyExpenseTarget' | 'monthlyRevenueGoal' | 'openingCashBalance'
  >
): Promise<void> {
  const profilePath = `users/${uid}`;
  const payload = {
    bakeryName: sanitizeString(updates.bakeryName, FIELD_LIMITS.bakeryNameMax) || 'Velvet Crumb Bakery',
    ownerName: sanitizeString(updates.ownerName, FIELD_LIMITS.ownerNameMax) || 'Head Baker',
    location: sanitizeString(updates.location, FIELD_LIMITS.locationMax),
    dailyExpenseTarget: clampNumber(updates.dailyExpenseTarget, 0, FIELD_LIMITS.amountMax),
    monthlyRevenueGoal: clampNumber(updates.monthlyRevenueGoal, 0, FIELD_LIMITS.monthlyRevenueGoalMax),
    openingCashBalance: clampNumber(updates.openingCashBalance, 0, FIELD_LIMITS.amountMax),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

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

export async function createLedgerEntry(uid: string, input: EntryInput): Promise<LedgerEntry> {
  const entryId = `ent_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/entries/${entryId}`;
  const cleanAmount = clampNumber(input.amount, 0.01, FIELD_LIMITS.amountMax);
  const cleanDate = FIELD_LIMITS.datePattern.test(input.date) ? input.date : getTodayISO();

  const payload = {
    ownerId: uid,
    type: input.type,
    title: sanitizeString(input.title, FIELD_LIMITS.titleMax) || 'Bakery Entry',
    category: sanitizeString(input.category, FIELD_LIMITS.categoryMax) || 'General',
    amount: cleanAmount,
    paymentMode: input.paymentMode,
    date: cleanDate,
    vendorOrSource: sanitizeString(input.vendorOrSource, FIELD_LIMITS.vendorOrSourceMax),
    notes: sanitizeString(input.notes, FIELD_LIMITS.notesMax),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'entries', entryId), payload);
    return { id: entryId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLedgerEntry(uid: string, entryId: string, input: EntryInput): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  const cleanAmount = clampNumber(input.amount, 0.01, FIELD_LIMITS.amountMax);
  const cleanDate = FIELD_LIMITS.datePattern.test(input.date) ? input.date : getTodayISO();

  const payload = {
    type: input.type,
    title: sanitizeString(input.title, FIELD_LIMITS.titleMax) || 'Bakery Entry',
    category: sanitizeString(input.category, FIELD_LIMITS.categoryMax) || 'General',
    amount: cleanAmount,
    paymentMode: input.paymentMode,
    date: cleanDate,
    vendorOrSource: sanitizeString(input.vendorOrSource, FIELD_LIMITS.vendorOrSourceMax),
    notes: sanitizeString(input.notes, FIELD_LIMITS.notesMax),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'users', uid, 'entries', entryId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLedgerEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCategoryBudgets(uid: string): Promise<CategoryBudget[]> {
  const path = `users/${uid}/budgets`;
  try {
    const q = query(collection(db, 'users', uid, 'budgets'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryBudget, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCategoryBudget(
  uid: string,
  category: string,
  monthlyLimit: number,
  existsAlready: boolean
): Promise<CategoryBudget> {
  const budgetId = slugifyCategory(category);
  const path = `users/${uid}/budgets/${budgetId}`;
  const cleanLimit = clampNumber(monthlyLimit, 0, FIELD_LIMITS.amountMax);

  try {
    if (existsAlready) {
      await updateDoc(doc(db, 'users', uid, 'budgets', budgetId), {
        monthlyLimit: cleanLimit,
        updatedAt: serverTimestamp(),
      });
      return { id: budgetId, ownerId: uid, category, monthlyLimit: cleanLimit };
    }
    const payload = {
      ownerId: uid,
      category: sanitizeString(category, FIELD_LIMITS.categoryMax),
      monthlyLimit: cleanLimit,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', uid, 'budgets', budgetId), payload);
    return { id: budgetId, ...payload };
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchDailyClosings(uid: string): Promise<DailyClosing[]> {
  const path = `users/${uid}/closings`;
  try {
    const q = query(
      collection(db, 'users', uid, 'closings'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DailyClosing, 'id'>) }))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDailyClosing(
  uid: string,
  input: {
    date: string;
    openingCash: number;
    cashSales: number;
    cashExpenses: number;
    countedCash: number;
    notes: string;
  },
  existsAlready: boolean
): Promise<DailyClosing> {
  const closingId = `cls_${input.date.replace(/-/g, '')}`;
  const path = `users/${uid}/closings/${closingId}`;

  const openingCash = clampNumber(input.openingCash, 0, FIELD_LIMITS.amountMax);
  const cashSales = clampNumber(input.cashSales, 0, FIELD_LIMITS.amountMax);
  const cashExpenses = clampNumber(input.cashExpenses, 0, FIELD_LIMITS.amountMax);
  const expectedCash = Math.round((openingCash + cashSales - cashExpenses) * 100) / 100;
  const countedCash = clampNumber(input.countedCash, 0, 20000000);
  const variance = Math.round((countedCash - expectedCash) * 100) / 100;
  const notes = sanitizeString(input.notes, FIELD_LIMITS.closingNotesMax);

  try {
    if (existsAlready) {
      await updateDoc(doc(db, 'users', uid, 'closings', closingId), {
        openingCash,
        cashSales,
        cashExpenses,
        expectedCash,
        countedCash,
        variance,
        notes,
        updatedAt: serverTimestamp(),
      });
      return {
        id: closingId,
        ownerId: uid,
        date: input.date,
        openingCash,
        cashSales,
        cashExpenses,
        expectedCash,
        countedCash,
        variance,
        notes,
      };
    }

    const payload = {
      ownerId: uid,
      date: input.date,
      openingCash,
      cashSales,
      cashExpenses,
      expectedCash,
      countedCash,
      variance,
      notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', uid, 'closings', closingId), payload);
    return { id: closingId, ...payload };
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function seedSampleBakeryWeek(uid: string): Promise<void> {
  const today = getTodayISO();
  const sampleEntries: Array<EntryInput & { idSuffix: string }> = [
    {
      idSuffix: 's01',
      type: 'income',
      title: 'Morning Counter & Croissant Sales',
      category: 'Counter Sales',
      amount: 14850,
      paymentMode: 'Cash',
      date: today,
      vendorOrSource: 'Walk-in Customers',
      notes: 'Includes sourdough loaves and butter croissants',
    },
    {
      idSuffix: 's02',
      type: 'income',
      title: '2kg Belgian Chocolate Truffle Cake',
      category: 'Custom Cakes',
      amount: 3400,
      paymentMode: 'UPI',
      date: today,
      vendorOrSource: 'Ananya Deshmukh',
      notes: 'Anniversary order, picked up at 2 PM',
    },
    {
      idSuffix: 's03',
      type: 'expense',
      title: 'Amul Butter (15kg) & Fresh Cream',
      category: 'Dairy & Butter',
      amount: 4950,
      paymentMode: 'UPI',
      date: today,
      vendorOrSource: 'Shree Sai Dairy Distributors',
      notes: 'Weekly chilled stock invoice #412',
    },
    {
      idSuffix: 's04',
      type: 'expense',
      title: 'Cake Boxes, Gold Boards & Ribbons',
      category: 'Packaging & Boxes',
      amount: 1850,
      paymentMode: 'Cash',
      date: today,
      vendorOrSource: 'Metro Pack House',
      notes: '100 half-kg and 50 one-kg burgundy boxes',
    },
    {
      idSuffix: 's05',
      type: 'income',
      title: 'Weekend Pastry & Espresso Counter',
      category: 'Pastries & Tarts',
      amount: 19200,
      paymentMode: 'Card',
      date: offsetDateISO(today, -1),
      vendorOrSource: 'In-store & Takeaway',
      notes: 'Strong evening rush for dark chocolate tarts',
    },
    {
      idSuffix: 's06',
      type: 'expense',
      title: 'Maida & Whole Wheat Flour (50kg)',
      category: 'Flour & Grains',
      amount: 2650,
      paymentMode: 'Bank Transfer',
      date: offsetDateISO(today, -1),
      vendorOrSource: 'Patel Agro Mills',
      notes: 'Premium bread flour batch',
    },
    {
      idSuffix: 's07',
      type: 'income',
      title: 'Wholesale Brioche Buns (Cafe Order)',
      category: 'Wholesale Orders',
      amount: 8400,
      paymentMode: 'Bank Transfer',
      date: offsetDateISO(today, -2),
      vendorOrSource: 'Roast & Bean Cafe',
      notes: '120 burger brioche buns weekly supply',
    },
    {
      idSuffix: 's08',
      type: 'expense',
      title: 'Commercial LPG Cylinders (2 Units)',
      category: 'Gas & Electricity',
      amount: 3680,
      paymentMode: 'Cash',
      date: offsetDateISO(today, -2),
      vendorOrSource: 'Bharat Gas Agency',
      notes: 'Main deck oven line refill',
    },
    {
      idSuffix: 's09',
      type: 'income',
      title: 'Swiggy / Zomato Bakery Orders',
      category: 'Online Delivery',
      amount: 11600,
      paymentMode: 'UPI',
      date: offsetDateISO(today, -3),
      vendorOrSource: 'Delivery Aggregators',
      notes: 'Net payout after platform commission',
    },
    {
      idSuffix: 's10',
      type: 'expense',
      title: 'Dark Couverture Chocolate & Cocoa',
      category: 'Sugar & Chocolate',
      amount: 5400,
      paymentMode: 'Card',
      date: offsetDateISO(today, -3),
      vendorOrSource: 'Callebaut Wholesale India',
      notes: '5kg 54.5% dark callets + Dutch cocoa',
    },
  ];

  const batch = writeBatch(db);
  const profileRef = doc(db, 'users', uid);

  for (const entry of sampleEntries) {
    const entryRef = doc(db, 'users', uid, 'entries', `seed_${entry.idSuffix}`);
    batch.set(entryRef, {
      ownerId: uid,
      type: entry.type,
      title: entry.title,
      category: entry.category,
      amount: entry.amount,
      paymentMode: entry.paymentMode,
      date: entry.date,
      vendorOrSource: entry.vendorOrSource,
      notes: entry.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(profileRef, {
    sampleSeeded: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/entries`);
  }
}
