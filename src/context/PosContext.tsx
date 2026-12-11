'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { posService } from '@/services/posService';
import { storageService } from '@/services/storage';
import {
  CartItem,
  Category,
  CategoryInput,
  PaymentMethod,
  PosStoreData,
  Product,
  ProductInput,
  Sale,
  ServiceResult,
  StockBatch,
  User,
  WorkerInput,
} from '@/types/pos';

interface ClientSnapshot {
  store: PosStoreData;
  sessionUserId: string | null;
  isHydrated: boolean;
  recoveredNotice: boolean;
  nowTimestamp: number;
}

const EMPTY_STORE: PosStoreData = {
  version: 1,
  users: [],
  categories: [],
  products: [],
  sales: [],
};

const SERVER_SNAPSHOT: ClientSnapshot = {
  store: EMPTY_STORE,
  sessionUserId: null,
  isHydrated: false,
  recoveredNotice: false,
  nowTimestamp: 0,
};

let clientSnapshot: ClientSnapshot | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function resolveValidSessionUserId(
  data: PosStoreData,
  rawUserId: string | null
): string | null {
  if (!rawUserId) return null;
  const matched = data.users.find(
    (u) => u.id === rawUserId && u.status === 'active'
  );
  return matched ? matched.id : null;
}

function getClientSnapshot(): ClientSnapshot {
  if (clientSnapshot) return clientSnapshot;

  const { data, recoveredFromCorruption } = storageService.loadStore();
  const session = storageService.loadSession();
  const validUserId = resolveValidSessionUserId(
    data,
    session?.userId ?? null
  );

  if (session && !validUserId) {
    storageService.saveSession(null);
  }

  clientSnapshot = {
    store: data,
    sessionUserId: validUserId,
    isHydrated: true,
    recoveredNotice: recoveredFromCorruption,
    nowTimestamp: Date.now(),
  };
  return clientSnapshot;
}

function getServerSnapshot(): ClientSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribeToStore(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = () => {
    const latest = storageService.loadStore();
    const latestSession = storageService.loadSession();
    const validUserId = resolveValidSessionUserId(
      latest.data,
      latestSession?.userId ?? null
    );

    clientSnapshot = {
      store: latest.data,
      sessionUserId: validUserId,
      isHydrated: true,
      recoveredNotice:
        (clientSnapshot?.recoveredNotice ?? false) ||
        latest.recoveredFromCorruption,
      nowTimestamp: Date.now(),
    };
    notifyListeners();
  };

  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

function updateClientSnapshot(updater: (prev: ClientSnapshot) => ClientSnapshot) {
  const prev = getClientSnapshot();
  clientSnapshot = updater(prev);
  notifyListeners();
}

interface PosContextValue {
  store: PosStoreData;
  currentUser: User | null;
  isHydrated: boolean;
  nowTimestamp: number;
  recoveredNotice: boolean;
  dismissRecoveredNotice: () => void;
  login: (username: string, password: string) => ServiceResult<User>;
  logout: () => void;
  resetDemoData: () => void;
  createCategory: (input: CategoryInput) => ServiceResult<Category>;
  updateCategory: (id: string, input: CategoryInput) => ServiceResult<Category>;
  deleteCategory: (id: string, reassignCategoryId?: string) => ServiceResult<void>;
  createProduct: (input: ProductInput) => ServiceResult<Product>;
  updateProduct: (id: string, input: ProductInput) => ServiceResult<Product>;
  deleteProduct: (id: string) => ServiceResult<void>;
  createWorker: (input: WorkerInput) => ServiceResult<User>;
  updateWorker: (id: string, input: WorkerInput) => ServiceResult<User>;
  toggleWorkerStatus: (id: string) => ServiceResult<User>;
  addStockBatch: (
    productId: string,
    quantityAdded: number,
    unitPurchaseCost: number,
    note?: string
  ) => ServiceResult<StockBatch>;
  completeSale: (
    items: CartItem[],
    paymentMethod?: PaymentMethod,
    idempotencyKey?: string
  ) => ServiceResult<Sale>;
  deleteSale: (id: string) => ServiceResult<void>;
  getCategoryName: (categoryId: string) => string;
}

const PosContext = createContext<PosContextValue | null>(null);

function syncApi(url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) {
  if (typeof window === 'undefined') return;
  fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    // Graceful fallback when DATABASE_URL is not configured
  });
}

export function PosProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeToStore,
    getClientSnapshot,
    getServerSnapshot
  );

  const { store, sessionUserId, isHydrated, recoveredNotice, nowTimestamp } =
    snapshot;

  const currentUser = useMemo(() => {
    if (sessionUserId) {
      const found = store.users.find((u) => u.id === sessionUserId);
      if (found && found.status === 'active') return found;
    }
    return (
      store.users.find((u) => u.role === 'admin' && u.status === 'active') ??
      store.users.find((u) => u.status === 'active') ??
      null
    );
  }, [sessionUserId, store.users]);

  const commitStore = useCallback((next: PosStoreData) => {
    storageService.saveStore(next);
    updateClientSnapshot((prev) => ({
      ...prev,
      store: next,
      sessionUserId: resolveValidSessionUserId(next, prev.sessionUserId),
      nowTimestamp: Date.now(),
    }));
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/store')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: PosStoreData } | null) => {
        if (!active || !json?.ok || !json.data) return;
        commitStore(json.data);
      })
      .catch(() => {
        // Fallback to localStorage when DB is not configured
      });
    return () => {
      active = false;
    };
  }, [commitStore]);

  const dismissRecoveredNotice = useCallback(() => {
    updateClientSnapshot((prev) => ({ ...prev, recoveredNotice: false }));
  }, []);

  const login = useCallback(
    (username: string, password: string): ServiceResult<User> => {
      const result = posService.authenticate(store, username, password);
      if (!result.ok || !result.data) {
        return result;
      }
      const user = result.data;
      storageService.saveSession({
        userId: user.id,
        loginAt: new Date().toISOString(),
      });
      updateClientSnapshot((prev) => ({ ...prev, sessionUserId: user.id }));
      return result;
    },
    [store]
  );

  const logout = useCallback(() => {
    storageService.saveSession(null);
    updateClientSnapshot((prev) => ({ ...prev, sessionUserId: null }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = storageService.resetStore();
    let nextSessionId = resolveValidSessionUserId(fresh, sessionUserId);
    if (!nextSessionId && sessionUserId) {
      const admin = fresh.users.find((u) => u.role === 'admin');
      nextSessionId = admin?.id ?? null;
    }

    if (nextSessionId) {
      storageService.saveSession({
        userId: nextSessionId,
        loginAt: new Date().toISOString(),
      });
    } else {
      storageService.saveSession(null);
    }

    updateClientSnapshot((prev) => ({
      ...prev,
      store: fresh,
      sessionUserId: nextSessionId,
      nowTimestamp: Date.now(),
    }));
  }, [sessionUserId]);

  const createCategory = useCallback(
    (input: CategoryInput): ServiceResult<Category> => {
      const res = posService.createCategory(store, input);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi('/api/categories', 'POST', res.data.category);
      return { ok: true, data: res.data.category };
    },
    [store, commitStore]
  );

  const updateCategory = useCallback(
    (id: string, input: CategoryInput): ServiceResult<Category> => {
      const res = posService.updateCategory(store, id, input);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi(`/api/categories/${id}`, 'PATCH', res.data.category);
      return { ok: true, data: res.data.category };
    },
    [store, commitStore]
  );

  const deleteCategory = useCallback(
    (id: string, reassignCategoryId?: string): ServiceResult<void> => {
      const res = posService.deleteCategory(store, id, reassignCategoryId);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data);
      syncApi(`/api/categories/${id}`, 'DELETE');
      return { ok: true };
    },
    [store, commitStore]
  );

  const createProduct = useCallback(
    (input: ProductInput): ServiceResult<Product> => {
      const res = posService.createProduct(store, input);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi('/api/products', 'POST', res.data.product);
      return { ok: true, data: res.data.product };
    },
    [store, commitStore]
  );

  const updateProduct = useCallback(
    (id: string, input: ProductInput): ServiceResult<Product> => {
      const res = posService.updateProduct(store, id, input);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi(`/api/products/${id}`, 'PATCH', res.data.product);
      return { ok: true, data: res.data.product };
    },
    [store, commitStore]
  );

  const deleteProduct = useCallback(
    (id: string): ServiceResult<void> => {
      const res = posService.deleteProduct(store, id);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data);
      syncApi(`/api/products/${id}`, 'DELETE');
      return { ok: true };
    },
    [store, commitStore]
  );

  const createWorker = useCallback(
    (input: WorkerInput): ServiceResult<User> => {
      const res = posService.createWorker(store, input);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi('/api/workers', 'POST', res.data.worker);
      return { ok: true, data: res.data.worker };
    },
    [store, commitStore]
  );

  const updateWorker = useCallback(
    (id: string, input: WorkerInput): ServiceResult<User> => {
      const res = posService.updateWorker(store, id, input);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi(`/api/workers/${id}`, 'PATCH', res.data.worker);
      return { ok: true, data: res.data.worker };
    },
    [store, commitStore]
  );

  const toggleWorkerStatus = useCallback(
    (id: string): ServiceResult<User> => {
      const res = posService.toggleWorkerStatus(store, id);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi(`/api/workers/${id}`, 'PATCH', res.data.worker);
      return { ok: true, data: res.data.worker };
    },
    [store, commitStore]
  );

  const addStockBatch = useCallback(
    (
      productId: string,
      quantityAdded: number,
      unitPurchaseCost: number,
      note?: string
    ): ServiceResult<StockBatch> => {
      const res = posService.addStockBatch(
        store,
        productId,
        quantityAdded,
        unitPurchaseCost,
        note
      );
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi('/api/inventory/batches', 'POST', {
        batch: res.data.batch,
        movement: res.data.movement,
        newStockQuantity: res.data.newStockQuantity,
        newPurchasePrice: res.data.newPurchasePrice,
      });
      return { ok: true, data: res.data.batch };
    },
    [store, commitStore]
  );

  const completeSale = useCallback(
    (
      items: CartItem[],
      paymentMethod: PaymentMethod = 'cash',
      idempotencyKey?: string
    ): ServiceResult<Sale> => {
      if (!currentUser) {
        return { ok: false, error: 'You must be logged in to complete a sale.' };
      }
      const latest = storageService.loadStore().data;
      const activeStore = latest.products.length > 0 ? latest : store;
      const res = posService.completeSale(
        activeStore,
        currentUser.id,
        items,
        paymentMethod,
        idempotencyKey
      );
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data.store);
      syncApi('/api/sales', 'POST', res.data.sale);
      return { ok: true, data: res.data.sale };
    },
    [currentUser, store, commitStore]
  );

  const deleteSale = useCallback(
    (id: string): ServiceResult<void> => {
      const res = posService.deleteSale(store, id);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      commitStore(res.data);
      syncApi(`/api/sales/${id}`, 'DELETE');
      return { ok: true };
    },
    [store, commitStore]
  );

  const categoryNameMap = useMemo(
    () => new Map(store.categories.map((c) => [c.id, c.name])),
    [store.categories]
  );

  const getCategoryName = useCallback(
    (categoryId: string) => categoryNameMap.get(categoryId) ?? 'Uncategorized',
    [categoryNameMap]
  );

  const value = useMemo<PosContextValue>(
    () => ({
      store,
      currentUser,
      isHydrated,
      nowTimestamp,
      recoveredNotice,
      dismissRecoveredNotice,
      login,
      logout,
      resetDemoData,
      createCategory,
      updateCategory,
      deleteCategory,
      createProduct,
      updateProduct,
      deleteProduct,
      createWorker,
      updateWorker,
      toggleWorkerStatus,
      addStockBatch,
      completeSale,
      deleteSale,
      getCategoryName,
    }),
    [
      store,
      currentUser,
      isHydrated,
      nowTimestamp,
      recoveredNotice,
      dismissRecoveredNotice,
      login,
      logout,
      resetDemoData,
      createCategory,
      updateCategory,
      deleteCategory,
      createProduct,
      updateProduct,
      deleteProduct,
      createWorker,
      updateWorker,
      toggleWorkerStatus,
      addStockBatch,
      completeSale,
      deleteSale,
      getCategoryName,
    ]
  );

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePos(): PosContextValue {
  const ctx = useContext(PosContext);
  if (!ctx) {
    throw new Error('usePos must be used within a PosProvider');
  }
  return ctx;
}
