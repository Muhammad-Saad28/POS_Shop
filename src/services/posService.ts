import { generateId, generateSaleId } from '@/lib/format';
import {
  CartItem,
  Category,
  CategoryInput,
  PaymentMethod,
  PosStoreData,
  Product,
  ProductInput,
  Sale,
  SaleItem,
  ServiceResult,
  StockBatch,
  StockMovement,
  User,
  WorkerInput,
} from '@/types/pos';

const processedIdempotencyKeys = new Set<string>();

export const posService = {
  authenticate(
    data: PosStoreData,
    username: string,
    password: string
  ): ServiceResult<User> {
    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername || !password) {
      return { ok: false, error: 'Please enter both username and password.' };
    }

    const user = data.users.find(
      (u) => u.username.toLowerCase() === cleanUsername
    );

    if (!user || user.password !== password) {
      return { ok: false, error: 'Invalid username or password.' };
    }

    if (user.status !== 'active') {
      return {
        ok: false,
        error: 'Your account is deactivated. Please contact the shop admin.',
      };
    }

    return { ok: true, data: user };
  },

  // --- Categories ---

  createCategory(
    data: PosStoreData,
    input: CategoryInput
  ): ServiceResult<{ store: PosStoreData; category: Category }> {
    const name = input.name.trim();
    if (!name) {
      return { ok: false, error: 'Category name is required.' };
    }

    const duplicate = data.categories.some(
      (c) => c.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'A category with this name already exists.' };
    }

    const now = new Date().toISOString();
    const category: Category = {
      id: generateId('cat'),
      name,
      description: input.description?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      isDemo: false,
    };

    return {
      ok: true,
      data: {
        category,
        store: {
          ...data,
          categories: [...data.categories, category],
        },
      },
    };
  },

  updateCategory(
    data: PosStoreData,
    id: string,
    input: CategoryInput
  ): ServiceResult<{ store: PosStoreData; category: Category }> {
    const existing = data.categories.find((c) => c.id === id);
    if (!existing) {
      return { ok: false, error: 'Category not found.' };
    }

    const name = input.name.trim();
    if (!name) {
      return { ok: false, error: 'Category name is required.' };
    }

    const duplicate = data.categories.some(
      (c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'Another category already uses this name.' };
    }

    const updated: Category = {
      ...existing,
      name,
      description: input.description?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    return {
      ok: true,
      data: {
        category: updated,
        store: {
          ...data,
          categories: data.categories.map((c) => (c.id === id ? updated : c)),
        },
      },
    };
  },

  deleteCategory(
    data: PosStoreData,
    id: string,
    reassignCategoryId?: string
  ): ServiceResult<PosStoreData> {
    const existing = data.categories.find((c) => c.id === id);
    if (!existing) {
      return { ok: false, error: 'Category not found.' };
    }

    const assignedProducts = data.products.filter((p) => p.categoryId === id);

    if (assignedProducts.length > 0) {
      if (!reassignCategoryId) {
        return {
          ok: false,
          error: `Cannot delete "${existing.name}" because ${assignedProducts.length} product(s) are assigned to it. Reassign those products first.`,
        };
      }

      if (reassignCategoryId === id) {
        return {
          ok: false,
          error: 'Please choose a different category to reassign products to.',
        };
      }

      const targetExists = data.categories.some((c) => c.id === reassignCategoryId);
      if (!targetExists) {
        return { ok: false, error: 'Target category for reassignment not found.' };
      }
    }

    const now = new Date().toISOString();
    const updatedProducts =
      assignedProducts.length > 0 && reassignCategoryId
        ? data.products.map((p) =>
            p.categoryId === id
              ? { ...p, categoryId: reassignCategoryId, updatedAt: now }
              : p
          )
        : data.products;

    return {
      ok: true,
      data: {
        ...data,
        products: updatedProducts,
        categories: data.categories.filter((c) => c.id !== id),
      },
    };
  },

  // --- Products ---

  validateProductInput(
    data: PosStoreData,
    input: ProductInput,
    editingProductId?: string
  ): string | null {
    const name = input.name.trim();
    if (!name) return 'Product name is required.';

    if (!data.categories.some((c) => c.id === input.categoryId)) {
      return 'Please select a valid category.';
    }

    if (!Number.isFinite(input.purchasePrice) || input.purchasePrice < 0) {
      return 'Purchase price must be 0 or greater.';
    }

    if (!Number.isFinite(input.sellingPrice) || input.sellingPrice <= 0) {
      return 'Selling price must be greater than 0.';
    }

    if (
      !Number.isFinite(input.stockQuantity) ||
      !Number.isInteger(input.stockQuantity) ||
      input.stockQuantity < 0
    ) {
      return 'Stock quantity must be a whole number of 0 or greater.';
    }

    if (
      !Number.isFinite(input.lowStockThreshold) ||
      !Number.isInteger(input.lowStockThreshold) ||
      input.lowStockThreshold < 0
    ) {
      return 'Low stock threshold must be a whole number of 0 or greater.';
    }

    const sku = input.sku?.trim();
    if (sku) {
      const duplicateSku = data.products.some(
        (p) =>
          p.id !== editingProductId &&
          p.sku &&
          p.sku.toLowerCase() === sku.toLowerCase()
      );
      if (duplicateSku) {
        return `SKU "${sku}" is already assigned to another product.`;
      }
    }

    return null;
  },

  createProduct(
    data: PosStoreData,
    input: ProductInput
  ): ServiceResult<{ store: PosStoreData; product: Product }> {
    const validationError = this.validateProductInput(data, input);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const now = new Date().toISOString();
    const product: Product = {
      id: generateId('prd'),
      name: input.name.trim(),
      sku: input.sku?.trim() || undefined,
      categoryId: input.categoryId,
      purchasePrice: Number(input.purchasePrice.toFixed(2)),
      sellingPrice: Number(input.sellingPrice.toFixed(2)),
      stockQuantity: input.stockQuantity,
      lowStockThreshold: input.lowStockThreshold,
      description: input.description?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      isDemo: false,
    };

    return {
      ok: true,
      data: {
        product,
        store: {
          ...data,
          products: [product, ...data.products],
        },
      },
    };
  },

  updateProduct(
    data: PosStoreData,
    id: string,
    input: ProductInput
  ): ServiceResult<{ store: PosStoreData; product: Product }> {
    const existing = data.products.find((p) => p.id === id);
    if (!existing) {
      return { ok: false, error: 'Product not found.' };
    }

    const validationError = this.validateProductInput(data, input, id);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const updated: Product = {
      ...existing,
      name: input.name.trim(),
      sku: input.sku?.trim() || undefined,
      categoryId: input.categoryId,
      purchasePrice: Number(input.purchasePrice.toFixed(2)),
      sellingPrice: Number(input.sellingPrice.toFixed(2)),
      stockQuantity: input.stockQuantity,
      lowStockThreshold: input.lowStockThreshold,
      description: input.description?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    return {
      ok: true,
      data: {
        product: updated,
        store: {
          ...data,
          products: data.products.map((p) => (p.id === id ? updated : p)),
        },
      },
    };
  },

  deleteProduct(data: PosStoreData, id: string): ServiceResult<PosStoreData> {
    const exists = data.products.some((p) => p.id === id);
    if (!exists) {
      return { ok: false, error: 'Product not found.' };
    }

    // Historical sales records are preserved untouched.
    return {
      ok: true,
      data: {
        ...data,
        products: data.products.filter((p) => p.id !== id),
      },
    };
  },

  // --- Workers ---

  createWorker(
    data: PosStoreData,
    input: WorkerInput
  ): ServiceResult<{ store: PosStoreData; worker: User }> {
    const fullName = input.fullName.trim();
    const username = input.username.trim();
    const password = input.password;

    if (!fullName) return { ok: false, error: 'Full name is required.' };
    if (username.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters.' };
    }
    if (/\s/.test(username)) {
      return { ok: false, error: 'Username cannot contain spaces.' };
    }
    if (password.length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters.' };
    }

    const duplicate = data.users.some(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'Username is already taken.' };
    }

    const now = new Date().toISOString();
    const worker: User = {
      id: generateId('usr'),
      fullName,
      username,
      password,
      role: 'worker',
      status: input.status,
      createdAt: now,
      updatedAt: now,
      isDemo: false,
    };

    return {
      ok: true,
      data: {
        worker,
        store: {
          ...data,
          users: [...data.users, worker],
        },
      },
    };
  },

  updateWorker(
    data: PosStoreData,
    id: string,
    input: WorkerInput
  ): ServiceResult<{ store: PosStoreData; worker: User }> {
    const existing = data.users.find((u) => u.id === id && u.role === 'worker');
    if (!existing) {
      return { ok: false, error: 'Worker account not found.' };
    }

    const fullName = input.fullName.trim();
    const username = input.username.trim();
    const password = input.password;

    if (!fullName) return { ok: false, error: 'Full name is required.' };
    if (username.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters.' };
    }
    if (/\s/.test(username)) {
      return { ok: false, error: 'Username cannot contain spaces.' };
    }
    if (password.length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters.' };
    }

    const duplicate = data.users.some(
      (u) => u.id !== id && u.username.toLowerCase() === username.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'Another user already has this username.' };
    }

    const updated: User = {
      ...existing,
      fullName,
      username,
      password,
      status: input.status,
      updatedAt: new Date().toISOString(),
    };

    return {
      ok: true,
      data: {
        worker: updated,
        store: {
          ...data,
          users: data.users.map((u) => (u.id === id ? updated : u)),
        },
      },
    };
  },

  toggleWorkerStatus(
    data: PosStoreData,
    id: string
  ): ServiceResult<{ store: PosStoreData; worker: User }> {
    const existing = data.users.find((u) => u.id === id && u.role === 'worker');
    if (!existing) {
      return { ok: false, error: 'Worker account not found.' };
    }

    const updated: User = {
      ...existing,
      status: existing.status === 'active' ? 'inactive' : 'active',
      updatedAt: new Date().toISOString(),
    };

    return {
      ok: true,
      data: {
        worker: updated,
        store: {
          ...data,
          users: data.users.map((u) => (u.id === id ? updated : u)),
        },
      },
    };
  },

  // --- Stock Batches ---

  addStockBatch(
    data: PosStoreData,
    productId: string,
    quantityAdded: number,
    unitPurchaseCost: number,
    note?: string
  ): ServiceResult<{
    store: PosStoreData;
    batch: StockBatch;
    movement: StockMovement;
    newStockQuantity: number;
    newPurchasePrice: number;
  }> {
    const product = data.products.find((p) => p.id === productId);
    if (!product) {
      return { ok: false, error: 'Product not found.' };
    }
    if (!Number.isInteger(quantityAdded) || quantityAdded <= 0) {
      return { ok: false, error: 'Quantity added must be a whole number greater than 0.' };
    }
    if (!Number.isFinite(unitPurchaseCost) || unitPurchaseCost < 0) {
      return { ok: false, error: 'Unit purchase cost must be 0 or greater.' };
    }

    const now = new Date().toISOString();
    const batch: StockBatch = {
      id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId,
      quantityAdded,
      remainingQuantity: quantityAdded,
      unitPurchaseCost: Number(unitPurchaseCost.toFixed(2)),
      dateAdded: now,
      note: note?.trim() || undefined,
    };

    const movement: StockMovement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId,
      movementType: 'stock_added',
      quantityChange: quantityAdded,
      unitCost: batch.unitPurchaseCost,
      note: batch.note ?? `Added ${quantityAdded} unit(s) at Rs. ${batch.unitPurchaseCost}`,
      createdAt: now,
    };

    const newStockQuantity = product.stockQuantity + quantityAdded;
    const newPurchasePrice = batch.unitPurchaseCost;

    const updatedProducts = data.products.map((p) =>
      p.id === productId
        ? {
            ...p,
            stockQuantity: newStockQuantity,
            purchasePrice: newPurchasePrice,
            updatedAt: now,
          }
        : p
    );

    return {
      ok: true,
      data: {
        batch,
        movement,
        newStockQuantity,
        newPurchasePrice,
        store: {
          ...data,
          products: updatedProducts,
          stockBatches: [...(data.stockBatches ?? []), batch],
          stockMovements: [movement, ...(data.stockMovements ?? [])],
        },
      },
    };
  },

  // --- Sales ---

  completeSale(
    data: PosStoreData,
    workerId: string,
    cartItems: CartItem[],
    paymentMethod: PaymentMethod = 'cash',
    idempotencyKey?: string
  ): ServiceResult<{ store: PosStoreData; sale: Sale }> {
    if (idempotencyKey && processedIdempotencyKeys.has(idempotencyKey)) {
      return {
        ok: false,
        error: 'Duplicate transaction detected. This sale was already recorded.',
      };
    }

    const worker = data.users.find((u) => u.id === workerId);
    if (!worker || worker.status !== 'active') {
      return {
        ok: false,
        error: 'Active worker account is required to complete a sale.',
      };
    }

    if (paymentMethod !== 'cash' && paymentMethod !== 'online') {
      return { ok: false, error: 'Please select a valid payment method (Cash or Online).' };
    }

    if (!cartItems.length) {
      return { ok: false, error: 'Your cart is empty.' };
    }

    // Aggregate quantities and track custom selling price per productId
    const aggregatedQty = new Map<string, number>();
    const customPrices = new Map<string, number | undefined>();
    for (const item of cartItems) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        return { ok: false, error: 'Item quantities must be whole numbers greater than 0.' };
      }
      if (
        item.customUnitPrice !== undefined &&
        (!Number.isFinite(item.customUnitPrice) || item.customUnitPrice < 0)
      ) {
        return { ok: false, error: 'Selling price cannot be negative or invalid.' };
      }
      aggregatedQty.set(
        item.productId,
        (aggregatedQty.get(item.productId) ?? 0) + item.quantity
      );
      if (item.customUnitPrice !== undefined) {
        customPrices.set(item.productId, Number(item.customUnitPrice.toFixed(2)));
      }
    }

    const productMap = new Map(data.products.map((p) => [p.id, p]));
    const categoryMap = new Map(data.categories.map((c) => [c.id, c.name]));

    // Clone stock batches for FIFO allocation
    const workingBatches: StockBatch[] = (data.stockBatches ?? []).map((b) => ({ ...b }));
    workingBatches.sort((a, b) => a.dateAdded.localeCompare(b.dateAdded));

    const now = new Date().toISOString();
    const saleId = generateSaleId(data.sales.length);
    const saleItems: SaleItem[] = [];
    const newMovements: StockMovement[] = [];

    for (const [productId, quantity] of aggregatedQty.entries()) {
      const product = productMap.get(productId);
      if (!product) {
        return {
          ok: false,
          error: 'One or more products in your cart are no longer available.',
        };
      }
      if (product.stockQuantity < quantity) {
        return {
          ok: false,
          error: `Insufficient stock for "${product.name}". Available: ${product.stockQuantity}, requested: ${quantity}.`,
        };
      }

      // FIFO cost calculation
      let remainingToAllocate = quantity;
      let totalFifoCost = 0;
      for (const batch of workingBatches) {
        if (batch.productId !== productId || batch.remainingQuantity <= 0) continue;
        if (remainingToAllocate <= 0) break;
        const take = Math.min(batch.remainingQuantity, remainingToAllocate);
        batch.remainingQuantity -= take;
        remainingToAllocate -= take;
        totalFifoCost += take * batch.unitPurchaseCost;
      }
      // Fallback for any units not covered by explicit batches
      if (remainingToAllocate > 0) {
        totalFifoCost += remainingToAllocate * product.purchasePrice;
      }

      const actualUnitPrice = customPrices.get(productId) ?? product.sellingPrice;
      const weightedUnitCost = Number((totalFifoCost / quantity).toFixed(2));
      const subtotal = Number((actualUnitPrice * quantity).toFixed(2));
      const itemProfit = Number((subtotal - totalFifoCost).toFixed(2));

      saleItems.push({
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        categoryId: product.categoryId,
        categoryName: categoryMap.get(product.categoryId),
        defaultUnitPrice: product.sellingPrice,
        unitPrice: actualUnitPrice,
        purchasePrice: weightedUnitCost,
        quantity,
        subtotal,
        profit: itemProfit,
      });

      newMovements.push({
        id: `mov-${saleId}-${product.id}`,
        productId: product.id,
        movementType: 'stock_sold',
        quantityChange: -quantity,
        unitCost: weightedUnitCost,
        sellingPrice: actualUnitPrice,
        referenceId: saleId,
        note: `Sold via ${paymentMethod}`,
        createdAt: now,
      });
    }

    const totalAmount = Number(
      saleItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)
    );
    const totalCost = Number(
      saleItems.reduce((sum, item) => sum + item.purchasePrice * item.quantity, 0).toFixed(2)
    );
    const grossProfit = Number((totalAmount - totalCost).toFixed(2));
    const totalItems = saleItems.reduce((sum, item) => sum + item.quantity, 0);

    const sale: Sale = {
      id: saleId,
      workerId: worker.id,
      workerName: worker.fullName,
      paymentMethod,
      items: saleItems,
      totalAmount,
      totalCost,
      grossProfit,
      totalItems,
      createdAt: now,
      isDemo: false,
    };

    const updatedProducts = data.products.map((product) => {
      const soldQty = aggregatedQty.get(product.id);
      if (!soldQty) return product;
      return {
        ...product,
        stockQuantity: Math.max(0, product.stockQuantity - soldQty),
        updatedAt: now,
      };
    });

    if (idempotencyKey) {
      processedIdempotencyKeys.add(idempotencyKey);
    }

    return {
      ok: true,
      data: {
        sale,
        store: {
          ...data,
          products: updatedProducts,
          sales: [sale, ...data.sales],
          stockBatches: workingBatches,
          stockMovements: [...newMovements, ...(data.stockMovements ?? [])],
        },
      },
    };
  },

  deleteSale(
    data: PosStoreData,
    id: string
  ): ServiceResult<PosStoreData> {
    const existing = data.sales.find((s) => s.id === id);
    if (!existing) {
      return { ok: false, error: 'Sale record not found.' };
    }
    return {
      ok: true,
      data: {
        ...data,
        sales: data.sales.filter((s) => s.id !== id),
      },
    };
  },
};
