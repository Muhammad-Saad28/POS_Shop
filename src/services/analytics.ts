import { isSameLocalDay } from '@/lib/format';
import { Category, Product, Sale, User } from '@/types/pos';

export type RevenuePeriod = 'daily' | 'weekly' | 'monthly';

export interface RevenuePoint {
  label: string;
  revenue: number;
  salesCount: number;
}

export interface BestSellingProductStat {
  productId: string;
  productName: string;
  categoryName: string;
  quantitySold: number;
  revenue: number;
}

export interface WorkerSalesStat {
  workerId: string;
  workerName: string;
  role: 'admin' | 'worker' | 'unknown';
  status: 'active' | 'inactive' | 'unknown';
  salesCount: number;
  itemsSold: number;
  revenue: number;
}

export interface DashboardMetrics {
  totalRevenue: number;
  todayRevenue: number;
  totalSalesCount: number;
  todaySalesCount: number;
  totalProducts: number;
  lowStockProducts: Product[];
  outOfStockCount: number;
  recentSales: Sale[];
}

export function getDashboardMetrics(
  sales: Sale[],
  products: Product[],
  now: Date
): DashboardMetrics {
  const sortedSales = [...sales].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  let totalRevenue = 0;
  let todayRevenue = 0;
  let todaySalesCount = 0;

  for (const sale of sortedSales) {
    totalRevenue += sale.totalAmount;
    if (isSameLocalDay(sale.createdAt, now)) {
      todayRevenue += sale.totalAmount;
      todaySalesCount += 1;
    }
  }

  const lowStockProducts = products
    .filter((p) => p.stockQuantity <= p.lowStockThreshold)
    .sort((a, b) => a.stockQuantity - b.stockQuantity);

  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;

  return {
    totalRevenue: Number(totalRevenue.toFixed(2)),
    todayRevenue: Number(todayRevenue.toFixed(2)),
    totalSalesCount: sortedSales.length,
    todaySalesCount,
    totalProducts: products.length,
    lowStockProducts,
    outOfStockCount,
    recentSales: sortedSales.slice(0, 6),
  };
}

export function getRevenueSeries(
  sales: Sale[],
  period: RevenuePeriod,
  now: Date
): RevenuePoint[] {
  if (period === 'daily') {
    // Last 14 days including today
    const points: RevenuePoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(now);
      day.setDate(now.getDate() - i);
      day.setHours(0, 0, 0, 0);

      const label = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
      }).format(day);

      let revenue = 0;
      let salesCount = 0;
      for (const sale of sales) {
        if (isSameLocalDay(sale.createdAt, day)) {
          revenue += sale.totalAmount;
          salesCount += 1;
        }
      }

      points.push({
        label,
        revenue: Number(revenue.toFixed(2)),
        salesCount,
      });
    }
    return points;
  }

  if (period === 'weekly') {
    // Last 8 weeks ending with current week
    const points: RevenuePoint[] = [];
    const currentWeekStart = new Date(now);
    const dayOfWeek = currentWeekStart.getDay(); // 0 = Sun
    currentWeekStart.setDate(currentWeekStart.getDate() - dayOfWeek);
    currentWeekStart.setHours(0, 0, 0, 0);

    for (let w = 7; w >= 0; w--) {
      const start = new Date(currentWeekStart);
      start.setDate(currentWeekStart.getDate() - w * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);

      const label = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
      }).format(start);

      let revenue = 0;
      let salesCount = 0;
      for (const sale of sales) {
        const d = new Date(sale.createdAt);
        if (d >= start && d <= end) {
          revenue += sale.totalAmount;
          salesCount += 1;
        }
      }

      points.push({
        label: `Wk ${label}`,
        revenue: Number(revenue.toFixed(2)),
        salesCount,
      });
    }
    return points;
  }

  // Monthly: last 6 months including current month
  const points: RevenuePoint[] = [];
  for (let m = 5; m >= 0; m--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const label = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: '2-digit',
    }).format(monthDate);

    let revenue = 0;
    let salesCount = 0;
    for (const sale of sales) {
      const d = new Date(sale.createdAt);
      if (d.getFullYear() === year && d.getMonth() === month) {
        revenue += sale.totalAmount;
        salesCount += 1;
      }
    }

    points.push({
      label,
      revenue: Number(revenue.toFixed(2)),
      salesCount,
    });
  }
  return points;
}

export function getBestSellingProducts(
  sales: Sale[],
  limit = 8
): BestSellingProductStat[] {
  const map = new Map<string, BestSellingProductStat>();

  for (const sale of sales) {
    for (const item of sale.items) {
      const existing = map.get(item.productId);
      if (existing) {
        existing.quantitySold += item.quantity;
        existing.revenue = Number((existing.revenue + item.subtotal).toFixed(2));
      } else {
        map.set(item.productId, {
          productId: item.productId,
          productName: item.productName,
          categoryName: item.categoryName ?? 'Uncategorized',
          quantitySold: item.quantity,
          revenue: Number(item.subtotal.toFixed(2)),
        });
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.quantitySold - a.quantitySold || b.revenue - a.revenue)
    .slice(0, limit);
}

export function getSalesByWorker(
  sales: Sale[],
  users: User[]
): WorkerSalesStat[] {
  const userMap = new Map(users.map((u) => [u.id, u]));
  const workers = users.filter((u) => u.role === 'worker');
  const map = new Map<string, WorkerSalesStat>();

  for (const w of workers) {
    map.set(w.id, {
      workerId: w.id,
      workerName: w.fullName,
      role: w.role,
      status: w.status,
      salesCount: 0,
      itemsSold: 0,
      revenue: 0,
    });
  }

  for (const sale of sales) {
    const existing = map.get(sale.workerId);
    if (existing) {
      existing.salesCount += 1;
      existing.itemsSold += sale.totalItems;
      existing.revenue = Number((existing.revenue + sale.totalAmount).toFixed(2));
    } else {
      const matchedUser = userMap.get(sale.workerId);
      map.set(sale.workerId, {
        workerId: sale.workerId,
        workerName: matchedUser?.fullName ?? sale.workerName,
        role: matchedUser?.role ?? 'unknown',
        status: matchedUser?.status ?? 'unknown',
        salesCount: 1,
        itemsSold: sale.totalItems,
        revenue: Number(sale.totalAmount.toFixed(2)),
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
}

export function getPeriodTotals(sales: Sale[], now: Date) {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 6);
  startOfWeek.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(now);
  startOfMonth.setDate(now.getDate() - 29);
  startOfMonth.setHours(0, 0, 0, 0);

  let dailyRevenue = 0;
  let weeklyRevenue = 0;
  let monthlyRevenue = 0;

  for (const sale of sales) {
    const d = new Date(sale.createdAt);
    if (d >= startOfToday) dailyRevenue += sale.totalAmount;
    if (d >= startOfWeek) weeklyRevenue += sale.totalAmount;
    if (d >= startOfMonth) monthlyRevenue += sale.totalAmount;
  }

  return {
    dailyRevenue: Number(dailyRevenue.toFixed(2)),
    weeklyRevenue: Number(weeklyRevenue.toFixed(2)),
    monthlyRevenue: Number(monthlyRevenue.toFixed(2)),
  };
}

export function filterSalesByDateRange(
  sales: Sale[],
  startDate?: string,
  endDate?: string
): Sale[] {
  const start = startDate ? new Date(`${startDate}T00:00:00`) : null;
  const end = endDate ? new Date(`${endDate}T23:59:59.999`) : null;

  return sales.filter((sale) => {
    const d = new Date(sale.createdAt);
    if (start && d < start) return false;
    if (end && d > end) return false;
    return true;
  });
}

export function getStockSummary(products: Product[], categories: Category[]) {
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const totalUnits = products.reduce((sum, p) => sum + p.stockQuantity, 0);
  const inventoryCostValue = Number(
    products
      .reduce((sum, p) => sum + p.purchasePrice * p.stockQuantity, 0)
      .toFixed(2)
  );
  const inventoryRetailValue = Number(
    products
      .reduce((sum, p) => sum + p.sellingPrice * p.stockQuantity, 0)
      .toFixed(2)
  );
  const lowStockCount = products.filter(
    (p) => p.stockQuantity > 0 && p.stockQuantity <= p.lowStockThreshold
  ).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;
  const healthyStockCount = products.filter(
    (p) => p.stockQuantity > p.lowStockThreshold
  ).length;

  const byCategory = categories.map((cat) => {
    const catProducts = products.filter((p) => p.categoryId === cat.id);
    const units = catProducts.reduce((s, p) => s + p.stockQuantity, 0);
    const lowStock = catProducts.filter(
      (p) => p.stockQuantity <= p.lowStockThreshold
    ).length;
    return {
      categoryId: cat.id,
      categoryName: categoryMap.get(cat.id) ?? cat.name,
      productCount: catProducts.length,
      totalUnits: units,
      lowStockCount: lowStock,
    };
  });

  return {
    totalProducts: products.length,
    totalUnits,
    inventoryCostValue,
    inventoryRetailValue,
    lowStockCount,
    outOfStockCount,
    healthyStockCount,
    byCategory,
  };
}
