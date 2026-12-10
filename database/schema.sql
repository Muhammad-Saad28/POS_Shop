-- ShopPOS PostgreSQL Schema & Initial Seed Data
-- Run this SQL file in your PostgreSQL / Neon / Supabase database.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'worker')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT,
  category_id TEXT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE,
  purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE,
  worker_name TEXT NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_items INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS sale_items (
  id SERIAL PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON UPDATE CASCADE,
  product_name TEXT NOT NULL,
  product_sku TEXT,
  category_id TEXT,
  category_name TEXT,
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_sales_worker_id ON sales(worker_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);

-- Seed Users (Admin + Workers)
INSERT INTO users (id, full_name, username, password, role, status, is_demo)
VALUES
  ('usr-admin-1', 'Tariq Mehmood', 'admin', 'admin123', 'admin', 'active', TRUE),
  ('usr-worker-1', 'Ayesha Khan', 'ayesha', 'worker123', 'worker', 'active', TRUE),
  ('usr-worker-2', 'Bilal Ahmed', 'bilal', 'worker123', 'worker', 'active', TRUE),
  ('usr-worker-3', 'Usman Raza', 'usman', 'worker123', 'worker', 'active', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Seed Categories
INSERT INTO categories (id, name, description, is_demo)
VALUES
  ('cat-pampers-nb', 'Pampers & Newborn Diapers', 'Newborn & small size diapers', TRUE),
  ('cat-pampers-pants', 'Pampers Pants & Active', 'Pull-up pants and active baby diapers', TRUE),
  ('cat-wipes', 'Baby Wipes & Tissues', 'Gentle baby wipes and sensitive packs', TRUE),
  ('cat-lotion-oil', 'Baby Lotions, Oils & Powder', 'Skincare, baby oil, lotion, and powder', TRUE),
  ('cat-bath-wash', 'Baby Shampoo & Bath', 'Tear-free baby wash and shampoo', TRUE),
  ('cat-feeding', 'Feeding & Rash Care', 'Diaper rash cream and feeding essentials', TRUE)
ON CONFLICT (id) DO NOTHING;
