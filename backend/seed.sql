-- Seed script - run inside the postgres container
-- docker exec -i amboras_postgres psql -U amboras -d amboras_analytics < seed.sql

-- Store
INSERT INTO stores (id, name, owner_email)
VALUES ('store_demo_001', 'Demo Electronics Store', 'demo@amboras.com')
ON CONFLICT (id) DO NOTHING;

-- User (password = demo1234, bcrypt hash)
INSERT INTO users (id, email, password_hash, store_id)
VALUES (
  'user_demo_001',
  'demo@amboras.com',
  '$2b$10$gA9aw4PyScQrkrv9FjXkvOnB32YiR3Lx5Srn05heq/3zwZAAtr62m',
  'store_demo_001'
) ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    store_id = EXCLUDED.store_id;

-- Generate events using SQL - 30 days of data
-- Page views
INSERT INTO events (id, store_id, event_type, timestamp, product_id, amount, currency)
SELECT
  'pv_' || generate_series || '_' || trunc(random()*1000)::text,
  'store_demo_001',
  'page_view',
  NOW() - (random() * interval '30 days'),
  'prod_00' || (trunc(random()*8)+1)::text,
  NULL,
  'USD'
FROM generate_series(1, 2000)
ON CONFLICT (id) DO NOTHING;

-- Add to cart (~35% of page views)
INSERT INTO events (id, store_id, event_type, timestamp, product_id, amount, currency)
SELECT
  'ac_' || generate_series || '_' || trunc(random()*1000)::text,
  'store_demo_001',
  'add_to_cart',
  NOW() - (random() * interval '30 days'),
  'prod_00' || (trunc(random()*8)+1)::text,
  CASE trunc(random()*8)+1
    WHEN 1 THEN 89.99 WHEN 2 THEN 149.99 WHEN 3 THEN 49.99 WHEN 4 THEN 34.99
    WHEN 5 THEN 119.99 WHEN 6 THEN 24.99 WHEN 7 THEN 59.99 ELSE 19.99
  END,
  'USD'
FROM generate_series(1, 700)
ON CONFLICT (id) DO NOTHING;

-- Checkout started (~50% of cart)
INSERT INTO events (id, store_id, event_type, timestamp, product_id, amount, currency)
SELECT
  'cs_' || generate_series || '_' || trunc(random()*1000)::text,
  'store_demo_001',
  'checkout_started',
  NOW() - (random() * interval '30 days'),
  'prod_00' || (trunc(random()*8)+1)::text,
  CASE trunc(random()*8)+1
    WHEN 1 THEN 89.99 WHEN 2 THEN 149.99 WHEN 3 THEN 49.99 WHEN 4 THEN 34.99
    WHEN 5 THEN 119.99 WHEN 6 THEN 24.99 WHEN 7 THEN 59.99 ELSE 19.99
  END,
  'USD'
FROM generate_series(1, 350)
ON CONFLICT (id) DO NOTHING;

-- Purchases (~70% of checkout)
INSERT INTO events (id, store_id, event_type, timestamp, product_id, amount, currency)
SELECT
  'pu_' || generate_series || '_' || trunc(random()*1000)::text,
  'store_demo_001',
  'purchase',
  NOW() - (random() * interval '30 days'),
  'prod_00' || (trunc(random()*8)+1)::text,
  CASE trunc(random()*8)+1
    WHEN 1 THEN 89.99 WHEN 2 THEN 149.99 WHEN 3 THEN 49.99 WHEN 4 THEN 34.99
    WHEN 5 THEN 119.99 WHEN 6 THEN 24.99 WHEN 7 THEN 59.99 ELSE 19.99
  END,
  'USD'
FROM generate_series(1, 245)
ON CONFLICT (id) DO NOTHING;

-- Remove from cart (~10% of cart)
INSERT INTO events (id, store_id, event_type, timestamp, product_id, amount, currency)
SELECT
  'rc_' || generate_series || '_' || trunc(random()*1000)::text,
  'store_demo_001',
  'remove_from_cart',
  NOW() - (random() * interval '30 days'),
  'prod_00' || (trunc(random()*8)+1)::text,
  CASE trunc(random()*8)+1
    WHEN 1 THEN 89.99 WHEN 2 THEN 149.99 WHEN 3 THEN 49.99 WHEN 4 THEN 34.99
    WHEN 5 THEN 119.99 WHEN 6 THEN 24.99 WHEN 7 THEN 59.99 ELSE 19.99
  END,
  'USD'
FROM generate_series(1, 70)
ON CONFLICT (id) DO NOTHING;

SELECT 'Seeded successfully!' as result;
SELECT event_type, COUNT(*) FROM events WHERE store_id = 'store_demo_001' GROUP BY event_type;
