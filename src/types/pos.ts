export type UserRole = 'admin' | 'worker';

export type UserStatus = 'active' | 'inactive';

export interface User {
  id: string;
  fullName: string;
  username: string;
  password: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface Product {
  id: string;
  name: string;
  sku?: string;
  categoryId: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export type PaymentMethod = 'cash' | 'online';

export type StockMovementType =
  | 'stock_added'
  | 'stock_sold'
  | 'stock_adjustment'
  | 'cost_change'
  | 'price_change';

export interface StockBatch {
  id: string;
  productId: string;
  quantityAdded: number;
  remainingQuantity: number;
  unitPurchaseCost: number;
  dateAdded: string;
  note?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  movementType: StockMovementType;
  quantityChange: number;
  unitCost?: number;
  sellingPrice?: number;
  referenceId?: string;
  note?: string;
  createdAt: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  productSku?: string;
  categoryId?: string;
  categoryName?: string;
  defaultUnitPrice?: number;
  unitPrice: number;
  purchasePrice: number;
  quantity: number;
  subtotal: number;
  profit?: number;
}

export interface Sale {
  id: string;
  workerId: string;
  workerName: string;
  paymentMethod?: PaymentMethod;
  items: SaleItem[];
  totalAmount: number;
  totalCost?: number;
  grossProfit?: number;
  totalItems: number;
  createdAt: string;
  isDemo: boolean;
}

export interface Session {
  userId: string;
  loginAt: string;
}

export interface PosStoreData {
  version: number;
  users: User[];
  categories: Category[];
  products: Product[];
  sales: Sale[];
  stockBatches?: StockBatch[];
  stockMovements?: StockMovement[];
}

export interface CartItem {
  productId: string;
  quantity: number;
  customUnitPrice?: number;
}

export interface ProductInput {
  name: string;
  sku?: string;
  categoryId: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  description?: string;
}

export interface CategoryInput {
  name: string;
  description?: string;
}

export interface WorkerInput {
  fullName: string;
  username: string;
  password: string;
  status: UserStatus;
}

export interface ServiceResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
