-- Sample Pampers & Baby Care Products for ShopPOS (Pakistan - PKR)
-- Run this in Supabase SQL Editor after running database/schema.sql

INSERT INTO products (
  id, name, sku, category_id, purchase_price, selling_price,
  stock_quantity, low_stock_threshold, description, is_demo
)
VALUES
  ('prd-01', 'Pampers Active Baby Size 1 (Newborn 28s)', 'PMP-NB-28', 'cat-pampers-nb', 950, 1250, 24, 6, 'Soft breathable newborn diapers', TRUE),
  ('prd-02', 'Pampers Active Baby Size 2 (Small 32s)', 'PMP-S-32', 'cat-pampers-nb', 1150, 1490, 18, 5, 'Small size 3-6 kg', TRUE),
  ('prd-03', 'Pampers Active Baby Size 3 (Medium 44s)', 'PMP-M-44', 'cat-pampers-nb', 1650, 2100, 30, 8, 'Medium size 6-10 kg', TRUE),
  ('prd-04', 'Pampers Baby-Dry Pants Size 4 (Large 38s)', 'PMP-PNT-L38', 'cat-pampers-pants', 1800, 2290, 15, 5, 'Easy pull-up pants 9-14 kg', TRUE),
  ('prd-05', 'Pampers Baby-Dry Pants Size 5 (XL 34s)', 'PMP-PNT-XL34', 'cat-pampers-pants', 1900, 2450, 4, 5, 'Extra large pants 12-17 kg', TRUE),
  ('prd-06', 'Pampers Sensitive Baby Wipes (56s)', 'PMP-WIP-56', 'cat-wipes', 320, 450, 40, 10, 'Alcohol-free gentle baby wipes', TRUE),
  ('prd-07', 'Johnsons Baby Wipes Gentle All Over (72s)', 'JHN-WIP-72', 'cat-wipes', 380, 520, 22, 8, 'Soft everyday baby wipes', TRUE),
  ('prd-08', 'Johnsons Baby Lotion 200ml', 'JHN-LOT-200', 'cat-lotion-oil', 480, 650, 14, 4, 'Mild moisturizing baby lotion', TRUE),
  ('prd-09', 'Johnsons Baby Oil 200ml', 'JHN-OIL-200', 'cat-lotion-oil', 520, 690, 12, 4, 'Pure mineral baby massage oil', TRUE),
  ('prd-10', 'Johnsons Baby Powder 200g', 'JHN-PWD-200', 'cat-lotion-oil', 360, 490, 20, 5, 'Classic fresh baby powder', TRUE),
  ('prd-11', 'Johnsons No More Tears Shampoo 200ml', 'JHN-SHP-200', 'cat-bath-wash', 490, 660, 16, 5, 'Gentle tear-free baby shampoo', TRUE),
  ('prd-12', 'Sudocrem Diaper Rash Cream 60g', 'SUD-CRM-60', 'cat-feeding', 780, 1050, 3, 5, 'Antiseptic healing cream for diaper rash', TRUE)
ON CONFLICT (id) DO NOTHING;
