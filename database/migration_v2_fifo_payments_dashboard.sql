-- ShopPOS Migration v2: FIFO Stock Batches, Payment Methods, Custom Pricing, COGS/Profit, Dashboard Password
-- Safe to run on existing database; preserves all existing records.

-- 1. Extend sales table
ALTER TABLE sales
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'online')),
  ADD COLUMN IF NOT EXISTS total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gross_profit NUMERIC(12, 2) NOT NULL DEFAULT 0;

-- 2. Extend sale_items table
ALTER TABLE sale_items
  ADD COLUMN IF NOT EXISTS default_unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS profit NUMERIC(12, 2) NOT NULL DEFAULT 0;

-- 3. Create stock_batches table for FIFO costing
CREATE TABLE IF NOT EXISTS stock_batches (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE ON UPDATE CASCADE,
  quantity_added INTEGER NOT NULL CHECK (quantity_added >= 0),
  remaining_quantity INTEGER NOT NULL CHECK (remaining_quantity >= 0),
  unit_purchase_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  date_added TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  note TEXT
);

CREATE INDEX IF NOT EXISTS idx_stock_batches_product_date
  ON stock_batches(product_id, date_added ASC);

-- 4. Create stock_movements table for inventory audit history
CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE ON UPDATE CASCADE,
  movement_type TEXT NOT NULL CHECK (
    movement_type IN ('stock_added', 'stock_sold', 'stock_adjustment', 'cost_change', 'price_change')
  ),
  quantity_change INTEGER NOT NULL DEFAULT 0,
  unit_cost NUMERIC(12, 2),
  selling_price NUMERIC(12, 2),
  reference_id TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date
  ON stock_movements(product_id, created_at DESC);

-- 5. Create dashboard_settings table for hashed dashboard password
CREATE TABLE IF NOT EXISTS dashboard_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  password_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Default dashboard password hash (SHA-256 of 'admin123' if not yet set; admin can change it in UI)
INSERT INTO dashboard_settings (id, password_hash)
VALUES ('default', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9')
ON CONFLICT (id) DO NOTHING;

-- 6. Backfill initial FIFO batch for existing products that have stock > 0 and no batches yet
INSERT INTO stock_batches (id, product_id, quantity_added, remaining_quantity, unit_purchase_cost, date_added, note)
SELECT
  'batch-init-' || p.id,
  p.id,
  p.stock_quantity,
  p.stock_quantity,
  p.purchase_price,
  p.created_at,
  'Initial stock migration batch'
FROM products p
WHERE p.stock_quantity > 0
  AND NOT EXISTS (
    SELECT 1 FROM stock_batches b WHERE b.product_id = p.id
  );
