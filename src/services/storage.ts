import { createSeedData } from '@/data/seedData';
import { Category, PosStoreData, Product, Sale, Session, User } from '@/types/pos';

const STORE_KEY = 'shoppos_pk_store_v3';
const SESSION_KEY = 'shoppos_pk_session_v2';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidUser(u: unknown): u is User {
  if (!isRecord(u)) return false;
  return (
    typeof u.id === 'string' &&
    typeof u.fullName === 'string' &&
    typeof u.username === 'string' &&
    typeof u.password === 'string' &&
    (u.role === 'admin' || u.role === 'worker') &&
    (u.status === 'active' || u.status === 'inactive')
  );
}

function isValidCategory(c: unknown): c is Category {
  if (!isRecord(c)) return false;
  return typeof c.id === 'string' && typeof c.name === 'string';
}

function isValidProduct(p: unknown): p is Product {
  if (!isRecord(p)) return false;
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.categoryId === 'string' &&
    typeof p.purchasePrice === 'number' &&
    Number.isFinite(p.purchasePrice) &&
    typeof p.sellingPrice === 'number' &&
    Number.isFinite(p.sellingPrice) &&
    typeof p.stockQuantity === 'number' &&
    Number.isFinite(p.stockQuantity) &&
    typeof p.lowStockThreshold === 'number' &&
    Number.isFinite(p.lowStockThreshold)
  );
}

function isValidSale(s: unknown): s is Sale {
  if (!isRecord(s)) return false;
  return (
    typeof s.id === 'string' &&
    typeof s.workerId === 'string' &&
    typeof s.workerName === 'string' &&
    Array.isArray(s.items) &&
    typeof s.totalAmount === 'number' &&
    Number.isFinite(s.totalAmount) &&
    typeof s.createdAt === 'string'
  );
}

function validateStoreData(raw: unknown): PosStoreData | null {
  if (!isRecord(raw)) return null;
  if (
    !Array.isArray(raw.users) ||
    !Array.isArray(raw.categories) ||
    !Array.isArray(raw.products) ||
    !Array.isArray(raw.sales)
  ) {
    return null;
  }

  const users = raw.users.filter(isValidUser);
  const categories = raw.categories.filter(isValidCategory);
  const products = raw.products.filter(isValidProduct);
  const sales = raw.sales.filter(isValidSale);

  // Must at least have one active admin account to keep app usable
  const hasAdmin = users.some((u) => u.role === 'admin' && u.status === 'active');
  if (!hasAdmin) return null;

  return {
    version: typeof raw.version === 'number' ? raw.version : 1,
    users,
    categories,
    products,
    sales,
  };
}

export interface StorageLoadResult {
  data: PosStoreData;
  recoveredFromCorruption: boolean;
}

/**
 * Storage abstraction layer.
 * Currently backed by browser LocalStorage; can be swapped with API calls later
 * without modifying UI components or business logic consumers.
 */
export const storageService = {
  loadStore(): StorageLoadResult {
    if (typeof window === 'undefined') {
      return { data: createSeedData(), recoveredFromCorruption: false };
    }

    try {
      const rawText = window.localStorage.getItem(STORE_KEY);
      if (!rawText) {
        const seeded = createSeedData();
        window.localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
        return { data: seeded, recoveredFromCorruption: false };
      }

      const parsed: unknown = JSON.parse(rawText);
      const validated = validateStoreData(parsed);

      if (!validated) {
        const seeded = createSeedData();
        window.localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
        return { data: seeded, recoveredFromCorruption: true };
      }

      return { data: validated, recoveredFromCorruption: false };
    } catch {
      const seeded = createSeedData();
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
      } catch {
        // Ignore quota/storage errors in restricted environments
      }
      return { data: seeded, recoveredFromCorruption: true };
    }
  },

  saveStore(data: PosStoreData): boolean {
    if (typeof window === 'undefined') return false;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },

  resetStore(): PosStoreData {
    const seeded = createSeedData();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
      } catch {
        // Ignore storage write error
      }
    }
    return seeded;
  },

  loadSession(): Session | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (
        isRecord(parsed) &&
        typeof parsed.userId === 'string' &&
        typeof parsed.loginAt === 'string'
      ) {
        return { userId: parsed.userId, loginAt: parsed.loginAt };
      }
      window.localStorage.removeItem(SESSION_KEY);
      return null;
    } catch {
      try {
        window.localStorage.removeItem(SESSION_KEY);
      } catch {
        // Ignore
      }
      return null;
    }
  },

  saveSession(session: Session | null): void {
    if (typeof window === 'undefined') return;
    try {
      if (!session) {
        window.localStorage.removeItem(SESSION_KEY);
      } else {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      }
    } catch {
      // Ignore
    }
  },
};
